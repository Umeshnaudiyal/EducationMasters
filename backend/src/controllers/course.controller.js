import mongoose from 'mongoose';
import {
  Course,
  CourseCategory,
  CourseDirectoryPage,
  Country,
  State,
  City,
} from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import { cleanHtmlContent } from '../utils/cleanHtml.js';

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

let hasSyncedCustomCourses = false;

/**
 * Automatically tags existing user/institute custom courses and removes them
 * from global CourseCategory.courses arrays so other institutes listing don't see them.
 */
export const syncExistingCustomCourses = async () => {
  if (hasSyncedCustomCourses) return;
  hasSyncedCustomCourses = true;
  try {
    const { Institute } = await import('../models/index.js');
    // Find courses that have fees or duration, or user_id > 0, or already marked custom
    const customCandidates = await Course.find({
      $or: [
        { fees: { $exists: true, $nin: ['', null] } },
        { course_fees: { $exists: true, $nin: ['', null] } },
        { user_id: { $gt: 0 } },
        { is_custom: true },
      ],
    }).select('_id fees name category user_id is_custom');

    if (!customCandidates || customCandidates.length === 0) return;

    const candidateIds = customCandidates.map((c) => c._id);

    // 1. Find institutes that teach these courses to link them to their institute
    const institutes = await Institute.find({ courses: { $in: candidateIds } })
      .select('_id author editor courses')
      .lean();

    const courseToInstituteMap = new Map();
    institutes.forEach((inst) => {
      (inst.courses || []).forEach((cid) => {
        if (!courseToInstituteMap.has(String(cid))) {
          courseToInstituteMap.set(String(cid), inst);
        }
      });
    });

    // 2. Update each custom course with is_custom: true, and institute/author if found
    for (const c of customCandidates) {
      const inst = courseToInstituteMap.get(String(c._id));
      const updateDoc = { is_custom: true, is_global: false };
      if (inst) {
        updateDoc.institute_id = inst._id;
        if (inst.author) {
          updateDoc.author = inst.author;
          updateDoc.created_by = inst.author;
        }
      }
      await Course.findByIdAndUpdate(c._id, { $set: updateDoc });
    }

    // 3. Remove these custom courses from all CourseCategory.courses arrays
    // so they do not pollute the global category course catalog
    await CourseCategory.updateMany(
      { courses: { $in: candidateIds } },
      { $pull: { courses: { $in: candidateIds } } }
    );
  } catch (err) {
    console.warn('[Course Sync] Existing custom courses sync skipped:', err.message);
  }
};

/**
 * Helper to build course visibility filter:
 * - Admin/Superadmin (or include_all=true): sees everything
 * - Other users / Public / Institute Listing:
 *   Sees:
 *   1. Master / Global courses: (is_custom !== true AND created_by == null AND user_id in [0, null])
 *   2. Custom courses created by or associated with the requester (if logged in)
 *   3. Custom courses for the specific institute being edited (if institute_id provided): institute_id == institute_id
 *   4. Any courses already selected on this institute (via include_ids)
 */
function mergeUniqueObjectIds(...items) {
  const seen = new Map();
  for (const item of items) {
    const list = Array.isArray(item) ? item : [item];
    for (const val of list) {
      const raw = val?._id || val;
      if (raw && isValidObjectId(raw)) {
        const key = String(raw);
        if (!seen.has(key)) {
          seen.set(key, new mongoose.Types.ObjectId(key));
        }
      }
    }
  }
  return Array.from(seen.values());
}

function mergeUniqueNumericIds(...items) {
  const seen = new Set();
  for (const item of items) {
    const list = Array.isArray(item) ? item : [item];
    for (const val of list) {
      const num = Number(val);
      if (Number.isFinite(num) && num > 0) {
        seen.add(num);
      }
    }
  }
  return Array.from(seen);
}

function appendAndOrClause(query, orConditions) {
  if (query.$and) {
    query.$and.push({ $or: orConditions });
  } else if (query.$or) {
    query.$and = [{ $or: query.$or }, { $or: orConditions }];
    delete query.$or;
  } else {
    query.$or = orConditions;
  }
}

async function resolveCategoryObjectId(categoryParam) {
  if (!categoryParam || categoryParam === 'all') return null;
  if (isValidObjectId(categoryParam)) {
    return new mongoose.Types.ObjectId(categoryParam);
  }
  const foundCat = await CourseCategory.findOne({ slug: categoryParam }).select('_id');
  return foundCat ? foundCat._id : null;
}

