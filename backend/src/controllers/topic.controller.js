import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import Topic from '../models/topic.model.js';
import StudyClass from '../models/studyClass.model.js';
import Subject from '../models/subject.model.js';
import TopicGroup from '../models/topicGroup.model.js';
import Question from '../models/question.model.js';
import State from '../models/state.model.js';
import TopicPlan from '../models/topicPlan.model.js';
import { ensureDefaultTopicPlan } from './topicPlan.controller.js';
import { getPublishedStatusFilter } from '../utils/publishFilter.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeIdArray = (values = [], primaryId = null) => {
  const seen = new Set();
  const out = [];
  const candidates = Array.isArray(values) ? [...values] : [];
  if (primaryId) candidates.unshift(primaryId);
  for (const val of candidates) {
    const raw = val && typeof val === 'object' ? val._id || val.id : val;
    const str = String(raw || '').trim();
    if (OBJECT_ID_REGEX.test(str) && !seen.has(str)) {
      seen.add(str);
      out.push(str);
    }
  }
  return out;
};

const syncTopicClassesOnStudyClasses = async (topicDoc, prevClassIds = []) => {
  const nextClassIds = normalizeIdArray(topicDoc.study_classes, topicDoc.study_class);
  const nextSet = new Set(nextClassIds);
  const prevSet = new Set((prevClassIds || []).map((id) => String(id)));

  const addedIds = nextClassIds.filter((id) => !prevSet.has(id));
  const removedIds = Array.from(prevSet).filter((id) => !nextSet.has(id));

  if (addedIds.length > 0) {
    await StudyClass.updateMany(
      { _id: { $in: addedIds } },
      { $addToSet: { topics: topicDoc._id } }
    );
  }
  if (removedIds.length > 0) {
    await StudyClass.updateMany(
      { _id: { $in: removedIds } },
      { $pull: { topics: topicDoc._id } }
    );
  }
};

