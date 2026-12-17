import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/apiError.js';
import ApiResponse from '../utils/apiResponse.js';
import ToolCategory from '../models/toolCategory.model.js';
import ToolSubCategory from '../models/toolSubCategory.model.js';
import Tool from '../models/tool.model.js';
import { slugify } from '../utils/slug.js';

function buildToolPublicUrl(tool) {
  const catSlug = tool?.category?.slug || 'calculator';
  const subSlug = tool?.subCategory?.slug || '';
  const toolSlug = tool?.slug || '';
  if (!toolSlug) return `/tools/${catSlug}`;
  if (subSlug && subSlug !== toolSlug) {
    return `/tools/${catSlug}/${subSlug}/${toolSlug}`;
  }
  return `/tools/${catSlug}/${toolSlug}`;
}

function attachPublicUrl(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  plain.publicUrl = buildToolPublicUrl(plain);
  return plain;
}

function sanitizeCalculatorConfig(raw = {}) {
  const cfg = raw && typeof raw === 'object' ? raw : {};
  const toNum = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
  return {
    amountLabel: String(cfg.amountLabel || 'Investment Amount').trim(),
    defaultAmount: toNum(cfg.defaultAmount, 10000),
    minAmount: toNum(cfg.minAmount, 500),
    maxAmount: toNum(cfg.maxAmount, 150000),
    stepAmount: Math.max(1, toNum(cfg.stepAmount, 500)),

    rateLabel: String(cfg.rateLabel || 'Rate of Interest (p.a)').trim(),
    defaultRate: toNum(cfg.defaultRate, 7.1),
    minRate: toNum(cfg.minRate, 1),
    maxRate: toNum(cfg.maxRate, 25),
    stepRate: Math.max(0.05, toNum(cfg.stepRate, 0.1)),
    isRateEditable: cfg.isRateEditable !== undefined ? Boolean(cfg.isRateEditable) : true,

    tenureLabel: String(cfg.tenureLabel || 'Time Period').trim(),
    defaultTenure: toNum(cfg.defaultTenure, 15),
    minTenure: toNum(cfg.minTenure, 1),
    maxTenure: toNum(cfg.maxTenure, 30),
    stepTenure: Math.max(1, toNum(cfg.stepTenure, 1)),
    tenureUnit: cfg.tenureUnit === 'months' ? 'months' : 'years',

    extraConfig:
      cfg.extraConfig && typeof cfg.extraConfig === 'object' ? cfg.extraConfig : {},
  };
}

function sanitizeFaqs(rawFaqs) {
  if (!Array.isArray(rawFaqs)) return [];
  return rawFaqs
    .map((f) => ({
      question: String(f?.question || '').trim(),
      answer: String(f?.answer || '').trim(),
    }))
    .filter((f) => f.question && f.answer);
}

// ==========================================
// PUBLIC HUB & ROUTE RESOLUTION ENDPOINTS
// ==========================================

