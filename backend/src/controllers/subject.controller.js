import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import Subject from '../models/subject.model.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import { cleanHtmlContent, stripHtmlToPlainText } from '../utils/cleanHtml.js';

const validateSubjectData = async (data, { isNew = false, currentId = null } = {}) => {
  const errors = {};

  if (isNew || data.name !== undefined) {
    const name = String(data.name || '').trim();
    if (!name) {
      errors.name = 'Subject name is required';
    } else if (name.length < 2) {
      errors.name = 'Subject name must be at least 2 characters long';
    } else if (name.length > 200) {
      errors.name = 'Subject name cannot exceed 200 characters';
    }
  }

  if (isNew || data.slug !== undefined) {
    const slugValidation = await validateUniqueSlug(Subject, {
      slug: data.slug,
      fallbackText: data.name,
      currentId,
      modelLabel: 'subject',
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

export const getSubjects = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();

  const query = {};
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const [subjects, total] = await Promise.all([
    Subject.find(query)
      .sort({ sql_id: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subject.countDocuments(query),
  ]);

  const formattedSubjects = subjects.map((s, idx) => ({
    ...s,
    subject_code: s.subject_code || s.sql_id || (skip + idx + 1),
  }));

  res.status(200).json({
    success: true,
    data: formattedSubjects,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

export const getSubjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  const subject = isObjectId
    ? await Subject.findById(id).lean()
    : await Subject.findOne({ slug: id }).lean();

  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }

  res.status(200).json(new ApiResponse(200, subject, 'Subject retrieved successfully'));
});

export const createSubject = asyncHandler(async (req, res) => {
  const { name, slug, image, description, description_hi, mcq_title, mcq_title_hi, seo, seo_hi } = req.body;

  const validation = await validateSubjectData(req.body, { isNew: true });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const cleanSlug = slug ? slugify(slug) : slugify(name);
  const highest = await Subject.findOne({ sql_id: { $ne: null } }).sort({ sql_id: -1 }).select('sql_id').lean();
  const nextSqlId = (highest?.sql_id || 0) + 1;

  let assignedCode = req.body.subject_code ? parseInt(req.body.subject_code, 10) : null;
  if (!assignedCode) {
    const highestCodeDoc = await Subject.findOne({ subject_code: { $ne: null } })
      .sort({ subject_code: -1 })
      .select('subject_code')
      .lean();
    assignedCode = Math.max((highestCodeDoc?.subject_code || 0) + 1, nextSqlId);
  }

  const cleanDesc = cleanHtmlContent(description || '');
  const metaDesc = seo?.meta_description || stripHtmlToPlainText(description || '');

  const subject = await Subject.create({
    sql_id: nextSqlId,
    subject_code: assignedCode,
    name: name.trim(),
    slug: cleanSlug,
    image: image ? image.trim() : '',
    description: cleanDesc,
    description_hi: cleanHtmlContent(description_hi || ''),
    mcq_title: stripHtmlToPlainText(mcq_title || seo?.custom_h1 || ''),
    mcq_title_hi: stripHtmlToPlainText(mcq_title_hi || seo_hi?.custom_h1 || ''),
    seo: {
      allow_indexing: seo?.allow_indexing !== undefined ? Boolean(seo.allow_indexing) : true,
      custom_h1: stripHtmlToPlainText(seo?.custom_h1 || mcq_title || ''),
      meta_title: stripHtmlToPlainText(seo?.meta_title || name.trim()),
      meta_keywords: stripHtmlToPlainText(seo?.meta_keywords || ''),
      meta_description: stripHtmlToPlainText(metaDesc),
    },
    seo_hi: {
      custom_h1: stripHtmlToPlainText(seo_hi?.custom_h1 || mcq_title_hi || ''),
      meta_title: stripHtmlToPlainText(seo_hi?.meta_title || ''),
      meta_keywords: stripHtmlToPlainText(seo_hi?.meta_keywords || ''),
      meta_description: stripHtmlToPlainText(seo_hi?.meta_description || ''),
    },
  });

  res.status(201).json(new ApiResponse(201, subject, 'Subject created successfully'));
});

export const updateSubject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const subject = await Subject.findById(id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }

  const validation = await validateSubjectData(req.body, { isNew: false, currentId: subject._id });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const { name, slug, image, description, description_hi, mcq_title, mcq_title_hi, seo, seo_hi, subject_code } = req.body;

  if (subject_code !== undefined) {
    subject.subject_code = subject_code ? parseInt(subject_code, 10) : undefined;
  }
  if (name !== undefined) subject.name = name.trim();
  if (slug !== undefined) subject.slug = slugify(slug);
  if (image !== undefined) subject.image = image ? image.trim() : '';
  if (description !== undefined) subject.description = cleanHtmlContent(description || '');
  if (description_hi !== undefined) subject.description_hi = cleanHtmlContent(description_hi || '');
  if (mcq_title !== undefined) subject.mcq_title = stripHtmlToPlainText(mcq_title);
  if (mcq_title_hi !== undefined) subject.mcq_title_hi = stripHtmlToPlainText(mcq_title_hi);

  if (seo) {
    subject.seo = {
      allow_indexing: seo.allow_indexing !== undefined ? Boolean(seo.allow_indexing) : subject.seo?.allow_indexing ?? true,
      custom_h1: seo.custom_h1 !== undefined ? stripHtmlToPlainText(seo.custom_h1) : (subject.mcq_title || subject.seo?.custom_h1 || ''),
      meta_title: seo.meta_title !== undefined ? stripHtmlToPlainText(seo.meta_title) : subject.seo?.meta_title ?? '',
      meta_keywords: seo.meta_keywords !== undefined ? stripHtmlToPlainText(seo.meta_keywords) : subject.seo?.meta_keywords ?? '',
      meta_description: seo.meta_description !== undefined ? stripHtmlToPlainText(seo.meta_description) : subject.seo?.meta_description ?? '',
    };
  }

  if (seo_hi) {
    subject.seo_hi = {
      custom_h1: seo_hi.custom_h1 !== undefined ? stripHtmlToPlainText(seo_hi.custom_h1) : (subject.mcq_title_hi || subject.seo_hi?.custom_h1 || ''),
      meta_title: seo_hi.meta_title !== undefined ? stripHtmlToPlainText(seo_hi.meta_title) : subject.seo_hi?.meta_title ?? '',
      meta_keywords: seo_hi.meta_keywords !== undefined ? stripHtmlToPlainText(seo_hi.meta_keywords) : subject.seo_hi?.meta_keywords ?? '',
      meta_description: seo_hi.meta_description !== undefined ? stripHtmlToPlainText(seo_hi.meta_description) : subject.seo_hi?.meta_description ?? '',
    };
  }

  await subject.save();
  res.status(200).json(new ApiResponse(200, subject, 'Subject updated successfully'));
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const subject = await Subject.findByIdAndDelete(id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }
  res.status(200).json(new ApiResponse(200, null, 'Subject deleted successfully'));
});

export const bulkActionSubjects = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'No subjects selected');
  }

  if (action === 'delete') {
    await Subject.deleteMany({ _id: { $in: ids } });
    return res.status(200).json(new ApiResponse(200, null, `Deleted ${ids.length} subjects`));
  }

  throw new ApiError(400, 'Invalid bulk action');
});