const validateTopicData = async (data, { isNew = false, currentId = null } = {}) => {
  const errors = {};

  if (isNew || data.name !== undefined) {
    const name = String(data.name || '').trim();
    if (!name) {
      errors.name = 'Topic name is required';
    } else if (name.length < 2) {
      errors.name = 'Topic name must be at least 2 characters long';
    } else if (name.length > 200) {
      errors.name = 'Topic name cannot exceed 200 characters';
    }
  }

  if (isNew || data.slug !== undefined) {
    const slugValidation = await validateUniqueSlug(Topic, {
      slug: data.slug,
      fallbackText: data.name,
      currentId,
      modelLabel: 'topic',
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

const mergeUniqueTopics = (topicDocs = [], extraNames = [], search = '') => {
  const bySlug = new Map();
  const normalizedSearch = search.toLowerCase();

  for (const doc of topicDocs) {
    const name = String(doc?.name || '').trim();
    const slug = String(doc?.slug || slugify(name)).toLowerCase().trim();
    if (!name || !slug) continue;
    if (normalizedSearch && !name.toLowerCase().includes(normalizedSearch) && !slug.includes(normalizedSearch)) {
      continue;
    }
    if (!bySlug.has(slug)) {
      bySlug.set(slug, { ...doc, name, slug });
    }
  }

  for (const rawName of extraNames) {
    const name = String(rawName || '').trim();
    const slug = slugify(name);
    if (!name || !slug) continue;
    if (normalizedSearch && !name.toLowerCase().includes(normalizedSearch) && !slug.includes(normalizedSearch)) {
      continue;
    }
    if (!bySlug.has(slug)) {
      bySlug.set(slug, {
        _id: `qtopic:${slug}`,
        name,
        slug,
      });
    }
  }

  return Array.from(bySlug.values()).sort((a, b) => a.name.localeCompare(b.name));
};

export const getTopics = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();
  const subjectFilter = (req.query.subject || '').trim();
  const classFilter = (req.query.class || req.query.study_class || '').trim();
  const stateFilter = (req.query.state || '').trim();
  const includeQuestionTopics = String(req.query.includeQuestionTopics || '').toLowerCase() === 'true';

  const andClauses = [];
  if (search) {
    const safeSearch = escapeRegex(search);
    andClauses.push({
      $or: [
        { name: { $regex: safeSearch, $options: 'i' } },
        { slug: { $regex: safeSearch, $options: 'i' } },
        { subject_name: { $regex: safeSearch, $options: 'i' } },
        { study_class_name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ],
    });
  }

  let subjectDoc = null;
  let subjectClauses = [];
  if (subjectFilter && subjectFilter !== 'all') {
    if (/^[0-9a-fA-F]{24}$/.test(subjectFilter)) {
      subjectDoc = await Subject.findById(subjectFilter).select('_id name slug').lean();
      subjectClauses = [{ subject: subjectFilter }];
    } else {
      const cleanSub = subjectFilter.replace(/-/g, ' ');
      subjectDoc = await Subject.findOne({
        $or: [
          { slug: subjectFilter.toLowerCase() },
          { name: new RegExp(`^${escapeRegex(cleanSub)}$`, 'i') },
        ],
      }).select('_id name slug').lean();

      subjectClauses = [
        { subject_name: { $regex: escapeRegex(cleanSub), $options: 'i' } },
        { subject_name: { $regex: escapeRegex(subjectFilter), $options: 'i' } },
      ];
      if (subjectDoc) {
        subjectClauses.unshift({ subject: subjectDoc._id });
        subjectClauses.push({ subject_name: { $regex: `^${escapeRegex(subjectDoc.name)}$`, $options: 'i' } });
      }
    }
    andClauses.push({ $or: subjectClauses });
  }

  if (classFilter && classFilter !== 'all') {
    const classDoc = OBJECT_ID_REGEX.test(classFilter)
      ? await StudyClass.findById(classFilter).select('_id title slug topics').lean()
      : await StudyClass.findOne({ slug: classFilter.toLowerCase() }).select('_id title slug topics').lean();

    if (!classDoc) {
      return res.status(200).json({
        success: true,
        data: [],
        total: 0,
        page,
        pages: 1,
      });
    }

    const classOr = [
      { study_class: classDoc._id },
      { study_classes: classDoc._id },
    ];
    if (Array.isArray(classDoc.topics) && classDoc.topics.length > 0) {
      classOr.push({ _id: { $in: classDoc.topics } });
    }
    andClauses.push({ $or: classOr });
  }

  const query = andClauses.length > 0 ? { $and: andClauses } : {};

  if ((stateFilter && stateFilter !== 'all') || includeQuestionTopics) {
    const questionQuery = { status: getPublishedStatusFilter(), deleted_at: null };
    const questionAnd = [];

    if (subjectClauses.length > 0) {
      questionAnd.push({ $or: subjectClauses });
    }

    if (stateFilter && stateFilter !== 'all') {
      if (/^[0-9a-fA-F]{24}$/.test(stateFilter)) {
        questionAnd.push({ state: stateFilter });
      } else {
        const cleanState = stateFilter.replace(/-/g, ' ');
        const stateDoc = await State.findOne({
          $or: [
            { slug: stateFilter.toLowerCase() },
            { name: new RegExp(`^${escapeRegex(cleanState)}$`, 'i') },
          ],
        }).select('_id name slug').lean();

        const stateOr = [
          { state_name: { $regex: escapeRegex(cleanState), $options: 'i' } },
          { state_name: { $regex: escapeRegex(stateFilter), $options: 'i' } },
        ];
        if (stateDoc) {
          stateOr.unshift({ state: stateDoc._id });
          stateOr.push({ state_name: { $regex: `^${escapeRegex(stateDoc.name)}$`, $options: 'i' } });
        }
        questionAnd.push({ $or: stateOr });
      }
    }

    if (questionAnd.length > 0) {
      questionQuery.$and = questionAnd;
    }

    const hasState = Boolean(stateFilter && stateFilter !== 'all');
    const [baseTopics, qTopicIds, qTopicNames] = await Promise.all([
      hasState
        ? Promise.resolve([])
        : Topic.find(query)
          .populate('subject', 'name slug')
          .populate('topic_group', 'name slug')
          .populate('study_class', 'title slug')
          .populate('study_classes', 'title slug')
          .sort({ order: 1, sql_id: 1, name: 1 })
          .lean(),
      Question.distinct('topic', questionQuery),
      Question.distinct('topic_name', questionQuery),
    ]);

    const validTopicIds = (qTopicIds || []).filter(Boolean);
    const linkedQuestionTopics = validTopicIds.length > 0
      ? await Topic.find({ _id: { $in: validTopicIds } })
        .populate('subject', 'name slug')
        .populate('topic_group', 'name slug')
        .populate('study_class', 'title slug')
        .populate('study_classes', 'title slug')
        .lean()
      : [];

    const merged = mergeUniqueTopics([...baseTopics, ...linkedQuestionTopics], qTopicNames, search);
    const total = merged.length;
    const paged = merged.slice(skip, skip + limit);

    return res.status(200).json({
      success: true,
      data: paged,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
    });
  }

  const [topics, total] = await Promise.all([
    Topic.find(query)
      .populate('subject', 'name slug')
      .populate('topic_group', 'name slug')
      .populate('study_class', 'title slug')
      .populate('study_classes', 'title slug')
      .populate('topic_plan', 'name slug price validityLabel durationType')
      .sort({ order: 1, sql_id: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Topic.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: topics,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

export const getTopicById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  const topic = isObjectId
    ? await Topic.findById(id)
      .populate('subject')
      .populate('topic_group')
      .populate('study_class', 'title slug image description')
      .populate('study_classes', 'title slug image description')
      .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge description features')
      .lean()
    : await Topic.findOne({ slug: id })
      .populate('subject')
      .populate('topic_group')
      .populate('study_class', 'title slug image description')
      .populate('study_classes', 'title slug image description')
      .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge description features')
      .lean();

  if (!topic) {
    throw new ApiError(404, 'Topic not found');
  }

  res.status(200).json(new ApiResponse(200, topic, 'Topic retrieved successfully'));
});

export const createTopic = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    subject,
    subject_id,
    topic_group,
    topic_group_id,
    study_class,
    study_classes,
    order,
    is_locked,
    topic_plan,
    image,
    description,
    seo,
  } = req.body;

  const validation = await validateTopicData(req.body, { isNew: true });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const cleanSlug = slug ? slugify(slug) : slugify(name);
  const highest = await Topic.findOne({ sql_id: { $ne: null } }).sort({ sql_id: -1 }).select('sql_id').lean();
  const nextSqlId = (highest?.sql_id || 0) + 1;

  let resolvedSubjectName = '';
  let resolvedSubjectId = null;
  if (subject && /^[0-9a-fA-F]{24}$/.test(String(subject))) {
    const sDoc = await Subject.findById(subject);
    if (sDoc) {
      resolvedSubjectId = sDoc._id;
      resolvedSubjectName = sDoc.name;
    }
  }

  let resolvedGroupName = '';
  let resolvedGroupId = null;
  if (topic_group && /^[0-9a-fA-F]{24}$/.test(String(topic_group))) {
    const gDoc = await TopicGroup.findById(topic_group);
    if (gDoc) {
      resolvedGroupId = gDoc._id;
      resolvedGroupName = gDoc.name;
    }
  }

  const normalizedClassIds = normalizeIdArray(study_classes, study_class);
  let resolvedPrimaryClassId = normalizedClassIds[0] || null;
  let resolvedClassName = '';
  if (resolvedPrimaryClassId) {
    const cDoc = await StudyClass.findById(resolvedPrimaryClassId).select('title').lean();
    if (cDoc) {
      resolvedClassName = cDoc.title;
    } else {
      resolvedPrimaryClassId = null;
    }
  }

  let resolvedPlanId = null;
  if (topic_plan && OBJECT_ID_REGEX.test(String(topic_plan?._id || topic_plan))) {
    resolvedPlanId = String(topic_plan?._id || topic_plan);
  }

  const topic = await Topic.create({
    sql_id: nextSqlId,
    name: name.trim(),
    slug: cleanSlug,
    subject: resolvedSubjectId,
    subject_id: subject_id ? Number(subject_id) : undefined,
    subject_name: resolvedSubjectName,
    topic_group: resolvedGroupId,
    topic_group_id: topic_group_id ? Number(topic_group_id) : undefined,
    topic_group_name: resolvedGroupName,
    study_class: resolvedPrimaryClassId,
    study_classes: normalizedClassIds,
    study_class_name: resolvedClassName,
    order: Number(order) || 0,
    is_locked: Boolean(is_locked),
    topic_plan: resolvedPlanId,
    image: image ? image.trim() : '',
    description: description || '',
    seo: {
      allow_indexing: seo?.allow_indexing !== undefined ? Boolean(seo.allow_indexing) : true,
      meta_title: seo?.meta_title || name.trim(),
      meta_keywords: seo?.meta_keywords || '',
      meta_description: seo?.meta_description || description || '',
    },
  });

  if (normalizedClassIds.length > 0) {
    await syncTopicClassesOnStudyClasses(topic, []);
  }

  const populated = await Topic.findById(topic._id)
    .populate('subject', 'name slug')
    .populate('topic_group', 'name slug')
    .populate('study_class', 'title slug')
    .populate('study_classes', 'title slug')
    .populate('topic_plan', 'name slug price validityLabel durationType')
    .lean();

  res.status(201).json(new ApiResponse(201, populated, 'Topic created successfully'));
});

export const updateTopic = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const topic = await Topic.findById(id);
  if (!topic) {
    throw new ApiError(404, 'Topic not found');
  }

  const validation = await validateTopicData(req.body, { isNew: false, currentId: topic._id });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const prevClassIds = normalizeIdArray(topic.study_classes, topic.study_class);
  const {
    name,
    slug,
    subject,
    topic_group,
    study_class,
    study_classes,
    order,
    is_locked,
    topic_plan,
    image,
    description,
    seo,
  } = req.body;

  if (name !== undefined) topic.name = name.trim();
  if (slug !== undefined) topic.slug = slugify(slug);

  if (subject !== undefined) {
    const rawSub = typeof subject === 'object' && subject !== null ? subject._id : subject;
    if (rawSub && /^[0-9a-fA-F]{24}$/.test(String(rawSub))) {
      const sDoc = await Subject.findById(rawSub);
      topic.subject = sDoc ? sDoc._id : null;
      topic.subject_name = sDoc ? sDoc.name : '';
    } else {
      topic.subject = null;
      topic.subject_name = '';
    }
  }

  if (topic_group !== undefined) {
    const rawGroup = typeof topic_group === 'object' && topic_group !== null ? topic_group._id : topic_group;
    if (rawGroup && /^[0-9a-fA-F]{24}$/.test(String(rawGroup))) {
      const gDoc = await TopicGroup.findById(rawGroup);
      topic.topic_group = gDoc ? gDoc._id : null;
      topic.topic_group_name = gDoc ? gDoc.name : '';
    } else {
      topic.topic_group = null;
      topic.topic_group_name = '';
    }
  }

  const classFieldsProvided = study_classes !== undefined || study_class !== undefined;
  if (classFieldsProvided) {
    const rawPrimary = typeof study_class === 'object' && study_class !== null ? study_class._id : study_class;
    const normalizedClassIds = normalizeIdArray(
      study_classes !== undefined ? study_classes : topic.study_classes,
      rawPrimary
    );
    topic.study_classes = normalizedClassIds;
    const nextPrimary = rawPrimary && OBJECT_ID_REGEX.test(String(rawPrimary))
      ? String(rawPrimary)
      : (normalizedClassIds[0] || null);
    topic.study_class = nextPrimary;
    if (nextPrimary) {
      const cDoc = await StudyClass.findById(nextPrimary).select('title').lean();
      topic.study_class_name = cDoc ? cDoc.title : '';
    } else {
      topic.study_class_name = '';
    }
  }

  if (order !== undefined) topic.order = Number(order) || 0;
  if (is_locked !== undefined) topic.is_locked = Boolean(is_locked);
  if (topic_plan !== undefined) {
    const rawPlan = typeof topic_plan === 'object' && topic_plan !== null ? topic_plan._id : topic_plan;
    topic.topic_plan = rawPlan && OBJECT_ID_REGEX.test(String(rawPlan)) ? String(rawPlan) : null;
  }
  if (image !== undefined) topic.image = image ? image.trim() : '';
  if (description !== undefined) topic.description = description;

  if (seo) {
    topic.seo = {
      allow_indexing: seo.allow_indexing !== undefined ? Boolean(seo.allow_indexing) : topic.seo?.allow_indexing ?? true,
      meta_title: seo.meta_title !== undefined ? seo.meta_title : topic.seo?.meta_title ?? '',
      meta_keywords: seo.meta_keywords !== undefined ? seo.meta_keywords : topic.seo?.meta_keywords ?? '',
      meta_description: seo.meta_description !== undefined ? seo.meta_description : topic.seo?.meta_description ?? '',
    };
  }

  await topic.save();

  if (classFieldsProvided) {
    await syncTopicClassesOnStudyClasses(topic, prevClassIds);
  }

  const populated = await Topic.findById(topic._id)
    .populate('subject', 'name slug')
    .populate('topic_group', 'name slug')
    .populate('study_class', 'title slug')
    .populate('study_classes', 'title slug')
    .populate('topic_plan', 'name slug price validityLabel durationType')
    .lean();

  res.status(200).json(new ApiResponse(200, populated, 'Topic updated successfully'));
});

export const deleteTopic = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const topic = await Topic.findByIdAndDelete(id);
  if (!topic) {
    throw new ApiError(404, 'Topic not found');
  }
  await StudyClass.updateMany({ topics: topic._id }, { $pull: { topics: topic._id } });
  res.status(200).json(new ApiResponse(200, null, 'Topic deleted successfully'));
});

