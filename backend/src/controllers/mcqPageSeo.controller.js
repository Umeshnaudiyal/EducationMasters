import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import { McqPageSeo, State, Exam, Subject, Topic, Question } from '../models/index.js';
import { cleanHtmlContent } from '../utils/cleanHtml.js';

/**
 * Public: Get SEO & Custom Content for a specific MCQ page
 * Matches by exact `key` OR by query params: state, exam, subject, type
 */
export const getMcqPageSeoByKey = asyncHandler(async (req, res) => {
  let { key, state: stateSlug, exam: examSlug, topic: topicSlug, subject: subjectSlug, slug, language, lang, type } = req.query;

  const isHindi = ['hindi', 'hi'].includes(String(language || lang || '').toLowerCase().trim());

  // Auto-detect slug if generic slug is provided without specific taxonomy parameters
  if (slug && !stateSlug && !examSlug && !subjectSlug && !topicSlug) {
    const cleanSlug = String(slug).toLowerCase().trim();
    if (type === 'state') {
      stateSlug = cleanSlug;
    } else if (type === 'exam') {
      examSlug = cleanSlug;
    } else if (type === 'subject') {
      subjectSlug = cleanSlug;
    } else if (type === 'topic') {
      topicSlug = cleanSlug;
    } else {
      const cleanName = cleanSlug.replace(/-/g, ' ');
      const sDoc = await State.findOne({
        $or: [{ slug: cleanSlug }, { name: new RegExp(`^${cleanName}$`, 'i') }],
      }).select('_id slug');

      if (sDoc) {
        stateSlug = sDoc.slug || cleanSlug;
      } else {
        const eDoc = await Exam.findOne({
          $or: [{ slug: cleanSlug }, { name: new RegExp(`^${cleanName}$`, 'i') }],
        }).select('_id slug');

        if (eDoc) {
          examSlug = eDoc.slug || cleanSlug;
        } else {
          subjectSlug = cleanSlug;
        }
      }
    }
  }

  let queryKey = (key || '').toLowerCase().trim();

  if (!queryKey) {
    if (subjectSlug && stateSlug && topicSlug) {
      queryKey = `subject_state_topic:${subjectSlug.toLowerCase().trim()}:${stateSlug.toLowerCase().trim()}:${topicSlug.toLowerCase().trim()}`;
    } else if (subjectSlug && stateSlug) {
      queryKey = `subject_state:${subjectSlug.toLowerCase().trim()}:${stateSlug.toLowerCase().trim()}`;
    } else if (subjectSlug && topicSlug) {
      queryKey = `subject_topic:${subjectSlug.toLowerCase().trim()}:${topicSlug.toLowerCase().trim()}`;
    } else if (stateSlug && topicSlug) {
      queryKey = `state_topic:${stateSlug.toLowerCase().trim()}:${topicSlug.toLowerCase().trim()}`;
    } else if (stateSlug && examSlug) {
      queryKey = `state_exam:${stateSlug.toLowerCase().trim()}:${examSlug.toLowerCase().trim()}`;
    } else if (stateSlug) {
      queryKey = `state:${stateSlug.toLowerCase().trim()}`;
    } else if (examSlug) {
      queryKey = `exam:${examSlug.toLowerCase().trim()}`;
    } else if (subjectSlug) {
      queryKey = `subject:${subjectSlug.toLowerCase().trim()}`;
    } else if (topicSlug) {
      queryKey = `topic:${topicSlug.toLowerCase().trim()}`;
    }
  }

  let seoDoc = null;
  if (queryKey) {
    if (isHindi) {
      // First try language-specific key (e.g. subject:general-knowledge:hindi)
      seoDoc = await McqPageSeo.findOne({
        $or: [
          { page_key: `${queryKey}:hindi` },
          { page_key: `${queryKey}:hi` },
          { page_key: queryKey, language: /hindi|hi/i },
        ],
        is_active: true,
      })
        .populate('state', 'name slug')
        .populate('exam', 'name slug')
        .populate('subject', 'name slug')
        .populate('topic', 'name slug')
        .lean();
    } else {
      // English page: Look for base key or explicit english key
      seoDoc = await McqPageSeo.findOne({
        $or: [
          { page_key: queryKey },
          { page_key: `${queryKey}:en` },
          { page_key: `${queryKey}:english` },
        ],
        is_active: true,
      })
        .populate('state', 'name slug')
        .populate('exam', 'name slug')
        .populate('subject', 'name slug')
        .populate('topic', 'name slug')
        .lean();
    }
  }

  // Calculate dynamic live question count matching question.controller.js logic
  const questionCountQuery = { status: 'Published', deleted_at: null };
  const andClauses = [];

  let sDoc = null;
  if (stateSlug) {
    const cleanState = String(stateSlug).replace(/-/g, ' ');
    sDoc = await State.findOne({
      $or: [{ slug: stateSlug.toLowerCase().trim() }, { name: new RegExp(`^${cleanState}$`, 'i') }],
    }).select('_id name slug image mcq_title mcq_title_hi description description_hi about_state seo seo_hi tab_contents');
    if (sDoc) {
      andClauses.push({
        $or: [
          { state: sDoc._id },
          { state_name: { $regex: sDoc.name, $options: 'i' } },
          { state_name: { $regex: cleanState, $options: 'i' } },
        ],
      });
    } else {
      andClauses.push({ state_name: { $regex: cleanState, $options: 'i' } });
    }
  }
  let eDoc = null;
  if (examSlug) {
    const cleanExam = String(examSlug).replace(/-/g, ' ');
    eDoc = await Exam.findOne({
      $or: [{ slug: examSlug.toLowerCase().trim() }, { name: new RegExp(`^${cleanExam}$`, 'i') }],
    }).select('_id name slug mcq_title mcq_title_hi description description_hi top_description bottom_description seo seo_hi');
    if (eDoc) {
      andClauses.push({
        $or: [
          { examinations: eDoc._id },
          { examination_names: { $in: [new RegExp(cleanExam, 'i'), new RegExp(examSlug, 'i')] } },
        ],
      });
    } else {
      andClauses.push({ examination_names: { $in: [new RegExp(cleanExam, 'i'), new RegExp(examSlug, 'i')] } });
    }
  }
  let topicDoc = null;
  if (topicSlug) {
    const cleanTopic = String(topicSlug).replace(/-/g, ' ');
    try {
      topicDoc = await Topic.findOne({
        $or: [{ slug: topicSlug.toLowerCase().trim() }, { name: new RegExp(`^${cleanTopic}$`, 'i') }],
      }).select('_id name slug description seo');
    } catch (err) {
      console.warn('Error finding Topic document in mcqPageSeo:', err);
    }
    const topicConditions = [
      { topic_name: { $regex: cleanTopic, $options: 'i' } },
      { content: { $regex: `\\b${cleanTopic}\\b`, $options: 'i' } },
    ];
    if (topicDoc) {
      topicConditions.unshift({ topic: topicDoc._id });
    }
    if (cleanTopic.endsWith('s')) {
      topicConditions.push({ topic_name: { $regex: cleanTopic.slice(0, -1), $options: 'i' } });
    } else {
      topicConditions.push({ topic_name: { $regex: `${cleanTopic}s`, $options: 'i' } });
    }
    andClauses.push({ $or: topicConditions });
  }
  let subDoc = null;
  if (subjectSlug) {
    const cleanSub = String(subjectSlug).replace(/-/g, ' ');
    subDoc = await Subject.findOne({
      $or: [{ slug: subjectSlug.toLowerCase().trim() }, { name: new RegExp(`^${cleanSub}$`, 'i') }],
    }).select('_id name slug mcq_title mcq_title_hi description description_hi seo seo_hi');
    if (subDoc) {
      andClauses.push({
        $or: [
          { subject: subDoc._id },
          { subject_name: { $regex: subDoc.name, $options: 'i' } },
          { subject_name: { $regex: cleanSub, $options: 'i' } },
        ],
      });
    } else {
      andClauses.push({ subject_name: { $regex: cleanSub, $options: 'i' } });
    }
  }
  if (isHindi) {
    questionCountQuery.language = { $regex: 'hindi', $options: 'i' };
  } else if (language && ['english', 'en'].includes(String(language).toLowerCase().trim())) {
    questionCountQuery.language = { $regex: 'english', $options: 'i' };
  }

  if (andClauses.length > 0) {
    questionCountQuery.$and = andClauses;
  }

  // Automatic Taxonomy fallback if no explicit McqPageSeo record exists
  let activeTaxonomyDoc = null;
  if (subjectSlug && stateSlug && topicSlug) {
    activeTaxonomyDoc = topicDoc; // NEVER fall back to subject or state doc for combo pages
  } else if (subjectSlug && stateSlug) {
    activeTaxonomyDoc = null; // Leave null so frontend generates accurate Subject + State metadata
  } else if (subjectSlug && topicSlug) {
    activeTaxonomyDoc = topicDoc; // NEVER fall back to subject doc for subject_topic
  } else if (stateSlug && topicSlug) {
    activeTaxonomyDoc = topicDoc; // NEVER fall back to state doc for state_topic
  } else if (stateSlug && examSlug) {
    activeTaxonomyDoc = eDoc; // NEVER fall back to state doc for state_exam
  } else if (stateSlug) {
    activeTaxonomyDoc = sDoc;
  } else if (examSlug) {
    activeTaxonomyDoc = eDoc;
  } else if (subjectSlug) {
    activeTaxonomyDoc = subDoc;
  } else if (topicSlug) {
    activeTaxonomyDoc = topicDoc;
  }
  if (!seoDoc && activeTaxonomyDoc) {
    const isHi = isHindi;
    const mcqTab = activeTaxonomyDoc.tab_contents?.mcq || null;
    const docSeo = isHi
      ? (mcqTab?.seo_hi?.meta_title || mcqTab?.seo_hi?.custom_h1
          ? mcqTab.seo_hi
          : activeTaxonomyDoc.seo_hi || {})
      : (mcqTab?.seo?.meta_title || mcqTab?.seo?.custom_h1 || mcqTab?.seo?.meta_description
          ? mcqTab.seo
          : activeTaxonomyDoc.seo || {});

    const customH1 = isHi
      ? (mcqTab?.title_hi || activeTaxonomyDoc.mcq_title_hi || docSeo.custom_h1 || activeTaxonomyDoc.seo_hi?.custom_h1 || '')
      : (mcqTab?.title || activeTaxonomyDoc.mcq_title || docSeo.custom_h1 || activeTaxonomyDoc.seo?.custom_h1 || '');

    const topHtml = isHi
      ? (mcqTab?.top_description_hi || activeTaxonomyDoc.description_hi || '')
      : (mcqTab?.top_description || activeTaxonomyDoc.description || activeTaxonomyDoc.top_description || activeTaxonomyDoc.about_state || '');

    const bottomHtml = isHi
      ? (mcqTab?.bottom_description_hi || '')
      : (mcqTab?.bottom_description || activeTaxonomyDoc.bottom_description || '');
    const metaTitle = isHi
      ? (docSeo.meta_title || activeTaxonomyDoc.seo_hi?.meta_title || '')
      : (docSeo.meta_title || activeTaxonomyDoc.seo?.meta_title || '');
    const metaDescription = isHi
      ? (docSeo.meta_description || activeTaxonomyDoc.seo_hi?.meta_description || '')
      : (docSeo.meta_description || activeTaxonomyDoc.seo?.meta_description || '');
    const metaKeywords = isHi
      ? (docSeo.meta_keywords || activeTaxonomyDoc.seo_hi?.meta_keywords || '')
      : (docSeo.meta_keywords || activeTaxonomyDoc.seo?.meta_keywords || '');
    const featuredImage = mcqTab?.featured_image || activeTaxonomyDoc.image || '';
    const subtitle = mcqTab?.subtitle || '';

    if (customH1 || topHtml || bottomHtml || metaTitle || metaDescription || metaKeywords || featuredImage || subtitle) {
      seoDoc = {
        custom_h1: customH1,
        subtitle,
        featured_image: featuredImage,
        top_content_html: topHtml,
        bottom_content_html: bottomHtml,
        meta_title: metaTitle,
        meta_description: metaDescription,
        meta_keywords: metaKeywords,
        allow_indexing: docSeo.allow_indexing ?? true,
        source: 'taxonomy_model',
      };
    }
  } else if (seoDoc && activeTaxonomyDoc) {
    // If McqPageSeo override exists, fill in empty fields from taxonomy_model gracefully
    const isHi = isHindi;
    const mcqTab = activeTaxonomyDoc.tab_contents?.mcq || null;
    const docSeo = isHi
      ? (mcqTab?.seo_hi?.meta_title || mcqTab?.seo_hi?.custom_h1
          ? mcqTab.seo_hi
          : activeTaxonomyDoc.seo_hi || {})
      : (mcqTab?.seo?.meta_title || mcqTab?.seo?.custom_h1 || mcqTab?.seo?.meta_description
          ? mcqTab.seo
          : activeTaxonomyDoc.seo || {});
    if (!seoDoc.custom_h1) {
      seoDoc.custom_h1 = isHi
        ? (mcqTab?.title_hi || activeTaxonomyDoc.mcq_title_hi || docSeo.custom_h1 || activeTaxonomyDoc.seo_hi?.custom_h1 || '')
        : (mcqTab?.title || activeTaxonomyDoc.mcq_title || docSeo.custom_h1 || activeTaxonomyDoc.seo?.custom_h1 || '');
    }
    if (!seoDoc.top_content_html) {
      seoDoc.top_content_html = isHi
        ? (mcqTab?.top_description_hi || activeTaxonomyDoc.description_hi || '')
        : (mcqTab?.top_description || activeTaxonomyDoc.description || activeTaxonomyDoc.top_description || activeTaxonomyDoc.about_state || '');
    }
    if (!seoDoc.bottom_content_html) {
      seoDoc.bottom_content_html = isHi
        ? (mcqTab?.bottom_description_hi || '')
        : (mcqTab?.bottom_description || activeTaxonomyDoc.bottom_description || '');
    }
    if (!seoDoc.featured_image) {
      seoDoc.featured_image = mcqTab?.featured_image || activeTaxonomyDoc.image || '';
    }
    if (!seoDoc.subtitle && mcqTab?.subtitle) {
      seoDoc.subtitle = mcqTab.subtitle;
    }
    if (!seoDoc.meta_title) {
      seoDoc.meta_title = isHi ? (docSeo.meta_title || activeTaxonomyDoc.seo_hi?.meta_title || '') : (docSeo.meta_title || activeTaxonomyDoc.seo?.meta_title || '');
    }
    if (!seoDoc.meta_description) {
      seoDoc.meta_description = isHi ? (docSeo.meta_description || activeTaxonomyDoc.seo_hi?.meta_description || '') : (docSeo.meta_description || activeTaxonomyDoc.seo?.meta_description || '');
    }
    if (!seoDoc.meta_keywords) {
      seoDoc.meta_keywords = isHi ? (docSeo.meta_keywords || activeTaxonomyDoc.seo_hi?.meta_keywords || '') : (docSeo.meta_keywords || activeTaxonomyDoc.seo?.meta_keywords || '');
    }
  }

  const liveQuestionCount = await Question.countDocuments(questionCountQuery);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        seo: seoDoc || null,
        page_key: queryKey,
        question_count: liveQuestionCount,
        has_custom_override: Boolean(seoDoc),
      },
      'MCQ page SEO data retrieved'
    )
  );
});