function buildCourseVisibilityFilter(req) {
  const isAdmin = req.user && ['admin', 'superadmin'].includes(String(req.user.role || '').toLowerCase());
  if (isAdmin && (req.query.include_all === 'true' || req.query.admin === 'true')) {
    return {};
  }

  const requesterId = req.user?._id;
  const requesterUserId = req.user?.user_id || req.user?.sql_id;
  const instituteId = req.query.institute_id && isValidObjectId(req.query.institute_id) ? req.query.institute_id : null;
  const includeIds = (req.query.include_ids || req.query.course_ids || '')
    .split(',')
    .map((s) => s.trim())
    .filter(isValidObjectId);

  const orClauses = [
    // 1. Master / Global standard courses (never custom to another institute)
    {
      is_custom: { $ne: true },
      created_by: null,
      $or: [{ user_id: { $in: [0, null] } }, { user_id: { $exists: false } }],
    },
    {
      is_global: true,
      is_custom: { $ne: true },
    },
  ];

  // 2. Custom courses created by or associated with the requester themselves
  if (requesterId) {
    const reqObjId = new mongoose.Types.ObjectId(requesterId);
    orClauses.push({ created_by: reqObjId });
    orClauses.push({ created_by_users: reqObjId });
    orClauses.push({ author: reqObjId });
    if (requesterUserId) {
      orClauses.push({ user_id: requesterUserId });
      orClauses.push({ user_ids: requesterUserId });
    }
  }

  // 3. Custom courses for the specific institute being edited
  if (instituteId) {
    orClauses.push({ institute_id: new mongoose.Types.ObjectId(instituteId) });
  }

  // 4. Any courses already selected on this institute
  if (includeIds.length > 0) {
    orClauses.push({ _id: { $in: includeIds.map((id) => new mongoose.Types.ObjectId(id)) } });
  }

  // 5. Courses explicitly marked by admin to appear in public Institute Filter
  const instituteFilterParam = req.query.institute_filter ?? req.query.in_institute_filter;
  if (instituteFilterParam === 'true' || instituteFilterParam === '1') {
    orClauses.push({ in_institute_filter: true });
  }

  return { $or: orClauses };
}

export const getCourses = asyncHandler(async (req, res) => {
  // Trigger one-time custom course sync in background
  syncExistingCustomCourses().catch(() => {});

  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();
  const categoryFilter = req.query.category;
  const instituteFilterParam = req.query.institute_filter ?? req.query.in_institute_filter;

  const visibilityQuery = buildCourseVisibilityFilter(req);
  const query = { ...visibilityQuery };

  const resolvedCatId = await resolveCategoryObjectId(categoryFilter);
  if (resolvedCatId) {
    appendAndOrClause(query, [
      { category: resolvedCatId },
      { institute_category: resolvedCatId },
      { institute_categories: resolvedCatId },
    ]);
  }

  let instituteFilterApplied = false;
  if (instituteFilterParam === 'true' || instituteFilterParam === '1') {
    query.in_institute_filter = true;
    instituteFilterApplied = true;
  } else if (instituteFilterParam === 'false' || instituteFilterParam === '0') {
    query.in_institute_filter = { $ne: true };
    instituteFilterApplied = true;
  }

  if (search) {
    appendAndOrClause(query, [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
      { info: { $regex: search, $options: 'i' } },
      { duration: { $regex: search, $options: 'i' } },
      { fees: { $regex: search, $options: 'i' } },
    ]);
  }

  const [courses, total] = await Promise.all([
    Course.find(query)
      .populate('category', '_id name slug color')
      .populate('institute_categories', '_id name slug color')
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(query),
  ]);

  const courseIds = courses.map((c) => c._id);
  let pagesSummaryMap = new Map();
  if (courseIds.length > 0) {
    const pageStats = await CourseDirectoryPage.aggregate([
      { $match: { course: { $in: courseIds } } },
      {
        $group: {
          _id: { course: '$course', scope_type: '$scope_type' },
          total: { $sum: 1 },
          active: { $sum: { $cond: ['$is_active', 1, 0] } },
        },
      },
    ]);

    pageStats.forEach((stat) => {
      const cid = String(stat._id.course);
      const existing = pagesSummaryMap.get(cid) || {
        total: 0,
        countryCount: 0,
        stateCount: 0,
        cityCount: 0,
        activeCountryCount: 0,
        activeStateCount: 0,
        activeCityCount: 0,
      };
      const st = stat._id.scope_type;
      existing.total += stat.total;
      if (st === 'country') {
        existing.countryCount += stat.total;
        existing.activeCountryCount += stat.active;
      } else if (st === 'state') {
        existing.stateCount += stat.total;
        existing.activeStateCount += stat.active;
      } else if (st === 'city') {
        existing.cityCount += stat.total;
        existing.activeCityCount += stat.active;
      }
      pagesSummaryMap.set(cid, existing);
    });
  }

  const enrichedCourses = courses.map((c) => ({
    ...c,
    pages_summary: pagesSummaryMap.get(String(c._id)) || {
      total: 0,
      countryCount: 0,
      stateCount: 0,
      cityCount: 0,
      activeCountryCount: 0,
      activeStateCount: 0,
      activeCityCount: 0,
    },
  }));

  res.status(200).json({
    success: true,
    instituteFilterApplied,
    count: enrichedCourses.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    data: enrichedCourses,
  });
});

