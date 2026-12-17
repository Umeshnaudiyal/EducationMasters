import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import StudyClass from '../models/studyClass.model.js';
import Subject from '../models/subject.model.js';
import Topic from '../models/topic.model.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeObjectIdArray = (values = []) => {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const out = [];
  for (const val of values) {
    const raw = val && typeof val === 'object' ? val._id || val.id : val;
    const str = String(raw || '').trim();
    if (OBJECT_ID_REGEX.test(str) && !seen.has(str)) {
      seen.add(str);
      out.push(str);
    }
  }
  return out;
};

const validateClassData = async (data, { isNew = false, currentId = null } = {}) => {
  const errors = {};
  const titleVal = data.title !== undefined ? data.title : data.name;

  if (isNew || titleVal !== undefined) {
    const title = String(titleVal || '').trim();
    if (!title) {
      errors.title = 'Class title is required';
    } else if (title.length > 200) {
      errors.title = 'Class title cannot exceed 200 characters';
    }
  }

  if (isNew || data.slug !== undefined) {
    const slugValidation = await validateUniqueSlug(StudyClass, {
      slug: data.slug,
      fallbackText: titleVal,
      currentId,
      modelLabel: 'class',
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

/**
 * Keeps Topic.study_classes / Topic.study_class aligned when a Class's linked topics change.
 */
const syncTopicsForClass = async (classDoc, prevTopicIds = []) => {
  const classIdStr = String(classDoc._id);
  const nextTopicIds = normalizeObjectIdArray(classDoc.topics);
  const nextSet = new Set(nextTopicIds);
  const prevSet = new Set((prevTopicIds || []).map((id) => String(id)));

  const addedIds = nextTopicIds.filter((id) => !prevSet.has(id));
  const removedIds = Array.from(prevSet).filter((id) => !nextSet.has(id));

  if (addedIds.length > 0) {
    await Topic.updateMany(
      { _id: { $in: addedIds } },
      { $addToSet: { study_classes: classDoc._id } }
    );
    await Topic.updateMany(
      { _id: { $in: addedIds }, $or: [{ study_class: null }, { study_class: { $exists: false } }] },
      { $set: { study_class: classDoc._id, study_class_name: classDoc.title } }
    );
  }

  if (removedIds.length > 0) {
    await Topic.updateMany(
      { _id: { $in: removedIds } },
      { $pull: { study_classes: classDoc._id } }
    );
    const affectedTopics = await Topic.find({
      _id: { $in: removedIds },
      study_class: classDoc._id,
    }).populate('study_classes', 'title');

    for (const t of affectedTopics) {
      const remaining = (t.study_classes || []).filter((c) => String(c._id) !== classIdStr);
      t.study_class = remaining[0]?._id || null;
      t.study_class_name = remaining[0]?.title || '';
      await t.save();
    }
  }

  // Keep denormalized primary name fresh when title updates
  await Topic.updateMany(
    { study_class: classDoc._id },
    { $set: { study_class_name: classDoc.title } }
  );
};

export const getClasses = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 1000);
  const skip = (page - 1) * limit;
  const search = String(req.query.search || req.query.q || '').trim();
  const subjectFilter = String(req.query.subject || '').trim();
  const topicFilter = String(req.query.topic || '').trim();

  const andClauses = [];
  let matchedSubjectDoc = null;

  if (search) {
    const safeSearch = escapeRegex(search);
    andClauses.push({
      $or: [
        { title: { $regex: safeSearch, $options: 'i' } },
        { slug: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ],
    });
  }

  if (subjectFilter && subjectFilter !== 'all') {
    if (OBJECT_ID_REGEX.test(subjectFilter)) {
      matchedSubjectDoc = await Subject.findById(subjectFilter).select('_id name slug').lean();
    } else {
      const cleanSub = subjectFilter.replace(/-/g, ' ').trim();
      matchedSubjectDoc = await Subject.findOne({
        $or: [
          { slug: subjectFilter.toLowerCase() },
          { name: new RegExp(`^${escapeRegex(cleanSub)}$`, 'i') },
        ],
      })
        .select('_id name slug')
        .lean();
    }

    if (!matchedSubjectDoc) {
      return res.status(200).json({
        success: true,
        data: [],
        total: 0,
        page,
        pages: 1,
      });
    }

    andClauses.push({ subjects: matchedSubjectDoc._id });
  }

  if (topicFilter && topicFilter !== 'all') {
    if (OBJECT_ID_REGEX.test(topicFilter)) {
      andClauses.push({ topics: topicFilter });
    } else {
      const topicDoc = await Topic.findOne({ slug: topicFilter.toLowerCase() }).select('_id').lean();
      if (!topicDoc) {
        return res.status(200).json({
          success: true,
          data: [],
          total: 0,
          page,
          pages: 1,
        });
      }
      andClauses.push({ topics: topicDoc._id });
    }
  }

  const query = andClauses.length > 0 ? { $and: andClauses } : {};

  const [classes, total] = await Promise.all([
    StudyClass.find(query)
      .populate('subjects', 'name slug')
      .populate('topics', 'name slug subject subject_name order')
      .sort({ order: 1, createdAt: -1, title: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StudyClass.countDocuments(query),
  ]);

  // Compute accurate topic counts (scoped to subject if ?subject= was passed)
  const classIds = classes.map((c) => c._id);
  const directTopics = classIds.length > 0
    ? await Topic.find({
        $or: [{ study_class: { $in: classIds } }, { study_classes: { $in: classIds } }],
      })
        .select('_id subject subject_name study_class study_classes')
        .lean()
    : [];

  const formattedClasses = classes.map((cls) => {
    const seenTopicIds = new Set();
    const classIdStr = String(cls._id);

    const addIfEligible = (t) => {
      if (!t || !t._id) return;
      if (matchedSubjectDoc) {
        const subIdStr = t.subject?._id ? String(t.subject._id) : String(t.subject || '');
        const subNameLower = String(t.subject?.name || t.subject_name || '').trim().toLowerCase();
        const matchesSub =
          subIdStr === String(matchedSubjectDoc._id) ||
          subNameLower === matchedSubjectDoc.name.toLowerCase();
        const hasNoSub = !subIdStr && !subNameLower;
        if (!matchesSub && !hasNoSub) return;
      }
      seenTopicIds.add(String(t._id));
    };

    for (const t of cls.topics || []) addIfEligible(t);
    for (const t of directTopics) {
      const linkedPrimary = String(t.study_class || '') === classIdStr;
      const linkedMulti = Array.isArray(t.study_classes) && t.study_classes.some((id) => String(id) === classIdStr);
      if (linkedPrimary || linkedMulti) addIfEligible(t);
    }

    return {
      ...cls,
      topicCount: seenTopicIds.size,
    };
  });

  res.status(200).json({
    success: true,
    data: formattedClasses,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

export const getClassByIdOrSlug = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = OBJECT_ID_REGEX.test(id) ? { _id: id } : { slug: String(id).toLowerCase() };

  const studyClass = await StudyClass.findOne(query)
    .populate('subjects', 'name slug image')
    .populate('topics', 'name slug subject subject_name order')
    .lean();

  if (!studyClass) {
    throw new ApiError(404, 'Class not found');
  }

  res.status(200).json(new ApiResponse(200, studyClass, 'Class retrieved successfully'));
});

export const createClass = asyncHandler(async (req, res) => {
  const rawTitle = req.body.title !== undefined ? req.body.title : req.body.name;
  const { slug, image, description, subjects, topics, order } = req.body;

  const validation = await validateClassData(req.body, { isNew: true });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const cleanSlug = slug ? slugify(slug) : slugify(rawTitle);
  const subjectIds = normalizeObjectIdArray(subjects);
  const topicIds = normalizeObjectIdArray(topics);

  const studyClass = await StudyClass.create({
    title: String(rawTitle).trim(),
    slug: cleanSlug,
    image: image ? String(image).trim() : '',
    description: description ? String(description).trim() : '',
    subjects: subjectIds,
    topics: topicIds,
    order: Number(order) || 0,
  });

  if (topicIds.length > 0) {
    await syncTopicsForClass(studyClass, []);
  }

  const populated = await StudyClass.findById(studyClass._id)
    .populate('subjects', 'name slug')
    .populate('topics', 'name slug subject subject_name order')
    .lean();

  res.status(201).json(new ApiResponse(201, populated, 'Class created successfully'));
});

export const updateClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const studyClass = await StudyClass.findById(id);
  if (!studyClass) {
    throw new ApiError(404, 'Class not found');
  }

  const validation = await validateClassData(req.body, { isNew: false, currentId: studyClass._id });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const rawTitle = req.body.title !== undefined ? req.body.title : req.body.name;
  const { slug, image, description, subjects, topics, order } = req.body;
  const prevTopicIds = (studyClass.topics || []).map((t) => String(t));

  if (rawTitle !== undefined) studyClass.title = String(rawTitle).trim();
  if (slug !== undefined) studyClass.slug = slugify(slug);
  if (image !== undefined) studyClass.image = image ? String(image).trim() : '';
  if (description !== undefined) studyClass.description = description ? String(description).trim() : '';
  if (subjects !== undefined) studyClass.subjects = normalizeObjectIdArray(subjects);
  if (topics !== undefined) studyClass.topics = normalizeObjectIdArray(topics);
  if (order !== undefined) studyClass.order = Number(order) || 0;

  await studyClass.save();

  if (topics !== undefined || rawTitle !== undefined) {
    await syncTopicsForClass(studyClass, prevTopicIds);
  }

  const populated = await StudyClass.findById(studyClass._id)
    .populate('subjects', 'name slug')
    .populate('topics', 'name slug subject subject_name order')
    .lean();

  res.status(200).json(new ApiResponse(200, populated, 'Class updated successfully'));
});

export const deleteClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const studyClass = await StudyClass.findById(id);
  if (!studyClass) {
    throw new ApiError(404, 'Class not found');
  }

  const prevTopicIds = (studyClass.topics || []).map((t) => String(t));
  await StudyClass.findByIdAndDelete(id);

  // Clean up references on Topics
  await Topic.updateMany(
    { _id: { $in: prevTopicIds } },
    { $pull: { study_classes: studyClass._id } }
  );
  await Topic.updateMany(
    { study_class: studyClass._id },
    { $set: { study_class: null, study_class_name: '' } }
  );

  res.status(200).json(new ApiResponse(200, null, 'Class deleted successfully'));
});

export const bulkActionClasses = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'No classes selected');
  }

  if (action === 'delete') {
    const cleanIds = normalizeObjectIdArray(ids);
    await StudyClass.deleteMany({ _id: { $in: cleanIds } });
    await Topic.updateMany(
      { study_classes: { $in: cleanIds } },
      { $pull: { study_classes: { $in: cleanIds } } }
    );
    await Topic.updateMany(
      { study_class: { $in: cleanIds } },
      { $set: { study_class: null, study_class_name: '' } }
    );
    return res.status(200).json(new ApiResponse(200, null, `Deleted ${cleanIds.length} classes`));
  }

  throw new ApiError(400, 'Invalid bulk action');
});

