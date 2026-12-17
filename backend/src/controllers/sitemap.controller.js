import {
  Job,
  Blog,
  Result,
  AdmitCard,
  Category,
  Department,
  Institute,
  CourseGuidePage,
  City,
  State,
  Subject,
  Exam,
  Question,
  Syllabus,
  McqPageSeo,
} from '../models/index.js';
import Tool from '../models/tool.model.js';
import ToolCategory from '../models/toolCategory.model.js';
import ToolSubCategory from '../models/toolSubCategory.model.js';
import { getPublishedStatusFilter } from '../utils/publishFilter.js';

const SITE_URL = 'https://educationmasters.in';

export const STATIC_PAGES = [
  // Exact pages from user reference screenshot
  { path: 'departments/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'expiring-jobs/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'privacy-policy/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'terms-of-service/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'editorial-policy/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'admit-cards/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'results/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'categories/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'subjects/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'blogs/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'institutes/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'author/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'contact-us/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'disclaimer/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'refer-and-earn/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-10T10:55:00+00:00' },
  { path: 'about-us/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-17T08:03:00+00:00' },
  { path: 'jobs/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-08-17T12:18:00+00:00' },
  { path: 'home/', priority: '0.5', changefreq: 'monthly', lastmod: '2022-09-14T18:30:00+00:00' },

  // Additional active website pages
  { path: '', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'jobs-expiring-in-30-days/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'syllabus/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'mock-tests/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'mock-test/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'mcq-questions/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'typing-test/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'leaderboard/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'authors/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'articles/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'article/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'terms-and-conditions/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'dmca/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'education/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'state/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'admit-card/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'result/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'category/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'department/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'search/', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-13T10:39:00+00:00' },
  { path: 'tools/', priority: '0.7', changefreq: 'weekly', lastmod: '2026-12-09T12:00:00+00:00' },
  { path: 'exam/', priority: '0.7', changefreq: 'weekly', lastmod: '2026-12-09T12:00:00+00:00' },
];

function formatIso(date) {
  if (!date) return new Date().toISOString();
  try {
    const d = new Date(date);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

function toAbsoluteMedia(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const val = raw.trim();
  if (!val) return null;
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  return `${SITE_URL}${val.startsWith('/') ? '' : '/'}${val}`;
}

function resolveMediaUrl(doc) {
  if (!doc) return null;
  if (doc.featuredImage && typeof doc.featuredImage === 'string' && doc.featuredImage.trim()) {
    return toAbsoluteMedia(doc.featuredImage);
  }
  if (doc.featured_image && typeof doc.featured_image === 'string' && doc.featured_image.trim()) {
    return toAbsoluteMedia(doc.featured_image);
  }
  if (doc.image && typeof doc.image === 'string' && doc.image.trim()) {
    return toAbsoluteMedia(doc.image);
  }
  if (doc.featured_media && typeof doc.featured_media === 'object') {
    const file = doc.featured_media.file;
    if (file && typeof file === 'string') {
      return toAbsoluteMedia(file);
    }
  }
  if (doc.logo && typeof doc.logo === 'string') {
    return toAbsoluteMedia(doc.logo);
  }
  return null;
}

function hasText(val) {
  return Boolean(val && String(val).replace(/<[^>]*>/g, '').trim().length > 0);
}

// ==========================================
// DATA-BACKED SITEMAP URL BUILDERS
// ==========================================

async function buildToolsSitemapUrls() {
  const [categories, subCategories, tools] = await Promise.all([
    ToolCategory.find({ isActive: true, 'seo.allowIndexing': { $ne: false } })
      .select('slug updatedAt')
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
    ToolSubCategory.find({ isActive: true, 'seo.allowIndexing': { $ne: false } })
      .select('slug category updatedAt')
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
    Tool.find({ isActive: true, status: 'published', 'seo.allowIndexing': { $ne: false } })
      .populate('category', 'slug isActive')
      .populate('subCategory', 'slug isActive')
      .select('slug category subCategory featuredImage updatedAt')
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
  ]);

  const activeTools = tools.filter(
    (t) =>
      t.category?.slug &&
      t.category?.isActive !== false &&
      (!t.subCategory || t.subCategory?.isActive !== false)
  );

  if (activeTools.length === 0) return [];

  const catIdsWithTools = new Set(activeTools.map((t) => String(t.category._id)));
  const subIdsWithTools = new Set(
    activeTools.filter((t) => t.subCategory?._id).map((t) => String(t.subCategory._id))
  );
  const catMap = new Map(categories.map((c) => [String(c._id), c]));

  const urls = [];
  const seen = new Set();
  const pushUrl = (entry) => {
    if (!entry?.loc || seen.has(entry.loc)) return;
    seen.add(entry.loc);
    urls.push(entry);
  };

  pushUrl({
    loc: `${SITE_URL}/tools/`,
    lastmod: formatIso(activeTools[0]?.updatedAt),
    changefreq: 'weekly',
    priority: '0.8',
    images: [],
  });

  for (const cat of categories) {
    if (!catIdsWithTools.has(String(cat._id))) continue;
    pushUrl({
      loc: `${SITE_URL}/tools/${cat.slug}/`,
      lastmod: formatIso(cat.updatedAt),
      changefreq: 'weekly',
      priority: '0.8',
      images: [],
    });
  }

  for (const sub of subCategories) {
    if (!subIdsWithTools.has(String(sub._id))) continue;
    const cat = catMap.get(String(sub.category));
    if (!cat?.slug) continue;
    pushUrl({
      loc: `${SITE_URL}/tools/${cat.slug}/${sub.slug}/`,
      lastmod: formatIso(sub.updatedAt),
      changefreq: 'weekly',
      priority: '0.7',
      images: [],
    });
  }

  for (const tool of activeTools) {
    const catSlug = tool.category.slug;
    const subSlug = tool.subCategory?.slug;
    const path =
      subSlug && subSlug !== tool.slug
        ? `/tools/${catSlug}/${subSlug}/${tool.slug}/`
        : `/tools/${catSlug}/${tool.slug}/`;
    const media = resolveMediaUrl(tool);
    pushUrl({
      loc: `${SITE_URL}${path}`,
      lastmod: formatIso(tool.updatedAt),
      changefreq: 'weekly',
      priority: '0.8',
      images: media ? [media] : [],
    });
  }

  return urls;
}

async function buildExamsSitemapUrls() {
  const pages = await CourseGuidePage.find({
    isDeleted: { $ne: true },
    status: 'published',
  })
    .select('courseSlug sectionSlug featuredImage updatedAt')
    .sort({ courseSlug: 1, displayOrder: 1 })
    .lean();

  if (pages.length === 0) return [];

  const urls = [];
  const seen = new Set();
  const pushUrl = (entry) => {
    if (!entry?.loc || seen.has(entry.loc)) return;
    seen.add(entry.loc);
    urls.push(entry);
  };

  pushUrl({
    loc: `${SITE_URL}/exam/`,
    lastmod: formatIso(pages[0]?.updatedAt),
    changefreq: 'daily',
    priority: '0.8',
    images: [],
  });

  const groupLatest = new Map();
  for (const p of pages) {
    if (!p.courseSlug) continue;
    const prev = groupLatest.get(p.courseSlug);
    if (!prev || new Date(p.updatedAt) > new Date(prev)) {
      groupLatest.set(p.courseSlug, p.updatedAt);
    }
  }

  for (const [courseSlug, updatedAt] of groupLatest.entries()) {
    pushUrl({
      loc: `${SITE_URL}/exam/${courseSlug}/`,
      lastmod: formatIso(updatedAt),
      changefreq: 'daily',
      priority: '0.8',
      images: [],
    });
  }

  for (const p of pages) {
    if (!p.courseSlug || !p.sectionSlug) continue;
    const media = resolveMediaUrl(p);
    pushUrl({
      loc: `${SITE_URL}/exam/${p.courseSlug}/${p.sectionSlug}/`,
      lastmod: formatIso(p.updatedAt),
      changefreq: 'weekly',
      priority: '0.8',
      images: media ? [media] : [],
    });
  }

  return urls;
}

async function buildStatesSitemapUrls() {
  const publishedStatus = getPublishedStatusFilter();
  const [
    states,
    jobStateIds,
    admitStateIds,
    resultStateIds,
    questionStateIds,
    blogStateIds,
    syllabusStateIds,
  ] = await Promise.all([
    State.find({ status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
      .select('slug overview_content description tab_contents updatedAt')
      .sort({ name: 1 })
      .lean(),
    Job.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    AdmitCard.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Result.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Question.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Blog.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Syllabus.distinct('state', { status: publishedStatus, state: { $ne: null } }),
  ]);

  const jobSet = new Set(jobStateIds.map(String));
  const admitSet = new Set(admitStateIds.map(String));
  const resultSet = new Set(resultStateIds.map(String));
  const mcqSet = new Set(questionStateIds.map(String));
  const blogSet = new Set(blogStateIds.map(String));
  const syllabusSet = new Set(syllabusStateIds.map(String));

  const urls = [];
  for (const st of states) {
    const idStr = String(st._id);
    const tc = st.tab_contents || {};

    const hasJobs = jobSet.has(idStr) || hasText(tc.jobs?.top_description) || hasText(tc.jobs?.bottom_description);
    const hasAdmits = admitSet.has(idStr) || hasText(tc.admit_cards?.top_description) || hasText(tc.admit_cards?.bottom_description);
    const hasResults = resultSet.has(idStr) || hasText(tc.results?.top_description) || hasText(tc.results?.bottom_description);
    const hasMcqs = mcqSet.has(idStr) || hasText(tc.mcq?.top_description) || hasText(tc.mcq?.bottom_description);
    const hasBlogs = blogSet.has(idStr);
    const hasArticles = hasBlogs || hasText(tc.articles?.top_description) || hasText(tc.articles?.bottom_description);
    const hasNews = hasBlogs || hasText(tc.news?.top_description) || hasText(tc.news?.bottom_description);
    const hasSyllabus = syllabusSet.has(idStr) || hasText(tc.syllabus?.top_description) || hasText(tc.syllabus?.bottom_description);
    const hasCalendar = hasText(tc.exam_calendar?.top_description) || hasText(tc.exam_calendar?.bottom_description);
    const hasOverview =
      hasText(st.overview_content) ||
      hasText(st.description) ||
      hasText(tc.overview?.top_description) ||
      hasText(tc.overview?.bottom_description);

    const hasAnyData =
      hasOverview || hasJobs || hasAdmits || hasResults || hasMcqs || hasArticles || hasSyllabus || hasCalendar;

    if (!hasAnyData) continue;

    const lastmod = formatIso(st.updatedAt);
    urls.push({
      loc: `${SITE_URL}/state/${st.slug}/overview/`,
      lastmod,
      changefreq: 'daily',
      priority: '0.8',
      images: [],
    });

    if (hasJobs) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/jobs/`, lastmod, changefreq: 'daily', priority: '0.8', images: [] });
    }
    if (hasAdmits) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/admit-cards/`, lastmod, changefreq: 'daily', priority: '0.7', images: [] });
    }
    if (hasResults) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/results/`, lastmod, changefreq: 'daily', priority: '0.7', images: [] });
    }
    if (hasMcqs) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/mcq-questions/`, lastmod, changefreq: 'weekly', priority: '0.7', images: [] });
    }
    if (hasArticles) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/articles/`, lastmod, changefreq: 'weekly', priority: '0.6', images: [] });
    }
    if (hasNews) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/news/`, lastmod, changefreq: 'daily', priority: '0.6', images: [] });
    }
    if (hasSyllabus) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/syllabus/`, lastmod, changefreq: 'weekly', priority: '0.7', images: [] });
    }
    if (hasCalendar) {
      urls.push({ loc: `${SITE_URL}/state/${st.slug}/exam-calendar/`, lastmod, changefreq: 'weekly', priority: '0.6', images: [] });
    }
  }

  return urls;
}

async function buildInstituteLocationsSitemapUrls() {
  const publishedStatus = getPublishedStatusFilter();
  const [stateIds, cityIds] = await Promise.all([
    Institute.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Institute.distinct('city_ref', { status: publishedStatus, city_ref: { $ne: null } }),
  ]);

  const [states, cities] = await Promise.all([
    stateIds.length > 0
      ? State.find({ _id: { $in: stateIds }, status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
          .select('slug updatedAt')
          .sort({ name: 1 })
          .lean()
      : [],
    cityIds.length > 0
      ? City.find({ _id: { $in: cityIds }, status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
          .select('slug updatedAt')
          .sort({ name: 1 })
          .lean()
      : [],
  ]);

  const urls = [];
  const seen = new Set();

  for (const st of states) {
    const loc = `${SITE_URL}/institutes/${st.slug}/`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    urls.push({
      loc,
      lastmod: formatIso(st.updatedAt),
      changefreq: 'weekly',
      priority: '0.7',
      images: [],
    });
  }

  for (const ct of cities) {
    const loc = `${SITE_URL}/institutes/${ct.slug}/`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    urls.push({
      loc,
      lastmod: formatIso(ct.updatedAt),
      changefreq: 'weekly',
      priority: '0.7',
      images: [],
    });
  }

  return urls;
}

async function buildMcqSitemapUrls() {
  const publishedStatus = getPublishedStatusFilter();
  const [subjectIds, stateIds, examIdsDirect, examIdsNested] = await Promise.all([
    Question.distinct('subject', { status: publishedStatus, subject: { $ne: null } }),
    Question.distinct('state', { status: publishedStatus, state: { $ne: null } }),
    Question.distinct('examinations', { status: publishedStatus, examinations: { $ne: null } }),
    Question.distinct('exam_occurrences.exam', { status: publishedStatus, 'exam_occurrences.exam': { $ne: null } }),
  ]);

  const examIds = Array.from(
    new Set([...examIdsDirect.map(String), ...examIdsNested.map(String)])
  );

  const [subjects, states, exams, customSeoPages] = await Promise.all([
    subjectIds.length > 0
      ? Subject.find({ _id: { $in: subjectIds }, status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
          .select('slug updatedAt')
          .sort({ name: 1 })
          .lean()
      : [],
    stateIds.length > 0
      ? State.find({ _id: { $in: stateIds }, status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
          .select('slug updatedAt')
          .sort({ name: 1 })
          .lean()
      : [],
    examIds.length > 0
      ? Exam.find({ _id: { $in: examIds }, status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } })
          .select('slug updatedAt')
          .sort({ name: 1 })
          .lean()
      : [],
    McqPageSeo.find({
      isActive: true,
      page_type: { $in: ['subject', 'state', 'exam'] },
      page_key: { $exists: true, $ne: '' },
    })
      .select('page_key updatedAt')
      .lean(),
  ]);

  const urls = [];
  const seen = new Set();
  const pushUrl = (entry) => {
    if (!entry?.loc || seen.has(entry.loc)) return;
    seen.add(entry.loc);
    urls.push(entry);
  };

  if (subjects.length > 0 || states.length > 0 || exams.length > 0) {
    pushUrl({
      loc: `${SITE_URL}/mcq-questions/`,
      lastmod: new Date().toISOString(),
      changefreq: 'daily',
      priority: '0.8',
      images: [],
    });
  }

  for (const sub of subjects) {
    pushUrl({
      loc: `${SITE_URL}/mcq-questions/${sub.slug}/`,
      lastmod: formatIso(sub.updatedAt),
      changefreq: 'daily',
      priority: '0.8',
      images: [],
    });
  }

  for (const st of states) {
    pushUrl({
      loc: `${SITE_URL}/mcq-questions/${st.slug}/`,
      lastmod: formatIso(st.updatedAt),
      changefreq: 'daily',
      priority: '0.8',
      images: [],
    });
  }

  for (const ex of exams) {
    pushUrl({
      loc: `${SITE_URL}/mcq-questions/${ex.slug}/`,
      lastmod: formatIso(ex.updatedAt),
      changefreq: 'daily',
      priority: '0.7',
      images: [],
    });
  }

  for (const seoDoc of customSeoPages) {
    const cleanKey = String(seoDoc.page_key || '').replace(/^\/+|\/+$/g, '');
    if (!cleanKey || cleanKey.includes('/')) continue;
    pushUrl({
      loc: `${SITE_URL}/mcq-questions/${cleanKey}/`,
      lastmod: formatIso(seoDoc.updatedAt),
      changefreq: 'weekly',
      priority: '0.7',
      images: [],
    });
  }

  return urls;
}

export const getSitemapIndexData = async (req, res, next) => {
  try {
    const [
      jobsCount,
      latestJob,
      blogsCount,
      latestBlog,
      categoriesCount,
      latestCategory,
      institutesCount,
      latestInstitute,
      departmentsCount,
      latestDepartment,
      resultsCount,
      latestResult,
      admitCardsCount,
      latestAdmitCard,
      toolsUrls,
      examsUrls,
      statesUrls,
      instLocationsUrls,
      mcqUrls,
    ] = await Promise.all([
      Job.countDocuments({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] }, slug: { $exists: true, $ne: '' } }),
      Job.findOne({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] } }).sort({ updatedAt: -1, created_at: -1 }).select('updatedAt created_at').lean(),
      Blog.countDocuments({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] }, slug: { $exists: true, $ne: '' } }),
      Blog.findOne({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] } }).sort({ updatedAt: -1, created_at: -1 }).select('updatedAt created_at').lean(),
      Category.countDocuments({ status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } }),
      Category.findOne({ status: { $ne: 'trash' } }).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      Institute.countDocuments({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] }, slug: { $exists: true, $ne: '' } }),
      Institute.findOne({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] } }).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      Department.countDocuments({ status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } }),
      Department.findOne({ status: { $ne: 'trash' } }).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      Result.countDocuments({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] }, slug: { $exists: true, $ne: '' } }),
      Result.findOne({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] } }).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      AdmitCard.countDocuments({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] }, slug: { $exists: true, $ne: '' } }),
      AdmitCard.findOne({ status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active'] } }).sort({ updatedAt: -1 }).select('updatedAt').lean(),
      buildToolsSitemapUrls(),
      buildExamsSitemapUrls(),
      buildStatesSitemapUrls(),
      buildInstituteLocationsSitemapUrls(),
      buildMcqSitemapUrls(),
    ]);

    const sitemaps = [];

    // 1. Jobs Sitemaps (1000 per sitemap)
    const jobPages = Math.max(1, Math.ceil(jobsCount / 1000));
    for (let i = 1; i <= jobPages; i++) {
      const name = i === 1 ? 'jobs-sitemap.xml' : `jobs-sitemap${i}.xml`;
      const count = i < jobPages ? 1000 : (jobsCount % 1000 || 1000);
      sitemaps.push({
        name,
        loc: `${SITE_URL}/${name}`,
        count,
        lastmod: formatIso(latestJob?.updatedAt || latestJob?.created_at),
      });
    }

    // 2. Blogs Sitemaps (1000 per sitemap)
    const blogPages = Math.max(1, Math.ceil(blogsCount / 1000));
    for (let i = 1; i <= blogPages; i++) {
      const name = i === 1 ? 'blogs-sitemap.xml' : `blogs-sitemap${i}.xml`;
      const count = i < blogPages ? 1000 : (blogsCount % 1000 || 1000);
      sitemaps.push({
        name,
        loc: `${SITE_URL}/${name}`,
        count,
        lastmod: formatIso(latestBlog?.updatedAt || latestBlog?.created_at),
      });
    }

    // 3. Pages Sitemap
    sitemaps.push({
      name: 'pages-sitemap.xml',
      loc: `${SITE_URL}/pages-sitemap.xml`,
      count: STATIC_PAGES.length,
      lastmod: STATIC_PAGES[0]?.lastmod || '2026-10-13T10:39:00+00:00',
    });

    // 4. Categories Sitemap
    if (categoriesCount > 0) {
      sitemaps.push({
        name: 'categories-sitemap.xml',
        loc: `${SITE_URL}/categories-sitemap.xml`,
        count: categoriesCount,
        lastmod: formatIso(latestCategory?.updatedAt || '2022-10-11T10:14:00+00:00'),
      });
    }

    // 5. Institutes Sitemap
    if (institutesCount > 0) {
      sitemaps.push({
        name: 'institutes-sitemap.xml',
        loc: `${SITE_URL}/institutes-sitemap.xml`,
        count: institutesCount,
        lastmod: formatIso(latestInstitute?.updatedAt || '2022-10-21T12:00:02+00:00'),
      });
    }

    // 6. Institute State & City Directory Sitemap
    if (instLocationsUrls.length > 0) {
      sitemaps.push({
        name: 'institutes-locations-sitemap.xml',
        loc: `${SITE_URL}/institutes-locations-sitemap.xml`,
        count: instLocationsUrls.length,
        lastmod: formatIso(instLocationsUrls[0]?.lastmod),
      });
    }

    // 7. Departments Sitemap
    if (departmentsCount > 0) {
      sitemaps.push({
        name: 'departments-sitemap.xml',
        loc: `${SITE_URL}/departments-sitemap.xml`,
        count: departmentsCount,
        lastmod: formatIso(latestDepartment?.updatedAt || '2025-10-08T18:34:06+00:00'),
      });
    }

    // 8. Results Sitemap
    if (resultsCount > 0) {
      sitemaps.push({
        name: 'results-sitemap.xml',
        loc: `${SITE_URL}/results-sitemap.xml`,
        count: resultsCount,
        lastmod: formatIso(latestResult?.updatedAt),
      });
    }

    // 9. Admit Cards Sitemap
    if (admitCardsCount > 0) {
      sitemaps.push({
        name: 'admit-cards-sitemap.xml',
        loc: `${SITE_URL}/admit-cards-sitemap.xml`,
        count: admitCardsCount,
        lastmod: formatIso(latestAdmitCard?.updatedAt),
      });
    }

    // 10. Tools & Calculators Sitemap
    if (toolsUrls.length > 0) {
      sitemaps.push({
        name: 'tools-sitemap.xml',
        loc: `${SITE_URL}/tools-sitemap.xml`,
        count: toolsUrls.length,
        lastmod: formatIso(toolsUrls[0]?.lastmod),
      });
    }

    // 11. Exam Pages Sitemap
    if (examsUrls.length > 0) {
      sitemaps.push({
        name: 'exams-sitemap.xml',
        loc: `${SITE_URL}/exams-sitemap.xml`,
        count: examsUrls.length,
        lastmod: formatIso(examsUrls[0]?.lastmod),
      });
    }

    // 12. State Portal Pages Sitemap
    if (statesUrls.length > 0) {
      sitemaps.push({
        name: 'states-sitemap.xml',
        loc: `${SITE_URL}/states-sitemap.xml`,
        count: statesUrls.length,
        lastmod: formatIso(statesUrls[0]?.lastmod),
      });
    }

    // 13. MCQ Pages Sitemaps (1000 per sitemap)
    if (mcqUrls.length > 0) {
      const mcqPages = Math.max(1, Math.ceil(mcqUrls.length / 1000));
      for (let i = 1; i <= mcqPages; i++) {
        const name = i === 1 ? 'mcq-sitemap.xml' : `mcq-sitemap${i}.xml`;
        const count = i < mcqPages ? 1000 : (mcqUrls.length % 1000 || 1000);
        sitemaps.push({
          name,
          loc: `${SITE_URL}/${name}`,
          count,
          lastmod: formatIso(mcqUrls[0]?.lastmod),
        });
      }
    }

    res.status(200).json({
      success: true,
      totalSitemaps: sitemaps.length,
      generatedAt: new Date().toISOString(),
      sitemaps,
    });
  } catch (error) {
    next(error);
  }
};

export const getSitemapUrlsData = async (req, res, next) => {
  try {
    const { type } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 1000));
    const skip = (page - 1) * limit;

    let urls = [];
    let total = 0;
    const publishedStatus = getPublishedStatusFilter();

    switch (type) {
      case 'jobs': {
        const query = { status: publishedStatus, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Job.find(query)
            .select('slug updatedAt created_at createdAt featured_media image')
            .populate('featured_media', 'file path')
            .sort({ _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Job.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => {
          const media = resolveMediaUrl(doc);
          return {
            loc: `${SITE_URL}/job/${doc.slug}/`,
            lastmod: formatIso(doc.updatedAt || doc.created_at || doc.createdAt),
            changefreq: 'daily',
            priority: '0.9',
            images: media ? [media] : [],
          };
        });
        break;
      }

      case 'blogs': {
        const query = { status: publishedStatus, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Blog.find(query)
            .select('slug updatedAt created_at createdAt featured_media image')
            .populate('featured_media', 'file path')
            .sort({ _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Blog.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => {
          const media = resolveMediaUrl(doc);
          return {
            loc: `${SITE_URL}/${doc.slug}/`,
            lastmod: formatIso(doc.updatedAt || doc.created_at || doc.createdAt),
            changefreq: 'daily',
            priority: '0.8',
            images: media ? [media] : [],
          };
        });
        break;
      }

      case 'pages': {
        const paginatedPages = STATIC_PAGES.slice(skip, skip + limit);
        total = STATIC_PAGES.length;
        urls = paginatedPages.map((p) => ({
          loc: p.path ? `${SITE_URL}/${p.path}` : `${SITE_URL}/`,
          lastmod: p.lastmod,
          changefreq: p.changefreq,
          priority: p.priority,
          images: [],
        }));
        break;
      }

      case 'categories': {
        const query = { status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Category.find(query).select('slug updatedAt createdAt').sort({ _id: 1 }).skip(skip).limit(limit).lean(),
          Category.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => ({
          loc: `${SITE_URL}/category/${doc.slug}/`,
          lastmod: formatIso(doc.updatedAt || doc.createdAt || '2022-10-11T10:14:00+00:00'),
          changefreq: 'weekly',
          priority: '0.7',
          images: [],
        }));
        break;
      }

      case 'institutes': {
        const query = { status: publishedStatus, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Institute.find(query)
            .select('slug logo featured_image updatedAt')
            .sort({ _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Institute.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => {
          const media = resolveMediaUrl(doc);
          return {
            loc: `${SITE_URL}/institute/${doc.slug}/`,
            lastmod: formatIso(doc.updatedAt || '2022-10-21T12:00:02+00:00'),
            changefreq: 'monthly',
            priority: '0.6',
            images: media ? [media] : [],
          };
        });
        break;
      }

      case 'institutes-locations': {
        const all = await buildInstituteLocationsSitemapUrls();
        total = all.length;
        urls = all.slice(skip, skip + limit);
        break;
      }

      case 'departments': {
        const query = { status: { $ne: 'trash' }, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Department.find(query).select('slug updatedAt').sort({ _id: 1 }).skip(skip).limit(limit).lean(),
          Department.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => ({
          loc: `${SITE_URL}/department/${doc.slug}/`,
          lastmod: formatIso(doc.updatedAt || '2025-10-08T18:34:06+00:00'),
          changefreq: 'weekly',
          priority: '0.7',
          images: [],
        }));
        break;
      }

      case 'results': {
        const query = { status: publishedStatus, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          Result.find(query)
            .select('slug updatedAt featured_media image')
            .populate('featured_media', 'file path')
            .sort({ _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Result.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => {
          const media = resolveMediaUrl(doc);
          return {
            loc: `${SITE_URL}/result/${doc.slug}/`,
            lastmod: formatIso(doc.updatedAt),
            changefreq: 'daily',
            priority: '0.8',
            images: media ? [media] : [],
          };
        });
        break;
      }

      case 'admit-cards':
      case 'admitcards': {
        const query = { status: publishedStatus, slug: { $exists: true, $ne: '' } };
        const [docs, count] = await Promise.all([
          AdmitCard.find(query)
            .select('slug updatedAt featured_media image')
            .populate('featured_media', 'file path')
            .sort({ _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          AdmitCard.countDocuments(query),
        ]);
        total = count;
        urls = docs.map((doc) => {
          const media = resolveMediaUrl(doc);
          return {
            loc: `${SITE_URL}/admit-card/${doc.slug}/`,
            lastmod: formatIso(doc.updatedAt),
            changefreq: 'daily',
            priority: '0.8',
            images: media ? [media] : [],
          };
        });
        break;
      }

      case 'tools': {
        const all = await buildToolsSitemapUrls();
        total = all.length;
        urls = all.slice(skip, skip + limit);
        break;
      }

      case 'exams': {
        const all = await buildExamsSitemapUrls();
        total = all.length;
        urls = all.slice(skip, skip + limit);
        break;
      }

      case 'states': {
        const all = await buildStatesSitemapUrls();
        total = all.length;
        urls = all.slice(skip, skip + limit);
        break;
      }

      case 'mcq': {
        const all = await buildMcqSitemapUrls();
        total = all.length;
        urls = all.slice(skip, skip + limit);
        break;
      }

      default:
        return res.status(404).json({ success: false, message: `Unknown sitemap type: ${type}` });
    }

    res.status(200).json({
      success: true,
      type,
      page,
      limit,
      total,
      urls,
    });
  } catch (error) {
    next(error);
  }
};