/**
 * Edu-Admin: List all MCQ Page SEO overrides with pagination & filter
 */

export const listMcqPageSeos = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();
  const pageType = req.query.type || req.query.page_type || '';

  const query = {};
  if (pageType && pageType !== 'all') {
    query.page_type = pageType;
  }

  if (search) {
    query.$or = [
      { page_key: { $regex: search, $options: 'i' } },
      { custom_h1: { $regex: search, $options: 'i' } },
      { meta_title: { $regex: search, $options: 'i' } },
      { state_name: { $regex: search, $options: 'i' } },
      { exam_name: { $regex: search, $options: 'i' } },
      { subject_name: { $regex: search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    McqPageSeo.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('state', 'name slug')
      .populate('exam', 'name slug')
      .populate('subject', 'name slug')
      .populate('topic', 'name slug')
      .lean(),
    McqPageSeo.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: items,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

/**
 * Edu-Admin: Upsert (Create or Update) MCQ Page SEO record
 */
export const upsertMcqPageSeo = asyncHandler(async (req, res) => {
  const {
    page_type,
    page_key,
    state,
    state_slug,
    state_name,
    exam,
    exam_slug,
    exam_name,
    topic,
    topic_slug,
    topic_name,
    subject,
    subject_slug,
    subject_name,
    custom_h1,
    meta_title,
    meta_description,
    meta_keywords,
    canonical_url,
    top_content_html,
    bottom_content_html,
    faqs,
    featured_filter,
    is_active,
  } = req.body;

  let computedKey = (page_key || '').toLowerCase().trim();
  if (!computedKey) {
    if (page_type === 'state_topic' && state_slug && topic_slug) {
      computedKey = `state_topic:${state_slug.toLowerCase().trim()}:${topic_slug.toLowerCase().trim()}`;
    } else if (page_type === 'state_exam' && state_slug && exam_slug) {
      computedKey = `state_exam:${state_slug.toLowerCase().trim()}:${exam_slug.toLowerCase().trim()}`;
    } else if (page_type === 'state' && state_slug) {
      computedKey = `state:${state_slug.toLowerCase().trim()}`;
    } else if (page_type === 'exam' && exam_slug) {
      computedKey = `exam:${exam_slug.toLowerCase().trim()}`;
    } else if (page_type === 'subject' && subject_slug) {
      computedKey = `subject:${subject_slug.toLowerCase().trim()}`;
    } else {
      throw new ApiError(400, 'A valid page_key or taxonomy slugs must be provided');
    }
  }

  const updateData = {
    page_type: page_type || 'custom',
    page_key: computedKey,
    state: state || null,
    state_slug: state_slug ? state_slug.toLowerCase().trim() : '',
    state_name: state_name || '',
    exam: exam || null,
    exam_slug: exam_slug ? exam_slug.toLowerCase().trim() : '',
    exam_name: exam_name || '',
    topic: topic || null,
    topic_slug: topic_slug ? topic_slug.toLowerCase().trim() : '',
    topic_name: topic_name || '',
    subject: subject || null,
    subject_slug: subject_slug ? subject_slug.toLowerCase().trim() : '',
    subject_name: subject_name || '',
    custom_h1: custom_h1 ? custom_h1.trim() : '',
    meta_title: meta_title ? meta_title.trim() : '',
    meta_description: meta_description ? meta_description.trim() : '',
    meta_keywords: meta_keywords ? meta_keywords.trim() : '',
    canonical_url: canonical_url ? canonical_url.trim() : '',
    top_content_html: top_content_html ? cleanHtmlContent(top_content_html) : '',
    bottom_content_html: bottom_content_html ? cleanHtmlContent(bottom_content_html) : '',
    faqs: Array.isArray(faqs) ? faqs.filter((f) => f.question && f.answer) : [],
    featured_filter: featured_filter || { min_years: 0, repeat_only: false },
    is_active: is_active !== undefined ? Boolean(is_active) : true,
    updated_by: req.user?._id || null,
  };

  const doc = await McqPageSeo.findOneAndUpdate(
    { page_key: computedKey },
    {
      $set: updateData,
      $setOnInsert: { author: req.user?._id || null },
    },
    { new: true, upsert: true }
  );

  res.status(200).json(new ApiResponse(200, doc, 'MCQ Page SEO saved successfully'));
});

/**
 * Edu-Admin: Delete MCQ Page SEO override
 */
export const deleteMcqPageSeo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  if (isObjectId) {
    await McqPageSeo.findByIdAndDelete(id);
  } else {
    await McqPageSeo.findOneAndDelete({ page_key: id.toLowerCase().trim() });
  }

  res.status(200).json(new ApiResponse(200, null, 'MCQ Page SEO override removed'));
});

