import mongoose from 'mongoose';
import { InstituteCategory, Course } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateUniqueSlug } from '../utils/slug.js';

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Get paginated list of institute categories with search and course counts
 */
export const getInstituteCategories = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();
  const status = req.query.status;

  const query = {};
  if (status && status !== 'all') {
    query.status = status;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  let [categories, total] = await Promise.all([
    InstituteCategory.find(query)
      .populate('courses', '_id name slug duration fees')
      .sort({ order: 1, name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    InstituteCategory.countDocuments(query),
  ]);

  // If no documents in institutecategories, check legacy coursecategories
  if (total === 0 && mongoose.connection.readyState === 1) {
    try {
      const legacyCol = mongoose.connection.db.collection('coursecategories');
      const legacyTotal = await legacyCol.countDocuments(query);
      if (legacyTotal > 0) {
        const legacyDocs = await legacyCol
          .find(query)
          .sort({ order: 1, name: 1, _id: 1 })
          .skip(skip)
          .limit(limit)
          .toArray();

        categories = legacyDocs;
        total = legacyTotal;
      }
    } catch (err) {
      console.warn('Legacy coursecategories count fallback skipped:', err.message);
    }
  }

  // Compute coursesCount for each category
  const formatted = categories.map((cat) => ({
    ...cat,
    coursesCount: Array.isArray(cat.courses) ? cat.courses.length : 0,
  }));

  res.status(200).json({
    success: true,
    count: formatted.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    data: formatted,
  });
});

/**
 * Get all active institute categories (lean list with courses for dropdowns and step forms)
 */
export const getAllInstituteCategories = asyncHandler(async (req, res) => {
  const currentUserId = req.user?._id;
  const isAdmin = req.user && ['admin', 'superadmin'].includes(String(req.user.role || '').toLowerCase());
  const courseMatchCondition = isAdmin
    ? { disabled: { $ne: true } }
    : {
        disabled: { $ne: true },
        $or: [
          { is_custom: { $ne: true }, created_by: null },
          ...(currentUserId
            ? [
                { created_by: new mongoose.Types.ObjectId(currentUserId) },
                { author: new mongoose.Types.ObjectId(currentUserId) },
              ]
            : []),
        ],
      };

  let categories = await InstituteCategory.find({ status: { $ne: 'inactive' } })
    .populate({
      path: 'courses',
      match: courseMatchCondition,
      select: '_id name slug duration fees is_custom created_by author institute_id',
    })
    .sort({ order: 1, name: 1 })
    .lean();

  // If no categories in institutecategories collection, check legacy coursecategories collection
  if ((!categories || categories.length === 0) && mongoose.connection.readyState === 1) {
    try {
      const legacyCol = mongoose.connection.db.collection('coursecategories');
      const legacyDocs = await legacyCol
        .find({ status: { $ne: 'inactive' } })
        .sort({ order: 1, name: 1 })
        .toArray();
      if (Array.isArray(legacyDocs) && legacyDocs.length > 0) {
        // Populate courses if they are ObjectIds
        const courseIds = [];
        legacyDocs.forEach((d) => {
          if (Array.isArray(d.courses)) {
            d.courses.forEach((cid) => {
              if (isValidObjectId(cid)) courseIds.push(new mongoose.Types.ObjectId(cid));
            });
          }
        });

        const foundCourses =
          courseIds.length > 0
            ? await Course.find({ _id: { $in: courseIds } })
                .select('_id name slug duration fees')
                .lean()
            : [];
        const courseMap = new Map(foundCourses.map((c) => [String(c._id), c]));

        categories = legacyDocs.map((doc) => {
          const docCourses = Array.isArray(doc.courses)
            ? doc.courses.map((cid) => courseMap.get(String(cid)) || cid).filter(Boolean)
            : [];
          return {
            ...doc,
            courses: docCourses,
          };
        });
      }
    } catch (err) {
      console.warn('Legacy coursecategories fallback check skipped:', err.message);
    }
  }

  const formatted = (categories || []).map((cat) => ({
    _id: cat._id,
    name: cat.name,
    slug: cat.slug,
    color: cat.color || 'blue',
    order: cat.order || 0,
    description: cat.description || '',
    icon: cat.icon || cat.svg_icon || '',
    svg_icon: cat.svg_icon || cat.icon || '',
    courses: (cat.courses || []).filter(Boolean),
    coursesCount: (cat.courses || []).filter(Boolean).length,
  }));

  res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted,
  });
});

/**
 * Get single institute category by ID
 */
export const getInstituteCategoryById = asyncHandler(async (req, res) => {
  const category = await InstituteCategory.findById(req.params.id)
    .populate('courses', '_id name slug duration fees info')
    .lean();

  if (!category) {
    return res.status(404).json({ success: false, message: 'Institute category not found' });
  }

  res.status(200).json({
    success: true,
    data: {
      ...category,
      coursesCount: Array.isArray(category.courses) ? category.courses.length : 0,
    },
  });
});

/**
 * Create a new institute category
 */
