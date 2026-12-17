import mongoose from 'mongoose';
import path from 'path';
import CourseGuidePage, { CourseGuideConfig } from '../models/courseGuidePage.model.js';
import AdmitCard from '../models/admitCard.model.js';
import Result from '../models/result.model.js';
import MockTestSeries from '../models/mockTestSeries.model.js';
import Institute from '../models/institute.model.js';
import Course from '../models/course.model.js';
import User from '../models/user.model.js';
import { slugify } from '../utils/slug.js';

const DEFAULT_COURSE_YEAR = '2026';
const CONFIG_KEY = 'course_guide_year';
const COURSE_AUTHOR_POPULATE_FIELDS =
  'name nicename image bio role website twitter facebook instagram linkedin youtube';
const COURSE_INSTITUTE_POPULATE = {
  path: 'selectedInstitutes',
  match: { deleted_at: null },
  select:
    'name slug city locality address about logo cover payment_status plan_name courses state verified status rating total_reviews phone whatsapp createdAt',
  populate: [
    { path: 'state', select: 'name slug' },
    { path: 'courses', select: 'name slug' },
  ],
};

let cachedCourseYear = null;
let cachedCourseYearAt = 0;

const escapeRegex = (val = '') => String(val).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSlug = (value = '') => slugify(String(value || ''));

const stripHtml = (value = '') =>
  String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const hasRichText = (value = '') => Boolean(stripHtml(value) || /<(img|table|iframe)\b/i.test(String(value || '')));

const toWebUploadPath = (multerFile) => {
  if (!multerFile?.path && !multerFile?.filename) return '';
  const raw = String(multerFile.path || '').replace(/\\/g, '/');
  const idx = raw.lastIndexOf('/uploads/');
  if (idx >= 0) {
    return raw.slice(idx);
  }
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const fileName = multerFile.filename || path.basename(raw);
  return fileName ? `/uploads/${year}/${month}/${fileName}` : '';
};

const replaceYearTokens = (text, year = DEFAULT_COURSE_YEAR) => {
  if (!text || typeof text !== 'string') return text;
  const activeYear = /^\d{4}$/.test(String(year || '').trim())
    ? String(year).trim()
    : DEFAULT_COURSE_YEAR;
  const nextYear = String(Number(activeYear) + 1);
  return text
    .replace(/\{\{\s*year\s*\}\}/gi, activeYear)
    .replace(/\{\s*year\s*\}/gi, activeYear)
    .replace(/\{\{\s*nextYear\s*\}\}/gi, nextYear)
    .replace(/\{\s*nextYear\s*\}/gi, nextYear);
};

const getCachedYear = async () => {
  const now = Date.now();
  if (cachedCourseYear && now - cachedCourseYearAt < 60000) {
    return cachedCourseYear;
  }
  try {
    const cfg = await CourseGuideConfig.findOne({ key: CONFIG_KEY }).lean();
    cachedCourseYear =
      cfg?.year && /^\d{4}$/.test(String(cfg.year).trim())
        ? String(cfg.year).trim()
        : DEFAULT_COURSE_YEAR;
    cachedCourseYearAt = now;
  } catch {
    cachedCourseYear = cachedCourseYear || DEFAULT_COURSE_YEAR;
  }
  return cachedCourseYear;
};

const parseJsonField = (raw, fallback) => {
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  return raw;
};

const parseSeo = (seoRaw) => {
  const fallback = {
    allowIndexing: true,
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
  };
  const parsed = parseJsonField(seoRaw, null);
  if (!parsed || typeof parsed !== 'object') return fallback;
  return {
    allowIndexing: parsed.allowIndexing !== undefined ? Boolean(parsed.allowIndexing) : true,
    metaTitle: typeof parsed.metaTitle === 'string' ? parsed.metaTitle.trim() : '',
    metaKeywords: typeof parsed.metaKeywords === 'string' ? parsed.metaKeywords.trim() : '',
    metaDescription: typeof parsed.metaDescription === 'string' ? parsed.metaDescription.trim() : '',
  };
};

const parseDetails = (detailsRaw) => {
  const parsed = parseJsonField(detailsRaw, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
};

const toAgeNum = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0 || num > 100) return null;
  return Math.round(num * 100) / 100;
};

const normalizeDateYmd = (val) => {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
};

const parseAgeCategoryRules = (rulesRaw) => {
  const list = parseJsonField(rulesRaw, []);
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 15)
    .map((item) => {
      const label = typeof item?.label === 'string' ? item.label.trim().slice(0, 50) : '';
      const minAgeYears = toAgeNum(item?.minAgeYears);
      const maxAgeYears = toAgeNum(item?.maxAgeYears);
      const minDob = normalizeDateYmd(item?.minDob);
      const maxDob = normalizeDateYmd(item?.maxDob);
      return { label, minAgeYears, maxAgeYears, minDob, maxDob };
    })
    .filter(
      (item) =>
        item.label &&
        (item.minAgeYears !== null || item.maxAgeYears !== null || item.minDob || item.maxDob)
    );
};