export const getToolsHub = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const categorySlug = String(req.query.category || '').trim().toLowerCase();
  const subCategorySlug = String(req.query.subCategory || '').trim().toLowerCase();
  const search = String(req.query.search || '').trim();

  const activeCategories = await ToolCategory.find({ isActive: true })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const activeSubCategories = await ToolSubCategory.find({
    isActive: true,
    category: { $in: activeCategoryIds },
  })
    .populate('category', 'name slug')
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const subCategories = activeSubCategories;
  const activeSubCategoryIds = new Set(activeSubCategories.map((s) => String(s._id)));

  const matchQuery = {
    isActive: true,
    status: 'published',
    category: { $in: activeCategoryIds },
    $or: [
      { subCategory: null },
      { subCategory: { $in: Array.from(activeSubCategoryIds) } },
    ],
  };

  let selectedCategory = null;
  if (categorySlug) {
    selectedCategory = activeCategories.find((c) => c.slug === categorySlug) || null;
    if (selectedCategory) {
      matchQuery.category = selectedCategory._id;
    } else {
      return res.status(200).json(
        new ApiResponse(200, {
          categories: activeCategories,
          subCategories: activeSubCategories,
          tools: [],
          pagination: { total: 0, page, limit, totalPages: 1 },
        })
      );
    }
  }

  if (subCategorySlug) {
    const matchedSub = activeSubCategories.find(
      (s) =>
        s.slug === subCategorySlug &&
        (!selectedCategory || String(s.category?._id || s.category) === String(selectedCategory._id))
    );
    if (matchedSub) {
      matchQuery.subCategory = matchedSub._id;
    } else {
      return res.status(200).json(
        new ApiResponse(200, {
          categories: activeCategories,
          subCategories: activeSubCategories,
          tools: [],
          pagination: { total: 0, page, limit, totalPages: 1 },
        })
      );
    }
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    matchQuery.$and = [
      {
        $or: [
          { name: new RegExp(escaped, 'i') },
          { shortDescription: new RegExp(escaped, 'i') },
          { badgeLabel: new RegExp(escaped, 'i') },
          { slug: new RegExp(escaped, 'i') },
        ],
      },
    ];
  }

  const filterPrimaryHubTools = (list) => {
    const subsWithPrimary = new Set(
      list
        .filter((t) => t.subCategory?.slug && t.slug === t.subCategory.slug)
        .map((t) => String(t.subCategory._id))
    );
    return list.filter(
      (t) =>
        !t.subCategory ||
        !subsWithPrimary.has(String(t.subCategory._id)) ||
        t.slug === t.subCategory.slug
    );
  };

  let allMatchingTools = [];
  let countByCat = [];

  if (!subCategorySlug && !search) {
    const [fullRaw, catAgg] = await Promise.all([
      Tool.find(matchQuery)
        .populate('category', 'name slug icon')
        .populate('subCategory', 'name slug icon')
        .select('-content -faqs')
        .sort({ isFeatured: -1, displayOrder: 1, name: 1 })
        .lean(),
      Tool.aggregate([
        {
          $match: {
            isActive: true,
            status: 'published',
            category: { $in: activeCategoryIds },
          },
        },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);
    allMatchingTools = filterPrimaryHubTools(fullRaw);
    countByCat = catAgg;
  } else {
    const [rawPaged, catAgg] = await Promise.all([
      Tool.find(matchQuery)
        .populate('category', 'name slug icon')
        .populate('subCategory', 'name slug icon')
        .select('-content -faqs')
        .sort({ isFeatured: -1, displayOrder: 1, name: 1 })
        .lean(),
      Tool.aggregate([
        {
          $match: {
            isActive: true,
            status: 'published',
            category: { $in: activeCategoryIds },
          },
        },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);
    allMatchingTools = rawPaged;
    countByCat = catAgg;
  }

  const total = allMatchingTools.length;
  const rawTools = allMatchingTools.slice((page - 1) * limit, page * limit);

  const catCountMap = new Map(countByCat.map((item) => [String(item._id), item.count]));
  const categoriesWithCounts = activeCategories.map((c) => ({
    ...c,
    toolCount: catCountMap.get(String(c._id)) || 0,
  }));

  res.status(200).json(
    new ApiResponse(
      200,
      {
        categories: categoriesWithCounts,
        subCategories: selectedCategory
          ? activeSubCategories.filter(
              (s) => String(s.category?._id || s.category) === String(selectedCategory._id)
            )
          : activeSubCategories,
        tools: rawTools.map(attachPublicUrl),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      'Tools hub loaded successfully'
    )
  );
});

export const resolvePublicToolRoute = asyncHandler(async (req, res) => {
  const categorySlug = String(req.query.category || '').trim().toLowerCase();
  const subCategorySlug = String(req.query.subCategory || '').trim().toLowerCase();
  const slug = String(req.query.slug || '').trim().toLowerCase();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));

  if (!categorySlug) {
    throw new ApiError(400, 'Category slug is required');
  }

  const category = await ToolCategory.findOne({ slug: categorySlug, isActive: true }).lean();
  if (!category) {
    throw new ApiError(404, 'Tool category not found');
  }

  const activeSubCategories = await ToolSubCategory.find({
    category: category._id,
    isActive: true,
  })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const activeSubIds = activeSubCategories.map((s) => s._id);

  const buildSidebarForTool = async (toolDoc) => {
    let moreInSubCategory = [];
    if (toolDoc?.subCategory?._id) {
      const siblingDocs = await Tool.find({
        category: category._id,
        subCategory: toolDoc.subCategory._id,
        _id: { $ne: toolDoc._id },
        isActive: true,
        status: 'published',
      })
        .populate('category', 'name slug')
        .populate('subCategory', 'name slug')
        .select('name slug badgeLabel calculatorType category subCategory displayOrder')
        .sort({ displayOrder: 1, isFeatured: -1, name: 1 })
        .limit(12)
        .lean();
      moreInSubCategory = siblingDocs.map(attachPublicUrl);
    }

    const excludeIds = [toolDoc._id, ...moreInSubCategory.map((m) => m._id)];
    const otherDocs = await Tool.find({
      _id: { $nin: excludeIds },
      isActive: true,
      status: 'published',
      category: category._id,
      $or: [{ subCategory: null }, { subCategory: { $in: activeSubIds } }],
    })
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .select('name slug badgeLabel calculatorType category subCategory isFeatured displayOrder')
      .sort({ isFeatured: -1, displayOrder: 1, name: 1 })
      .limit(30)
      .lean();

    const subsWithPrimary = new Set(
      otherDocs
        .filter((t) => t.subCategory?.slug && t.slug === t.subCategory.slug)
        .map((t) => String(t.subCategory._id))
    );
    const primaryOthers = otherDocs
      .filter(
        (t) =>
          !t.subCategory ||
          !subsWithPrimary.has(String(t.subCategory._id)) ||
          t.slug === t.subCategory.slug
      )
      .slice(0, 12);

    return {
      moreInSubCategory,
      otherUsefulTools: primaryOthers.map(attachPublicUrl),
    };
  };

  // Mode 1: Category page (/tools/[category])
  if (!subCategorySlug && !slug) {
    const query = {
      category: category._id,
      isActive: true,
      status: 'published',
      $or: [{ subCategory: null }, { subCategory: { $in: activeSubIds } }],
    };
    const allCategoryTools = await Tool.find(query)
      .populate('category', 'name slug icon')
      .populate('subCategory', 'name slug icon')
      .select('-content -faqs')
      .sort({ isFeatured: -1, displayOrder: 1, name: 1 })
      .lean();

    const subsWithPrimary = new Set(
      allCategoryTools
        .filter((t) => t.subCategory?.slug && t.slug === t.subCategory.slug)
        .map((t) => String(t.subCategory._id))
    );
    const primaryCategoryTools = allCategoryTools.filter(
      (t) =>
        !t.subCategory ||
        !subsWithPrimary.has(String(t.subCategory._id)) ||
        t.slug === t.subCategory.slug
    );
    const total = primaryCategoryTools.length;
    const rawTools = primaryCategoryTools.slice((page - 1) * limit, page * limit);

    return res.status(200).json(
      new ApiResponse(200, {
        mode: 'category',
        category,
        subCategories: activeSubCategories,
        tools: rawTools.map(attachPublicUrl),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      })
    );
  }

  // Mode 2: Three segments (/tools/[category]/[subCategory]/[slug])
  if (subCategorySlug && slug) {
    const subCategory = activeSubCategories.find((s) => s.slug === subCategorySlug) || null;
    if (!subCategory) {
      throw new ApiError(404, 'Tool sub-category not found');
    }

    const tool = await Tool.findOne({
      category: category._id,
      subCategory: subCategory._id,
      slug,
      isActive: true,
      status: 'published',
    })
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .lean();

    if (!tool) {
      throw new ApiError(404, 'Tool not found');
    }

    const sidebar = await buildSidebarForTool(tool);
    return res.status(200).json(
      new ApiResponse(200, {
        mode: 'tool',
        category,
        subCategory,
        tool: attachPublicUrl(tool),
        sidebar,
      })
    );
  }

  // Mode 3: Two segments (/tools/[category]/[slug]) -> Primary Tool OR Sub-Category Hub
  const singleSlug = slug || subCategorySlug;
  const matchedSub = activeSubCategories.find((s) => s.slug === singleSlug) || null;

  let tool = await Tool.findOne({
    category: category._id,
    slug: singleSlug,
    isActive: true,
    status: 'published',
    $or: [{ subCategory: null }, { subCategory: { $in: activeSubIds } }],
  })
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .sort({ subCategory: 1 })
    .lean();

  if (tool) {
    const sidebar = await buildSidebarForTool(tool);
    return res.status(200).json(
      new ApiResponse(200, {
        mode: 'tool',
        category,
        subCategory: tool.subCategory || matchedSub,
        tool: attachPublicUrl(tool),
        sidebar,
      })
    );
  }

  if (matchedSub) {
    const query = {
      category: category._id,
      subCategory: matchedSub._id,
      isActive: true,
      status: 'published',
    };
    const [total, rawTools] = await Promise.all([
      Tool.countDocuments(query),
      Tool.find(query)
        .populate('category', 'name slug icon')
        .populate('subCategory', 'name slug icon')
        .select('-content -faqs')
        .sort({ isFeatured: -1, displayOrder: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json(
      new ApiResponse(200, {
        mode: 'subcategory',
        category,
        subCategory: matchedSub,
        subCategories: activeSubCategories,
        tools: rawTools.map(attachPublicUrl),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      })
    );
  }

  throw new ApiError(404, 'Requested calculator or sub-category not found');
});

// ==========================================
// ADMIN MASTER: CATEGORIES CRUD
// ==========================================

export const getAdminToolCategories = asyncHandler(async (req, res) => {
  const categories = await ToolCategory.find({}).sort({ displayOrder: 1, name: 1 }).lean();
  const [subCounts, toolCounts] = await Promise.all([
    ToolSubCategory.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Tool.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  const subMap = new Map(subCounts.map((s) => [String(s._id), s.count]));
  const toolMap = new Map(toolCounts.map((t) => [String(t._id), t.count]));

  const data = categories.map((c) => ({
    ...c,
    subCategoryCount: subMap.get(String(c._id)) || 0,
    toolCount: toolMap.get(String(c._id)) || 0,
  }));

  res.status(200).json(new ApiResponse(200, data, 'Tool categories fetched'));
});

export const createToolCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, icon, displayOrder, isActive, seo } = req.body;
  if (!name?.trim()) throw new ApiError(400, 'Category name is required');

  const finalSlug = slugify(slug || name);
  const existing = await ToolCategory.findOne({ slug: finalSlug }).lean();
  if (existing) throw new ApiError(409, `Category slug "/tools/${finalSlug}" already exists`);

  const created = await ToolCategory.create({
    name: name.trim(),
    slug: finalSlug,
    description: description || '',
    icon: icon || 'Calculator',
    displayOrder: Number(displayOrder) || 0,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    seo: seo || {},
  });

  res.status(201).json(new ApiResponse(201, created, 'Tool category created'));
});

export const updateToolCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, slug, description, icon, displayOrder, isActive, seo } = req.body;

  const doc = await ToolCategory.findById(id);
  if (!doc) throw new ApiError(404, 'Tool category not found');

  const finalSlug = slug ? slugify(slug) : doc.slug;
  if (finalSlug !== doc.slug) {
    const conflict = await ToolCategory.findOne({ slug: finalSlug, _id: { $ne: id } }).lean();
    if (conflict) throw new ApiError(409, `Category slug "${finalSlug}" is already in use`);
    doc.slug = finalSlug;
  }

  if (name !== undefined) doc.name = String(name).trim();
  if (description !== undefined) doc.description = String(description);
  if (icon !== undefined) doc.icon = String(icon);
  if (displayOrder !== undefined) doc.displayOrder = Number(displayOrder) || 0;
  if (isActive !== undefined) doc.isActive = Boolean(isActive);
  if (seo && typeof seo === 'object') doc.seo = { ...doc.seo, ...seo };

  await doc.save();
  res.status(200).json(new ApiResponse(200, doc, 'Tool category updated'));
});

export const toggleToolCategory = asyncHandler(async (req, res) => {
  const doc = await ToolCategory.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Tool category not found');
  doc.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !doc.isActive;
  await doc.save();
  res.status(200).json(new ApiResponse(200, doc, `Category ${doc.isActive ? 'activated' : 'hidden'}`));
});

export const deleteToolCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const toolCount = await Tool.countDocuments({ category: id });
  if (toolCount > 0) {
    throw new ApiError(400, `Cannot delete category while ${toolCount} tool(s) belong to it.`);
  }
  await ToolSubCategory.deleteMany({ category: id });
  const deleted = await ToolCategory.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Tool category not found');
  res.status(200).json(new ApiResponse(200, null, 'Tool category deleted'));
});

// ==========================================
// ADMIN MASTER: SUB-CATEGORIES CRUD
// ==========================================

export const getAdminToolSubCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.categoryId) filter.category = req.query.categoryId;

  const subs = await ToolSubCategory.find(filter)
    .populate('category', 'name slug')
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const toolCounts = await Tool.aggregate([
    { $match: { subCategory: { $ne: null } } },
    { $group: { _id: '$subCategory', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(toolCounts.map((t) => [String(t._id), t.count]));

  const data = subs.map((s) => ({
    ...s,
    toolCount: countMap.get(String(s._id)) || 0,
  }));

  res.status(200).json(new ApiResponse(200, data, 'Sub-categories fetched'));
});

export const createToolSubCategory = asyncHandler(async (req, res) => {
  const { name, slug, category, description, icon, displayOrder, isActive, seo } = req.body;
  if (!name?.trim()) throw new ApiError(400, 'Sub-category name is required');
  if (!category) throw new ApiError(400, 'Parent category is required');

  const finalSlug = slugify(slug || name);
  const existing = await ToolSubCategory.findOne({ category, slug: finalSlug }).lean();
  if (existing) throw new ApiError(409, `Sub-category "${finalSlug}" already exists under this category`);

  const created = await ToolSubCategory.create({
    name: name.trim(),
    slug: finalSlug,
    category,
    description: description || '',
    icon: icon || 'Calculator',
    displayOrder: Number(displayOrder) || 0,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    seo: seo || {},
  });

  const populated = await ToolSubCategory.findById(created._id).populate('category', 'name slug').lean();
  res.status(201).json(new ApiResponse(201, populated, 'Sub-category created'));
});

export const updateToolSubCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, slug, category, description, icon, displayOrder, isActive, seo } = req.body;

  const doc = await ToolSubCategory.findById(id);
  if (!doc) throw new ApiError(404, 'Sub-category not found');

  const nextCategory = category || doc.category;
  const finalSlug = slug ? slugify(slug) : doc.slug;
  const conflict = await ToolSubCategory.findOne({
    category: nextCategory,
    slug: finalSlug,
    _id: { $ne: id },
  }).lean();
  if (conflict) throw new ApiError(409, `Sub-category slug "${finalSlug}" already exists under this category`);

  doc.category = nextCategory;
  doc.slug = finalSlug;
  if (name !== undefined) doc.name = String(name).trim();
  if (description !== undefined) doc.description = String(description);
  if (icon !== undefined) doc.icon = String(icon);
  if (displayOrder !== undefined) doc.displayOrder = Number(displayOrder) || 0;
  if (isActive !== undefined) doc.isActive = Boolean(isActive);
  if (seo && typeof seo === 'object') doc.seo = { ...doc.seo, ...seo };

  await doc.save();
  const populated = await ToolSubCategory.findById(doc._id).populate('category', 'name slug').lean();
  res.status(200).json(new ApiResponse(200, populated, 'Sub-category updated'));
});