export const getAllCourses = asyncHandler(async (req, res) => {
  // Trigger one-time custom course sync in background
  syncExistingCustomCourses().catch(() => {});

  const isAdminAll =
    req.user &&
    ['admin', 'superadmin'].includes(String(req.user.role || '').toLowerCase()) &&
    (req.query.include_all === 'true' || req.query.admin === 'true');
  const visibilityQuery = buildCourseVisibilityFilter(req);
  const query = isAdminAll ? {} : { disabled: { $ne: true }, ...visibilityQuery };

  const instituteFilterParam = req.query.institute_filter ?? req.query.in_institute_filter;
  let instituteFilterApplied = false;
  if (instituteFilterParam === 'true' || instituteFilterParam === '1') {
    query.in_institute_filter = true;
    instituteFilterApplied = true;
  }

  const resolvedAllCatId = await resolveCategoryObjectId(req.query.category);
  if (resolvedAllCatId) {
    appendAndOrClause(query, [
      { category: resolvedAllCatId },
      { institute_category: resolvedAllCatId },
      { institute_categories: resolvedAllCatId },
    ]);
  }

  const courses = await Course.find(query)
    .populate('category', '_id name slug color')
    .populate('institute_categories', '_id name slug color')
    .sort({ name: 1 })
    .select('_id name slug duration fees category institute_category institute_categories is_custom is_global created_by author user_id created_by_users user_ids institute_id in_institute_filter')
    .lean();

  res.status(200).json({
    success: true,
    instituteFilterApplied,
    count: courses.length,
    data: courses,
  });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('category', '_id name slug color')
    .lean();

  if (!course) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }
  res.status(200).json({ success: true, data: course });
});

