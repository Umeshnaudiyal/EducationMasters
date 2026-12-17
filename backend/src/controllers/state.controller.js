import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import { State, District, Country, Question, Topic } from '../models/index.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import { cleanHtmlContent, stripHtmlToPlainText } from '../utils/cleanHtml.js';
import mongoose from 'mongoose';
import { resolveStateDocument, buildStateEntityFilter } from '../utils/stateFilter.js';

const STATE_TAB_KEYS = [
  'overview',
  'jobs',
  'admit_cards',
  'results',
  'mcq',
  'articles',
  'news',
  'syllabus',
  'exam_calendar',
  'institute',
];

const sanitizeSeoBlock = (raw = {}, existing = {}) => ({
  allow_indexing: raw?.allow_indexing ?? existing?.allow_indexing ?? true,
  custom_h1:
    raw?.custom_h1 !== undefined
      ? stripHtmlToPlainText(raw.custom_h1)
      : existing?.custom_h1 || '',
  meta_title:
    raw?.meta_title !== undefined
      ? stripHtmlToPlainText(raw.meta_title)
      : existing?.meta_title || '',
  meta_keywords:
    raw?.meta_keywords !== undefined
      ? stripHtmlToPlainText(raw.meta_keywords)
      : existing?.meta_keywords || '',
  meta_description:
    raw?.meta_description !== undefined
      ? stripHtmlToPlainText(raw.meta_description)
      : existing?.meta_description || '',
});

const sanitizeTabContent = (raw = {}, existing = {}) => ({
  title: raw?.title !== undefined ? stripHtmlToPlainText(raw.title) : existing?.title || '',
  subtitle:
    raw?.subtitle !== undefined ? stripHtmlToPlainText(raw.subtitle) : existing?.subtitle || '',
  featured_image:
    raw?.featured_image !== undefined
      ? String(raw.featured_image || '').trim()
      : existing?.featured_image || '',
  top_description:
    raw?.top_description !== undefined
      ? cleanHtmlContent(raw.top_description)
      : existing?.top_description || '',
  bottom_description:
    raw?.bottom_description !== undefined
      ? cleanHtmlContent(raw.bottom_description)
      : existing?.bottom_description || '',
  title_hi:
    raw?.title_hi !== undefined ? stripHtmlToPlainText(raw.title_hi) : existing?.title_hi || '',
  top_description_hi:
    raw?.top_description_hi !== undefined
      ? cleanHtmlContent(raw.top_description_hi)
      : existing?.top_description_hi || '',
  bottom_description_hi:
    raw?.bottom_description_hi !== undefined
      ? cleanHtmlContent(raw.bottom_description_hi)
      : existing?.bottom_description_hi || '',
  seo: sanitizeSeoBlock(raw?.seo, existing?.seo),
  seo_hi: sanitizeSeoBlock(raw?.seo_hi, existing?.seo_hi),
});

const buildMergedTabContents = (incomingTabs = {}, existingTabs = {}, legacySync = {}) => {
  const result = {};
  for (const key of STATE_TAB_KEYS) {
    const prevTab = existingTabs?.[key]?.toObject?.() || existingTabs?.[key] || {};
    const nextRaw = { ...(incomingTabs?.[key] || {}) };
    if (key === 'jobs') {
      if (nextRaw.title === undefined && legacySync.jobs_title !== undefined) nextRaw.title = legacySync.jobs_title;
      if (nextRaw.subtitle === undefined && legacySync.jobs_subtitle !== undefined) nextRaw.subtitle = legacySync.jobs_subtitle;
      if (nextRaw.bottom_description === undefined && legacySync.job_description !== undefined) {
        nextRaw.bottom_description = legacySync.job_description;
      }
      if (nextRaw.seo === undefined && legacySync.jobs_seo !== undefined) nextRaw.seo = legacySync.jobs_seo;
    } else if (key === 'mcq') {
      if (nextRaw.title === undefined && (legacySync.mcq_title !== undefined || legacySync.seo?.custom_h1 !== undefined)) {
        nextRaw.title = legacySync.mcq_title ?? legacySync.seo?.custom_h1;
      }
      if (nextRaw.title_hi === undefined && (legacySync.mcq_title_hi !== undefined || legacySync.seo_hi?.custom_h1 !== undefined)) {
        nextRaw.title_hi = legacySync.mcq_title_hi ?? legacySync.seo_hi?.custom_h1;
      }
      if (nextRaw.top_description === undefined && legacySync.description !== undefined) {
        nextRaw.top_description = legacySync.description;
      }
      if (nextRaw.top_description_hi === undefined && legacySync.description_hi !== undefined) {
        nextRaw.top_description_hi = legacySync.description_hi;
      }
      if (nextRaw.seo === undefined && legacySync.seo !== undefined) nextRaw.seo = legacySync.seo;
      if (nextRaw.seo_hi === undefined && legacySync.seo_hi !== undefined) nextRaw.seo_hi = legacySync.seo_hi;
    } else if (key === 'institute') {
      if (nextRaw.bottom_description === undefined && legacySync.institute_description !== undefined) {
        nextRaw.bottom_description = legacySync.institute_description;
      }
    }
    result[key] = sanitizeTabContent(nextRaw, prevTab);
  }
  return result;
};

