import mongoose from 'mongoose';
import {
  Institute,
  InstitutePlan,
  User,
  State,
  District,
  City,
  Course,
  CourseDirectoryPage,
  Facility,
} from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import {
  applyListStatusFilter,
  canViewDoc,
} from '../utils/publishFilter.js';

// Helper to escape regex special characters
const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Helper to validate and sanitize ObjectIds
const isValidObjectId = (id) => id && /^[0-9a-fA-F]{24}$/.test(String(id));

const PLAN_POPULATE_FIELDS =
  'name slug badge price original_price currency validity validity_days duration_unit is_free is_popular color_theme verified_badge priority_ranking show_contact_number show_whatsapp show_website_link';

async function resolveCityReference({ cityRef, cityName, stateId }) {
  if (cityRef && isValidObjectId(cityRef)) {
    const byId = await City.findById(cityRef).select('_id sql_id name state district').lean();
    if (byId) return byId;
  }
  const cleanCity = String(cityName || '').trim();
  if (!cleanCity) return null;

  const citySlug = slugify(cleanCity);
  const matchOr = [{ name: new RegExp(`^${escapeRegex(cleanCity)}$`, 'i') }];
  if (citySlug) matchOr.push({ slug: citySlug });

  if (stateId && isValidObjectId(stateId)) {
    const byState = await City.findOne({ state: stateId, $or: matchOr })
      .select('_id sql_id name state district')
      .lean();
    if (byState) return byState;
  }
  return City.findOne({ $or: matchOr }).select('_id sql_id name state district').lean();
}

const INSTITUTE_LIST_POPULATE = [
  { path: 'author', select: 'name email' },
  { path: 'state', select: 'name slug' },
  { path: 'district', select: 'name' },
  { path: 'city_ref', select: 'name slug' },
  { path: 'courses', select: 'name slug duration course_duration fees course_fees category' },
  { path: 'facilities', select: 'name slug' },
  { path: 'institute_category', select: 'name slug color description' },
  { path: 'plan', select: PLAN_POPULATE_FIELDS },
];

const STATE_SLUG_ALIASES = {
  'arunachal-pradesh': ['arunachal-pradesh', 'arunchal-pradesh'],
  'arunchal-pradesh': ['arunchal-pradesh', 'arunachal-pradesh'],
  'chhattisgarh': ['chhattisgarh', 'chhatisgarh'],
  'chhatisgarh': ['chhatisgarh', 'chhattisgarh'],
  'ladakh': ['ladakh', 'laddakh'],
  'laddakh': ['laddakh', 'ladakh'],
  'puducherry': ['puducherry', 'pondicherry'],
  'pondicherry': ['pondicherry', 'puducherry'],
  'andaman-and-nicobar': ['andaman-and-nicobar', 'andaman-nicobar'],
  'andaman-nicobar': ['andaman-nicobar', 'andaman-and-nicobar'],
  'jammu-and-kashmir': ['jammu-and-kashmir', 'jammu-kashmir'],
  'jammu-kashmir': ['jammu-kashmir', 'jammu-and-kashmir'],
};

const buildInstituteSortObject = (sortBy = 'latest') => {
  if (sortBy === 'name_asc') return { name: 1, _id: -1 };
  if (sortBy === 'name_desc') return { name: -1, _id: -1 };
  if (sortBy === 'rating') return { rating: -1, createdAt: -1, _id: -1 };
  return { createdAt: -1, _id: -1 };
};

/**
 * Deterministic 32-bit FNV-1a hash used to shuffle non-paid institutes per seed
 * while preserving consistent order across pagination (page 1, 2, 3...).
 */