const parseAgeEligibility = (raw, fallbackDetails = {}) => {
  const fallback = {
    enabled: false,
    minAgeYears: null,
    maxAgeYears: null,
    asOfDate: '',
    minDob: '',
    maxDob: '',
    note: '',
    categoryRules: [],
  };
  const source = raw ?? fallbackDetails?.ageEligibility;
  const parsed = parseJsonField(source, null);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;

  const minAgeYears = toAgeNum(parsed.minAgeYears);
  const maxAgeYears = toAgeNum(parsed.maxAgeYears);
  const asOfDate = normalizeDateYmd(parsed.asOfDate);
  const minDob = normalizeDateYmd(parsed.minDob);
  const maxDob = normalizeDateYmd(parsed.maxDob);
  const note = typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 220) : '';
  const categoryRules = parseAgeCategoryRules(parsed.categoryRules);
  const hasRules = Boolean(
    minAgeYears !== null ||
      maxAgeYears !== null ||
      minDob ||
      maxDob ||
      categoryRules.length > 0
  );
  const enabled =
    parsed.enabled !== undefined ? Boolean(parsed.enabled) && hasRules : hasRules;

  return {
    enabled,
    minAgeYears,
    maxAgeYears,
    asOfDate,
    minDob,
    maxDob,
    note,
    categoryRules,
  };
};

const parseFaqs = (faqsRaw) => {
  const list = parseJsonField(faqsRaw, []);
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => ({
      question: typeof item?.question === 'string' ? item.question.trim() : '',
      answer: typeof item?.answer === 'string' ? item.answer.trim() : '',
    }))
    .filter((item) => item.question && hasRichText(item.answer));
};

const parseTableData = (tableRaw) => {
  const list = parseJsonField(tableRaw, []);
  if (!Array.isArray(list)) return [];
  return list
    .map((row) => ({
      year: typeof row?.year === 'string' ? row.year.trim() : String(row?.label || '').trim(),
      description:
        typeof row?.description === 'string'
          ? row.description.trim()
          : String(row?.value || '').trim(),
      file:
        typeof row?.file === 'string'
          ? row.file.trim()
          : String(row?.link || row?.url || '').trim(),
    }))
    .filter((row) => row.year && row.description);
};

const parseLiveNews = (liveRaw) => {
  const list = parseJsonField(liveRaw, []);
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => ({
      time: typeof item?.time === 'string' ? item.time.trim() : '',
      title: typeof item?.title === 'string' ? item.title.trim() : '',
      description: typeof item?.description === 'string' ? item.description.trim() : '',
      link: typeof item?.link === 'string' ? item.link.trim() : '',
      createdAt: item?.createdAt ? new Date(item.createdAt) : new Date(),
    }))
    .filter((item) => item.title || hasRichText(item.description));
};

const mapSubItemsWithClientIds = (rows = [], mapper) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    ...mapper(row),
    clientId: row?.clientId || row?._id?.toString?.() || undefined,
  }));

const parseSelectedInstituteIds = (raw) => {
  const list = parseJsonField(raw, null);
  const arr = Array.isArray(list)
    ? list
    : typeof raw === 'string' && raw.trim()
      ? raw.split(',').map((s) => s.trim())
      : [];
  const seen = new Set();
  const ids = [];
  for (const item of arr) {
    const idStr =
      item && typeof item === 'object' ? String(item._id || item.id || '') : String(item || '');
    if (mongoose.Types.ObjectId.isValid(idStr) && !seen.has(idStr)) {
      seen.add(idStr);
      ids.push(new mongoose.Types.ObjectId(idStr));
      if (ids.length >= 60) break;
    }
  }
  return ids;
};

const serializePage = (doc, globalYear = null, resolveTokens = false) => {
  if (!doc) return null;
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  const details = parseDetails(plain.details);

  const result = {
    ...plain,
    announcementText: plain.announcementText ?? details.announcementText ?? '',
    dateRangeText: plain.dateRangeText ?? details.dateRangeText ?? '',
    ageEligibility: parseAgeEligibility(plain.ageEligibility, details),
    details,
    seo: parseSeo(plain.seo),
    faqs: mapSubItemsWithClientIds(plain.faqs, (f) => ({
      question: f?.question || '',
      answer: f?.answer || '',
    })),
    tableData: mapSubItemsWithClientIds(plain.tableData, (r) => ({
      year: r?.year || '',
      description: r?.description || '',
      file: r?.file || '',
    })),
    liveNews: mapSubItemsWithClientIds(plain.liveNews, (n) => ({
      time: n?.time || '',
      title: n?.title || '',
      description: n?.description || '',
      link: n?.link || '',
      createdAt: n?.createdAt || null,
    })),
    globalCourseYear: globalYear || undefined,
  };

  if (resolveTokens && globalYear) {
    result.courseName = replaceYearTokens(result.courseName, globalYear);
    result.sectionName = replaceYearTokens(result.sectionName, globalYear);
    result.title = replaceYearTokens(result.title, globalYear);
    result.summary = replaceYearTokens(result.summary, globalYear);
    result.content = replaceYearTokens(result.content, globalYear);
    result.announcementText = replaceYearTokens(result.announcementText, globalYear);
    result.dateRangeText = replaceYearTokens(result.dateRangeText, globalYear);
    result.ctaLabel = replaceYearTokens(result.ctaLabel, globalYear);
    result.ctaUrl = replaceYearTokens(result.ctaUrl, globalYear);
    if (result.ageEligibility?.note) {
      result.ageEligibility.note = replaceYearTokens(result.ageEligibility.note, globalYear);
    }
    result.faqs = result.faqs.map((f) => ({
      ...f,
      question: replaceYearTokens(f.question, globalYear),
      answer: replaceYearTokens(f.answer, globalYear),
    }));
    result.tableData = result.tableData.map((r) => ({
      ...r,
      year: replaceYearTokens(r.year, globalYear),
      description: replaceYearTokens(r.description, globalYear),
    }));
    result.liveNews = result.liveNews.map((n) => ({
      ...n,
      time: replaceYearTokens(n.time, globalYear),
      title: replaceYearTokens(n.title, globalYear),
      description: replaceYearTokens(n.description, globalYear),
    }));
    result.seo.metaTitle = replaceYearTokens(result.seo.metaTitle, globalYear);
    result.seo.metaDescription = replaceYearTokens(result.seo.metaDescription, globalYear);
  }

  return result;
};