export const toggleToolSubCategory = asyncHandler(async (req, res) => {
  const doc = await ToolSubCategory.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Sub-category not found');
  doc.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !doc.isActive;
  await doc.save();
  res.status(200).json(new ApiResponse(200, doc, `Sub-category ${doc.isActive ? 'activated' : 'hidden'}`));
});

export const deleteToolSubCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await Tool.updateMany({ subCategory: id }, { $set: { subCategory: null } });
  const deleted = await ToolSubCategory.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Sub-category not found');
  res.status(200).json(new ApiResponse(200, null, 'Sub-category deleted'));
});

// ==========================================
// ADMIN MASTER: TOOLS & CALCULATORS CRUD
// ==========================================

export const getAdminTools = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const search = String(req.query.search || '').trim();
  const categoryId = String(req.query.categoryId || '').trim();
  const subCategoryId = String(req.query.subCategoryId || '').trim();
  const visibility = String(req.query.visibility || 'all').trim();

  const matchQuery = {};
  if (categoryId) matchQuery.category = categoryId;
  if (subCategoryId === 'none') matchQuery.subCategory = null;
  else if (subCategoryId) matchQuery.subCategory = subCategoryId;

  if (visibility === 'live') {
    matchQuery.isActive = true;
    matchQuery.status = 'published';
  } else if (visibility === 'hidden') {
    matchQuery.$or = [{ isActive: false }, { status: 'draft' }];
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    matchQuery.$and = [
      {
        $or: [
          { name: new RegExp(escaped, 'i') },
          { slug: new RegExp(escaped, 'i') },
          { badgeLabel: new RegExp(escaped, 'i') },
          { calculatorType: new RegExp(escaped, 'i') },
        ],
      },
    ];
  }

  const [total, tools, liveCount, hiddenCount] = await Promise.all([
    Tool.countDocuments(matchQuery),
    Tool.find(matchQuery)
      .populate('category', 'name slug isActive')
      .populate('subCategory', 'name slug isActive')
      .select('-content')
      .sort({ displayOrder: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Tool.countDocuments({ isActive: true, status: 'published' }),
    Tool.countDocuments({ $or: [{ isActive: false }, { status: 'draft' }] }),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        tools: tools.map(attachPublicUrl),
        counts: {
          all: liveCount + hiddenCount,
          live: liveCount,
          hidden: hiddenCount,
        },
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      'Admin tools list fetched'
    )
  );
});

export const getAdminToolById = asyncHandler(async (req, res) => {
  const tool = await Tool.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .lean();
  if (!tool) throw new ApiError(404, 'Tool not found');
  res.status(200).json(new ApiResponse(200, attachPublicUrl(tool), 'Tool fetched'));
});