export const createCourse = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    info,
    description,
    duration,
    course_duration,
    fees,
    course_fees,
    category,
    course_category_id,
    institute_category,
    is_custom,
    is_global,
    institute_id,
    in_institute_filter,
  } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Course name is required',
      errors: { name: 'Course name is required' },
    });
  }

  const finalDuration = String(duration ?? course_duration ?? '').trim();
  const finalFees = String(fees ?? course_fees ?? '').trim();

  // Validate category if provided
  const targetCategory = category || course_category_id || institute_category;
  let categoryId = null;
  if (targetCategory && isValidObjectId(targetCategory)) {
    const catExists = await CourseCategory.findById(targetCategory);
    if (catExists) categoryId = catExists._id;
  }

  const userRole = String(req.user?.role || '').toLowerCase();
  const isAdmin = ['admin', 'superadmin'].includes(userRole);

  // By default, if added by an institute user or specified as custom, mark is_custom = true
  const isCustomCourse = is_custom !== undefined ? Boolean(is_custom) : (!isAdmin || Boolean(institute_id));
  const isGlobalCourse = is_global !== undefined ? Boolean(is_global) : (isAdmin && !isCustomCourse);

  const fallbackAuthorId =
    req.body.created_by && isValidObjectId(req.body.created_by)
      ? new mongoose.Types.ObjectId(req.body.created_by)
      : null;
  const authorId = req.user?._id ? new mongoose.Types.ObjectId(req.user._id) : fallbackAuthorId;
  const userNumId = Number(req.user?.user_id || req.user?.sql_id || req.body.user_id || 0) || 0;
  const validInstId = institute_id && isValidObjectId(institute_id) ? new mongoose.Types.ObjectId(institute_id) : null;

  const slugValidation = await validateUniqueSlug(Course, {
    slug,
    fallbackText: name,
    modelLabel: 'course',
    isRequired: true,
  });

  if (!slugValidation.isValid) {
    const existingCourse = slugValidation.slug
      ? await Course.findOne({ slug: slugValidation.slug })
      : null;

    const canReuseExisting = existingCourse && (isCustomCourse || Boolean(validInstId) || !isAdmin);

    if (!canReuseExisting) {
      return res.status(400).json({
        success: false,
        message: slugValidation.error,
        errors: { slug: slugValidation.error },
      });
    }

    const wasGlobalMaster =
      !existingCourse.is_custom &&
      !existingCourse.created_by &&
      !existingCourse.author &&
      (!existingCourse.user_id || Number(existingCourse.user_id) === 0);

    // Keep all prior creators and store the current user ID too so every creator can see this course
    existingCourse.created_by_users = mergeUniqueObjectIds(
      existingCourse.created_by_users,
      existingCourse.created_by,
      existingCourse.author,
      authorId
    );
    existingCourse.user_ids = mergeUniqueNumericIds(
      existingCourse.user_ids,
      existingCourse.user_id,
      userNumId
    );
    existingCourse.institute_categories = mergeUniqueObjectIds(
      existingCourse.institute_categories,
      existingCourse.category,
      existingCourse.institute_category,
      categoryId
    );

    if (!wasGlobalMaster) {
      if (authorId) {
        if (!existingCourse.author) {
          existingCourse.author = existingCourse.created_by || authorId;
        }
        existingCourse.created_by = authorId;
      }
      if (userNumId > 0) {
        existingCourse.user_id = userNumId;
      }
      if (!existingCourse.institute_id && validInstId) {
        existingCourse.institute_id = validInstId;
      }
      existingCourse.is_custom = true;
    }

    if (categoryId) {
      if (!existingCourse.category) existingCourse.category = categoryId;
      if (!existingCourse.institute_category) existingCourse.institute_category = categoryId;
    }
    if (finalDuration && !existingCourse.duration) {
      existingCourse.duration = finalDuration;
      existingCourse.course_duration = finalDuration;
    }
    if (finalFees && !existingCourse.fees) {
      existingCourse.fees = finalFees;
      existingCourse.course_fees = finalFees;
    }

    await existingCourse.save();

    const populatedExisting = await Course.findById(existingCourse._id)
      .populate('category', '_id name slug color')
      .populate('institute_categories', '_id name slug color')
      .lean();

    return res.status(200).json({
      success: true,
      reused: true,
      data: populatedExisting,
      message: 'Course linked to your institute profile',
    });
  }

  const count = await Course.countDocuments();
  const course = await Course.create({
    sql_id: count + 1,
    user_id: userNumId,
    user_ids: userNumId > 0 ? [userNumId] : [],
    author: authorId,
    created_by: authorId,
    created_by_users: authorId ? [authorId] : [],
    institute_id: validInstId,
    is_custom: isCustomCourse,
    is_global: isGlobalCourse,
    in_institute_filter: Boolean(in_institute_filter),
    name: name.trim(),
    slug: slugValidation.slug,
    info: info || '',
    description: description ? cleanHtmlContent(description) : '',
    duration: finalDuration,
    course_duration: finalDuration,
    fees: finalFees,
    course_fees: finalFees,
    category: categoryId,
    institute_category: categoryId,
    institute_categories: categoryId ? [categoryId] : [],
  });

  // ONLY link course into global category.courses array if it is a GLOBAL MASTER course!
  // Custom courses created for a specific institute must NEVER be added to category.courses!
  if (categoryId && isGlobalCourse && !isCustomCourse) {
    await CourseCategory.findByIdAndUpdate(categoryId, {
      $addToSet: { courses: course._id },
    });
  }

  const populated = await Course.findById(course._id)
    .populate('category', '_id name slug color')
    .populate('institute_categories', '_id name slug color')
    .lean();

  res.status(201).json({
    success: true,
    data: populated,
    message: 'Course created successfully',
  });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    info,
    description,
    duration,
    course_duration,
    fees,
    course_fees,
    category,
    course_category_id,
    in_institute_filter,
  } = req.body;
  const course = await Course.findById(req.params.id);

  if (!course) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }

  if (name !== undefined) {
    if (!String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Course name cannot be empty',
        errors: { name: 'Course name cannot be empty' },
      });
    }
    course.name = name.trim();
  }

  if (slug !== undefined && String(slug).trim()) {
    const slugValidation = await validateUniqueSlug(Course, {
      slug,
      currentId: course._id,
      modelLabel: 'course',
      isRequired: true,
    });

    if (!slugValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: slugValidation.error,
        errors: { slug: slugValidation.error },
      });
    }

    course.slug = slugValidation.slug;
  }

  if (info !== undefined) course.info = info;
  if (description !== undefined) course.description = cleanHtmlContent(description || '');
  if (in_institute_filter !== undefined) course.in_institute_filter = Boolean(in_institute_filter);

  if (duration !== undefined || course_duration !== undefined) {
    const nextDuration = String(duration ?? course_duration ?? '').trim();
    course.duration = nextDuration;
    course.course_duration = nextDuration;
  }

  if (fees !== undefined || course_fees !== undefined) {
    const nextFees = String(fees ?? course_fees ?? '').trim();
    course.fees = nextFees;
    course.course_fees = nextFees;
  }

  // Handle category update and synchronization
  const targetCategory = category !== undefined ? category : course_category_id;
  if (targetCategory !== undefined) {
    const oldCatId = course.category ? String(course.category) : null;
    let newCatId = null;

    if (targetCategory && isValidObjectId(targetCategory)) {
      const catExists = await CourseCategory.findById(targetCategory);
      if (catExists) newCatId = String(catExists._id);
    }

    if (oldCatId !== newCatId) {
      // Remove from old category
      if (oldCatId) {
        await CourseCategory.findByIdAndUpdate(oldCatId, {
          $pull: { courses: course._id },
        });
      }
      // Add to new category
      if (newCatId) {
        await CourseCategory.findByIdAndUpdate(newCatId, {
          $addToSet: { courses: course._id },
        });
      }
      course.category = newCatId ? new mongoose.Types.ObjectId(newCatId) : null;
      course.institute_category = newCatId ? new mongoose.Types.ObjectId(newCatId) : null;
    }
  }

  await course.save();

  const populated = await Course.findById(course._id)
    .populate('category', '_id name slug color')
    .lean();

  res.status(200).json({
    success: true,
    data: populated,
    message: 'Course updated successfully',
  });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }

  // Unlink course from any course categories & delete associated scoped directory pages
  await Promise.all([
    CourseCategory.updateMany(
      { courses: course._id },
      { $pull: { courses: course._id } }
    ),
    CourseDirectoryPage.deleteMany({ course: course._id }),
  ]);

  res.status(200).json({ success: true, message: 'Course deleted successfully' });
});