const sortSectionsList = (sections = []) =>
  [...sections].sort((a, b) => {
    const aIsOverview = a.sectionSlug === 'overview' ? 0 : 1;
    const bIsOverview = b.sectionSlug === 'overview' ? 0 : 1;
    if (aIsOverview !== bIsOverview) return aIsOverview - bIsOverview;
    const orderDiff = Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
  });

const checkIsSuperAdminOrAdmin = async (req, bodyAuthorId = null) => {
  const role = String(req.user?.role || '').toLowerCase();
  if (role === 'superadmin' || role === 'admin') return { isPrivileged: true, isSuperAdmin: role === 'superadmin' };

  const targetAuthorId = req.user?._id || bodyAuthorId;
  if (targetAuthorId && mongoose.Types.ObjectId.isValid(String(targetAuthorId))) {
    try {
      const u = await User.findById(targetAuthorId).select('role').lean();
      const fetchedRole = String(u?.role || '').toLowerCase();
      if (fetchedRole === 'superadmin' || fetchedRole === 'admin') {
        return { isPrivileged: true, isSuperAdmin: fetchedRole === 'superadmin' };
      }
    } catch {
      // ignore lookup fallback error
    }
  }
  return { isPrivileged: false, isSuperAdmin: false };
};

const resolveSharedFeaturedImage = async (courseGroupId, excludeId = null) => {
  if (!courseGroupId) return '';
  const query = {
    isDeleted: false,
    featuredImage: { $ne: '' },
    $or: [{ courseGroupId }, { courseSlug: courseGroupId }],
  };
  if (excludeId) query._id = { $ne: excludeId };
  const doc = await CourseGuidePage.findOne(query).sort({ updatedAt: -1 }).select('featuredImage').lean();
  return doc?.featuredImage || '';
};

const syncCourseGroupMetadata = async ({
  courseGroupId,
  courseName,
  courseSlug,
  featuredImage,
  announcementText,
  dateRangeText,
  ctaLabel,
  ctaUrl,
  ageEligibility,
  approvePublishedSiblings = false,
  excludeId,
}) => {
  const conflicts = await CourseGuidePage.find({
    isDeleted: false,
    courseSlug,
    courseGroupId: { $ne: courseGroupId },
  })
    .select('_id')
    .lean();

  if (conflicts.length > 0) {
    return {
      conflict: true,
      message: `Another exam hub already uses the slug "/exam/${courseSlug}". Please choose a unique exam name or slug.`,
    };
  }

  const siblings = await CourseGuidePage.find({
    isDeleted: false,
    _id: { $ne: excludeId },
    $or: [{ courseGroupId }, { courseSlug: courseGroupId }, { courseSlug }],
  });

  await Promise.all(
    siblings.map((doc) => {
      doc.courseName = courseName;
      doc.courseSlug = courseSlug;
      doc.courseGroupId = courseGroupId;
      if (featuredImage) doc.featuredImage = featuredImage;
      if (announcementText !== undefined) doc.announcementText = announcementText;
      if (dateRangeText !== undefined) doc.dateRangeText = dateRangeText;
      if (ctaLabel !== undefined) doc.ctaLabel = ctaLabel;
      if (ctaUrl !== undefined) doc.ctaUrl = ctaUrl;
      if (ageEligibility !== undefined) doc.ageEligibility = ageEligibility;
      if (approvePublishedSiblings && doc.status === 'published') {
        doc.isApproved = true;
      }

      const details = parseDetails(doc.details);
      if (announcementText !== undefined) details.announcementText = announcementText;
      if (dateRangeText !== undefined) details.dateRangeText = dateRangeText;
      if (ageEligibility !== undefined) details.ageEligibility = ageEligibility;
      doc.details = details;
      doc.markModified('details');
      doc.pageSlug = slugify(`${doc.courseSlug}-${doc.sectionSlug}`);
      return doc.save();
    })
  );

  return { conflict: false };
};

export const getGlobalCourseYear = async (req, res) => {
  try {
    const year = await getCachedYear();
    return res.status(200).json({ success: true, year });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch global course year',
    });
  }
};

export const updateGlobalCourseYear = async (req, res) => {
  try {
    const yr = String(req.body?.year || req.body?.examYear || '').trim();
    if (!/^\d{4}$/.test(yr) || Number(yr) < 2020 || Number(yr) > 2040) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 4-digit year between 2020 and 2040.',
      });
    }

    const updated = await CourseGuideConfig.findOneAndUpdate(
      { key: CONFIG_KEY },
      { $set: { key: CONFIG_KEY, year: yr } },
      { upsert: true, new: true }
    );
    cachedCourseYear = updated.year;
    cachedCourseYearAt = Date.now();

    return res.status(200).json({
      success: true,
      message: `Global course year updated to ${updated.year}`,
      year: updated.year,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to update global course year',
    });
  }
};