export const createTool = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.name?.trim()) throw new ApiError(400, 'Calculator / Tool name is required');
  if (!body.category) throw new ApiError(400, 'Category is required');

  const finalSlug = slugify(body.slug || body.name);
  const subCatVal = body.subCategory || null;

  const conflict = await Tool.findOne({
    category: body.category,
    subCategory: subCatVal,
    slug: finalSlug,
  }).lean();
  if (conflict) {
    throw new ApiError(409, `Tool with slug "${finalSlug}" already exists in this category/sub-category.`);
  }

  const created = await Tool.create({
    name: body.name.trim(),
    slug: finalSlug,
    category: body.category,
    subCategory: subCatVal,
    calculatorType: body.calculatorType || 'ppf',
    badgeLabel: String(body.badgeLabel || '').trim(),
    shortDescription: String(body.shortDescription || '').trim(),
    featuredImage: String(body.featuredImage || '').trim(),
    content: body.content || '',
    calculatorConfig: sanitizeCalculatorConfig(body.calculatorConfig),
    faqs: sanitizeFaqs(body.faqs),
    displayOrder: Number(body.displayOrder) || 0,
    isFeatured: Boolean(body.isFeatured),
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    status: body.status === 'draft' ? 'draft' : 'published',
    seo: {
      metaTitle: String(body.seo?.metaTitle || '').trim(),
      metaDescription: String(body.seo?.metaDescription || '').trim(),
      metaKeywords: String(body.seo?.metaKeywords || '').trim(),
      allowIndexing: body.seo?.allowIndexing !== undefined ? Boolean(body.seo.allowIndexing) : true,
    },
    createdBy: req.user?._id || null,
    updatedBy: req.user?._id || null,
  });

  const populated = await Tool.findById(created._id)
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .lean();

  res.status(201).json(new ApiResponse(201, attachPublicUrl(populated), 'Tool created successfully'));
});

export const updateTool = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};

  const doc = await Tool.findById(id);
  if (!doc) throw new ApiError(404, 'Tool not found');

  const nextCat = body.category || doc.category;
  const nextSub = body.subCategory !== undefined ? (body.subCategory || null) : doc.subCategory;
  const finalSlug = body.slug ? slugify(body.slug) : doc.slug;

  const conflict = await Tool.findOne({
    category: nextCat,
    subCategory: nextSub,
    slug: finalSlug,
    _id: { $ne: id },
  }).lean();
  if (conflict) {
    throw new ApiError(409, `Another tool already uses slug "${finalSlug}" here.`);
  }

  doc.category = nextCat;
  doc.subCategory = nextSub;
  doc.slug = finalSlug;
  if (body.name !== undefined) doc.name = String(body.name).trim();
  if (body.calculatorType !== undefined) doc.calculatorType = body.calculatorType;
  if (body.badgeLabel !== undefined) doc.badgeLabel = String(body.badgeLabel).trim();
  if (body.shortDescription !== undefined) doc.shortDescription = String(body.shortDescription).trim();
  if (body.featuredImage !== undefined) doc.featuredImage = String(body.featuredImage || '').trim();
  if (body.content !== undefined) doc.content = body.content;
  if (body.calculatorConfig !== undefined) {
    doc.calculatorConfig = sanitizeCalculatorConfig(body.calculatorConfig);
  }
  if (body.faqs !== undefined) doc.faqs = sanitizeFaqs(body.faqs);
  if (body.displayOrder !== undefined) doc.displayOrder = Number(body.displayOrder) || 0;
  if (body.isFeatured !== undefined) doc.isFeatured = Boolean(body.isFeatured);
  if (body.isActive !== undefined) doc.isActive = Boolean(body.isActive);
  if (body.status !== undefined) doc.status = body.status === 'draft' ? 'draft' : 'published';
  if (body.seo && typeof body.seo === 'object') {
    doc.seo = {
      metaTitle: String(body.seo.metaTitle ?? doc.seo?.metaTitle ?? '').trim(),
      metaDescription: String(body.seo.metaDescription ?? doc.seo?.metaDescription ?? '').trim(),
      metaKeywords: String(body.seo.metaKeywords ?? doc.seo?.metaKeywords ?? '').trim(),
      allowIndexing:
        body.seo.allowIndexing !== undefined
          ? Boolean(body.seo.allowIndexing)
          : (doc.seo?.allowIndexing ?? true),
    };
  }
  doc.updatedBy = req.user?._id || doc.updatedBy;

  await doc.save();

  const populated = await Tool.findById(doc._id)
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .lean();

  res.status(200).json(new ApiResponse(200, attachPublicUrl(populated), 'Tool updated successfully'));
});

export const toggleToolStatus = asyncHandler(async (req, res) => {
  const doc = await Tool.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Tool not found');

  const nextActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !doc.isActive;
  doc.isActive = nextActive;
  if (nextActive && doc.status === 'draft') {
    doc.status = 'published';
  }
  await doc.save();

  res.status(200).json(new ApiResponse(200, doc, `Calculator ${doc.isActive ? 'shown' : 'hidden'}`));
});

export const deleteTool = asyncHandler(async (req, res) => {
  const deleted = await Tool.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Tool not found');
  res.status(200).json(new ApiResponse(200, null, 'Tool deleted successfully'));
});

// ==========================================
// ONE-CLICK SEED STARTER CALCULATORS
// ==========================================