export const bulkActionCourses = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: 'No items selected' });
  }

  if (action === 'add_institute_filter') {
    await Course.updateMany({ _id: { $in: ids } }, { $set: { in_institute_filter: true } });
    return res.status(200).json({
      success: true,
      message: `Added ${ids.length} course(s) to Institute Filter`,
    });
  }

  if (action === 'remove_institute_filter') {
    await Course.updateMany({ _id: { $in: ids } }, { $set: { in_institute_filter: false } });
    return res.status(200).json({
      success: true,
      message: `Removed ${ids.length} course(s) from Institute Filter`,
    });
  }

  if (action === 'delete') {
    await Promise.all([
      CourseCategory.updateMany(
        { courses: { $in: ids } },
        { $pull: { courses: { $in: ids } } }
      ),
      CourseDirectoryPage.deleteMany({ course: { $in: ids } }),
    ]);
    await Course.deleteMany({ _id: { $in: ids } });
    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${ids.length} courses`,
    });
  }

  res.status(400).json({ success: false, message: 'Invalid action' });
});

/* -------------------------------------------------------------------------- */
/* Scoped Course Directory Pages CRUD (Country / State / City)                */
/* -------------------------------------------------------------------------- */

async function resolveCourseDoc(courseParam) {
  if (!courseParam) return null;
  if (isValidObjectId(courseParam)) {
    return Course.findById(courseParam).select('_id name slug description').lean();
  }
  const cleanSlug = slugify(courseParam);
  if (!cleanSlug) return null;
  return Course.findOne({ slug: cleanSlug }).select('_id name slug description').lean();
}

async function resolveScopeLocation({ scope_type, country, state, city }) {
  const normalizedScope = String(scope_type || '').trim().toLowerCase();
  if (!['country', 'state', 'city'].includes(normalizedScope)) {
    return { error: 'Scope type must be country, state, or city' };
  }

  if (normalizedScope === 'country') {
    let countryDoc = null;
    if (country && isValidObjectId(country)) {
      countryDoc = await Country.findById(country).select('_id name slug').lean();
    } else if (country) {
      const slugVal = slugify(country);
      countryDoc = await Country.findOne({
        $or: [
          { slug: slugVal },
          { name: new RegExp(`^${String(country).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        ],
      })
        .select('_id name slug')
        .lean();
    } else {
      countryDoc = await Country.findOne({ slug: 'india' }).select('_id name slug').lean();
    }

    const countryId = countryDoc?._id || null;
    const countryName = countryDoc?.name || (country && !isValidObjectId(country) ? String(country).trim() : 'India') || 'India';
    const countrySlug = countryDoc?.slug || slugify(countryName) || 'india';

    return {
      scope_type: 'country',
      scope_key: `country:${countrySlug}`,
      country: countryId,
      country_name: countryName,
      country_slug: countrySlug,
      state: null,
      state_name: '',
      state_slug: '',
      city: null,
      city_name: '',
      city_slug: '',
    };
  }

  if (normalizedScope === 'state') {
    if (!state) {
      return { error: 'State is required for state-scoped course content' };
    }
    let stateDoc = null;
    if (isValidObjectId(state)) {
      stateDoc = await State.findById(state).select('_id name slug country').lean();
    } else {
      stateDoc = await State.findOne({ slug: slugify(state) }).select('_id name slug country').lean();
    }
    if (!stateDoc) {
      return { error: 'Selected state not found' };
    }

    let countryDoc = null;
    if (stateDoc.country) {
      countryDoc = await Country.findById(stateDoc.country).select('_id name slug').lean();
    }

    return {
      scope_type: 'state',
      scope_key: `state:${String(stateDoc._id)}`,
      country: countryDoc?._id || stateDoc.country || null,
      country_name: countryDoc?.name || 'India',
      country_slug: countryDoc?.slug || 'india',
      state: stateDoc._id,
      state_name: stateDoc.name,
      state_slug: stateDoc.slug,
      city: null,
      city_name: '',
      city_slug: '',
    };
  }

  // normalizedScope === 'city'
  if (!city) {
    return { error: 'City is required for city-scoped course content' };
  }

  let cityDoc = null;
  if (isValidObjectId(city)) {
    cityDoc = await City.findById(city).select('_id name slug state country').lean();
  } else {
    const cityFilter = { slug: slugify(city) };
    if (state && isValidObjectId(state)) {
      cityFilter.state = state;
    }
    cityDoc = await City.findOne(cityFilter).select('_id name slug state country').lean();
  }
  if (!cityDoc) {
    return { error: 'Selected city not found' };
  }

  const stateDoc = cityDoc.state
    ? await State.findById(cityDoc.state).select('_id name slug country').lean()
    : null;
  const countryId = cityDoc.country || stateDoc?.country || null;
  const countryDoc = countryId
    ? await Country.findById(countryId).select('_id name slug').lean()
    : null;

  return {
    scope_type: 'city',
    scope_key: `city:${String(cityDoc._id)}`,
    country: countryDoc?._id || countryId || null,
    country_name: countryDoc?.name || 'India',
    country_slug: countryDoc?.slug || 'india',
    state: stateDoc?._id || cityDoc.state || null,
    state_name: stateDoc?.name || '',
    state_slug: stateDoc?.slug || '',
    city: cityDoc._id,
    city_name: cityDoc.name,
    city_slug: cityDoc.slug,
  };
}