export const createCourseGuidePage = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const courseName = (body.courseName || '').trim();
    const sectionName = (body.sectionName || '').trim();
    const sectionType = normalizeSlug(body.sectionType || body.sectionSlug || sectionName);
    const sectionSlug = normalizeSlug(body.sectionSlug || sectionName);
    const courseSlug = normalizeSlug(body.courseSlug || courseName);
    const courseGroupId = normalizeSlug(body.courseGroupId || courseSlug);
    const title = (body.title || '').trim();

    if (!courseName || !sectionName || !title || !sectionSlug) {
      return res.status(400).json({
        success: false,
        message: 'Course name, section name, section slug, and page title are required.',
      });
    }

    if (!courseSlug || !sectionSlug) {
      return res.status(400).json({
        success: false,
        message: 'Valid URL-friendly course slug and section slug are required.',
      });
    }

    const pageSlug = slugify(`${courseSlug}-${sectionSlug}`);
    const existing = await CourseGuidePage.findOne({
      isDeleted: false,
      $or: [{ pageSlug }, { courseSlug, sectionSlug }],
    })
      .select('_id')
      .lean();

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Section "/exam/${courseSlug}/${sectionSlug}" already exists.`,
      });
    }

    const groupConflict = await CourseGuidePage.findOne({
      isDeleted: false,
      courseSlug,
      courseGroupId: { $ne: courseGroupId },
    })
      .select('_id')
      .lean();

    if (groupConflict) {
      return res.status(409).json({
        success: false,
        message: `Another exam hub already uses slug "/exam/${courseSlug}".`,
      });
    }

    const uploadedFile = req.file || req.files?.featuredImage?.[0];
    const featuredImage =
      toWebUploadPath(uploadedFile) ||
      (body.featuredImage || '').trim() ||
      (await resolveSharedFeaturedImage(courseGroupId));

    const { isPrivileged } = await checkIsSuperAdminOrAdmin(req, body.author);
    const status = body.status === 'published' ? 'published' : 'draft';
    const isApproved = isPrivileged || status === 'published';

    const announcementText = (body.announcementText || body.counsellingText || '').trim();
    const dateRangeText = (body.dateRangeText || '').trim();
    const ctaLabel = (body.ctaLabel || '').trim();
    const ctaUrl = (body.ctaUrl || '').trim();

    const parsedDetails = parseDetails(body.details);
    const ageEligibility = parseAgeEligibility(body.ageEligibility, parsedDetails);
    parsedDetails.announcementText = announcementText;
    parsedDetails.dateRangeText = dateRangeText;
    parsedDetails.ageEligibility = ageEligibility;

    const resolvedAuthorId = req.user?._id || (mongoose.Types.ObjectId.isValid(body.author) ? body.author : null);
    const resolvedAuthorName = (body.authorName || req.user?.name || '').trim();

    const doc = await CourseGuidePage.create({
      courseName,
      courseSlug,
      courseGroupId,
      sectionType,
      sectionName,
      sectionSlug,
      pageSlug,
      title,
      summary: (body.summary || '').trim(),
      content: typeof body.content === 'string' ? body.content : '',
      featuredImage,
      announcementText,
      dateRangeText,
      ctaLabel,
      ctaUrl,
      ageEligibility,
      details: parsedDetails,
      faqs: parseFaqs(body.faqs),
      tableData: parseTableData(body.tableData),
      liveNews: parseLiveNews(body.liveNews),
      selectedInstitutes: parseSelectedInstituteIds(body.selectedInstitutes),
      displayOrder: Number(body.displayOrder || 0),
      seo: parseSeo(body.seo),
      status,
      isApproved,
      author: resolvedAuthorId,
      authorName: resolvedAuthorName,
    });

    await syncCourseGroupMetadata({
      courseGroupId,
      courseName,
      courseSlug,
      featuredImage,
      announcementText,
      dateRangeText,
      ctaLabel,
      ctaUrl,
      ageEligibility,
      approvePublishedSiblings: status === 'published' && isApproved,
      excludeId: doc._id.toString(),
    });

    await doc.populate(COURSE_INSTITUTE_POPULATE);

    return res.status(201).json({
      success: true,
      message: 'Course section page created successfully',
      data: serializePage(doc),
    });
  } catch (error) {
    console.error('Create course guide page error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Error creating course page',
    });
  }
};

export const updateCourseGuidePage = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const doc = await CourseGuidePage.findById(req.params.id);

    if (!doc || doc.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Course section page not found',
      });
    }

    const courseName = (body.courseName || doc.courseName).trim();
    const courseSlug = normalizeSlug(body.courseSlug || doc.courseSlug || courseName);
    const courseGroupId = normalizeSlug(body.courseGroupId || doc.courseGroupId || courseSlug);
    const sectionName = (body.sectionName || doc.sectionName).trim();
    const sectionSlug = normalizeSlug(body.sectionSlug || doc.sectionSlug);
    const sectionType = normalizeSlug(body.sectionType || sectionSlug || doc.sectionType);
    const title = (body.title || doc.title).trim();
    const pageSlug = slugify(`${courseSlug}-${sectionSlug}`);

    const conflict = await CourseGuidePage.findOne({
      isDeleted: false,
      _id: { $ne: doc._id },
      $or: [{ pageSlug }, { courseSlug, sectionSlug }],
    })
      .select('_id')
      .lean();

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Another section already exists at "/exam/${courseSlug}/${sectionSlug}".`,
      });
    }

    const uploadedFile = req.file || req.files?.featuredImage?.[0];
    const featuredImage =
      toWebUploadPath(uploadedFile) ||
      (typeof body.featuredImage === 'string' && body.featuredImage.trim()
        ? body.featuredImage.trim()
        : doc.featuredImage || (await resolveSharedFeaturedImage(courseGroupId, doc._id.toString())));

    const announcementText =
      body.announcementText !== undefined
        ? (body.announcementText || '').trim()
        : body.counsellingText !== undefined
          ? (body.counsellingText || '').trim()
          : doc.announcementText;
    const dateRangeText =
      body.dateRangeText !== undefined ? (body.dateRangeText || '').trim() : doc.dateRangeText;
    const ctaLabel = body.ctaLabel !== undefined ? (body.ctaLabel || '').trim() : doc.ctaLabel;
    const ctaUrl = body.ctaUrl !== undefined ? (body.ctaUrl || '').trim() : doc.ctaUrl;

    const details = parseDetails(body.details ?? doc.details);
    const ageEligibility =
      body.ageEligibility !== undefined
        ? parseAgeEligibility(body.ageEligibility, details)
        : parseAgeEligibility(doc.ageEligibility, details);
    details.announcementText = announcementText;
    details.dateRangeText = dateRangeText;
    details.ageEligibility = ageEligibility;

    doc.courseName = courseName;
    doc.courseSlug = courseSlug;
    doc.courseGroupId = courseGroupId;
    doc.sectionType = sectionType;
    doc.sectionName = sectionName;
    doc.sectionSlug = sectionSlug;
    doc.pageSlug = pageSlug;
    doc.title = title;
    if (body.summary !== undefined) doc.summary = (body.summary || '').trim();
    if (typeof body.content === 'string') doc.content = body.content;
    doc.featuredImage = featuredImage;
    doc.announcementText = announcementText;
    doc.dateRangeText = dateRangeText;
    doc.ctaLabel = ctaLabel;
    doc.ctaUrl = ctaUrl;
    doc.ageEligibility = ageEligibility;
    doc.details = details;
    if (body.faqs !== undefined) doc.faqs = parseFaqs(body.faqs);
    if (body.tableData !== undefined) doc.tableData = parseTableData(body.tableData);
    if (body.liveNews !== undefined) doc.liveNews = parseLiveNews(body.liveNews);
    if (body.selectedInstitutes !== undefined) {
      doc.selectedInstitutes = parseSelectedInstituteIds(body.selectedInstitutes);
    }
    if (body.displayOrder !== undefined) doc.displayOrder = Number(body.displayOrder || 0);
    if (body.seo !== undefined) doc.seo = parseSeo(body.seo);
    if (body.status) doc.status = body.status === 'published' ? 'published' : 'draft';

    const { isPrivileged } = await checkIsSuperAdminOrAdmin(req, body.author);
    if (typeof body.isApproved === 'boolean' && isPrivileged) {
      doc.isApproved = body.isApproved;
    } else if (doc.status === 'published') {
      doc.isApproved = true;
    }

    if (body.author && mongoose.Types.ObjectId.isValid(body.author)) {
      doc.author = body.author;
    }
    if (body.authorName !== undefined) {
      doc.authorName = (body.authorName || '').trim();
    }

    doc.markModified('details');
    doc.markModified('seo');

    const syncResult = await syncCourseGroupMetadata({
      courseGroupId,
      courseName,
      courseSlug,
      featuredImage,
      announcementText,
      dateRangeText,
      ctaLabel,
      ctaUrl,
      ageEligibility,
      approvePublishedSiblings: doc.status === 'published' && doc.isApproved !== false,
      excludeId: doc._id.toString(),
    });

    if (syncResult.conflict) {
      return res.status(409).json({ success: false, message: syncResult.message });
    }

    await doc.save();
    await doc.populate(COURSE_INSTITUTE_POPULATE);

    return res.status(200).json({
      success: true,
      message: 'Course section updated successfully',
      data: serializePage(doc),
    });
  } catch (error) {
    console.error('Update course guide page error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Error updating course section',
    });
  }
};