const validateStateData = async (data, { isNew = false, currentId = null } = {}) => {
  const errors = {};

  if (isNew || data.name !== undefined) {
    const name = String(data.name || '').trim();
    if (!name) {
      errors.name = 'State name is required';
    } else if (name.length < 2) {
      errors.name = 'State name must be at least 2 characters long';
    } else if (name.length > 100) {
      errors.name = 'State name cannot exceed 100 characters';
    }
  }

  if (isNew || data.slug !== undefined) {
    const slugValidation = await validateUniqueSlug(State, {
      slug: data.slug,
      fallbackText: data.name,
      currentId,
      modelLabel: 'state',
      isRequired: true,
    });

    if (!slugValidation.isValid) {
      errors.slug = slugValidation.error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const getStates = asyncHandler(async (req, res) => {
  const hasPaginationParams = req.query.page !== undefined || req.query.limit !== undefined;
  const isAll = req.query.all === 'true' || req.query.all === true || !hasPaginationParams;
  const search = (req.query.search || req.query.q || '').trim();
  const countryParam = (req.query.country || req.query.countryId || '').trim();

  const query = { name: { $exists: true, $ne: '' } };

  if (countryParam) {
    let countryDoc = null;
    if (mongoose.Types.ObjectId.isValid(countryParam)) {
      countryDoc = await Country.findById(countryParam);
    } else {
      countryDoc = await Country.findOne({
        $or: [
          { name: { $regex: `^${countryParam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
          { slug: countryParam.toLowerCase() },
          { code: countryParam.toUpperCase() },
        ],
      });
    }

    if (countryDoc) {
      if (countryDoc.slug === 'india' || countryDoc.code === 'IN' || countryDoc.sql_id === 1) {
        query.$or = [
          { country: countryDoc._id },
          { country_id: countryDoc.sql_id },
          { country: { $exists: false } },
          { country: null },
        ];
      } else {
        query.$or = [
          { country: countryDoc._id },
          { country_id: countryDoc.sql_id },
        ];
      }
    } else if (countryParam.toLowerCase() === 'india') {
      query.$or = [
        { country_id: 1 },
        { country: { $exists: false } },
        { country: null },
      ];
    } else {
      query.country = new mongoose.Types.ObjectId(); // Unlinked country
    }
  }

  if (search) {
    const searchCondition = {
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { capital: { $regex: search, $options: 'i' } },
        { governor: { $regex: search, $options: 'i' } },
        { chief_minister: { $regex: search, $options: 'i' } },
      ],
    };

    if (query.$or) {
      query.$and = [{ $or: query.$or }, searchCondition];
      delete query.$or;
    } else {
      query.$or = searchCondition.$or;
    }
  }

  if (isAll) {
    const states = await State.find(query)
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: states.length,
      total: states.length,
      data: states,
    });
  }

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const [states, total] = await Promise.all([
    State.find(query)
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    State.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: states,
    count: states.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

export const getStateById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  const state = isObjectId
    ? await State.findById(id).lean()
    : await State.findOne({ slug: id }).lean();

  if (!state) {
    throw new ApiError(404, 'State not found');
  }

  res.status(200).json(new ApiResponse(200, state, 'State retrieved successfully'));
});

export const createState = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    image,
    state_number,
    governor,
    chief_minister,
    capital,
    land_area,
    population,
    about_state,
    overview_content,
    description,
    description_hi,
    job_description,
    institute_description,
    jobs_title,
    jobs_subtitle,
    jobs_seo,
    seo,
    seo_hi,
    tab_contents,
  } = req.body;

  const validation = await validateStateData(req.body, { isNew: true });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const cleanSlug = slug ? slugify(slug) : slugify(name);
  const highest = await State.findOne({ sql_id: { $ne: null } }).sort({ sql_id: -1 }).select('sql_id').lean();
  const nextSqlId = (highest?.sql_id || 0) + 1;

  const mergedTabContents = buildMergedTabContents(tab_contents || {}, {}, {
    jobs_title,
    jobs_subtitle,
    jobs_seo,
    job_description,
    mcq_title: req.body.mcq_title,
    mcq_title_hi: req.body.mcq_title_hi,
    description,
    description_hi,
    seo,
    seo_hi,
    institute_description,
  });

  const jobsTab = mergedTabContents.jobs;
  const mcqTab = mergedTabContents.mcq;
  const instituteTab = mergedTabContents.institute;

  const state = await State.create({
    sql_id: nextSqlId,
    name: name.trim(),
    slug: cleanSlug,
    image: image ? image.trim() : '',
    state_number: state_number ? String(state_number).trim() : '',
    governor: governor ? governor.trim() : '',
    chief_minister: chief_minister ? chief_minister.trim() : '',
    capital: capital ? capital.trim() : '',
    land_area: land_area ? land_area.trim() : '',
    population: population ? population.trim() : '',
    about_state: about_state ? cleanHtmlContent(about_state) : '',
    overview_content: overview_content ? cleanHtmlContent(overview_content) : '',
    description: mcqTab.top_description || '',
    description_hi: mcqTab.top_description_hi || '',
    job_description: jobsTab.bottom_description || '',
    institute_description: instituteTab.bottom_description || '',
    jobs_title: jobsTab.title || '',
    jobs_subtitle: jobsTab.subtitle || '',
    jobs_seo: {
      allow_indexing: jobsTab.seo?.allow_indexing ?? true,
      meta_title: jobsTab.seo?.meta_title || '',
      meta_keywords: jobsTab.seo?.meta_keywords || '',
      meta_description: jobsTab.seo?.meta_description || '',
    },
    mcq_title: mcqTab.title || mcqTab.seo?.custom_h1 || '',
    mcq_title_hi: mcqTab.title_hi || mcqTab.seo_hi?.custom_h1 || '',
    seo: {
      allow_indexing: mcqTab.seo?.allow_indexing ?? true,
      custom_h1: mcqTab.seo?.custom_h1 || mcqTab.title || '',
      meta_title: mcqTab.seo?.meta_title || '',
      meta_keywords: mcqTab.seo?.meta_keywords || '',
      meta_description: mcqTab.seo?.meta_description || '',
    },
    seo_hi: {
      custom_h1: mcqTab.seo_hi?.custom_h1 || mcqTab.title_hi || '',
      meta_title: mcqTab.seo_hi?.meta_title || '',
      meta_keywords: mcqTab.seo_hi?.meta_keywords || '',
      meta_description: mcqTab.seo_hi?.meta_description || '',
    },
    tab_contents: mergedTabContents,
  });

  res.status(201).json(new ApiResponse(201, state, 'State created successfully'));
});

export const updateState = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const state = await State.findById(id);
  if (!state) {
    throw new ApiError(404, 'State not found');
  }

  const validation = await validateStateData(req.body, { isNew: false, currentId: state._id });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const {
    name,
    slug,
    image,
    state_number,
    governor,
    chief_minister,
    capital,
    land_area,
    population,
    about_state,
    overview_content,
    description,
    description_hi,
    job_description,
    institute_description,
    jobs_title,
    jobs_subtitle,
    jobs_seo,
    seo,
    seo_hi,
    tab_contents,
  } = req.body;

  if (name !== undefined) state.name = name.trim();
  if (slug !== undefined) state.slug = slugify(slug);
  if (image !== undefined) state.image = image ? image.trim() : '';
  if (state_number !== undefined) state.state_number = String(state_number).trim();
  if (governor !== undefined) state.governor = governor ? governor.trim() : '';
  if (chief_minister !== undefined) state.chief_minister = chief_minister ? chief_minister.trim() : '';
  if (capital !== undefined) state.capital = capital ? capital.trim() : '';
  if (land_area !== undefined) state.land_area = land_area ? land_area.trim() : '';
  if (population !== undefined) state.population = population ? population.trim() : '';
  if (about_state !== undefined) state.about_state = cleanHtmlContent(about_state);
  if (overview_content !== undefined) state.overview_content = cleanHtmlContent(overview_content);

  const mergedTabContents = buildMergedTabContents(tab_contents || {}, state.tab_contents || {}, {
    jobs_title,
    jobs_subtitle,
    jobs_seo,
    job_description,
    mcq_title: req.body.mcq_title,
    mcq_title_hi: req.body.mcq_title_hi,
    description,
    description_hi,
    seo,
    seo_hi,
    institute_description,
  });

  state.tab_contents = mergedTabContents;
  state.markModified('tab_contents');

  const jobsTab = mergedTabContents.jobs;
  const mcqTab = mergedTabContents.mcq;
  const instituteTab = mergedTabContents.institute;

  if (description !== undefined || tab_contents?.mcq?.top_description !== undefined) {
    state.description = mcqTab.top_description || '';
  }
  if (description_hi !== undefined || tab_contents?.mcq?.top_description_hi !== undefined) {
    state.description_hi = mcqTab.top_description_hi || '';
  }
  if (job_description !== undefined || tab_contents?.jobs?.bottom_description !== undefined) {
    state.job_description = jobsTab.bottom_description || '';
  }
  if (institute_description !== undefined || tab_contents?.institute?.bottom_description !== undefined) {
    state.institute_description = instituteTab.bottom_description || '';
  }
  if (jobs_title !== undefined || tab_contents?.jobs?.title !== undefined) {
    state.jobs_title = jobsTab.title || '';
  }
  if (jobs_subtitle !== undefined || tab_contents?.jobs?.subtitle !== undefined) {
    state.jobs_subtitle = jobsTab.subtitle || '';
  }
  if (jobs_seo !== undefined || tab_contents?.jobs?.seo !== undefined) {
    state.jobs_seo = {
      allow_indexing: jobsTab.seo?.allow_indexing ?? true,
      meta_title: jobsTab.seo?.meta_title || '',
      meta_keywords: jobsTab.seo?.meta_keywords || '',
      meta_description: jobsTab.seo?.meta_description || '',
    };
  }
  if (req.body.mcq_title !== undefined || tab_contents?.mcq?.title !== undefined) {
    state.mcq_title = mcqTab.title || mcqTab.seo?.custom_h1 || '';
  }
  if (req.body.mcq_title_hi !== undefined || tab_contents?.mcq?.title_hi !== undefined) {
    state.mcq_title_hi = mcqTab.title_hi || mcqTab.seo_hi?.custom_h1 || '';
  }
  if (seo !== undefined || tab_contents?.mcq?.seo !== undefined) {
    state.seo = {
      allow_indexing: mcqTab.seo?.allow_indexing ?? true,
      custom_h1: mcqTab.seo?.custom_h1 || state.mcq_title || state.seo?.custom_h1 || '',
      meta_title: mcqTab.seo?.meta_title || '',
      meta_keywords: mcqTab.seo?.meta_keywords || '',
      meta_description: mcqTab.seo?.meta_description || '',
    };
  }
  if (seo_hi !== undefined || tab_contents?.mcq?.seo_hi !== undefined) {
    state.seo_hi = {
      custom_h1: mcqTab.seo_hi?.custom_h1 || state.mcq_title_hi || state.seo_hi?.custom_h1 || '',
      meta_title: mcqTab.seo_hi?.meta_title || '',
      meta_keywords: mcqTab.seo_hi?.meta_keywords || '',
      meta_description: mcqTab.seo_hi?.meta_description || '',
    };
  }

  await state.save();
  res.status(200).json(new ApiResponse(200, state, 'State updated successfully'));
});

export const deleteState = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const state = await State.findByIdAndDelete(id);
  if (!state) {
    throw new ApiError(404, 'State not found');
  }
  res.status(200).json(new ApiResponse(200, null, 'State deleted successfully'));
});

export const bulkActionStates = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'No states selected for bulk action');
  }

  // Handle delete action (default to delete if action is 'delete' or not specified on delete routes)
  if (!action || action === 'delete') {
    const validObjectIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const rawIds = ids.map((id) => (!isNaN(id) ? parseInt(id, 10) : id));

    const deleteQuery = {
      $or: [
        { _id: { $in: validObjectIds } },
        { sql_id: { $in: rawIds } },
      ],
    };

    const result = await State.deleteMany(deleteQuery);
    return res.status(200).json(
      new ApiResponse(200, { deletedCount: result.deletedCount }, `Successfully deleted ${result.deletedCount || ids.length} state(s)`)
    );
  }

  throw new ApiError(400, `Invalid bulk action "${action}"`);
});

export const getDistricts = asyncHandler(async (req, res) => {
  const { stateId, state } = req.query;
  const target = stateId || state;

  let query = {};
  if (target) {
    const targetStr = String(target).trim();
    if (/^[0-9a-fA-F]{24}$/.test(targetStr)) {
      const stateDoc = await State.findById(targetStr).lean();
      if (stateDoc) {
        query = {
          $or: [
            { state: stateDoc._id },
            { state_id: stateDoc.sql_id || stateDoc.id }
          ]
        };
      } else {
        query = { state: targetStr };
      }
    } else if (!isNaN(targetStr)) {
      query = { state_id: parseInt(targetStr, 10) };
    } else {
      const stateDoc = await State.findOne({ slug: targetStr }).lean();
      if (stateDoc) {
        query = {
          $or: [
            { state: stateDoc._id },
            { state_id: stateDoc.sql_id || stateDoc.id }
          ]
        };
      }
    }
  }

  const districts = await District.find(query)
    .collation({ locale: 'en', strength: 2 })
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: districts.length,
    data: districts,
  });
});

export const getDistrictsByState = asyncHandler(async (req, res) => {
  const { stateId } = req.params;
  let query = {};

  if (stateId) {
    const targetStr = String(stateId).trim();
    if (/^[0-9a-fA-F]{24}$/.test(targetStr)) {
      const stateDoc = await State.findById(targetStr).lean();
      if (stateDoc) {
        query = {
          $or: [
            { state: stateDoc._id },
            { state_id: stateDoc.sql_id || stateDoc.id }
          ]
        };
      } else {
        query = { state: targetStr };
      }
    } else if (!isNaN(targetStr)) {
      query = { state_id: parseInt(targetStr, 10) };
    } else {
      const stateDoc = await State.findOne({ slug: targetStr }).lean();
      if (stateDoc) {
        query = {
          $or: [
            { state: stateDoc._id },
            { state_id: stateDoc.sql_id || stateDoc.id }
          ]
        };
      }
    }
  }

  const districts = await District.find(query)
    .collation({ locale: 'en', strength: 2 })
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: districts.length,
    data: districts,
  });
});

// Public State Portal Hub Data (Jobs, Admit Cards, Results, MCQs, Districts, State Facts)
export const getPublicStateProfile = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) {
    throw new ApiError(400, 'State identifier is required');
  }

  const rawSlug = decodeURIComponent(slug).trim();
  const state = await resolveStateDocument(rawSlug);

  if (!state) {
    throw new ApiError(404, `State "${rawSlug}" not found`);
  }

  // Import related models dynamically
  const [Job, AdmitCard, Result, Question, Blog, Syllabus, Category, { getPublishedStatusFilter }] = await Promise.all([
    import('../models/job.model.js').then((m) => m.default),
    import('../models/admitCard.model.js').then((m) => m.default),
    import('../models/result.model.js').then((m) => m.default),
    import('../models/question.model.js').then((m) => m.default),
    import('../models/blog.model.js').then((m) => m.default),
    import('../models/syllabus.model.js').then((m) => m.default),
    import('../models/category.model.js').then((m) => m.default),
    import('../utils/publishFilter.js'),
  ]);

  const [stateFilter, admitCardFilter, resultFilter, articleFilter, syllabusFilter, newsCategories] = await Promise.all([
    buildStateEntityFilter(state, { deptFields: ['dept'], extraTextFields: ['title'] }),
    buildStateEntityFilter(state, { deptFields: ['dept'], extraTextFields: ['title', 'desig', 'post'] }),
    buildStateEntityFilter(state, { deptFields: ['dept'], extraTextFields: ['title', 'desig', 'post'] }),
    buildStateEntityFilter(state, { deptFields: [], extraTextFields: ['title'] }),
    buildStateEntityFilter(state, { deptFields: ['dept', 'conducting_authority'], extraTextFields: ['title', 'exam_name'] }),
    Category.find({ $or: [{ slug: 'news' }, { name: /^news$/i }] }).select('_id sql_id').lean(),
  ]);

  const newsCatIds = (newsCategories || []).map((c) => c._id);
  const newsCatSqlIds = (newsCategories || []).map((c) => c.sql_id).filter(Boolean);
  const newsCategoryFilter =
    newsCatIds.length > 0 || newsCatSqlIds.length > 0
      ? {
          $or: [
            ...(newsCatIds.length > 0 ? [{ categories: { $in: newsCatIds } }] : []),
            ...(newsCatSqlIds.length > 0 ? [{ category_ids: { $in: newsCatSqlIds } }] : []),
          ],
        }
      : null;

  const questionFilter = {
    $or: [
      { state: state._id },
      ...(state.sql_id ? [{ state_id: state.sql_id }] : []),
      { state_name: { $regex: state.name, $options: 'i' } },
    ],
  };

  const publishedFilter = { status: getPublishedStatusFilter() };
  const newsBlogQuery = newsCategoryFilter
    ? { ...publishedFilter, $and: [articleFilter, newsCategoryFilter] }
    : null;

  const [
    jobsCount,
    admitCardsCount,
    resultsCount,
    mcqCount,
    mcqSubjectStats,
    articlesCount,
    newsCount,
    syllabusesCount,
    districts,
    recentJobs,
    recentAdmitCards,
    recentResults,
    recentArticles,
    recentNews,
    recentSyllabuses,
  ] = await Promise.all([
    Job.countDocuments({ ...stateFilter, ...publishedFilter }),
    AdmitCard.countDocuments({ ...admitCardFilter, ...publishedFilter }),
    Result.countDocuments({ ...resultFilter, ...publishedFilter }),
    Question.countDocuments({ ...questionFilter, ...publishedFilter }),
    Question.aggregate([
      { $match: { ...questionFilter, ...publishedFilter } },
      { $group: { _id: '$subject_name', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Blog.countDocuments({ ...articleFilter, ...publishedFilter }),
    newsBlogQuery ? Blog.countDocuments(newsBlogQuery) : Promise.resolve(0),
    Syllabus.countDocuments({ ...syllabusFilter, ...publishedFilter }),
    District.find({
      $or: [
        { state: state._id },
        ...(state.sql_id ? [{ state_id: state.sql_id }] : []),
      ],
    }).sort({ name: 1 }).lean(),
    Job.find({ ...stateFilter, ...publishedFilter })
      .sort({ createdAt: -1, created_at: -1 })
      .limit(24)
      .populate('featured_media', 'path file alt name')
      .select('title slug image featured_media description app_ends createdAt created_at dept')
      .lean(),
    AdmitCard.find({ ...admitCardFilter, ...publishedFilter })
      .sort({ createdAt: -1, created_at: -1 })
      .limit(16)
      .populate('featured_media', 'path file alt name')
      .select('title slug image featured_media description exam_date admit_date createdAt created_at dept post')
      .lean(),
    Result.find({ ...resultFilter, ...publishedFilter })
      .sort({ createdAt: -1, created_at: -1 })
      .limit(16)
      .populate('featured_media', 'path file alt name')
      .select('title slug image featured_media description result_date createdAt created_at dept post')
      .lean(),
    Blog.find({ ...articleFilter, ...publishedFilter })
      .sort({ createdAt: -1, created_at: -1 })
      .limit(16)
      .populate('featured_media', 'path file alt name')
      .populate('author', 'name nicename')
      .select('title slug featured_media image content createdAt created_at author')
      .lean(),
    newsBlogQuery
      ? Blog.find(newsBlogQuery)
          .sort({ createdAt: -1, created_at: -1 })
          .limit(16)
          .populate('featured_media', 'path file alt name')
          .populate('author', 'name nicename')
          .select('title slug featured_media image content createdAt created_at author')
          .lean()
      : Promise.resolve([]),
    Syllabus.find({ ...syllabusFilter, ...publishedFilter })
      .sort({ createdAt: -1, created_at: -1 })
      .limit(16)
      .populate('featured_media', 'path file alt name')
      .select('title slug image featured_media exam_name conducting_authority dept post total_tiers description createdAt created_at')
      .lean(),
  ]);

  const mcqSubjects = (mcqSubjectStats || [])
    .filter((entry) => entry && entry._id && String(entry._id).trim().length > 0)
    .map((entry) => ({
      name: String(entry._id).trim(),
      count: entry.count || 0,
    }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        state,
        stats: {
          jobs: jobsCount,
          admitCards: admitCardsCount,
          results: resultsCount,
          mcqs: mcqCount || 0,
          articles: articlesCount,
          news: newsCount,
          syllabuses: syllabusesCount,
          districts: districts.length,
        },
        mcqSubjects,
        districts,
        jobs: recentJobs,
        admitCards: recentAdmitCards,
        results: recentResults,
        articles: recentArticles,
        news: recentNews,
        syllabuses: recentSyllabuses,
      },
      'State profile fetched successfully'
    )
  );
});

/**
 * Public: Get all available topics for questions of a given state
 */
export const getStateTopics = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const cleanState = String(slug || '').replace(/-/g, ' ').trim();

  const stateDoc = await State.findOne({
    $or: [
      { slug: String(slug).toLowerCase().trim() },
      { name: new RegExp(`^${cleanState.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    ],
  }).select('_id name slug');

  const matchQuery = { status: 'Published', deleted_at: null };
  if (stateDoc) {
    matchQuery.$or = [
      { state: stateDoc._id },
      { state_name: { $regex: stateDoc.name, $options: 'i' } },
      { state_name: { $regex: cleanState, $options: 'i' } },
    ];
  } else {
    matchQuery.state_name = { $regex: cleanState, $options: 'i' };
  }

  // Find distinct non-empty topic_names from questions of this state
  const rawTopics = await Question.distinct('topic_name', matchQuery);
  const validTopicNames = rawTopics
    .filter(Boolean)
    .map((t) => String(t).trim())
    .filter((t) => t.length > 0);

  // Look up topic slugs from Topic collection if they exist
  let topicDocs = [];
  if (validTopicNames.length > 0) {
    topicDocs = await Topic.find({
      $or: [
        { name: { $in: validTopicNames.map((n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) } },
        { slug: { $in: validTopicNames.map((n) => slugify(n)) } },
      ],
    }).select('name slug').lean();
  }

  const slugMap = new Map();
  topicDocs.forEach((t) => {
    slugMap.set(t.name.toLowerCase().trim(), t.slug);
  });

  const topicMap = new Map();
  validTopicNames.forEach((name) => {
    const key = name.toLowerCase().trim();
    const s = slugMap.get(key) || slugify(name);
    if (!topicMap.has(s)) {
      topicMap.set(s, { name, slug: s });
    }
  });

  // Common core state GK topics: always ensure key categories like 'River', 'Mountains', etc. are present
  const standardStateTopics = [
    { name: 'Rivers & Water Bodies', slug: 'river' },
    { name: 'Mountains & Peaks', slug: 'mountains' },
    { name: 'Glaciers & Lakes', slug: 'glaciers' },
    { name: 'Passes & Valleys', slug: 'passes' },
    { name: 'Dams & Hydro Projects', slug: 'dams' },
    { name: 'Geography & Environment', slug: 'geography' },
    { name: 'History & Heritage', slug: 'history' },
    { name: 'Culture, Fairs & Festivals', slug: 'culture' },
    { name: 'Economy & Agriculture', slug: 'economy' },
    { name: 'Districts & Administration', slug: 'districts' },
    { name: 'Wildlife & National Parks', slug: 'wildlife' },
    { name: 'Temples & Pilgrimage', slug: 'temples' },
  ];

  standardStateTopics.forEach((st) => {
    if (!topicMap.has(st.slug) && !topicMap.has(`${st.slug}s`)) {
      topicMap.set(st.slug, st);
    }
  });

  const result = Array.from(topicMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  return res.status(200).json(
    new ApiResponse(200, result, 'State topics retrieved successfully')
  );
});