function sanitizeSeoPayload(seoInput) {
  if (!seoInput || typeof seoInput !== 'object') {
    return {
      meta_title: '',
      meta_description: '',
      meta_keywords: '',
      allow_indexing: true,
    };
  }
  return {
    meta_title: String(seoInput.meta_title || '').trim(),
    meta_description: String(seoInput.meta_description || '').trim(),
    meta_keywords: String(seoInput.meta_keywords || '').trim(),
    allow_indexing: seoInput.allow_indexing !== undefined ? Boolean(seoInput.allow_indexing) : true,
  };
}

export const getCourseDirectoryPages = asyncHandler(async (req, res) => {
  const isAll = req.query.all === 'true' || req.query.all === true;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = isAll
    ? 1000
    : Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = isAll ? 0 : (page - 1) * limit;

  const query = {};
  const { course, scope_type, country, state, city, is_active } = req.query;
  const search = (req.query.search || req.query.q || '').trim();

  if (course && course !== 'all') {
    const courseDoc = await resolveCourseDoc(course);
    if (!courseDoc) {
      return res.status(200).json({
        success: true,
        count: 0,
        total: 0,
        page,
        pages: 1,
        data: [],
      });
    }
    query.course = courseDoc._id;
  }

  if (scope_type && ['country', 'state', 'city'].includes(String(scope_type).toLowerCase())) {
    query.scope_type = String(scope_type).toLowerCase();
  }

  if (country && country !== 'all') {
    if (isValidObjectId(country)) query.country = country;
    else query.country_slug = slugify(country);
  }

  if (state && state !== 'all') {
    if (isValidObjectId(state)) query.state = state;
    else query.state_slug = slugify(state);
  }

  if (city && city !== 'all') {
    if (isValidObjectId(city)) query.city = city;
    else query.city_slug = slugify(city);
  }

  if (is_active === 'true' || is_active === '1') {
    query.is_active = true;
  } else if (is_active === 'false' || is_active === '0') {
    query.is_active = false;
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingCourses = await Course.find({
      $or: [{ name: regex }, { slug: regex }],
    })
      .select('_id')
      .lean();
    const matchedCourseIds = matchingCourses.map((c) => c._id);

    const orClauses = [
      { title: regex },
      { country_name: regex },
      { state_name: regex },
      { city_name: regex },
    ];
    if (matchedCourseIds.length > 0) {
      orClauses.push({ course: { $in: matchedCourseIds } });
    }
    query.$or = orClauses;
  }

  const [pagesList, total] = await Promise.all([
    CourseDirectoryPage.find(query)
      .populate('course', '_id name slug')
      .populate('country', '_id name slug')
      .populate('state', '_id name slug')
      .populate('city', '_id name slug')
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CourseDirectoryPage.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: pagesList.length,
    total,
    page: isAll ? 1 : page,
    pages: isAll ? 1 : Math.ceil(total / limit) || 1,
    data: pagesList,
  });
});