export const getGroupedCourseHubs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const search = (req.query.search || '').trim();
    const approvalFilter = (req.query.approvalFilter || 'all').trim();
    const publicOnly = req.query.publicOnly === 'true' || !req.user;

    const matchStage = { isDeleted: false };
    if (publicOnly) {
      matchStage.status = 'published';
      matchStage.isApproved = { $ne: false };
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      matchStage.$or = [
        { courseName: rx },
        { courseSlug: rx },
        { sectionName: rx },
        { sectionSlug: rx },
        { title: rx },
      ];
    }

    const allDocs = await CourseGuidePage.find(matchStage)
      .select(
        'courseName courseSlug courseGroupId sectionType sectionName sectionSlug pageSlug title summary featuredImage announcementText displayOrder status isApproved author authorName seo.allowIndexing updatedAt createdAt'
      )
      .populate('author', 'name nicename role')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    const globalYear = await getCachedYear();
    const groupMap = new Map();

    for (const raw of allDocs) {
      const doc = serializePage(raw, globalYear, publicOnly);
      const key = doc.courseGroupId || doc.courseSlug;
      if (!key) continue;

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          courseName: doc.courseName,
          courseSlug: doc.courseSlug,
          courseGroupId: key,
          featuredImage: doc.featuredImage || '',
          announcementText: doc.announcementText || '',
          sections: [],
          updatedAt: doc.updatedAt || doc.createdAt,
        });
      }

      const group = groupMap.get(key);
      if (!group.featuredImage && doc.featuredImage) group.featuredImage = doc.featuredImage;
      if (!group.announcementText && doc.announcementText) group.announcementText = doc.announcementText;
      const docTime = new Date(doc.updatedAt || doc.createdAt || 0).getTime();
      if (docTime > new Date(group.updatedAt || 0).getTime()) {
        group.updatedAt = doc.updatedAt || doc.createdAt;
      }
      group.sections.push(doc);
    }

    const allGroups = [...groupMap.values()]
      .map((g) => {
        const sortedSections = sortSectionsList(g.sections);
        const primary = sortedSections[0] || {};
        const isApproved = sortedSections.every((s) => s.isApproved !== false);
        const hasPublished = sortedSections.some((s) => s.status === 'published');
        const allowIndexing = primary?.seo?.allowIndexing !== false;
        const authorObj = primary?.author;
        const authorDisplayName =
          (authorObj && typeof authorObj === 'object' ? authorObj.name || authorObj.nicename : '') ||
          primary?.authorName ||
          'Admin';

        return {
          ...g,
          primaryId: primary._id,
          primarySectionSlug: primary.sectionSlug || 'overview',
          isApproved,
          hasPublished,
          allowIndexing,
          authorDisplayName,
          sectionsCount: sortedSections.length,
          sections: sortedSections,
        };
      })
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    const totalAll = allGroups.length;
    const totalPending = allGroups.filter((g) => !g.isApproved).length;
    const totalApproved = totalAll - totalPending;

    const filteredGroups =
      approvalFilter === 'approved'
        ? allGroups.filter((g) => g.isApproved)
        : approvalFilter === 'pending'
          ? allGroups.filter((g) => !g.isApproved)
          : allGroups;

    const filteredTotal = filteredGroups.length;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);
    const startIndex = (safePage - 1) * limit;
    const paginatedData = filteredGroups.slice(startIndex, startIndex + limit);

    return res.status(200).json({
      success: true,
      globalYear,
      total: filteredTotal,
      page: safePage,
      limit,
      totalPages,
      counts: {
        all: totalAll,
        approved: totalApproved,
        pending: totalPending,
      },
      data: paginatedData,
    });
  } catch (error) {
    console.error('Get grouped course hubs error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Failed to load course hubs',
    });
  }
};