export const bulkActionTopics = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'No topics selected');
  }

  if (action === 'delete') {
    await Topic.deleteMany({ _id: { $in: ids } });
    await StudyClass.updateMany({ topics: { $in: ids } }, { $pull: { topics: { $in: ids } } });
    return res.status(200).json(new ApiResponse(200, null, `Deleted ${ids.length} topics`));
  }

  throw new ApiError(400, 'Invalid bulk action');
});

/**
 * Resolve complete Subject -> Class -> Topics Navigation + Current Topic + Referenced MCQs
 * GET /apis/v1/topics/study-view?subject=<slug>&class=<slug>&topic=<slug>
 */
export const getTopicStudyView = asyncHandler(async (req, res) => {
  const subjectParam = String(req.query.subject || '').trim();
  const classParam = String(req.query.class || req.query.study_class || '').trim();
  const topicParam = String(req.query.topic || '').trim();

  if (!subjectParam) {
    throw new ApiError(400, 'Subject parameter is required');
  }

  const subjectDoc = OBJECT_ID_REGEX.test(subjectParam)
    ? await Subject.findById(subjectParam).lean()
    : await Subject.findOne({
      $or: [
        { slug: subjectParam.toLowerCase() },
        { name: new RegExp(`^${escapeRegex(subjectParam.replace(/-/g, ' '))}$`, 'i') },
      ],
    }).lean();

  if (!subjectDoc) {
    throw new ApiError(404, 'Subject not found');
  }

  let classDoc = null;
  if (classParam) {
    classDoc = OBJECT_ID_REGEX.test(classParam)
      ? await StudyClass.findById(classParam).populate('subjects', 'name slug').lean()
      : await StudyClass.findOne({ slug: classParam.toLowerCase() }).populate('subjects', 'name slug').lean();

    if (!classDoc) {
      throw new ApiError(404, 'Class not found');
    }
  }

  let currentTopic = null;
  if (topicParam) {
    currentTopic = OBJECT_ID_REGEX.test(topicParam)
      ? await Topic.findById(topicParam)
        .populate('subject', 'name slug image')
        .populate('study_class', 'title slug image description')
        .populate('study_classes', 'title slug image description')
        .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge description features')
        .lean()
      : await Topic.findOne({ slug: topicParam.toLowerCase() })
        .populate('subject', 'name slug image')
        .populate('study_class', 'title slug image description')
        .populate('study_classes', 'title slug image description')
        .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge description features')
        .lean();

    if (!currentTopic) {
      throw new ApiError(404, 'Topic not found');
    }

    // If URL omitted class, infer primary class if available
    if (!classDoc) {
      const candidateClassId =
        currentTopic.study_class?._id ||
        (Array.isArray(currentTopic.study_classes) && currentTopic.study_classes[0]?._id) ||
        null;
      if (candidateClassId) {
        classDoc = await StudyClass.findById(candidateClassId).populate('subjects', 'name slug').lean();
      }
    }
  }

  // Fetch ordered topics belonging to this Subject + Class (or Subject fallback when no classDoc)
  let rawTopics = [];
  if (classDoc) {
    const classOr = [
      { study_class: classDoc._id },
      { study_classes: classDoc._id },
    ];
    if (Array.isArray(classDoc.topics) && classDoc.topics.length > 0) {
      classOr.push({ _id: { $in: classDoc.topics } });
    }
    rawTopics = await Topic.find({ $or: classOr })
      .select('_id name slug order is_locked topic_plan subject subject_name study_class study_classes')
      .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge')
      .sort({ order: 1, sql_id: 1, name: 1 })
      .lean();
  } else {
    rawTopics = await Topic.find({
      $or: [
        { subject: subjectDoc._id },
        { subject_name: new RegExp(`^${escapeRegex(subjectDoc.name)}$`, 'i') },
      ],
    })
      .select('_id name slug order is_locked topic_plan subject subject_name study_class study_classes')
      .populate('topic_plan', 'name slug price originalPrice validityLabel durationType badge')
      .sort({ order: 1, sql_id: 1, name: 1 })
      .lean();
  }

  const subjectIdStr = String(subjectDoc._id);
  const subjectNameLower = subjectDoc.name.toLowerCase();

  const matchesTopicSubject = (t) => {
    const tSubId = t.subject?._id ? String(t.subject._id) : String(t.subject || '');
    const tSubName = String(t.subject?.name || t.subject_name || '').trim().toLowerCase();
    if (!tSubId && !tSubName) return true;
    return tSubId === subjectIdStr || tSubName === subjectNameLower;
  };

  const topicsInClass = rawTopics.filter(matchesTopicSubject);

  // Verify Class is linked to Subject (either via Class.subjects OR via having Subject-matching topics)
  if (classDoc) {
    const linkedToSubject = Array.isArray(classDoc.subjects)
      && classDoc.subjects.some((s) => String(s._id || s) === subjectIdStr);
    if (!linkedToSubject && topicsInClass.length === 0) {
      throw new ApiError(404, 'Class not found for this subject');
    }
  }

  // Verify currentTopic belongs to this subject (and class if classDoc is specified)
  if (currentTopic) {
    if (!matchesTopicSubject(currentTopic)) {
      throw new ApiError(404, 'Topic does not belong to this subject');
    }
    if (classDoc) {
      const classIdStr = String(classDoc._id);
      const isInClassList = topicsInClass.some((t) => String(t._id) === String(currentTopic._id));
      const directMatch =
        String(currentTopic.study_class?._id || currentTopic.study_class || '') === classIdStr ||
        (Array.isArray(currentTopic.study_classes) &&
          currentTopic.study_classes.some((c) => String(c._id || c) === classIdStr)) ||
        (Array.isArray(classDoc.topics) && classDoc.topics.some((id) => String(id) === String(currentTopic._id)));
      if (!isInClassList && !directMatch) {
        throw new ApiError(404, 'Topic not found in this class');
      }
    }
  }

  // Fetch published MCQs referenced to currentTopic
  let mcqs = [];
  if (currentTopic) {
    const mcqOr = [{ topic: currentTopic._id }];
    if (currentTopic.name) {
      mcqOr.push({
        subject: subjectDoc._id,
        topic_name: new RegExp(`^${escapeRegex(currentTopic.name.trim())}$`, 'i'),
      });
    }
    mcqs = await Question.find({
      status: getPublishedStatusFilter(),
      deleted_at: null,
      $or: mcqOr,
    })
      .select('sql_id content instruction ans_info ans_info_image question_image marks negative language level options correct_answer topic topic_name')
      .sort({ sql_id: 1, createdAt: 1 })
      .limit(100)
      .lean();
  }

  const defaultTopicPlan = await ensureDefaultTopicPlan();
  const topicPlans = await TopicPlan.find({ isActive: true })
    .sort({ isDefault: -1, displayOrder: 1, price: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      subject: subjectDoc,
      studyClass: classDoc,
      topicsInClass,
      currentTopic,
      mcqs,
      defaultTopicPlan,
      topicPlans,
    },
  });
});