export const getCoursePagesByCourseId = asyncHandler(async (req, res) => {
  const courseDoc = await resolveCourseDoc(req.params.id);
  if (!courseDoc) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }

  const query = { course: courseDoc._id };
  const { scope_type, is_active } = req.query;
  if (scope_type && ['country', 'state', 'city'].includes(String(scope_type).toLowerCase())) {
    query.scope_type = String(scope_type).toLowerCase();
  }
  if (is_active === 'true' || is_active === '1') {
    query.is_active = true;
  }

  const pagesList = await CourseDirectoryPage.find(query)
    .populate('country', '_id name slug')
    .populate('state', '_id name slug')
    .populate('city', '_id name slug')
    .sort({ scope_type: 1, country_name: 1, state_name: 1, city_name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    course: courseDoc,
    count: pagesList.length,
    data: pagesList,
  });
});

export const getCourseDirectoryPageById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.pageId)) {
    return res.status(400).json({ success: false, message: 'Invalid course page id' });
  }

  const doc = await CourseDirectoryPage.findById(req.params.pageId)
    .populate('course', '_id name slug')
    .populate('country', '_id name slug')
    .populate('state', '_id name slug')
    .populate('city', '_id name slug')
    .lean();

  if (!doc) {
    return res.status(404).json({ success: false, message: 'Course directory page not found' });
  }

  res.status(200).json({ success: true, data: doc });
});

export const upsertCourseDirectoryPage = asyncHandler(async (req, res) => {
  const {
    course,
    scope_type,
    country,
    state,
    city,
    title = '',
    description = '',
    seo,
    is_active = true,
    reject_duplicate = false,
  } = req.body;

  const courseDoc = await resolveCourseDoc(course);
  if (!courseDoc) {
    return res.status(404).json({ success: false, message: 'Valid course is required' });
  }

  const scopeMeta = await resolveScopeLocation({ scope_type, country, state, city });
  if (scopeMeta.error) {
    return res.status(400).json({ success: false, message: scopeMeta.error });
  }

  const cleanedDescription = cleanHtmlContent(description || '');
  const existing = await CourseDirectoryPage.findOne({
    course: courseDoc._id,
    scope_key: scopeMeta.scope_key,
  });

  if (existing && reject_duplicate) {
    const locLabel = scopeMeta.city_name || scopeMeta.state_name || scopeMeta.country_name;
    return res.status(409).json({
      success: false,
      message: `Dynamic content already exists for ${courseDoc.name} (${locLabel}). Please edit the existing entry.`,
      existingId: existing._id,
    });
  }

  const updateFields = {
    course: courseDoc._id,
    ...scopeMeta,
    title: String(title || '').trim(),
    description: cleanedDescription,
    seo: sanitizeSeoPayload(seo),
    is_active: Boolean(is_active),
    updated_by: req.user?._id || null,
  };

  let savedDoc;
  let statusCode = 201;
  if (existing) {
    savedDoc = await CourseDirectoryPage.findByIdAndUpdate(
      existing._id,
      { $set: updateFields },
      { new: true }
    )
      .populate('course', '_id name slug')
      .populate('country', '_id name slug')
      .populate('state', '_id name slug')
      .populate('city', '_id name slug')
      .lean();
    statusCode = 200;
  } else {
    const created = await CourseDirectoryPage.create(updateFields);
    savedDoc = await CourseDirectoryPage.findById(created._id)
      .populate('course', '_id name slug')
      .populate('country', '_id name slug')
      .populate('state', '_id name slug')
      .populate('city', '_id name slug')
      .lean();
  }

  // Clear legacy global course.description once India country scope is managed via CourseDirectoryPage
  if (scopeMeta.scope_type === 'country' && scopeMeta.country_slug === 'india') {
    await Course.findByIdAndUpdate(courseDoc._id, { $set: { description: '' } });
  }

  res.status(statusCode).json({
    success: true,
    data: savedDoc,
    message: existing
      ? 'Course location content updated successfully'
      : 'Course location content created successfully',
  });
});