export const getCourseGuidePagesByCourseSlug = async (req, res) => {
  try {
    const courseSlug = normalizeSlug(req.params.courseSlug);
    const includeDrafts =
      req.query.all === 'true' ||
      req.query.includeDrafts === 'true' ||
      req.query.preview === 'true' ||
      req.query.admin === 'true';

    const query = { courseSlug, isDeleted: false };
    if (!includeDrafts) {
      query.status = 'published';
    }

    const rawDocs = await CourseGuidePage.find(query)
      .populate('author', COURSE_AUTHOR_POPULATE_FIELDS)
      .populate(COURSE_INSTITUTE_POPULATE)
      .lean();

    const docs =
      !includeDrafts && rawDocs.length > 0 && !rawDocs.some((d) => d.isApproved !== false)
        ? []
        : rawDocs;

    const globalYear = await getCachedYear();
    const resolveTokens = !includeDrafts || req.query.resolveTokens === 'true';
    const sorted = sortSectionsList(docs).map((d) => serializePage(d, globalYear, resolveTokens));

    return res.status(200).json({
      success: true,
      globalYear,
      data: sorted,
    });
  } catch (error) {
    console.error('Get course pages by slug error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Error fetching course pages',
    });
  }
};

const fetchLinkedCourseResources = async ({
  courseName,
  courseSlug,
  sectionSlug,
  sectionType = '',
  selectedInstitutes = [],
  itemsPage = 1,
  itemsLimit = 12,
  itemsSearch = '',
}) => {
  const isInstitutesSection =
    sectionSlug === 'institutes' ||
    sectionSlug === 'institute' ||
    sectionType === 'institutes' ||
    /institutes?/i.test(String(sectionSlug || '')) ||
    (Array.isArray(selectedInstitutes) && selectedInstitutes.length > 0);
  const supported = new Set(['admit-cards', 'results', 'mock-tests', 'institutes']);
  if (!supported.has(sectionSlug) && !isInstitutesSection) {
    return { items: [], total: 0, page: 1, limit: itemsLimit, totalPages: 1 };
  }

  const cleanKeyword = String(courseName || courseSlug || '')
    .replace(/\{\{?\s*year\s*\}?\}/gi, '')
    .replace(/\b20\d{2}\b/g, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  if (!cleanKeyword || cleanKeyword.length < 2) {
    return { items: [], total: 0, page: 1, limit: itemsLimit, totalPages: 1 };
  }

  const tokens = cleanKeyword
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !['exam', 'course', 'entrance', 'portal', 'india'].includes(t.toLowerCase()));

  const patternStr = tokens.length > 0 ? tokens.slice(0, 3).map(escapeRegex).join('|') : escapeRegex(cleanKeyword);
  const keywordRegex = new RegExp(`\\b(${patternStr})`, 'i');
  const searchRegex = itemsSearch ? new RegExp(escapeRegex(itemsSearch), 'i') : null;
  const skip = (itemsPage - 1) * itemsLimit;

  if (sectionSlug === 'admit-cards') {
    const query = {
      status: 'publish',
      $or: [{ title: keywordRegex }, { post: keywordRegex }, { dept: keywordRegex }],
    };
    if (searchRegex) {
      query.$and = [{ $or: [{ title: searchRegex }, { post: searchRegex }, { dept: searchRegex }] }];
    }
    const [items, total] = await Promise.all([
      AdmitCard.find(query)
        .select('title slug post dept exam_date exam_rdate featured_media createdAt updatedAt')
        .populate('featured_media', 'file path name img_url')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(itemsLimit)
        .lean(),
      AdmitCard.countDocuments(query),
    ]);
    return {
      items,
      total,
      page: itemsPage,
      limit: itemsLimit,
      totalPages: Math.max(1, Math.ceil(total / itemsLimit)),
    };
  }

  if (sectionSlug === 'results') {
    const query = {
      status: 'publish',
      $or: [{ title: keywordRegex }, { post: keywordRegex }, { dept: keywordRegex }],
    };
    if (searchRegex) {
      query.$and = [{ $or: [{ title: searchRegex }, { post: searchRegex }, { dept: searchRegex }] }];
    }
    const [items, total] = await Promise.all([
      Result.find(query)
        .select('title slug post dept result_date exam_rdate result_status featured_media createdAt updatedAt')
        .populate('featured_media', 'file path name img_url')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(itemsLimit)
        .lean(),
      Result.countDocuments(query),
    ]);
    return {
      items,
      total,
      page: itemsPage,
      limit: itemsLimit,
      totalPages: Math.max(1, Math.ceil(total / itemsLimit)),
    };
  }

  if (sectionSlug === 'mock-tests') {
    const query = {
      status: 'published',
      $or: [
        { title: keywordRegex },
        { slug: keywordRegex },
        { examination_name: keywordRegex },
        { category_name: keywordRegex },
      ],
    };
    if (searchRegex) {
      query.$and = [{ $or: [{ title: searchRegex }, { examination_name: searchRegex }] }];
    }
    const [items, total] = await Promise.all([
      MockTestSeries.find(query)
        .select('title slug image badge examination_name category_name total_tests total_questions languages createdAt')
        .sort({ is_featured: -1, createdAt: -1 })
        .skip(skip)
        .limit(itemsLimit)
        .lean(),
      MockTestSeries.countDocuments(query),
    ]);
    return {
      items,
      total,
      page: itemsPage,
      limit: itemsLimit,
      totalPages: Math.max(1, Math.ceil(total / itemsLimit)),
    };
  }

  if (isInstitutesSection) {
    const curatedInstitutes = (Array.isArray(selectedInstitutes) ? selectedInstitutes : []).filter(
      (inst) =>
        inst &&
        typeof inst === 'object' &&
        inst._id &&
        (!inst.status || inst.status === 'publish' || inst.status === 'published')
    );

    if (curatedInstitutes.length > 0) {
      const filteredCurated = searchRegex
        ? curatedInstitutes.filter((inst) =>
            [inst.name, inst.city, inst.locality, inst.address, inst.state?.name, inst.about]
              .filter(Boolean)
              .some((field) => searchRegex.test(String(field)))
          )
        : curatedInstitutes;
      const total = filteredCurated.length;
      const items = filteredCurated.slice(skip, skip + itemsLimit);
      return {
        items,
        total,
        page: itemsPage,
        limit: itemsLimit,
        totalPages: Math.max(1, Math.ceil(total / itemsLimit)),
      };
    }

    const matchedCourses = await Course.find({
      disabled: { $ne: true },
      $or: [{ slug: normalizeSlug(cleanKeyword) }, { name: keywordRegex }],
    })
      .select('_id')
      .lean();
    const courseIds = matchedCourses.map((c) => c._id);

    const orConditions = [{ name: keywordRegex }, { about: keywordRegex }];
    if (courseIds.length > 0) {
      orConditions.push({ courses: { $in: courseIds } });
    }

    const query = {
      status: 'publish',
      deleted_at: null,
      $or: orConditions,
    };
    if (searchRegex) {
      query.$and = [{ $or: [{ name: searchRegex }, { city: searchRegex }, { about: searchRegex }] }];
    }

    const [items, total] = await Promise.all([
      Institute.find(query)
        .select(
          'name slug city locality address about logo cover payment_status plan_name courses verified rating total_reviews phone whatsapp createdAt'
        )
        .populate('state', 'name slug')
        .populate('courses', 'name slug')
        .sort({ payment_status: -1, createdAt: -1 })
        .skip(skip)
        .limit(itemsLimit)
        .lean(),
      Institute.countDocuments(query),
    ]);
    return {
      items,
      total,
      page: itemsPage,
      limit: itemsLimit,
      totalPages: Math.max(1, Math.ceil(total / itemsLimit)),
    };
  }

  return { items: [], total: 0, page: 1, limit: itemsLimit, totalPages: 1 };
};