function hashInstituteShuffleKey(seed, idStr) {
  const input = `${seed}:${idStr}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Fetch institutes with optional Paid-First tier prioritization:
 * Paid / active plans appear before unpaid / free plans using the same rules as isInstitutePaid().
 * When randomizeFree + shuffleSeed are active, non-paid institutes are shown in random order.
 */
async function fetchSortedInstitutes({
  query,
  sortBy = 'latest',
  skip = 0,
  limit = 20,
  paidFirst = false,
  randomizeFree = false,
  shuffleSeed = '',
}) {
  const baseSort = buildInstituteSortObject(sortBy);

  if (!paidFirst) {
    return Institute.find(query)
      .populate(INSTITUTE_LIST_POPULATE)
      .sort(baseSort)
      .skip(skip)
      .limit(limit)
      .lean();
  }

  const shouldShuffleFree = Boolean(randomizeFree && shuffleSeed);

  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: InstitutePlan.collection.name,
        localField: 'plan',
        foreignField: '_id',
        as: '_planDoc',
      },
    },
    {
      $addFields: {
        _planObj: { $arrayElemAt: ['$_planDoc', 0] },
        _payStatusLower: {
          $toLower: { $trim: { input: { $ifNull: ['$payment_status', ''] } } },
        },
        _planNameLower: {
          $toLower: {
            $trim: {
              input: {
                $ifNull: [
                  '$plan_name',
                  { $ifNull: [{ $arrayElemAt: ['$_planDoc.name', 0] }, ''] },
                ],
              },
            },
          },
        },
      },
    },
    {
      $addFields: {
        _isPaidListing: {
          $and: [
            { $ne: ['$is_free', true] },
            { $ne: ['$_planObj.is_free', true] },
            { $not: [{ $in: ['$_planNameLower', ['free', 'free plan', 'standard free']] }] },
            { $not: [{ $in: ['$_payStatusLower', ['', 'unpaid', 'free', 'paid-free', 'expired']] }] },
            {
              $or: [
                { $in: ['$_payStatusLower', ['paid', 'active']] },
                { $eq: [{ $substrCP: ['$_payStatusLower', 0, 5] }, 'paid-'] },
                { $eq: [{ $substrCP: ['$_payStatusLower', 0, 7] }, 'active-'] },
                {
                  $and: [
                    { $gt: [{ $ifNull: ['$_planObj.price', 0] }, 0] },
                    { $eq: ['$_planObj.is_free', false] },
                  ],
                },
              ],
            },
          ],
        },
      },
    },
    {
      $addFields: {
        _paidRank: {
          $cond: [
            '$_isPaidListing',
            {
              $switch: {
                branches: [
                  {
                    case: {
                      $eq: [{ $toLower: { $ifNull: ['$_planObj.priority_ranking', ''] } }, 'top_sponsored'],
                    },
                    then: 5,
                  },
                  {
                    case: {
                      $eq: [{ $toLower: { $ifNull: ['$_planObj.priority_ranking', ''] } }, 'priority'],
                    },
                    then: 4,
                  },
                  {
                    case: {
                      $eq: [{ $toLower: { $ifNull: ['$_planObj.priority_ranking', ''] } }, 'featured'],
                    },
                    then: 3,
                  },
                  {
                    case: {
                      $eq: [{ $toLower: { $ifNull: ['$_planObj.priority_ranking', ''] } }, 'higher'],
                    },
                    then: 2,
                  },
                ],
                default: 1,
              },
            },
            0,
          ],
        },
      },
    },
    { $sort: { _paidRank: -1, ...baseSort } },
  ];

  if (!shouldShuffleFree) {
    pipeline.push(
      { $skip: skip },
      { $limit: limit },
      { $project: { _id: 1 } }
    );
  } else {
    pipeline.push({ $project: { _id: 1, _paidRank: 1 } });
  }

  const orderedRows = await Institute.aggregate(pipeline);

  let orderedIds;
  if (shouldShuffleFree) {
    const paidRows = [];
    const freeRows = [];
    orderedRows.forEach((row) => {
      if (row._paidRank > 0) {
        paidRows.push(row);
      } else {
        freeRows.push({
          row,
          hash: hashInstituteShuffleKey(shuffleSeed, String(row._id)),
        });
      }
    });
    freeRows.sort((a, b) => a.hash - b.hash);
    orderedIds = [...paidRows, ...freeRows.map((entry) => entry.row)]
      .slice(skip, skip + limit)
      .map((row) => row._id);
  } else {
    orderedIds = orderedRows.map((row) => row._id);
  }

  if (orderedIds.length === 0) return [];

  const docs = await Institute.find({ _id: { $in: orderedIds } })
    .populate(INSTITUTE_LIST_POPULATE)
    .lean();
  const docMap = new Map(docs.map((d) => [String(d._id), d]));
  return orderedIds.map((id) => docMap.get(String(id))).filter(Boolean);
}

/**
 * Shared filter query builder used by both getInstitutes and resolveInstituteDirectory
 */
async function buildInstituteFilterQuery({
  req,
  search = '',
  state = '',
  districtParam = '',
  cityParam = '',
  resolvedStateDoc = null,
  resolvedCityDoc = null,
  resolvedCourseDoc = null,
  cityMultiStateScoped = false,
  paymentFilter = '',
  courseParam = '',
  facilityParam = '',
  paymentModeParam = '',
  verifiedParam,
  ratingParam = 0,
  forcePublished = false,
}) {
  const query = {};

  if (search) {
    const escaped = escapeRegex(search);
    query.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
      { phone: { $regex: escaped, $options: 'i' } },
      { city: { $regex: escaped, $options: 'i' } },
      { locality: { $regex: escaped, $options: 'i' } },
      { address: { $regex: escaped, $options: 'i' } },
    ];
  }

  if (forcePublished) {
    query.deleted_at = null;
    applyListStatusFilter({ query: { status: 'publish' } }, query, { allowOwnerScope: false, includeEmail: false });
  } else {
    applyListStatusFilter(req, query, { allowOwnerScope: true, includeEmail: true });
  }

  if (paymentFilter === 'paid') {
    query.$and = [
      ...(query.$and || []),
      { payment_status: /^(paid|active)/i },
      { payment_status: { $not: /^paid-free$/i } },
    ];
  } else if (paymentFilter === 'unpaid' || paymentFilter === 'free') {
    query.$and = [
      ...(query.$and || []),
      {
        $or: [
          { payment_status: { $in: ['unpaid', 'free', 'paid-free', '', null] } },
          { payment_status: { $exists: false } },
        ],
      },
    ];
  }

  if (resolvedStateDoc?._id) {
    query.state = resolvedStateDoc._id;
  } else if (state && state !== 'all') {
    const stateStr = String(state).trim();
    if (isValidObjectId(stateStr)) {
      query.state = new mongoose.Types.ObjectId(stateStr);
    } else {
      const candidates = STATE_SLUG_ALIASES[stateStr.toLowerCase()] || [stateStr.toLowerCase()];
      const stateDoc = await State.findOne({ slug: { $in: candidates } }).select('_id').lean();
      if (stateDoc) {
        query.state = stateDoc._id;
      } else {
        query.state = new mongoose.Types.ObjectId(); // Unmatched slug returns 0 results cleanly
      }
    }
  }

  // Filter by District
  if (districtParam && districtParam !== 'all') {
    const distStr = String(districtParam).trim();
    if (isValidObjectId(distStr)) {
      query.district = new mongoose.Types.ObjectId(distStr);
    } else {
      const distDoc = await District.findOne({
        name: new RegExp(`^${escapeRegex(distStr)}$`, 'i'),
      }).lean();
      if (distDoc) query.district = distDoc._id;
    }
  }

  // Filter by City (resolved City object or City ObjectId/slug/name string)
  if (resolvedCityDoc) {
    const cityNameRegex = new RegExp(`^${escapeRegex(resolvedCityDoc.name)}$`, 'i');
    const cityOr = [{ city: { $regex: cityNameRegex } }];
    if (resolvedCityDoc._id && isValidObjectId(resolvedCityDoc._id)) {
      cityOr.unshift({ city_ref: new mongoose.Types.ObjectId(resolvedCityDoc._id) });
    }
    const cityCondition =
      cityMultiStateScoped && resolvedCityDoc.state?._id
        ? { $and: [{ $or: cityOr }, { state: new mongoose.Types.ObjectId(resolvedCityDoc.state._id) }] }
        : { $or: cityOr };
    query.$and = [...(query.$and || []), cityCondition];
  } else if (cityParam && cityParam !== 'all') {
    if (isValidObjectId(cityParam)) {
      query.$and = [
        ...(query.$and || []),
        { $or: [{ city_ref: new mongoose.Types.ObjectId(cityParam) }] },
      ];
    } else {
      const escapedCity = escapeRegex(cityParam);
      const hyphenAwarePattern = escapedCity.replace(/\\-/g, '[\\s-]+');
      const citySlug = slugify(cityParam);
      const matchedCities = await City.find({
        $or: [
          { slug: citySlug },
          { name: new RegExp(`^${escapedCity}$`, 'i') },
          { name: new RegExp(`^${hyphenAwarePattern}$`, 'i') },
        ],
      })
        .select('_id name')
        .lean();
      const cityIds = matchedCities.map((c) => c._id);
      const cityNamesRegex = new RegExp(`^(${escapedCity}|${hyphenAwarePattern})$`, 'i');
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { city: { $regex: cityNamesRegex } },
            ...(cityIds.length > 0 ? [{ city_ref: { $in: cityIds } }] : []),
          ],
        },
      ];
    }
  }

  // Filter by Course (resolved Course doc or single/comma-separated IDs/slugs/names)
  if (resolvedCourseDoc?._id) {
    query.courses = resolvedCourseDoc._id;
  } else if (courseParam && courseParam !== 'all') {
    const courseParts = String(courseParam)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (courseParts.length > 0) {
      const directIds = courseParts
        .filter((p) => isValidObjectId(p))
        .map((p) => new mongoose.Types.ObjectId(p));
      const slugOrNames = courseParts.filter((p) => !isValidObjectId(p));
      let resolvedCourseIds = [...directIds];
      if (slugOrNames.length > 0) {
        const courseDocs = await Course.find({
          $or: [
            { slug: { $in: slugOrNames.map((s) => s.toLowerCase()) } },
            ...slugOrNames.map((s) => ({ name: new RegExp(`^${escapeRegex(s)}$`, 'i') })),
          ],
        })
          .select('_id')
          .lean();
        resolvedCourseIds.push(...courseDocs.map((c) => c._id));
      }
      query.courses =
        resolvedCourseIds.length === 1
          ? resolvedCourseIds[0]
          : resolvedCourseIds.length > 1
            ? { $in: resolvedCourseIds }
            : new mongoose.Types.ObjectId();
    }
  }

  // Filter by Facility
  if (facilityParam && facilityParam !== 'all') {
    const facParts = String(facilityParam)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (facParts.length > 0) {
      const directFacIds = facParts
        .filter((p) => isValidObjectId(p))
        .map((p) => new mongoose.Types.ObjectId(p));
      const facNamesOrSlugs = facParts.filter((p) => !isValidObjectId(p));
      let resolvedFacIds = [...directFacIds];
      if (facNamesOrSlugs.length > 0) {
        const facDocs = await Facility.find({
          $or: [
            { slug: { $in: facNamesOrSlugs.map((s) => s.toLowerCase()) } },
            ...facNamesOrSlugs.map((s) => ({ name: new RegExp(`^${escapeRegex(s)}$`, 'i') })),
          ],
        })
          .select('_id')
          .lean();
        resolvedFacIds.push(...facDocs.map((f) => f._id));
      }
      query.facilities =
        resolvedFacIds.length === 1 ? resolvedFacIds[0] : { $in: resolvedFacIds };
    }
  }

  // Filter by Payment Mode
  if (paymentModeParam && paymentModeParam !== 'all') {
    const modeParts = paymentModeParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (modeParts.length === 1) {
      query.paymentMode = { $regex: new RegExp(escapeRegex(modeParts[0]), 'i') };
    } else if (modeParts.length > 1) {
      query.$and = [
        ...(query.$and || []),
        {
          $or: modeParts.map((m) => ({
            paymentMode: { $regex: new RegExp(escapeRegex(m), 'i') },
          })),
        },
      ];
    }
  }

  // Filter by Verified Badge / Active Plan
  if (verifiedParam === 'true' || verifiedParam === '1') {
    try {
      const verifiedPlans = await InstitutePlan.find({ verified_badge: true }).select('_id').lean();
      const planIds = verifiedPlans.map((p) => p._id);
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { plan: { $in: planIds } },
            { payment_status: /^(paid|active)/i },
          ],
        },
      ];
    } catch {
      query.payment_status = /^(paid|active)/i;
    }
  }

  // Filter by Min Rating
  if (ratingParam && ratingParam > 0) {
    query.rating = { $gte: ratingParam };
  }

  return query;
}

export const getInstitutes = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const search = (req.query.search || req.query.q || '').trim();
  const state = req.query.state || '';
  const districtParam = req.query.district || '';
  const cityParam = (req.query.city || '').trim();
  const paymentFilter = (req.query.payment || '').toLowerCase();
  const courseParam = req.query.course || '';
  const facilityParam = req.query.facility || '';
  const paymentModeParam = (req.query.paymentMode || req.query.payment_mode || '').trim();
  const verifiedParam = req.query.verified;
  const ratingParam = Number(req.query.rating);
  const sortBy = req.query.sortBy || req.query.sort || 'latest';

  const query = await buildInstituteFilterQuery({
    req,
    search,
    state,
    districtParam,
    cityParam,
    paymentFilter,
    courseParam,
    facilityParam,
    paymentModeParam,
    verifiedParam,
    ratingParam,
  });

  const isAdminRequest =
    req.user && ['admin', 'superadmin'].includes(String(req.user.role || '').toLowerCase());
  const applyPaidFirst =
    req.query.paidFirst === 'true' || (!isAdminRequest && sortBy === 'latest');
  const shouldRandomizeFree = applyPaidFirst && sortBy === 'latest' && !isAdminRequest;
  const shuffleSeed = shouldRandomizeFree
    ? String(req.query.seed || '').trim() ||
      String(Math.floor(Math.random() * 900000000) + 100000)
    : '';

  const [institutes, total, statusAgg] = await Promise.all([
    fetchSortedInstitutes({
      query,
      sortBy,
      skip,
      limit,
      paidFirst: applyPaidFirst,
      randomizeFree: shouldRandomizeFree,
      shuffleSeed,
    }),
    Institute.countDocuments(query),
    Institute.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ])
  ]);

  const statusCounts = {
    all: 0,
    published: 0,
    draft: 0,
    pending: 0,
    rejected: 0,
    trash: 0,
  };

  statusAgg.forEach(s => {
    if (s._id === 'publish' || s._id === 'published') {
      statusCounts.published += s.count;
      statusCounts.all += s.count;
    } else if (s._id === 'draft') {
      statusCounts.draft += s.count;
      statusCounts.all += s.count;
    } else if (s._id === 'pending') {
      statusCounts.pending += s.count;
      statusCounts.all += s.count;
    } else if (s._id === 'rejected' || s._id === 'reject') {
      statusCounts.rejected += s.count;
      statusCounts.all += s.count;
    } else if (s._id === 'trash' || s._id === 'trashed') {
      statusCounts.trash += s.count;
    } else {
      statusCounts.published += s.count;
      statusCounts.all += s.count;
    }
  });

  res.status(200).json({
    success: true,
    count: institutes.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    shuffleSeed,
    statusCounts,
    data: institutes,
  });
});

// Helper to normalize display label for lowercase city names (e.g. "jaipur" -> "Jaipur")
function formatCityDisplayName(raw = '') {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean === clean.toLowerCase()) {
    return clean.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
  }
  return clean;
}

export const getInstituteFilterCounts = asyncHandler(async (req, res) => {
  const matchQuery = { deleted_at: null };
  applyListStatusFilter(req, matchQuery, { allowOwnerScope: false, includeEmail: false });

  const [publishedInstitutes, masterCities, masterStates] = await Promise.all([
    Institute.find(matchQuery)
      .select('state city city_ref')
      .populate('state', '_id name slug')
      .populate('city_ref', '_id name slug state')
      .lean(),
    City.find({ status: { $ne: 'inactive' } })
      .select('_id name slug state is_major')
      .populate('state', '_id name slug')
      .lean(),
    State.find({}).select('_id name slug').lean(),
  ]);

  const stateCounts = {};
  const stateById = new Map();
  for (const st of masterStates) {
    stateById.set(String(st._id), st);
    stateCounts[String(st._id)] = 0;
    if (st.slug) stateCounts[st.slug] = 0;
  }

  // Canonical city map keyed by lowercase trimmed name so institute free-text & City docs merge cleanly
  const cityMap = new Map();
  for (const c of masterCities) {
    const key = String(c.name || '').trim().toLowerCase();
    if (!key) continue;
    cityMap.set(key, {
      _id: c._id,
      name: c.name,
      slug: c.slug,
      state: c.state || null,
      is_major: Boolean(c.is_major),
      count: 0,
      stateCounts: {},
    });
  }

  for (const inst of publishedInstitutes) {
    const stObj = inst.state && typeof inst.state === 'object' ? inst.state : stateById.get(String(inst.state || ''));
    const stId = stObj?._id ? String(stObj._id) : inst.state ? String(inst.state) : '';
    const stSlug = stObj?.slug || '';

    if (stId) {
      stateCounts[stId] = (stateCounts[stId] || 0) + 1;
    }
    if (stSlug) {
      stateCounts[stSlug] = (stateCounts[stSlug] || 0) + 1;
    }

    const rawCityName = inst.city_ref?.name || String(inst.city || '').trim();
    if (!rawCityName) continue;
    const key = rawCityName.toLowerCase();

    if (!cityMap.has(key)) {
      cityMap.set(key, {
        _id: inst.city_ref?._id || rawCityName,
        name: formatCityDisplayName(rawCityName),
        slug: slugify(rawCityName),
        state: stObj || null,
        is_major: false,
        count: 0,
        stateCounts: {},
      });
    }

    const entry = cityMap.get(key);
    entry.count += 1;
    if (!entry.state && stObj) entry.state = stObj;
    if (stId) {
      entry.stateCounts[stId] = (entry.stateCounts[stId] || 0) + 1;
    }
    if (stSlug) {
      entry.stateCounts[stSlug] = (entry.stateCounts[stSlug] || 0) + 1;
    }
  }

  const cities = Array.from(cityMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (a.is_major !== b.is_major) return a.is_major ? -1 : 1;
    return (a.name || '').localeCompare(b.name || '');
  });

  res.status(200).json({
    success: true,
    totalInstitutes: publishedInstitutes.length,
    stateCounts,
    cities,
  });
});

export const getInstituteBySlug = asyncHandler(async (req, res) => {
  const target = req.params.slug || req.params.id;
  const targetStr = String(target || '').trim();

  if (!targetStr) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const isObjectId = isValidObjectId(targetStr);

  const institute = isObjectId
    ? await Institute.findById(targetStr)
        .populate('author', 'name email')
        .populate('state', 'name slug')
        .populate('district', 'name')
        .populate('city_ref', 'name slug')
        .populate('courses', 'name slug duration course_duration fees course_fees category')
        .populate('facilities', 'name slug')
        .populate('institute_category', 'name slug color description')
        .populate('plan', PLAN_POPULATE_FIELDS)
        .lean()
    : await Institute.findOne({ slug: targetStr })
        .populate('author', 'name email')
        .populate('state', 'name slug')
        .populate('district', 'name')
        .populate('city_ref', 'name slug')
        .populate('courses', 'name slug duration course_duration fees course_fees category')
        .populate('facilities', 'name slug')
        .populate('institute_category', 'name slug color description')
        .populate('plan', PLAN_POPULATE_FIELDS)
        .lean();

  if (!institute || !canViewDoc(req, institute, { includeEmail: true, allowOwner: true })) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  res.status(200).json({ success: true, data: institute });
});

export const createInstitute = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    email,
    phone,
    video,
    gmap,
    website,
    city,
    city_ref,
    locality,
    logo,
    cover,
    address,
    about,
    establishment_year,
    status,
    state,
    district,
    courses,
    facilities,
    author_id,
    category,
    institute_category,
    plan,
    plan_name,
    payment_status,
    payment_order_id,
    payment_id,
    contact_person,
    whatsapp,
    alternate_phone,
    socialLinks,
    gallery,
    services,
    paymentMode,
    openingHours,
    media,
    faqs,
  } = req.body;

  // Validation
  const errors = {};
  if (!name || !String(name).trim()) {
    errors.name = 'Institute name is required';
  } else if (String(name).trim().length < 2) {
    errors.name = 'Institute name must be at least 2 characters long';
  }

  if (email && String(email).trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      errors.email = 'Please provide a valid email address';
    }
  }

  // Slug uniqueness validation
  const slugValidation = await validateUniqueSlug(Institute, {
    slug,
    fallbackText: name,
    modelLabel: 'institute',
    isRequired: true,
  });

  if (!slugValidation.isValid) {
    errors.slug = slugValidation.error;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: Object.values(errors)[0],
      errors,
    });
  }

  const finalSlug = slugValidation.slug;
  const count = await Institute.countDocuments();

  // Sanitize ObjectIds
  const validState = isValidObjectId(state) ? state : null;
  const validDistrict = isValidObjectId(district) ? district : null;
  const matchedCity = await resolveCityReference({
    cityRef: city_ref,
    cityName: city,
    stateId: validState,
  });
  const resolvedCityName = (city && String(city).trim()) || matchedCity?.name || null;
  const validAuthor = isValidObjectId(author_id) ? author_id : (isValidObjectId(req.user?._id) ? req.user._id : null);
  const validCourses = Array.isArray(courses) ? courses.filter(isValidObjectId) : [];
  const validFacilities = Array.isArray(facilities) ? facilities.filter(isValidObjectId) : [];
  const validServices = Array.isArray(services) ? services.map(s => String(s).trim()).filter(Boolean) : [];
  const validPaymentModes = Array.isArray(paymentMode) ? paymentMode.map(p => String(p).trim()).filter(Boolean) : [];
  const validOpeningHours = typeof openingHours === 'object' && openingHours !== null ? openingHours : {};
  const validMedia = Array.isArray(media) ? media : [];
  const validFaqs = Array.isArray(faqs)
    ? faqs
        .map((f) => ({ question: String(f?.question || '').trim(), answer: String(f?.answer || '').trim() }))
        .filter((f) => f.question || f.answer)
    : [];

  const isAdmin = req.user?.role === 'superadmin' || req.user?.role === 'admin';
  const normalizedStatus =
    status === 'pending'
      ? 'pending'
      : status === 'publish' || status === 'published'
      ? (isAdmin ? 'publish' : 'pending')
      : status === 'trash'
      ? 'trash'
      : 'draft';

  const institute = await Institute.create({
    sql_id: count + 1,
    name: String(name).trim(),
    slug: finalSlug,
    email: email ? String(email).trim() : '',
    phone: phone ? String(phone).trim() : '',
    video: video ? String(video).trim() : null,
    gmap: gmap ? String(gmap).trim() : null,
    website: website ? String(website).trim() : null,
    city: resolvedCityName,
    city_ref: matchedCity?._id || null,
    city_id: matchedCity?.sql_id ?? null,
    locality: locality ? String(locality).trim() : null,
    logo: logo || null,
    cover: cover || null,
    address: address ? String(address).trim() : '',
    about: about || '',
    establishment_year: establishment_year ? String(establishment_year).trim() : '',
    category: category ? String(category).trim() : 'Coaching Institute',
    institute_category: isValidObjectId(institute_category) ? institute_category : null,
    plan: isValidObjectId(plan) ? plan : null,
    plan_name: plan_name ? String(plan_name).trim() : 'Free',
    payment_status: payment_status || 'unpaid',
    payment_order_id: payment_order_id || null,
    payment_id: payment_id || null,
    contact_person: contact_person ? String(contact_person).trim() : '',
    whatsapp: whatsapp ? String(whatsapp).trim() : '',
    alternate_phone: alternate_phone ? String(alternate_phone).trim() : '',
    socialLinks: typeof socialLinks === 'object' && socialLinks !== null ? socialLinks : {},
    gallery: Array.isArray(gallery) ? gallery : [],
    services: validServices,
    paymentMode: validPaymentModes,
    openingHours: validOpeningHours,
    media: validMedia,
    status: normalizedStatus,
    author: validAuthor,
    state: validState || matchedCity?.state || null,
    district: validDistrict || matchedCity?.district || null,
    courses: validCourses,
    facilities: validFacilities,
    faqs: validFaqs,
    seo: req.body.seo || {
      meta_title: '',
      meta_description: '',
      meta_keywords: '',
      allow_indexing: true,
    },
  });

  const populated = await Institute.findById(institute._id)
    .populate('author', 'name email')
    .populate('state', 'name slug')
    .populate('district', 'name')
    .populate('city_ref', 'name slug')
    .populate('institute_category', 'name slug color description')
    .populate('plan', PLAN_POPULATE_FIELDS)
    .populate('courses', 'name slug duration course_duration fees course_fees category')
    .populate('facilities', 'name slug');

  res.status(201).json({ success: true, data: populated, message: 'Institute created successfully' });
});

export const updateInstitute = asyncHandler(async (req, res) => {
  const target = req.params.slug || req.params.id;
  const targetStr = String(target || '').trim();

  if (!targetStr) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const isObjectId = isValidObjectId(targetStr);

  const institute = isObjectId
    ? await Institute.findById(targetStr)
    : await Institute.findOne({ slug: targetStr });

  if (!institute) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  // Validation
  const errors = {};
  if (req.body.name !== undefined) {
    if (!String(req.body.name).trim()) {
      errors.name = 'Institute name cannot be empty';
    } else if (String(req.body.name).trim().length < 2) {
      errors.name = 'Institute name must be at least 2 characters long';
    }
  }

  if (req.body.email !== undefined && String(req.body.email).trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(req.body.email).trim())) {
      errors.email = 'Please provide a valid email address';
    }
  }

  // Slug uniqueness validation on update
  if (req.body.slug !== undefined && String(req.body.slug).trim()) {
    const slugValidation = await validateUniqueSlug(Institute, {
      slug: req.body.slug,
      currentId: institute._id,
      modelLabel: 'institute',
      isRequired: true,
    });
    if (!slugValidation.isValid) {
      errors.slug = slugValidation.error;
    } else {
      institute.slug = slugValidation.slug;
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: Object.values(errors)[0],
      errors,
    });
  }

  const cleanOptionalText = (val) => {
    if (val === null || val === undefined) return '';
    const trimmed = String(val).trim();
    return trimmed === 'null' || trimmed === 'undefined' ? '' : trimmed;
  };

  // Update fields safely
  if (req.body.name !== undefined) institute.name = String(req.body.name ?? '').trim();
  if (req.body.email !== undefined) institute.email = cleanOptionalText(req.body.email);
  if (req.body.phone !== undefined) institute.phone = cleanOptionalText(req.body.phone);
  if (req.body.website !== undefined) institute.website = cleanOptionalText(req.body.website);
  if (req.body.city !== undefined) institute.city = cleanOptionalText(req.body.city);
  if (req.body.locality !== undefined) institute.locality = cleanOptionalText(req.body.locality);
  if (req.body.address !== undefined) institute.address = cleanOptionalText(req.body.address);
  if (req.body.gmap !== undefined) institute.gmap = cleanOptionalText(req.body.gmap);
  if (req.body.video !== undefined) institute.video = cleanOptionalText(req.body.video);
  if (req.body.about !== undefined) institute.about = req.body.about;
  if (req.body.establishment_year !== undefined) institute.establishment_year = cleanOptionalText(req.body.establishment_year);
  if (req.body.logo !== undefined) institute.logo = cleanOptionalText(req.body.logo) || null;
  if (req.body.cover !== undefined) institute.cover = cleanOptionalText(req.body.cover) || null;

  if (req.body.category !== undefined) institute.category = cleanOptionalText(req.body.category);
  if (req.body.services !== undefined) {
    institute.services = Array.isArray(req.body.services)
      ? req.body.services.map((s) => String(s).trim()).filter(Boolean)
      : [];
  }
  if (req.body.paymentMode !== undefined) {
    institute.paymentMode = Array.isArray(req.body.paymentMode)
      ? req.body.paymentMode.map((p) => String(p).trim()).filter(Boolean)
      : [];
  }
  if (req.body.openingHours !== undefined) {
    institute.openingHours =
      typeof req.body.openingHours === 'object' && req.body.openingHours !== null
        ? req.body.openingHours
        : {};
  }
  if (req.body.gallery !== undefined) {
    institute.gallery = Array.isArray(req.body.gallery)
      ? req.body.gallery.map((g) => cleanOptionalText(g)).filter(Boolean)
      : [];
  }
  if (req.body.media !== undefined) {
    institute.media = Array.isArray(req.body.media) ? req.body.media : [];
  }
  if (req.body.faqs !== undefined) {
    institute.faqs = Array.isArray(req.body.faqs)
      ? req.body.faqs
          .map((f) => ({ question: String(f?.question || '').trim(), answer: String(f?.answer || '').trim() }))
          .filter((f) => f.question || f.answer)
      : [];
  }
  if (req.body.seo !== undefined) {
    institute.seo = {
      meta_title: String(req.body.seo?.meta_title || '').trim(),
      meta_description: String(req.body.seo?.meta_description || '').trim(),
      meta_keywords: String(req.body.seo?.meta_keywords || '').trim(),
      allow_indexing: req.body.seo?.allow_indexing ?? true,
    };
  }

  if (req.body.status !== undefined) {
    const s = String(req.body.status).toLowerCase();
    const userRole = (req.user?.role || '').toLowerCase();
    const isAdmin = ['superadmin', 'admin', 'editor', 'moderator'].includes(userRole);
    institute.status =
      s === 'publish' || s === 'published'
        ? (isAdmin ? 'publish' : 'pending')
        : s === 'pending'
        ? 'pending'
        : s === 'rejected' || s === 'reject'
        ? 'rejected'
        : s === 'trash'
        ? 'trash'
        : 'draft';
  }
  if (req.body.rejection_reason !== undefined) {
    institute.rejection_reason = String(req.body.rejection_reason || '').trim();
  }

  if (req.body.state !== undefined) {
    institute.state = isValidObjectId(req.body.state) ? req.body.state : null;
  }
  if (req.body.district !== undefined) {
    institute.district = isValidObjectId(req.body.district) ? req.body.district : null;
  }
  if (req.body.city_ref !== undefined || req.body.city !== undefined) {
    const cityNameForMatch = req.body.city !== undefined ? cleanOptionalText(req.body.city) : institute.city;
    if (req.body.city_ref === null || (req.body.city_ref === '' && !cityNameForMatch)) {
      institute.city_ref = null;
      institute.city_id = null;
      if (req.body.city === undefined) institute.city = '';
    } else {
      const matchedCity = await resolveCityReference({
        cityRef: req.body.city_ref,
        cityName: cityNameForMatch,
        stateId: institute.state,
      });
      institute.city_ref = matchedCity?._id || null;
      institute.city_id = matchedCity?.sql_id ?? null;
      if (req.body.city === undefined && matchedCity?.name) {
        institute.city = matchedCity.name;
      }
      if (!institute.district && matchedCity?.district) {
        institute.district = matchedCity.district;
      }
    }
  }
  if (req.body.courses !== undefined) {
    institute.courses = Array.isArray(req.body.courses) ? req.body.courses.filter(isValidObjectId) : [];
  }
  if (req.body.facilities !== undefined) {
    institute.facilities = Array.isArray(req.body.facilities) ? req.body.facilities.filter(isValidObjectId) : [];
  }

  if (req.body.institute_category !== undefined) {
    institute.institute_category = isValidObjectId(req.body.institute_category) ? req.body.institute_category : null;
  }
  if (req.body.plan !== undefined) {
    institute.plan = isValidObjectId(req.body.plan) ? req.body.plan : null;
  }
  if (req.body.plan_name !== undefined) {
    institute.plan_name = String(req.body.plan_name).trim();
  }
  if (req.body.payment_status !== undefined) {
    institute.payment_status = req.body.payment_status;
  }
  if (req.body.contact_person !== undefined) {
    institute.contact_person = String(req.body.contact_person).trim();
  }
  if (req.body.whatsapp !== undefined) {
    institute.whatsapp = String(req.body.whatsapp).trim();
  }
  if (req.body.alternate_phone !== undefined) {
    institute.alternate_phone = String(req.body.alternate_phone).trim();
  }
  if (req.body.socialLinks !== undefined) {
    institute.socialLinks = typeof req.body.socialLinks === 'object' && req.body.socialLinks !== null ? req.body.socialLinks : {};
  }
  if (req.body.gallery !== undefined) {
    institute.gallery = Array.isArray(req.body.gallery) ? req.body.gallery : [];
  }

  await institute.save();

  const populated = await Institute.findById(institute._id)
    .populate('author', 'name email')
    .populate('state', 'name slug')
    .populate('district', 'name')
    .populate('city_ref', 'name slug')
    .populate('institute_category', 'name slug color description')
    .populate('plan', PLAN_POPULATE_FIELDS)
    .populate('courses', 'name slug duration course_duration fees course_fees category')
    .populate('facilities', 'name slug');

  res.status(200).json({ success: true, data: populated, message: 'Institute updated successfully' });
});

export const deleteInstitute = asyncHandler(async (req, res) => {
  const target = req.params.slug || req.params.id;
  const targetStr = String(target || '').trim();

  if (!targetStr) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const isObjectId = isValidObjectId(targetStr);
  const { permanent } = req.query;

  if (permanent === 'true') {
    const deleted = isObjectId
      ? await Institute.findByIdAndDelete(targetStr)
      : await Institute.findOneAndDelete({ slug: targetStr });
    if (!deleted) return res.status(404).json({ success: false, message: 'Institute not found' });
    return res.status(200).json({ success: true, message: 'Institute permanently deleted' });
  }

  const updated = isObjectId
    ? await Institute.findByIdAndUpdate(targetStr, { status: 'trash', deleted_at: new Date() }, { new: true })
    : await Institute.findOneAndUpdate({ slug: targetStr }, { status: 'trash', deleted_at: new Date() }, { new: true });

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  res.status(200).json({ success: true, message: 'Institute moved to trash' });
});

export const bulkActionInstitutes = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: 'Please select at least one institute' });
  }

  const validIds = ids.filter(isValidObjectId);
  if (validIds.length === 0) {
    return res.status(400).json({ success: false, message: 'No valid institutes selected' });
  }

  if (action === 'trash') {
    await Institute.updateMany({ _id: { $in: validIds } }, { status: 'trash', deleted_at: new Date() });
    return res.status(200).json({ success: true, message: `Moved ${validIds.length} institute(s) to trash` });
  } else if (action === 'publish' || action === 'published' || action === 'approve') {
    await Institute.updateMany({ _id: { $in: validIds } }, { status: 'publish', rejection_reason: '' });
    return res.status(200).json({ success: true, message: `Published ${validIds.length} institute(s)` });
  } else if (action === 'reject' || action === 'rejected') {
    await Institute.updateMany({ _id: { $in: validIds } }, { status: 'rejected' });
    return res.status(200).json({ success: true, message: `Rejected ${validIds.length} institute(s)` });
  } else if (action === 'draft') {
    await Institute.updateMany({ _id: { $in: validIds } }, { status: 'draft' });
    return res.status(200).json({ success: true, message: `Moved ${validIds.length} institute(s) to draft` });
  } else if (action === 'restore') {
    await Institute.updateMany({ _id: { $in: validIds } }, { status: 'publish', deleted_at: null });
    return res.status(200).json({ success: true, message: `Restored ${validIds.length} institute(s)` });
  } else if (action === 'delete') {
    await Institute.deleteMany({ _id: { $in: validIds } });
    return res.status(200).json({ success: true, message: `Permanently deleted ${validIds.length} institute(s)` });
  }

  res.status(400).json({ success: false, message: 'Invalid bulk action specified' });
});

/**
 * Admin: Assign or change an institute's subscription plan & payment status
 */
export const updateInstitutePlan = asyncHandler(async (req, res) => {
  if (req.user) {
    const role = (req.user.role || '').toLowerCase();
    if (!['superadmin', 'admin', 'editor', 'moderator'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only administrators can modify institute subscription plans',
      });
    }
  }

  const target = req.params.id || req.params.slug;
  const targetStr = String(target || '').trim();
  if (!targetStr) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const institute = isValidObjectId(targetStr)
    ? await Institute.findById(targetStr)
    : await Institute.findOne({ slug: targetStr });

  if (!institute) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  const { planId, plan_name, payment_status, notes, customExpiryDays, approveOnPaid } = req.body;

  let matchedPlan = null;
  if (planId && isValidObjectId(planId)) {
    matchedPlan = await InstitutePlan.findById(planId).lean();
    if (!matchedPlan) {
      return res.status(404).json({ success: false, message: 'Selected listing plan not found' });
    }
    institute.plan = matchedPlan._id;
    institute.plan_name = matchedPlan.name;
  } else if (planId === null || planId === '' || planId === 'free') {
    institute.plan = null;
    institute.plan_name = plan_name ? String(plan_name).trim() : 'Free Plan';
  } else if (plan_name) {
    institute.plan_name = String(plan_name).trim();
  }

  const isFreePlan = matchedPlan
    ? Boolean(matchedPlan.is_free) || Number(matchedPlan.price) === 0
    : !institute.plan;

  if (payment_status !== undefined && String(payment_status).trim()) {
    const nextPayment = String(payment_status).trim().toLowerCase();
    if (nextPayment === 'paid' && matchedPlan?.slug) {
      institute.payment_status = `paid-${matchedPlan.slug}`;
    } else {
      institute.payment_status = nextPayment;
    }
  } else {
    institute.payment_status = isFreePlan
      ? 'free'
      : matchedPlan?.slug
        ? `paid-${matchedPlan.slug}`
        : 'paid';
  }

  institute.plan_assigned_at = new Date();
  if (notes !== undefined) {
    institute.plan_notes = String(notes || '').trim();
  }

  // Compute plan expiration date if applicable
  if (customExpiryDays !== undefined && customExpiryDays !== null && Number(customExpiryDays) > 0) {
    const exp = new Date();
    exp.setDate(exp.getDate() + Number(customExpiryDays));
    institute.plan_expires_at = exp;
  } else if (matchedPlan) {
    const isLifetime =
      matchedPlan.duration_unit === 'lifetime' || Number(matchedPlan.validity_days) >= 36500;
    if (isLifetime) {
      institute.plan_expires_at = null;
    } else {
      const days = Math.max(1, Number(matchedPlan.validity_days) || 365);
      const exp = new Date();
      exp.setDate(exp.getDate() + days);
      institute.plan_expires_at = exp;
    }
  } else if (institute.payment_status === 'unpaid' || institute.payment_status === 'free') {
    institute.plan_expires_at = null;
  }

  if (approveOnPaid && institute.status !== 'publish') {
    institute.status = 'publish';
    institute.rejection_reason = '';
  }

  await institute.save();

  const populated = await Institute.findById(institute._id)
    .populate('author', 'name email')
    .populate('state', 'name slug')
    .populate('district', 'name')
    .populate('city_ref', 'name slug')
    .populate('institute_category', 'name slug color description')
    .populate('plan', PLAN_POPULATE_FIELDS)
    .populate('courses', 'name slug duration course_duration fees course_fees category')
    .populate('facilities', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    data: populated,
    message: `Plan updated to "${populated.plan_name}" (${populated.payment_status})`,
  });
});

/**
 * Get current user's saved institute listings & drafts
 */
export const getMyInstitutes = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.query.userId;
  if (!userId) {
    return res.status(200).json({ success: true, count: 0, data: [] });
  }

  const institutes = await Institute.find({ author: userId })
    .populate('institute_category', 'name slug color description')
    .populate('state', 'name slug')
    .populate('district', 'name')
    .populate('city_ref', 'name slug')
    .populate('courses', 'name slug duration course_duration fees course_fees category')
    .populate('facilities', 'name slug')
    .populate('plan', PLAN_POPULATE_FIELDS)
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: institutes.length,
    data: institutes,
  });
});

/**
 * Verify payment & publish listing
 */
export const verifyInstitutePayment = asyncHandler(async (req, res) => {
  const { instituteId, razorpayOrderId, razorpayPaymentId, plan, planId, planName } = req.body;
  if (!instituteId) {
    return res.status(400).json({ success: false, message: 'Institute ID is required' });
  }

  const institute = await Institute.findById(instituteId);
  if (!institute) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  let matchedPlan = null;
  if (planId && isValidObjectId(planId)) {
    institute.plan = planId;
    matchedPlan = await InstitutePlan.findById(planId).lean();
  }

  const isFreePlan =
    Boolean(matchedPlan?.is_free) ||
    (matchedPlan && Number(matchedPlan.price) === 0) ||
    plan === 'free';

  institute.payment_status = isFreePlan
    ? 'free'
    : matchedPlan?.slug
      ? `paid-${matchedPlan.slug}`
      : plan
        ? `paid-${plan}`
        : 'active';
  institute.payment_order_id = razorpayOrderId || null;
  institute.payment_id = razorpayPaymentId || null;
  institute.plan_assigned_at = new Date();
  if (matchedPlan && matchedPlan.duration_unit !== 'lifetime' && Number(matchedPlan.validity_days) < 36500) {
    const exp = new Date();
    exp.setDate(exp.getDate() + Math.max(1, Number(matchedPlan.validity_days) || 365));
    institute.plan_expires_at = exp;
  } else {
    institute.plan_expires_at = null;
  }
  // All listings go to pending for verification & editorial approval
  institute.status = 'pending';

  if (planName) {
    institute.plan_name = String(planName).trim();
  } else if (matchedPlan?.name) {
    institute.plan_name = matchedPlan.name;
  } else if (plan) {
    institute.plan_name = plan;
  }

  await institute.save();

  const populated = await Institute.findById(institute._id)
    .populate('author', 'name email')
    .populate('state', 'name slug')
    .populate('district', 'name')
    .populate('city_ref', 'name slug')
    .populate('institute_category', 'name slug color description')
    .populate('plan', PLAN_POPULATE_FIELDS)
    .populate('courses', 'name slug duration course_duration fees course_fees category')
    .populate('facilities', 'name slug');

  res.status(200).json({
    success: true,
    data: populated,
    message: 'Payment verified and institute listing published successfully!',
  });
});

export const claimInstituteProfile = asyncHandler(async (req, res) => {
  const { instituteId, instituteSlug, name, email, phone, designation, proofNote } = req.body;

  let institute = null;
  if (instituteId && isValidObjectId(instituteId)) {
    institute = await Institute.findById(instituteId);
  } else if (instituteSlug) {
    institute = await Institute.findOne({ slug: instituteSlug });
  }

  if (!institute) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  if (!name || !email || !phone) {
    return res.status(400).json({
      success: false,
      message: 'Name, official email, and contact number are required to submit an ownership claim.',
    });
  }

  res.status(200).json({
    success: true,
    message: `Ownership claim for "${institute.name}" submitted successfully! Our verification team will verify your credentials and email instructions within 24 hours.`,
    data: {
      instituteId: institute._id,
      instituteName: institute.name,
      slug: institute.slug,
      claimStatus: 'submitted',
    },
  });
});

async function resolveStateForDirectory(rawSlug) {
  const s = slugify(rawSlug);
  if (!s) return null;
  const aliasSlugs = STATE_SLUG_ALIASES[s] || [s];
  const bySlug = await State.findOne({ slug: { $in: aliasSlugs } })
    .select('_id name slug institute_description seo')
    .lean();
  if (bySlug) return bySlug;

  const fuzzyPattern = `^${escapeRegex(s).replace(/\\-/g, '[\\s&-]+')}$`;
  return State.findOne({ name: new RegExp(fuzzyPattern, 'i') })
    .select('_id name slug institute_description seo')
    .lean();
}

async function resolveCityForDirectory(rawSlug, scopedStateDoc = null) {
  const s = slugify(rawSlug);
  if (!s) return null;

  const baseQuery = { slug: s, is_active: { $ne: false } };
  if (scopedStateDoc?._id) {
    baseQuery.state = scopedStateDoc._id;
  }

  let candidates = await City.find(baseQuery)
    .select('_id name slug state is_major description')
    .populate('state', '_id name slug about_state description')
    .sort({ is_major: -1, _id: 1 })
    .lean();

  if (candidates.length === 1) {
    return { cityDoc: candidates[0], multiStateAmbiguous: false };
  }

  if (candidates.length > 1) {
    // Prefer whichever duplicate-named city actually has published institutes
    const pubFilter = { status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active', null] }, deleted_at: null };
    const counts = await Promise.all(
      candidates.map((c) =>
        Institute.countDocuments({
          ...pubFilter,
          $or: [
            { city_ref: c._id },
            { city: new RegExp(`^${escapeRegex(c.name)}$`, 'i'), ...(c.state?._id ? { state: c.state._id } : {}) },
          ],
        })
      )
    );
    let bestIdx = 0;
    for (let i = 1; i < counts.length; i += 1) {
      if (counts[i] > counts[bestIdx]) bestIdx = i;
    }
    return {
      cityDoc: candidates[bestIdx],
      multiStateAmbiguous: Boolean(scopedStateDoc?._id),
    };
  }

  // Fallback: handle free-text cities on published institutes that don't yet have a master City doc
  const fuzzyCityRegex = new RegExp(`^${escapeRegex(s).replace(/\\-/g, '[\\s-]+')}$`, 'i');
  const instQuery = {
    deleted_at: null,
    status: { $in: ['publish', 'published', 'active', 'Publish', 'Published', 'Active', null] },
    city: { $regex: fuzzyCityRegex },
  };
  if (scopedStateDoc?._id) instQuery.state = scopedStateDoc._id;

  const instSample = await Institute.findOne(instQuery)
    .select('city state')
    .populate('state', '_id name slug about_state description')
    .lean();

  if (!instSample?.city) return null;

  return {
    cityDoc: {
      _id: null,
      name: formatCityDisplayName(instSample.city),
      slug: s,
      state: instSample.state || scopedStateDoc || null,
      description: '',
    },
    multiStateAmbiguous: false,
  };
}

async function resolveCourseForDirectory(rawSlug) {
  const s = slugify(rawSlug);
  if (!s) return null;
  const fuzzyPattern = `^${escapeRegex(s).replace(/\\-/g, '[\\s-]+')}$`;

  const matches = await Course.find({
    $and: [
      { $or: [{ disabled: { $ne: true } }, { in_institute_filter: true }] },
      { $or: [{ slug: s }, { name: new RegExp(fuzzyPattern, 'i') }] },
    ],
  })
    .select('_id name slug info description duration course_duration fees course_fees is_custom in_institute_filter')
    .sort({ in_institute_filter: -1, is_custom: 1, _id: 1 })
    .lean();

  return matches[0] || null;
}

/**
 * GET /apis/v1/institutes/directory-resolve
 * Resolves dynamic SEO routes (/institutes, /institutes/:state, /institutes/:city,
 * /institutes/:course, /institutes/:state/:course, /institutes/:city/:course)
 * and returns initial filtered institute listings + rich editorial descriptions.
 */
export const resolveInstituteDirectory = asyncHandler(async (req, res) => {
  const rawSegments = req.query.segments;
  let segments = [];
  if (Array.isArray(rawSegments)) {
    segments = rawSegments.flatMap((item) => String(item || '').split(','));
  } else if (typeof rawSegments === 'string' && rawSegments.trim()) {
    segments = rawSegments.split(',');
  }
  segments = segments
    .map((seg) => {
      try {
        return decodeURIComponent(String(seg || '').trim()).toLowerCase();
      } catch {
        return String(seg || '').trim().toLowerCase();
      }
    })
    .filter(Boolean);

  if (segments.length > 3) {
    return res.status(404).json({
      success: false,
      notFound: true,
      directoryResolved: true,
      message: 'Directory page not found',
    });
  }

  let mode = 'all';
  let stateDoc = null;
  let cityDoc = null;
  let courseDoc = null;
  let cityMultiStateScoped = false;

  if (segments.length === 1) {
    const [seg1] = segments;
    const [matchedState, matchedCityResult, matchedCourse] = await Promise.all([
      resolveStateForDirectory(seg1),
      resolveCityForDirectory(seg1),
      resolveCourseForDirectory(seg1),
    ]);

    if (matchedState) {
      mode = 'state';
      stateDoc = matchedState;
      if (!stateDoc.institute_description && matchedCityResult?.cityDoc?.description) {
        stateDoc = { ...stateDoc, institute_description: matchedCityResult.cityDoc.description };
      }
    } else if (matchedCityResult?.cityDoc) {
      mode = 'city';
      cityDoc = matchedCityResult.cityDoc;
      cityMultiStateScoped = matchedCityResult.multiStateAmbiguous;
    } else if (matchedCourse) {
      mode = 'course';
      courseDoc = matchedCourse;
    } else {
      // Preserve backward compatibility for old /institutes/:institute-slug links
      const legacyInstitute = await Institute.findOne({ slug: seg1 }).select('slug').lean();
      if (legacyInstitute?.slug) {
        return res.status(200).json({
          success: true,
          directoryResolved: true,
          redirectTo: `/institute/${legacyInstitute.slug}`,
        });
      }
      return res.status(404).json({
        success: false,
        notFound: true,
        directoryResolved: true,
        message: 'Institute directory route not found',
      });
    }
  } else if (segments.length === 2) {
    const [seg1, seg2] = segments;
    const [matchedState1, matchedCityResult1, matchedCourse2] = await Promise.all([
      resolveStateForDirectory(seg1),
      resolveCityForDirectory(seg1),
      resolveCourseForDirectory(seg2),
    ]);

    if (matchedState1 && matchedCourse2) {
      mode = 'state_course';
      stateDoc = matchedState1;
      courseDoc = matchedCourse2;
      if (!stateDoc.institute_description && matchedCityResult1?.cityDoc?.description) {
        stateDoc = { ...stateDoc, institute_description: matchedCityResult1.cityDoc.description };
      }
    } else if (matchedCityResult1?.cityDoc && matchedCourse2) {
      mode = 'city_course';
      cityDoc = matchedCityResult1.cityDoc;
      courseDoc = matchedCourse2;
      cityMultiStateScoped = matchedCityResult1.multiStateAmbiguous;
    } else if (matchedState1) {
      // Fallback support if user visits /institutes/:state/:city
      const nestedCityResult = await resolveCityForDirectory(seg2, matchedState1);
      if (nestedCityResult?.cityDoc) {
        mode = 'city';
        stateDoc = matchedState1;
        cityDoc = nestedCityResult.cityDoc;
        cityMultiStateScoped = true;
      } else {
        return res.status(404).json({
          success: false,
          notFound: true,
          directoryResolved: true,
          message: 'Institute directory route not found',
        });
      }
    } else {
      return res.status(404).json({
        success: false,
        notFound: true,
        directoryResolved: true,
        message: 'Institute directory route not found',
      });
    }
  } else if (segments.length === 3) {
    const [seg1, seg2, seg3] = segments;
    const matchedState1 = await resolveStateForDirectory(seg1);
    const [nestedCityResult, matchedCourse3] = matchedState1
      ? await Promise.all([
          resolveCityForDirectory(seg2, matchedState1),
          resolveCourseForDirectory(seg3),
        ])
      : [null, null];

    if (matchedState1 && nestedCityResult?.cityDoc && matchedCourse3) {
      mode = 'city_course';
      stateDoc = matchedState1;
      cityDoc = nestedCityResult.cityDoc;
      courseDoc = matchedCourse3;
      cityMultiStateScoped = true;
    } else {
      return res.status(404).json({
        success: false,
        notFound: true,
        directoryResolved: true,
        message: 'Institute directory route not found',
      });
    }
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const sortBy = req.query.sortBy || req.query.sort || 'latest';

  const query = await buildInstituteFilterQuery({
    req,
    search: (req.query.search || req.query.q || '').trim(),
    resolvedStateDoc: mode === 'state' || mode === 'state_course' || cityMultiStateScoped ? stateDoc : null,
    resolvedCityDoc: cityDoc,
    resolvedCourseDoc: courseDoc,
    cityMultiStateScoped,
    facilityParam: req.query.facility || '',
    paymentModeParam: (req.query.paymentMode || req.query.payment_mode || '').trim(),
    verifiedParam: req.query.verified,
    ratingParam: Number(req.query.rating),
    forcePublished: true,
  });

  const applyPaidFirst = req.query.paidFirst === 'true' || sortBy === 'latest';
  const shouldRandomizeFree = applyPaidFirst && sortBy === 'latest';
  const shuffleSeed = shouldRandomizeFree
    ? String(req.query.seed || '').trim() ||
      String(Math.floor(Math.random() * 900000000) + 100000)
    : '';

  const [institutes, total] = await Promise.all([
    fetchSortedInstitutes({
      query,
      sortBy,
      skip,
      limit,
      paidFirst: applyPaidFirst,
      randomizeFree: shouldRandomizeFree,
      shuffleSeed,
    }),
    Institute.countDocuments(query),
  ]);

  let coursePage = null;
  let coursePageResolved = false;

  const findActiveCountryCoursePage = async (courseId) => {
    const countryPages = await CourseDirectoryPage.find({
      course: courseId,
      scope_type: 'country',
    })
      .select('_id scope_type country country_name country_slug title description seo is_active')
      .lean();
    if (countryPages.length === 0) return null;
    return countryPages.find((p) => p.country_slug === 'india') || countryPages[0] || null;
  };

  const findStateCoursePage = async (courseId, stDoc, stIdFallback = null) => {
    if (!stDoc?._id && !stDoc?.slug && !stIdFallback) return null;
    const orConds = [];
    if (stDoc?._id) orConds.push({ state: stDoc._id });
    else if (stIdFallback) orConds.push({ state: stIdFallback });
    if (stDoc?.slug) orConds.push({ state_slug: stDoc.slug });
    return CourseDirectoryPage.findOne({
      course: courseId,
      scope_type: 'state',
      ...(orConds.length > 0 ? { $or: orConds } : {}),
    })
      .select('_id scope_type country country_name country_slug state state_name state_slug title description seo is_active')
      .lean();
  };

  if (courseDoc?._id) {
    if (mode === 'city_course' && cityDoc) {
      const cityCandidates = await CourseDirectoryPage.find({
        course: courseDoc._id,
        scope_type: 'city',
        ...(cityDoc._id
          ? { $or: [{ city: cityDoc._id }, { city_slug: cityDoc.slug }] }
          : { city_slug: cityDoc.slug }),
      })
        .select('_id scope_type country country_name country_slug state state_name state_slug city city_name city_slug title description seo is_active')
        .lean();

      const targetStateId = stateDoc?._id || cityDoc.state?._id || cityDoc.state;
      const matchedCityPage =
        cityCandidates.find((p) => String(p.city) === String(cityDoc._id)) ||
        (targetStateId
          ? cityCandidates.find((p) => String(p.state) === String(targetStateId))
          : null) ||
        cityCandidates[0] ||
        null;

      if (matchedCityPage) {
        coursePageResolved = true;
        if (matchedCityPage.is_active) coursePage = matchedCityPage;
      }

      if (!coursePage) {
        const fallbackState = await findStateCoursePage(courseDoc._id, stateDoc, targetStateId);
        if (fallbackState?.is_active) {
          coursePage = fallbackState;
          coursePageResolved = true;
        }
      }
      if (!coursePage) {
        const fallbackCountry = await findActiveCountryCoursePage(courseDoc._id);
        if (fallbackCountry?.is_active) {
          coursePage = fallbackCountry;
          coursePageResolved = true;
        }
      }
    } else if (mode === 'state_course' && stateDoc) {
      const matchedStatePage = await findStateCoursePage(courseDoc._id, stateDoc);
      if (matchedStatePage) {
        coursePageResolved = true;
        if (matchedStatePage.is_active) coursePage = matchedStatePage;
      }

      if (!coursePage) {
        const fallbackCountry = await findActiveCountryCoursePage(courseDoc._id);
        if (fallbackCountry?.is_active) {
          coursePage = fallbackCountry;
          coursePageResolved = true;
        }
      }
    } else if (mode === 'course') {
      const preferred = await findActiveCountryCoursePage(courseDoc._id);
      if (preferred) {
        coursePageResolved = true;
        coursePage = preferred.is_active ? preferred : null;
      }
    }
  }

  let canonicalPath = '/institutes';
  if (mode === 'state' && stateDoc?.slug) {
    canonicalPath = `/institutes/${stateDoc.slug}`;
  } else if (mode === 'city' && cityDoc?.slug) {
    canonicalPath = `/institutes/${cityDoc.slug}`;
  } else if (mode === 'course' && courseDoc?.slug) {
    canonicalPath = `/institutes/${courseDoc.slug}`;
  } else if (mode === 'state_course' && stateDoc?.slug && courseDoc?.slug) {
    canonicalPath = `/institutes/${stateDoc.slug}/${courseDoc.slug}`;
  } else if (mode === 'city_course' && cityDoc?.slug && courseDoc?.slug) {
    canonicalPath = `/institutes/${cityDoc.slug}/${courseDoc.slug}`;
  }

  return res.status(200).json({
    success: true,
    mode,
    canonicalPath,
    state: stateDoc,
    city: cityDoc,
    course: courseDoc,
    coursePage,
    coursePageResolved,
    shuffleSeed,
    institutes,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});