export const updateCourseDirectoryPage = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.pageId)) {
    return res.status(400).json({ success: false, message: 'Invalid course page id' });
  }

  const existing = await CourseDirectoryPage.findById(req.params.pageId);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Course directory page not found' });
  }

  const nextCourseDoc = req.body.course
    ? await resolveCourseDoc(req.body.course)
    : await Course.findById(existing.course).select('_id name slug').lean();

  if (!nextCourseDoc) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }

  const nextScopeType = req.body.scope_type ?? existing.scope_type;
  const scopeChanged =
    req.body.scope_type !== undefined ||
    req.body.country !== undefined ||
    req.body.state !== undefined ||
    req.body.city !== undefined ||
    String(nextCourseDoc._id) !== String(existing.course);

  if (scopeChanged) {
    const scopeMeta = await resolveScopeLocation({
      scope_type: nextScopeType,
      country: req.body.country !== undefined ? req.body.country : existing.country,
      state: req.body.state !== undefined ? req.body.state : existing.state,
      city: req.body.city !== undefined ? req.body.city : existing.city,
    });
    if (scopeMeta.error) {
      return res.status(400).json({ success: false, message: scopeMeta.error });
    }

    const collision = await CourseDirectoryPage.findOne({
      course: nextCourseDoc._id,
      scope_key: scopeMeta.scope_key,
      _id: { $ne: existing._id },
    }).lean();
    if (collision) {
      return res.status(409).json({
        success: false,
        message: 'Another dynamic page already exists for this course and location.',
      });
    }

    existing.course = nextCourseDoc._id;
    Object.assign(existing, scopeMeta);
  }

  if (req.body.title !== undefined) {
    existing.title = String(req.body.title || '').trim();
  }
  if (req.body.description !== undefined) {
    existing.description = cleanHtmlContent(req.body.description || '');
  }
  if (req.body.seo !== undefined) {
    existing.seo = sanitizeSeoPayload(req.body.seo);
  }
  if (req.body.is_active !== undefined) {
    existing.is_active = Boolean(req.body.is_active);
  }
  existing.updated_by = req.user?._id || null;

  await existing.save();

  if (existing.scope_type === 'country' && existing.country_slug === 'india') {
    await Course.findByIdAndUpdate(existing.course, { $set: { description: '' } });
  }

  const populated = await CourseDirectoryPage.findById(existing._id)
    .populate('course', '_id name slug')
    .populate('country', '_id name slug')
    .populate('state', '_id name slug')
    .populate('city', '_id name slug')
    .lean();

  res.status(200).json({
    success: true,
    data: populated,
    message: 'Course location content updated successfully',
  });
});

export const deleteCourseDirectoryPage = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.pageId)) {
    return res.status(400).json({ success: false, message: 'Invalid course page id' });
  }

  const doc = await CourseDirectoryPage.findByIdAndDelete(req.params.pageId);
  if (!doc) {
    return res.status(404).json({ success: false, message: 'Course directory page not found' });
  }

  if (doc.scope_type === 'country' && doc.country_slug === 'india') {
    await Course.findByIdAndUpdate(doc.course, { $set: { description: '' } });
  }

  res.status(200).json({ success: true, message: 'Course location content deleted successfully' });
});

export const bulkActionCourseDirectoryPages = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: 'No items selected' });
  }

  if (action === 'activate') {
    await CourseDirectoryPage.updateMany({ _id: { $in: ids } }, { $set: { is_active: true } });
    return res.status(200).json({
      success: true,
      message: `Activated ${ids.length} dynamic course page(s)`,
    });
  }

  if (action === 'deactivate') {
    await CourseDirectoryPage.updateMany({ _id: { $in: ids } }, { $set: { is_active: false } });
    return res.status(200).json({
      success: true,
      message: `Deactivated ${ids.length} dynamic course page(s)`,
    });
  }

  if (action === 'delete') {
    const docsToDelete = await CourseDirectoryPage.find({ _id: { $in: ids } })
      .select('course scope_type country_slug')
      .lean();
    const indiaCourseIds = docsToDelete
      .filter((d) => d.scope_type === 'country' && d.country_slug === 'india')
      .map((d) => d.course);

    await CourseDirectoryPage.deleteMany({ _id: { $in: ids } });
    if (indiaCourseIds.length > 0) {
      await Course.updateMany({ _id: { $in: indiaCourseIds } }, { $set: { description: '' } });
    }

    return res.status(200).json({
      success: true,
      message: `Deleted ${ids.length} dynamic course page(s)`,
    });
  }

  res.status(400).json({ success: false, message: 'Invalid action' });
});