export const getPublicCourseSectionBundle = async (req, res) => {
  try {
    const courseSlug = normalizeSlug(req.params.courseSlug);
    const requestedSectionSlug = normalizeSlug(req.params.sectionSlug || 'overview');
    const isPreview = req.query.preview === 'true' || req.query.all === 'true';
    const itemsPage = Math.max(1, parseInt(req.query.itemsPage, 10) || 1);
    const itemsLimit = Math.min(30, Math.max(1, parseInt(req.query.itemsLimit, 10) || 12));
    const itemsSearch = (req.query.itemsSearch || '').trim();

    if (!courseSlug) {
      return res.status(400).json({ success: false, message: 'Course slug is required' });
    }

    const baseQuery = { courseSlug, isDeleted: false };
    if (!isPreview) {
      baseQuery.status = 'published';
    }

    const allSectionsFetched = await CourseGuidePage.find(baseQuery)
      .populate('author', COURSE_AUTHOR_POPULATE_FIELDS)
      .populate(COURSE_INSTITUTE_POPULATE)
      .lean();

    // Only treat the entire hub as pending review if NO published section is approved yet
    const allSectionsRaw =
      !isPreview &&
      allSectionsFetched.length > 0 &&
      !allSectionsFetched.some((sec) => sec.isApproved !== false)
        ? []
        : allSectionsFetched;

    if (!allSectionsRaw.length) {
      return res.status(404).json({
        success: false,
        message: 'Course hub not found',
      });
    }

    const globalYear = await getCachedYear();
    const sortedSections = sortSectionsList(allSectionsRaw);

    const aliasMap = {
      overveiw: 'overview',
      'admit-card': 'admit-cards',
      result: 'results',
      'mock-test': 'mock-tests',
      institute: 'institutes',
      'live-news': 'live-updates',
    };
    const canonicalSectionSlug = aliasMap[requestedSectionSlug] || requestedSectionSlug;

    let activeRaw = sortedSections.find((s) => normalizeSlug(s.sectionSlug) === canonicalSectionSlug);
    let redirectSectionSlug = '';
    if (!activeRaw && (canonicalSectionSlug === 'overview' || requestedSectionSlug === 'index')) {
      activeRaw = sortedSections[0];
      if (activeRaw?.sectionSlug && normalizeSlug(activeRaw.sectionSlug) !== canonicalSectionSlug) {
        redirectSectionSlug = activeRaw.sectionSlug;
      }
    }

    if (!activeRaw) {
      return res.status(404).json({
        success: false,
        message: `Section "${requestedSectionSlug}" not found for this course.`,
      });
    }

    const activePage = serializePage(activeRaw, globalYear, true);
    const tabs = sortedSections.map((sec) => {
      const s = serializePage(sec, globalYear, true);
      return {
        _id: s._id,
        sectionName: s.sectionName,
        sectionSlug: s.sectionSlug,
        sectionType: s.sectionType,
        displayOrder: s.displayOrder,
        liveNewsCount: Array.isArray(s.liveNews) ? s.liveNews.length : 0,
      };
    });

    // Latest live updates summary for the sidebar widget
    const liveSectionRaw = sortedSections.find(
      (s) => s.sectionSlug === 'live-updates' || s.sectionSlug === 'live-news' || s.sectionType === 'live-updates'
    );
    const latestLiveUpdates = liveSectionRaw
      ? serializePage(liveSectionRaw, globalYear, true).liveNews.slice(0, 5)
      : [];

    const linkedResources = await fetchLinkedCourseResources({
      courseName: activePage.courseName,
      courseSlug: activePage.courseSlug,
      sectionSlug: activePage.sectionSlug,
      sectionType: activePage.sectionType,
      selectedInstitutes: activeRaw.selectedInstitutes || [],
      itemsPage,
      itemsLimit,
      itemsSearch,
    });

    return res.status(200).json({
      success: true,
      globalYear,
      data: {
        page: activePage,
        tabs,
        latestLiveUpdates,
        linkedResources,
        redirectSectionSlug: redirectSectionSlug || undefined,
      },
    });
  } catch (error) {
    console.error('Get public course section bundle error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Error loading course page',
    });
  }
};