export const createInstituteCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, courses, status, order, color, icon, svg_icon } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Category name is required',
      errors: { name: 'Category name is required' },
    });
  }

  const slugValidation = await validateUniqueSlug(InstituteCategory, {
    slug,
    fallbackText: name,
    modelLabel: 'institute category',
    isRequired: true,
  });

  if (!slugValidation.isValid) {
    return res.status(400).json({
      success: false,
      message: slugValidation.error,
      errors: { slug: slugValidation.error },
    });
  }

  const validCourseIds = Array.isArray(courses)
    ? courses.filter(isValidObjectId).map((id) => new mongoose.Types.ObjectId(id))
    : [];

  const count = await InstituteCategory.countDocuments();
  const category = await InstituteCategory.create({
    sql_id: count + 1,
    name: name.trim(),
    slug: slugValidation.slug,
    description: description ? String(description).trim() : '',
    courses: validCourseIds,
    status: status === 'inactive' ? 'inactive' : 'active',
    order: Number.isFinite(Number(order)) ? Number(order) : 0,
    color: color ? String(color).trim() : 'blue',
    icon: icon ? String(icon).trim() : '',
    svg_icon: svg_icon ? String(svg_icon).trim() : (icon ? String(icon).trim() : ''),
  });

  // Two-way sync: update selected courses to point to this institute category
  if (validCourseIds.length > 0) {
    await Course.updateMany(
      { _id: { $in: validCourseIds } },
      { $set: { category: category._id, institute_category: category._id } }
    );
  }

  const populated = await InstituteCategory.findById(category._id)
    .populate('courses', '_id name slug duration fees')
    .lean();

  res.status(201).json({
    success: true,
    data: {
      ...populated,
      coursesCount: Array.isArray(populated.courses) ? populated.courses.length : 0,
    },
    message: 'Institute category created successfully',
  });
});

/**
 * Update an existing institute category
 */
export const updateInstituteCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, courses, status, order, color, icon, svg_icon } = req.body;
  const category = await InstituteCategory.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ success: false, message: 'Institute category not found' });
  }

  if (name !== undefined) {
    if (!String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name cannot be empty',
        errors: { name: 'Category name cannot be empty' },
      });
    }
    category.name = name.trim();
  }

  if (slug !== undefined && String(slug).trim()) {
    const slugValidation = await validateUniqueSlug(InstituteCategory, {
      slug,
      currentId: category._id,
      modelLabel: 'institute category',
      isRequired: true,
    });

    if (!slugValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: slugValidation.error,
        errors: { slug: slugValidation.error },
      });
    }

    category.slug = slugValidation.slug;
  }

  if (description !== undefined) {
    category.description = String(description).trim();
  }

  if (status !== undefined) {
    category.status = status === 'inactive' ? 'inactive' : 'active';
  }

  if (order !== undefined) {
    category.order = Number(order) || 0;
  }

  if (color !== undefined) {
    category.color = String(color).trim();
  }

  if (icon !== undefined) {
    category.icon = String(icon).trim();
  }

  if (svg_icon !== undefined) {
    category.svg_icon = String(svg_icon).trim();
  }

  // Handle course references sync
  if (courses !== undefined && Array.isArray(courses)) {
    const nextCourseIds = courses.filter(isValidObjectId).map((id) => String(id));
    const prevCourseIds = (category.courses || []).map((id) => String(id));

    // Courses removed from this category
    const removedCourseIds = prevCourseIds.filter((id) => !nextCourseIds.includes(id));
    if (removedCourseIds.length > 0) {
      await Course.updateMany(
        { _id: { $in: removedCourseIds }, category: category._id },
        { $set: { category: null, institute_category: null } }
      );
    }

    // Courses newly added to this category
    const addedCourseIds = nextCourseIds.filter((id) => !prevCourseIds.includes(id));
    if (addedCourseIds.length > 0) {
      await Course.updateMany(
        { _id: { $in: addedCourseIds } },
        { $set: { category: category._id, institute_category: category._id } }
      );
    }

    category.courses = nextCourseIds.map((id) => new mongoose.Types.ObjectId(id));
  }

  await category.save();

  const populated = await InstituteCategory.findById(category._id)
    .populate('courses', '_id name slug duration fees')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      ...populated,
      coursesCount: Array.isArray(populated.courses) ? populated.courses.length : 0,
    },
    message: 'Institute category updated successfully',
  });
});

/**
 * Delete an institute category
 */
export const deleteInstituteCategory = asyncHandler(async (req, res) => {
  const category = await InstituteCategory.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Institute category not found' });
  }

  // Unlink category from any courses and institutes
  await Course.updateMany(
    { $or: [{ category: category._id }, { institute_category: category._id }] },
    { $set: { category: null, institute_category: null } }
  );

  res.status(200).json({ success: true, message: 'Institute category deleted successfully' });
});

/**
 * Bulk actions on institute categories
 */
export const bulkActionInstituteCategories = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: 'No items selected' });
  }

  if (action === 'delete') {
    await Course.updateMany(
      { $or: [{ category: { $in: ids } }, { institute_category: { $in: ids } }] },
      { $set: { category: null, institute_category: null } }
    );
    await InstituteCategory.deleteMany({ _id: { $in: ids } });
    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${ids.length} institute categories`,
    });
  }

  res.status(400).json({ success: false, message: 'Invalid action' });
});

// Backward-compatibility aliases
export const getCourseCategories = getInstituteCategories;
export const getAllCourseCategories = getAllInstituteCategories;
export const getCourseCategoryById = getInstituteCategoryById;
export const createCourseCategory = createInstituteCategory;
export const updateCourseCategory = updateInstituteCategory;
export const deleteCourseCategory = deleteInstituteCategory;
export const bulkActionCourseCategories = bulkActionInstituteCategories;