export const seedDefaultTools = asyncHandler(async (req, res) => {
  let calcCat = await ToolCategory.findOne({ slug: 'calculator' });
  if (!calcCat) {
    calcCat = await ToolCategory.create({
      name: 'Calculator',
      slug: 'calculator',
      description: 'Financial, savings, loan EMI, and student preparation calculators with instant breakdowns.',
      icon: 'Calculator',
      displayOrder: 1,
      isActive: true,
      seo: {
        metaTitle: 'Online Financial & Student Calculators - PPF, EMI, EPF, RD',
        metaDescription:
          'Use accurate online PPF, EPF, RD, EMI, Home Loan, Car Loan, and Education Loan calculators with interactive schedules and charts.',
        allowIndexing: true,
      },
    });
  }

  const subCategoryDefs = [
    { name: 'PPF Calculator', slug: 'ppf', order: 1, desc: 'Public Provident Fund & bank-specific PPF calculators.' },
    { name: 'EMI Calculator', slug: 'emi', order: 2, desc: 'Monthly loan EMI, total interest, and amortization calculators.' },
    { name: 'EPF Calculator', slug: 'epf', order: 3, desc: 'Employees Provident Fund retirement corpus calculators.' },
    { name: 'Home Loan', slug: 'home-loan', order: 4, desc: 'Home loan EMI and interest schedule calculators.' },
    { name: 'Car Loan', slug: 'car-loan', order: 5, desc: 'Auto and car loan EMI calculators.' },
    { name: 'Education Loan', slug: 'education-loan', order: 6, desc: 'Student education loan repayment calculators.' },
    { name: 'RD Calculator', slug: 'rd', order: 7, desc: 'Recurring Deposit maturity & quarterly interest calculators.' },
    { name: 'FD Calculator', slug: 'fd', order: 8, desc: 'Fixed Deposit maturity & interest calculators.' },
    { name: 'SIP & Mutual Fund', slug: 'sip', order: 9, desc: 'SIP, Lumpsum, and NPS wealth calculators.' },
    { name: 'Tax & GST', slug: 'tax-gst', order: 10, desc: 'GST inclusive/exclusive calculators.' },
    { name: 'General Tools', slug: 'general', order: 11, desc: 'Simple interest, compound interest, percentage, and age calculators.' },
  ];

  const subMap = new Map();
  for (const sDef of subCategoryDefs) {
    let sub = await ToolSubCategory.findOne({ category: calcCat._id, slug: sDef.slug });
    if (!sub) {
      sub = await ToolSubCategory.create({
        name: sDef.name,
        slug: sDef.slug,
        category: calcCat._id,
        description: sDef.desc,
        displayOrder: sDef.order,
        isActive: true,
      });
    }
    subMap.set(sDef.slug, sub);
  }

  const starterTools = [
    {
      name: 'PPF Calculator',
      slug: 'ppf',
      subSlug: 'ppf',
      calculatorType: 'ppf',
      badgeLabel: 'Govt Scheme',
      isFeatured: true,
      displayOrder: 1,
      shortDescription: 'Calculate your Public Provident Fund maturity amount, interest earned, and 15-year annual schedule.',
      calculatorConfig: {
        amountLabel: 'Yearly investment',
        defaultAmount: 10000,
        minAmount: 500,
        maxAmount: 150000,
        stepAmount: 500,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 7.1,
        minRate: 4,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (in years)',
        defaultTenure: 15,
        minTenure: 15,
        maxTenure: 50,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>How Can PPF Calculator Help You?</h2><p>The Public Provident Fund (PPF) calculator helps you estimate your tax-free maturity corpus based on annual contributions, lock-in period, and the current government interest rate.</p><h3>Formula Used for Calculating PPF</h3><p><code>F = P [((1 + i)^n - 1) / i] &times; (1 + i)</code></p><ul><li><strong>F</strong> = Maturity amount of PPF</li><li><strong>P</strong> = Annual instalments deposited</li><li><strong>n</strong> = Number of years (minimum 15 years)</li><li><strong>i</strong> = Rate of interest per annum</li></ul><h3>Key Benefits of PPF</h3><ul><li>EEE tax status: contributions, interest, and maturity proceeds are exempt from tax.</li><li>100% sovereign-backed returns compounding annually.</li></ul>',
      faqs: [
        { question: 'What is the minimum and maximum annual deposit in PPF?', answer: 'You can deposit a minimum of ₹500 and a maximum of ₹1,50,000 in a financial year.' },
        { question: 'What is the lock-in period of a PPF account?', answer: 'PPF has a mandatory 15-year lock-in period, extendable in blocks of 5 years.' },
      ],
      seo: {
        metaTitle: 'PPF Calculator Online - Public Provident Fund Returns & Schedule',
        metaDescription: 'Calculate PPF maturity value, total interest earned, and year-wise balance schedule online at 7.1% interest rate.',
      },
    },
    {
      name: 'SBI PPF Calculator',
      slug: 'sbi-ppf-calculator',
      subSlug: 'ppf',
      calculatorType: 'ppf',
      badgeLabel: 'SBI',
      isFeatured: false,
      displayOrder: 2,
      shortDescription: 'Calculate State Bank of India PPF maturity corpus, annual interest earned, and tax savings.',
      calculatorConfig: {
        amountLabel: 'Yearly investment',
        defaultAmount: 50000,
        minAmount: 500,
        maxAmount: 150000,
        stepAmount: 500,
        rateLabel: 'SBI PPF Interest Rate (p.a)',
        defaultRate: 7.1,
        minRate: 4,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (in years)',
        defaultTenure: 15,
        minTenure: 15,
        maxTenure: 50,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>SBI PPF Calculator</h2><p>State Bank of India follows the Government of India notified PPF interest rate (currently 7.1% p.a.), compounded annually. Use this calculator to plan deposits via YONO SBI or branch banking.</p>',
      faqs: [
        { question: 'Does SBI offer a different PPF interest rate?', answer: 'No. PPF interest rates are set quarterly by the Ministry of Finance and are identical across SBI and all authorized banks.' },
      ],
      seo: {
        metaTitle: 'SBI PPF Calculator - State Bank PPF Returns & Maturity Schedule',
        metaDescription: 'Calculate your SBI PPF account maturity value, interest earned, and yearly balance chart online.',
      },
    },
    {
      name: 'HDFC PPF Calculator',
      slug: 'hdfc-ppf-calculator',
      subSlug: 'ppf',
      calculatorType: 'ppf',
      badgeLabel: 'HDFC',
      isFeatured: false,
      displayOrder: 3,
      shortDescription: 'Compute HDFC Bank PPF investment maturity returns and 15-year compound growth.',
      calculatorConfig: {
        amountLabel: 'Yearly investment',
        defaultAmount: 50000,
        minAmount: 500,
        maxAmount: 150000,
        stepAmount: 500,
        rateLabel: 'HDFC PPF Interest Rate (p.a)',
        defaultRate: 7.1,
        minRate: 4,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (in years)',
        defaultTenure: 15,
        minTenure: 15,
        maxTenure: 50,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>HDFC PPF Calculator</h2><p>Plan your HDFC Bank Public Provident Fund contributions to maximize Section 80C tax deductions and tax-free maturity wealth.</p>',
      faqs: [
        { question: 'Can I transfer an existing PPF account to HDFC Bank?', answer: 'Yes, you can submit Form 5 (Account Transfer) to transfer your PPF account from Post Office or another bank to HDFC.' },
      ],
      seo: {
        metaTitle: 'HDFC PPF Calculator - Calculate HDFC PPF Maturity & Interest',
        metaDescription: 'Estimate your HDFC Bank PPF maturity corpus and yearly interest earnings instantly.',
      },
    },
    {
      name: 'EMI Calculator',
      slug: 'emi',
      subSlug: 'emi',
      calculatorType: 'emi',
      badgeLabel: 'Popular',
      isFeatured: true,
      displayOrder: 4,
      shortDescription: 'Calculate monthly EMI, total interest payable, and complete loan amortization schedule.',
      calculatorConfig: {
        amountLabel: 'Loan amount',
        defaultAmount: 500000,
        minAmount: 10000,
        maxAmount: 10000000,
        stepAmount: 10000,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 9.5,
        minRate: 1,
        maxRate: 30,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Loan tenure (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 30,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>EMI Calculator</h2><p>Equated Monthly Instalment (EMI) combines both principal repayment and interest over your loan tenure.</p><p><code>EMI = [P &times; R &times; (1+R)^N] / [(1+R)^N - 1]</code></p>',
      faqs: [
        { question: 'How is monthly loan EMI calculated?', answer: 'EMI depends on Loan Principal (P), Monthly Interest Rate (R = annual rate / 12 / 100), and Tenure in Months (N).' },
      ],
      seo: {
        metaTitle: 'EMI Calculator Online - Monthly Loan EMI & Amortization Schedule',
        metaDescription: 'Compute monthly loan EMI, total interest, and year-wise repayment schedule accurately.',
      },
    },
    {
      name: 'EPF Calculator',
      slug: 'epf',
      subSlug: 'epf',
      calculatorType: 'epf',
      badgeLabel: 'Retirement',
      isFeatured: true,
      displayOrder: 5,
      shortDescription: 'Estimate your Employees Provident Fund retirement corpus based on salary, age & annual hike.',
      calculatorConfig: {
        amountLabel: 'Monthly Salary (Basic + DA)',
        defaultAmount: 25000,
        minAmount: 5000,
        maxAmount: 500000,
        stepAmount: 1000,
        rateLabel: 'EPF Interest Rate (p.a)',
        defaultRate: 8.25,
        minRate: 5,
        maxRate: 12,
        stepRate: 0.05,
        isRateEditable: true,
        tenureLabel: 'Years to Retirement',
        defaultTenure: 30,
        minTenure: 1,
        maxTenure: 45,
        stepTenure: 1,
        tenureUnit: 'years',
        extraConfig: {
          defaultAge: 28,
          retirementAge: 58,
          employeeContribPct: 12,
          employerContribPct: 3.67,
          annualSalaryHikePct: 5,
        },
      },
      content:
        '<h2>EPF Calculator</h2><p>Calculate your accumulated Employees Provident Fund (EPF) retirement balance at the notified 8.25% interest rate with employer EPF share and yearly salary increment.</p>',
      faqs: [
        { question: 'How much do employee and employer contribute to EPF?', answer: 'Employees contribute 12% of Basic+DA; out of employer’s 12%, 3.67% goes to EPF and 8.33% goes toward EPS (Pension).' },
      ],
      seo: {
        metaTitle: 'EPF Calculator Online - PF Balance & Retirement Corpus Calculator',
        metaDescription: 'Estimate your PF balance at retirement with salary increments and current 8.25% EPF interest.',
      },
    },
    {
      name: 'Home Loan EMI Calculator',
      slug: 'home-loan',
      subSlug: 'home-loan',
      calculatorType: 'home_loan',
      badgeLabel: 'Housing',
      isFeatured: true,
      displayOrder: 6,
      shortDescription: 'Calculate housing loan monthly EMI, total interest outgo, and yearly amortization table.',
      calculatorConfig: {
        amountLabel: 'Home loan amount',
        defaultAmount: 2500000,
        minAmount: 100000,
        maxAmount: 50000000,
        stepAmount: 50000,
        rateLabel: 'Interest rate (p.a)',
        defaultRate: 8.5,
        minRate: 5,
        maxRate: 18,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Loan tenure (Years)',
        defaultTenure: 20,
        minTenure: 1,
        maxTenure: 30,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>Home Loan EMI Calculator</h2><p>Plan your housing loan repayment comfortably before applying. Adjust loan amount, interest rate, and tenure up to 30 years.</p>',
      faqs: [
        { question: 'Can longer tenure reduce my Home Loan EMI?', answer: 'Yes, increasing tenure lowers monthly EMI but increases total interest payable over the loan duration.' },
      ],
      seo: {
        metaTitle: 'Home Loan EMI Calculator - Housing Loan Monthly Repayment Schedule',
        metaDescription: 'Calculate your home loan EMI, total interest payable, and principal breakup online.',
      },
    },
    {
      name: 'Car Loan EMI Calculator',
      slug: 'car-loan',
      subSlug: 'car-loan',
      calculatorType: 'car_loan',
      badgeLabel: 'Auto',
      isFeatured: false,
      displayOrder: 7,
      shortDescription: 'Compute your new or used car loan monthly EMI, total interest, and payment breakdown.',
      calculatorConfig: {
        amountLabel: 'Car loan amount',
        defaultAmount: 800000,
        minAmount: 50000,
        maxAmount: 10000000,
        stepAmount: 25000,
        rateLabel: 'Interest rate (p.a)',
        defaultRate: 9.0,
        minRate: 5,
        maxRate: 20,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Loan tenure (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 10,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>Car Loan EMI Calculator</h2><p>Compare auto loan EMIs across 1 to 7 years before purchasing your vehicle.</p>',
      faqs: [
        { question: 'What is the typical car loan tenure in India?', answer: 'Most banks and NBFCs finance car loans for tenures between 1 and 7 years.' },
      ],
      seo: {
        metaTitle: 'Car Loan EMI Calculator - Monthly Auto Loan EMI & Interest',
        metaDescription: 'Check monthly EMI and interest outgo for your new or used car loan.',
      },
    },
    {
      name: 'Education Loan EMI Calculator',
      slug: 'education-loan',
      subSlug: 'education-loan',
      calculatorType: 'education_loan',
      badgeLabel: 'Students',
      isFeatured: true,
      displayOrder: 8,
      shortDescription: 'Calculate student education loan monthly EMI for domestic and overseas higher studies.',
      calculatorConfig: {
        amountLabel: 'Education loan amount',
        defaultAmount: 1000000,
        minAmount: 50000,
        maxAmount: 15000000,
        stepAmount: 25000,
        rateLabel: 'Interest rate (p.a)',
        defaultRate: 9.5,
        minRate: 4,
        maxRate: 18,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Repayment tenure (Years)',
        defaultTenure: 7,
        minTenure: 1,
        maxTenure: 15,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>Education Loan EMI Calculator</h2><p>Estimate monthly repayments for domestic or abroad higher education loans under Section 80E eligible bank schemes.</p>',
      faqs: [
        { question: 'Is education loan interest eligible for tax deduction?', answer: 'Yes, interest paid on a higher education loan is deductible under Section 80E for up to 8 assessment years.' },
      ],
      seo: {
        metaTitle: 'Education Loan EMI Calculator - Student Loan Repayment Calculator',
        metaDescription: 'Calculate student education loan monthly EMI, total interest, and repayment timeline.',
      },
    },
    {
      name: 'RD Calculator',
      slug: 'rd',
      subSlug: 'rd',
      calculatorType: 'rd',
      badgeLabel: 'Savings',
      isFeatured: true,
      displayOrder: 9,
      shortDescription: 'Calculate Recurring Deposit maturity amount with quarterly compounding.',
      calculatorConfig: {
        amountLabel: 'Monthly investment',
        defaultAmount: 5000,
        minAmount: 500,
        maxAmount: 200000,
        stepAmount: 500,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 6.8,
        minRate: 3,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 10,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content:
        '<h2>Recurring Deposit (RD) Calculator</h2><p>Indian banks compound Recurring Deposit interest quarterly. Check your invested principal, total interest returns, and maturity value in seconds.</p>',
      faqs: [
        { question: 'How often is RD interest compounded?', answer: 'Bank Recurring Deposits are compounded quarterly in India.' },
      ],
      seo: {
        metaTitle: 'RD Calculator Online - Recurring Deposit Maturity & Returns',
        metaDescription: 'Calculate RD maturity value and total interest with quarterly bank compounding.',
      },
    },
    {
      name: 'ICICI PPF Calculator',
      slug: 'icici-ppf-calculator',
      subSlug: 'ppf',
      calculatorType: 'ppf',
      badgeLabel: 'ICICI Bank',
      isFeatured: false,
      displayOrder: 10,
      shortDescription: 'Calculate ICICI Bank Public Provident Fund maturity amount and annual interest earned.',
      calculatorConfig: {
        amountLabel: 'Yearly investment',
        defaultAmount: 60000,
        minAmount: 500,
        maxAmount: 150000,
        stepAmount: 500,
        rateLabel: 'ICICI PPF Interest Rate (p.a)',
        defaultRate: 7.1,
        minRate: 4,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (in years)',
        defaultTenure: 15,
        minTenure: 15,
        maxTenure: 50,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>ICICI Bank PPF Calculator</h2><p>Plan your long-term tax-free savings with ICICI Bank Public Provident Fund using the current government-declared interest rate.</p>',
      faqs: [
        { question: 'Can I open a PPF account online with ICICI Bank?', answer: 'Yes, existing ICICI Bank savings account holders can open and fund a PPF account online via iMobile or Internet Banking.' },
      ],
      seo: {
        metaTitle: 'ICICI PPF Calculator - Calculate ICICI Public Provident Fund Returns',
        metaDescription: 'Calculate ICICI Bank PPF maturity amount, annual interest, and 15-year schedule.',
      },
    },
    {
      name: 'SBI Home Loan EMI Calculator',
      slug: 'sbi-home-loan-emi-calculator',
      subSlug: 'home-loan',
      calculatorType: 'home_loan',
      badgeLabel: 'SBI Bank',
      isFeatured: false,
      displayOrder: 11,
      shortDescription: 'Calculate State Bank of India Home Loan monthly EMI, total interest, and yearly schedule.',
      calculatorConfig: {
        amountLabel: 'SBI Home loan amount',
        defaultAmount: 3000000,
        minAmount: 100000,
        maxAmount: 50000000,
        stepAmount: 50000,
        rateLabel: 'SBI Interest rate (p.a)',
        defaultRate: 8.5,
        minRate: 5,
        maxRate: 18,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Loan tenure (Years)',
        defaultTenure: 20,
        minTenure: 1,
        maxTenure: 30,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>SBI Home Loan EMI Calculator</h2><p>Estimate your monthly State Bank of India housing loan EMI and year-wise principal vs interest split before applying.</p>',
      faqs: [
        { question: 'What is the maximum tenure for SBI Home Loan?', answer: 'SBI offers home loan tenures of up to 30 years subject to age and eligibility criteria.' },
      ],
      seo: {
        metaTitle: 'SBI Home Loan EMI Calculator - Calculate Monthly Housing EMI',
        metaDescription: 'Free SBI Home Loan EMI Calculator with interest breakdown and yearly amortization schedule.',
      },
    },
    {
      name: 'HDFC Home Loan EMI Calculator',
      slug: 'hdfc-home-loan-emi-calculator',
      subSlug: 'home-loan',
      calculatorType: 'home_loan',
      badgeLabel: 'HDFC Bank',
      isFeatured: false,
      displayOrder: 12,
      shortDescription: 'Calculate HDFC Bank Home Loan EMI, interest payable, and total loan cost.',
      calculatorConfig: {
        amountLabel: 'HDFC Home loan amount',
        defaultAmount: 3500000,
        minAmount: 100000,
        maxAmount: 50000000,
        stepAmount: 50000,
        rateLabel: 'HDFC Interest rate (p.a)',
        defaultRate: 8.75,
        minRate: 5,
        maxRate: 18,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Loan tenure (Years)',
        defaultTenure: 20,
        minTenure: 1,
        maxTenure: 30,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>HDFC Home Loan EMI Calculator</h2><p>Plan your HDFC housing loan budget accurately by adjusting loan amount, interest rate, and repayment duration.</p>',
      faqs: [
        { question: 'Does HDFC charge prepayment penalty on floating home loans?', answer: 'No, floating rate home loans for individual borrowers carry zero prepayment penalty.' },
      ],
      seo: {
        metaTitle: 'HDFC Home Loan EMI Calculator - Housing Loan Interest & EMI',
        metaDescription: 'Calculate HDFC Bank home loan EMI, total interest, and repayment schedule online.',
      },
    },
    {
      name: 'Post Office RD Calculator',
      slug: 'post-office-rd-calculator',
      subSlug: 'rd',
      calculatorType: 'rd',
      badgeLabel: 'Post Office',
      isFeatured: false,
      displayOrder: 13,
      shortDescription: 'Calculate India Post Office 5-Year Recurring Deposit maturity amount and interest earned.',
      calculatorConfig: {
        amountLabel: 'Monthly deposit',
        defaultAmount: 3000,
        minAmount: 100,
        maxAmount: 200000,
        stepAmount: 100,
        rateLabel: 'Post Office RD Rate (p.a)',
        defaultRate: 6.7,
        minRate: 3,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 10,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Post Office RD Calculator</h2><p>India Post 5-Year Recurring Deposit accounts earn government-backed quarterly compounded interest.</p>',
      faqs: [
        { question: 'What is the minimum monthly deposit in Post Office RD?', answer: 'You can start a Post Office RD with as little as ₹100 per month.' },
      ],
      seo: {
        metaTitle: 'Post Office RD Calculator - India Post Recurring Deposit Returns',
        metaDescription: 'Calculate Post Office 5-Year RD maturity value and total interest with quarterly compounding.',
      },
    },
    {
      name: 'FD Calculator',
      slug: 'fd',
      subSlug: 'fd',
      calculatorType: 'fd',
      badgeLabel: 'Savings',
      isFeatured: true,
      displayOrder: 14,
      shortDescription: 'Calculate Fixed Deposit maturity value and interest returns compounded quarterly.',
      calculatorConfig: {
        amountLabel: 'Total investment',
        defaultAmount: 100000,
        minAmount: 5000,
        maxAmount: 10000000,
        stepAmount: 5000,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 7.0,
        minRate: 3,
        maxRate: 12,
        stepRate: 0.1,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 15,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Fixed Deposit (FD) Calculator</h2><p>Check how much your lump-sum bank Fixed Deposit will grow over 1 to 15 years with quarterly compounding.</p>',
      faqs: [
        { question: 'Are senior citizens offered higher FD rates?', answer: 'Yes, most Indian banks offer 0.25% to 0.50% additional interest rate to senior citizens.' },
      ],
      seo: {
        metaTitle: 'FD Calculator Online - Fixed Deposit Maturity & Interest Calculator',
        metaDescription: 'Calculate Fixed Deposit maturity amount and quarterly compounded interest returns.',
      },
    },
    {
      name: 'SIP Calculator',
      slug: 'sip',
      subSlug: 'sip',
      calculatorType: 'sip',
      badgeLabel: 'Mutual Fund',
      isFeatured: true,
      displayOrder: 15,
      shortDescription: 'Estimate your Systematic Investment Plan (SIP) wealth gain and maturity corpus.',
      calculatorConfig: {
        amountLabel: 'Monthly investment',
        defaultAmount: 10000,
        minAmount: 500,
        maxAmount: 500000,
        stepAmount: 500,
        rateLabel: 'Expected return rate (p.a)',
        defaultRate: 12,
        minRate: 1,
        maxRate: 30,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 10,
        minTenure: 1,
        maxTenure: 40,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>SIP Calculator - Systematic Investment Plan</h2><p>Calculate the future value of monthly mutual fund SIP investments with power of compounding.</p>',
      faqs: [
        { question: 'How does SIP compounding work?', answer: 'Each monthly installment compounds monthly for the remaining investment horizon, smoothing market volatility via rupee-cost averaging.' },
      ],
      seo: {
        metaTitle: 'SIP Calculator Online - Mutual Fund Return & Wealth Calculator',
        metaDescription: 'Calculate mutual fund SIP returns, invested amount, and total maturity corpus.',
      },
    },
    {
      name: 'Lumpsum Calculator',
      slug: 'lumpsum-calculator',
      subSlug: 'sip',
      calculatorType: 'lumpsum',
      badgeLabel: 'Mutual Fund',
      isFeatured: false,
      displayOrder: 16,
      shortDescription: 'Calculate future value of a one-time mutual fund or wealth lumpsum investment.',
      calculatorConfig: {
        amountLabel: 'Total investment',
        defaultAmount: 100000,
        minAmount: 5000,
        maxAmount: 10000000,
        stepAmount: 5000,
        rateLabel: 'Expected return rate (p.a)',
        defaultRate: 12,
        minRate: 1,
        maxRate: 30,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 10,
        minTenure: 1,
        maxTenure: 40,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Lumpsum Investment Calculator</h2><p>Estimate returns on a one-time investment compounded annually over your selected holding period.</p>',
      faqs: [
        { question: 'When is lumpsum better than SIP?', answer: 'Lumpsum is suited when you have surplus capital available upfront for a long investment horizon.' },
      ],
      seo: {
        metaTitle: 'Lumpsum Calculator Online - One-Time Investment Return Calculator',
        metaDescription: 'Calculate compounded returns on a one-time lumpsum investment online.',
      },
    },
    {
      name: 'NPS Calculator',
      slug: 'nps-calculator',
      subSlug: 'sip',
      calculatorType: 'nps',
      badgeLabel: 'Retirement',
      isFeatured: false,
      displayOrder: 17,
      shortDescription: 'Calculate National Pension System retirement corpus from monthly NPS contributions.',
      calculatorConfig: {
        amountLabel: 'Monthly contribution',
        defaultAmount: 5000,
        minAmount: 500,
        maxAmount: 200000,
        stepAmount: 500,
        rateLabel: 'Expected return rate (p.a)',
        defaultRate: 10,
        minRate: 4,
        maxRate: 18,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Contribution years',
        defaultTenure: 25,
        minTenure: 1,
        maxTenure: 40,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>NPS Calculator - National Pension System</h2><p>Plan your retirement corpus and tax savings under Section 80CCD with the NPS Calculator.</p>',
      faqs: [
        { question: 'What is the additional tax deduction under Section 80CCD(1B)?', answer: 'Subscribers can claim up to ₹50,000 additional deduction under Section 80CCD(1B) over and above ₹1.5 Lakh under 80C.' },
      ],
      seo: {
        metaTitle: 'NPS Calculator Online - National Pension System Corpus Calculator',
        metaDescription: 'Calculate your National Pension System (NPS) retirement corpus and wealth gain.',
      },
    },
    {
      name: 'Simple Interest Calculator',
      slug: 'simple-interest-calculator',
      subSlug: 'general',
      calculatorType: 'simple_interest',
      badgeLabel: 'Finance',
      isFeatured: false,
      displayOrder: 18,
      shortDescription: 'Calculate Simple Interest and total amount quickly using principal, rate, and years.',
      calculatorConfig: {
        amountLabel: 'Principal amount',
        defaultAmount: 100000,
        minAmount: 1000,
        maxAmount: 10000000,
        stepAmount: 1000,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 8,
        minRate: 1,
        maxRate: 30,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 30,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Simple Interest Calculator</h2><p>Compute simple interest using <code>SI = (P &times; R &times; T) / 100</code> accurately.</p>',
      faqs: [
        { question: 'What is the formula for Simple Interest?', answer: 'SI = (Principal × Rate × Time) / 100.' },
      ],
      seo: {
        metaTitle: 'Simple Interest Calculator Online - SI Formula & Total Amount',
        metaDescription: 'Calculate simple interest and total payable or receivable amount online.',
      },
    },
    {
      name: 'Compound Interest Calculator',
      slug: 'compound-interest-calculator',
      subSlug: 'general',
      calculatorType: 'compound_interest',
      badgeLabel: 'Finance',
      isFeatured: false,
      displayOrder: 19,
      shortDescription: 'Calculate Compound Interest growth and maturity amount over multiple years.',
      calculatorConfig: {
        amountLabel: 'Principal amount',
        defaultAmount: 100000,
        minAmount: 1000,
        maxAmount: 10000000,
        stepAmount: 1000,
        rateLabel: 'Rate of interest (p.a)',
        defaultRate: 10,
        minRate: 1,
        maxRate: 30,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Time period (Years)',
        defaultTenure: 5,
        minTenure: 1,
        maxTenure: 40,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Compound Interest Calculator</h2><p>See how annual compounding accelerates your savings over time.</p>',
      faqs: [
        { question: 'How is compound interest different from simple interest?', answer: 'Compound interest earns interest on both the original principal and accumulated prior interest.' },
      ],
      seo: {
        metaTitle: 'Compound Interest Calculator Online - CI & Maturity Value',
        metaDescription: 'Calculate compound interest and total future value easily.',
      },
    },
    {
      name: 'GST Calculator',
      slug: 'gst-calculator',
      subSlug: 'tax-gst',
      calculatorType: 'gst',
      badgeLabel: 'Taxation',
      isFeatured: false,
      displayOrder: 20,
      shortDescription: 'Calculate GST-inclusive and GST-exclusive invoice amounts for 5%, 12%, 18%, and 28% slabs.',
      calculatorConfig: {
        amountLabel: 'Amount',
        defaultAmount: 10000,
        minAmount: 100,
        maxAmount: 10000000,
        stepAmount: 100,
        rateLabel: 'GST Slab (%)',
        defaultRate: 18,
        minRate: 0,
        maxRate: 28,
        stepRate: 1,
        isRateEditable: true,
        tenureLabel: 'Years',
        defaultTenure: 1,
        minTenure: 1,
        maxTenure: 1,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Online GST Calculator</h2><p>Switch effortlessly between Exclusive (Add GST) and Inclusive (Remove GST) modes for Indian GST slabs.</p>',
      faqs: [
        { question: 'What are the standard GST slabs in India?', answer: 'Standard GST rates in India are 5%, 12%, 18%, and 28%.' },
      ],
      seo: {
        metaTitle: 'GST Calculator Online - Inclusive & Exclusive GST Amount',
        metaDescription: 'Calculate net price, GST tax amount, and post-GST total for 5%, 12%, 18%, and 28% slabs.',
      },
    },
    {
      name: 'Percentage Calculator',
      slug: 'percentage-calculator',
      subSlug: 'general',
      calculatorType: 'percentage',
      badgeLabel: 'Student Tool',
      isFeatured: false,
      displayOrder: 21,
      shortDescription: 'Quickly find percentage of any marks, score, or number for exams and finance.',
      calculatorConfig: {
        amountLabel: 'Total / Base Value',
        defaultAmount: 500,
        minAmount: 1,
        maxAmount: 1000000,
        stepAmount: 10,
        rateLabel: 'Percentage (%)',
        defaultRate: 75,
        minRate: 0,
        maxRate: 100,
        stepRate: 0.5,
        isRateEditable: true,
        tenureLabel: 'Unit',
        defaultTenure: 1,
        minTenure: 1,
        maxTenure: 1,
        stepTenure: 1,
        tenureUnit: 'years',
      },
      content: '<h2>Online Percentage Calculator</h2><p>Useful for exam marks calculation, cutoffs, discounts, and quick math checks.</p>',
      faqs: [
        { question: 'How do I calculate percentage of marks?', answer: 'Enter total marks as Base Value and percentage or compute (Obtained / Total) × 100.' },
      ],
      seo: {
        metaTitle: 'Percentage Calculator Online - Quick Student & Exam Tool',
        metaDescription: 'Calculate percentages instantly for exam scores, discounts, and finance.',
      },
    },
    {
      name: 'Age Calculator',
      slug: 'age-calculator',
      subSlug: 'general',
      calculatorType: 'age',
      badgeLabel: 'Exam Eligibility',
      isFeatured: true,
      displayOrder: 22,
      shortDescription: 'Calculate your exact age in Years, Months, and Days as on any government exam cut-off date.',
      calculatorConfig: {
        amountLabel: 'Birth Year',
        defaultAmount: 2000,
        minAmount: 1950,
        maxAmount: 2026,
        stepAmount: 1,
        rateLabel: 'Target Year',
        defaultRate: 2026,
        minRate: 2020,
        maxRate: 2050,
        stepRate: 1,
        isRateEditable: true,
        tenureLabel: 'Month',
        defaultTenure: 1,
        minTenure: 1,
        maxTenure: 12,
        stepTenure: 1,
        tenureUnit: 'months',
      },
      content: '<h2>Exam Age Calculator (Years, Months & Days)</h2><p>Check your exact age on UPSC, SSC, Banking, Railway, or State PSC notification cut-off dates.</p>',
      faqs: [
        { question: 'Why is exact age in days important for govt exams?', answer: 'Government notifications specify an exact cut-off date (like 1st January or 1st August) to verify minimum and maximum age limits.' },
      ],
      seo: {
        metaTitle: 'Age Calculator Online - Exact Age for Govt Exam Eligibility',
        metaDescription: 'Calculate exact age in years, months, and days on any exam cut-off date.',
      },
    },
  ];

  let createdCount = 0;
  for (const tDef of starterTools) {
    const subCat = subMap.get(tDef.subSlug) || null;
    const exists = await Tool.findOne({
      category: calcCat._id,
      slug: tDef.slug,
    }).lean();
    if (!exists) {
      await Tool.create({
        name: tDef.name,
        slug: tDef.slug,
        category: calcCat._id,
        subCategory: subCat ? subCat._id : null,
        calculatorType: tDef.calculatorType,
        badgeLabel: tDef.badgeLabel,
        isFeatured: tDef.isFeatured,
        displayOrder: tDef.displayOrder,
        shortDescription: tDef.shortDescription,
        calculatorConfig: sanitizeCalculatorConfig(tDef.calculatorConfig),
        content: tDef.content,
        faqs: tDef.faqs,
        seo: { ...tDef.seo, allowIndexing: true },
        isActive: true,
        status: 'published',
        createdBy: req.user?._id || null,
        updatedBy: req.user?._id || null,
      });
      createdCount += 1;
    }
  }

  res.status(200).json(
    new ApiResponse(
      200,
      { createdCount },
      createdCount > 0
        ? `Seeded ${createdCount} starter calculator(s) under Calculator`
        : 'All starter calculators already exist'
    )
  );
});