export const getCourseGuidePageById = async (req, res) => {
  try {
    const doc = await CourseGuidePage.findById(req.params.id)
      .populate('author', COURSE_AUTHOR_POPULATE_FIELDS)
      .populate(COURSE_INSTITUTE_POPULATE)
      .lean();
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Course section not found' });
    }
    const globalYear = await getCachedYear();
    return res.status(200).json({
      success: true,
      globalYear,
      data: serializePage(doc, globalYear, false),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || 'Failed to load course section',
    });
  }
};

export const toggleCourseApproval = async (req, res) => {
  try {
    const doc = await CourseGuidePage.findById(req.params.id);
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Course section not found' });
    }

    const nextApproved =
      typeof req.body?.isApproved === 'boolean' ? req.body.isApproved : doc.isApproved !== true;

    const groupKey = doc.courseGroupId || doc.courseSlug;
    await CourseGuidePage.updateMany(
      {
        isDeleted: false,
        $or: [{ courseGroupId: groupKey }, { courseSlug: doc.courseSlug }],
      },
      { $set: { isApproved: nextApproved } }
    );

    doc.isApproved = nextApproved;

    return res.status(200).json({
      success: true,
      message: `Course hub ${nextApproved ? 'approved' : 'set to pending review'} successfully`,
      data: serializePage(doc),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || 'Failed to update approval status',
    });
  }
};

export const deleteCourseGuidePage = async (req, res) => {
  try {
    const deleteGroup = req.query.deleteGroup === 'true' || req.body?.deleteGroup === true;
    const doc = await CourseGuidePage.findById(req.params.id);

    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Course section not found' });
    }

    const now = new Date();
    if (deleteGroup) {
      const groupKey = doc.courseGroupId || doc.courseSlug;
      await CourseGuidePage.updateMany(
        {
          isDeleted: false,
          $or: [{ courseGroupId: groupKey }, { courseSlug: doc.courseSlug }],
        },
        { $set: { isDeleted: true, deletedAt: now } }
      );
      return res.status(200).json({
        success: true,
        message: `Entire "${doc.courseName}" course hub moved to trash`,
      });
    }

    doc.isDeleted = true;
    doc.deletedAt = now;
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `Section "${doc.sectionName}" moved to trash`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || 'Error deleting course section',
    });
  }
};
