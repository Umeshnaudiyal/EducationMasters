import mongoose from 'mongoose';
import { City, Country, State, District, Institute } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/apiError.js';
import ApiResponse from '../utils/apiResponse.js';
import { slugify } from '../utils/slug.js';
import { cleanHtmlContent } from '../utils/cleanHtml.js';

const { isValidObjectId } = mongoose;

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const POPULATE_COUNTRY = { path: 'country', select: 'name code slug sql_id' };
const POPULATE_STATE = { path: 'state', select: 'name slug sql_id' };
const POPULATE_DISTRICT = { path: 'district', select: 'name sql_id' };

/**
 * Resolve a State filter/input value (ObjectId, numeric sql_id, slug, or exact name)
 */
async function resolveStateDoc(stateInput) {
  if (!stateInput || stateInput === 'all') return null;
  const str = String(stateInput).trim();
  if (!str) return null;

  if (isValidObjectId(str)) {
    const byId = await State.findById(str).lean();
    if (byId) return byId;
  }
  if (/^\d+$/.test(str)) {
    const bySql = await State.findOne({ sql_id: Number(str) }).lean();
    if (bySql) return bySql;
  }
  const bySlug = await State.findOne({ slug: str.toLowerCase() }).lean();
  if (bySlug) return bySlug;

  return State.findOne({ name: { $regex: `^${escapeRegex(str)}$`, $options: 'i' } }).lean();
}

/**
 * Resolve a District filter/input value (ObjectId, numeric sql_id, or name scoped optionally to state)
 */
async function resolveDistrictDoc(districtInput, stateDoc = null) {
  if (!districtInput || districtInput === 'all') return null;
  const str = String(districtInput).trim();
  if (!str) return null;

  if (isValidObjectId(str)) {
    const byId = await District.findById(str).lean();
    if (byId) return byId;
  }

  const stateScope = stateDoc
    ? {
        $or: [
          { state: stateDoc._id },
          ...(stateDoc.sql_id ? [{ state_id: stateDoc.sql_id }] : []),
        ],
      }
    : {};

  if (/^\d+$/.test(str)) {
    const bySql = await District.findOne({ ...stateScope, sql_id: Number(str) }).lean();
    if (bySql) return bySql;
  }

  return District.findOne({
    ...stateScope,
    name: { $regex: `^${escapeRegex(str)}$`, $options: 'i' },
  }).lean();
}

/**
 * Resolve a Country filter/input value (ObjectId, numeric sql_id, slug, code, or name)
 */
async function resolveCountryDoc(countryInput) {
  if (!countryInput || countryInput === 'all') return null;
  const str = String(countryInput).trim();
  if (!str) return null;

  if (isValidObjectId(str)) {
    const byId = await Country.findById(str).lean();
    if (byId) return byId;
  }
  if (/^\d+$/.test(str)) {
    const bySql = await Country.findOne({ sql_id: Number(str) }).lean();
    if (bySql) return bySql;
  }
  return Country.findOne({
    $or: [
      { slug: str.toLowerCase() },
      { code: str.toUpperCase() },
      { name: { $regex: `^${escapeRegex(str)}$`, $options: 'i' } },
    ],
  }).lean();
}

/**
 * GET /apis/v1/cities (and /apis/v1/states/cities)
 * Supports filtering by country, state/stateId, district/districtId, search/q, majorOnly, activeOnly, all, page/limit
 */
export const getCities = asyncHandler(async (req, res) => {
  const {
    country,
    countryId,
    state,
    stateId,
    district,
    districtId,
    search,
    q,
    majorOnly,
    includeInactive,
    isActive,
    all,
    page = 1,
    limit = 50,
  } = req.query;

  const query = {};

  // Active filter (public endpoints default to active only unless includeInactive=true or isActive=all)
  if (isActive === 'false') {
    query.is_active = false;
  } else if (isActive === 'true') {
    query.is_active = true;
  } else if (includeInactive !== 'true' && includeInactive !== '1' && isActive !== 'all') {
    query.is_active = { $ne: false };
  }

  if (majorOnly === 'true' || majorOnly === '1') {
    query.is_major = true;
  }

  const rawCountry = countryId || country;
  let resolvedState = null;

  const sendCitiesResponse = (items, totalCount, pageNum = 1, limitNum = items.length) => {
    const pagesCount = limitNum > 0 ? Math.max(1, Math.ceil(totalCount / limitNum)) : 1;
    const meta = {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      pages: pagesCount,
    };
    return res.json({
      ...new ApiResponse(200, items, 'Cities fetched successfully'),
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      pages: pagesCount,
      meta,
    });
  };

  if (rawCountry && rawCountry !== 'all') {
    const cDoc = await resolveCountryDoc(rawCountry);
    if (!cDoc) {
      return sendCitiesResponse([], 0, 1, Number(limit) || 50);
    }
    query.$and = query.$and || [];
    query.$and.push({
      $or: [
        { country: cDoc._id },
        ...(cDoc.sql_id ? [{ country_id: cDoc.sql_id }] : []),
      ],
    });
  }

  const rawState = stateId || state;
  if (rawState && rawState !== 'all') {
    resolvedState = await resolveStateDoc(rawState);
    if (!resolvedState) {
      return sendCitiesResponse([], 0, 1, Number(limit) || 50);
    }
    query.$and = query.$and || [];
    query.$and.push({
      $or: [
        { state: resolvedState._id },
        ...(resolvedState.sql_id ? [{ state_id: resolvedState.sql_id }] : []),
      ],
    });
  }

  const rawDistrict = districtId || district;
  if (rawDistrict && rawDistrict !== 'all') {
    const resolvedDistrict = await resolveDistrictDoc(rawDistrict, resolvedState);
    if (!resolvedDistrict) {
      return sendCitiesResponse([], 0, 1, Number(limit) || 50);
    }
    query.$and = query.$and || [];
    query.$and.push({
      $or: [
        { district: resolvedDistrict._id },
        ...(resolvedDistrict.sql_id ? [{ district_id: resolvedDistrict.sql_id }] : []),
      ],
    });
  }

  const searchText = (search || q || '').trim();
  if (searchText) {
    const escaped = escapeRegex(searchText);
    query.$and = query.$and || [];
    query.$and.push({
      $or: [
        { name: { $regex: escaped, $options: 'i' } },
        { slug: { $regex: escaped, $options: 'i' } },
      ],
    });
  }

  const sortOrder = { is_major: -1, name: 1 };

  if (all === 'true' || all === '1') {
    const maxCap = Math.min(Number(limit) || 5000, 5000);
    const cities = await City.find(query)
      .populate(POPULATE_COUNTRY)
      .populate(POPULATE_STATE)
      .populate(POPULATE_DISTRICT)
      .sort(sortOrder)
      .limit(maxCap)
      .lean();

    return sendCitiesResponse(cities, cities.length, 1, cities.length || 1);
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(Math.max(1, parseInt(limit, 10) || 50), 200);
  const skip = (pageNum - 1) * limitNum;

  const [cities, total] = await Promise.all([
    City.find(query)
      .populate(POPULATE_COUNTRY)
      .populate(POPULATE_STATE)
      .populate(POPULATE_DISTRICT)
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    City.countDocuments(query),
  ]);

  return sendCitiesResponse(cities, total, pageNum, limitNum);
});

/**
 * GET /apis/v1/cities/by-state/:stateId or /apis/v1/states/:stateId/cities
 */
export const getCitiesByState = asyncHandler(async (req, res) => {
  req.query.stateId = req.params.stateId;
  if (req.query.all === undefined) {
    req.query.all = 'true';
  }
  return getCities(req, res);
});

/**
 * GET /apis/v1/cities/by-district/:districtId
 */
export const getCitiesByDistrict = asyncHandler(async (req, res) => {
  req.query.districtId = req.params.districtId;
  if (req.query.all === undefined) {
    req.query.all = 'true';
  }
  return getCities(req, res);
});

/**
 * GET /apis/v1/cities/:id
 */
export const getCityById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let city = null;

  if (isValidObjectId(id)) {
    city = await City.findById(id)
      .populate(POPULATE_COUNTRY)
      .populate(POPULATE_STATE)
      .populate(POPULATE_DISTRICT)
      .lean();
  } else if (/^\d+$/.test(id)) {
    city = await City.findOne({ sql_id: Number(id) })
      .populate(POPULATE_COUNTRY)
      .populate(POPULATE_STATE)
      .populate(POPULATE_DISTRICT)
      .lean();
  } else {
    const slugQuery = { slug: String(id).trim().toLowerCase() };
    if (req.query.state) {
      const sDoc = await resolveStateDoc(req.query.state);
      if (sDoc) slugQuery.state = sDoc._id;
    }
    city = await City.findOne(slugQuery)
      .populate(POPULATE_COUNTRY)
      .populate(POPULATE_STATE)
      .populate(POPULATE_DISTRICT)
      .lean();
  }

  if (!city) {
    throw new ApiError(404, 'City not found');
  }

  return res.json(new ApiResponse(200, city, 'City fetched successfully'));
});

/**
 * POST /apis/v1/cities
 */
export const createCity = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    country,
    country_id,
    state,
    state_id,
    district,
    district_id,
    is_major,
    is_active,
    description,
  } = req.body;

  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new ApiError(400, 'City name is required');
  }

  const rawState = state || state_id;
  if (!rawState) {
    throw new ApiError(400, 'State is required');
  }

  const stateDoc = await resolveStateDoc(rawState);
  if (!stateDoc) {
    throw new ApiError(404, 'Selected State not found');
  }

  let countryDoc = null;
  if (country || country_id) {
    countryDoc = await resolveCountryDoc(country || country_id);
  }
  if (!countryDoc && (stateDoc.country || stateDoc.country_id)) {
    countryDoc = await resolveCountryDoc(stateDoc.country || stateDoc.country_id);
  }
  if (!countryDoc) {
    countryDoc = await Country.findOne({ code: 'IN' }).lean();
  }

  let districtDoc = null;
  if (district || district_id) {
    districtDoc = await resolveDistrictDoc(district || district_id, stateDoc);
    if (!districtDoc) {
      throw new ApiError(404, 'Selected District not found in the chosen State');
    }
  }

  const targetSlug = slugify(slug || cleanName);
  if (!targetSlug) {
    throw new ApiError(400, 'Valid city name or slug is required');
  }

  const existing = await City.findOne({ state: stateDoc._id, slug: targetSlug }).lean();
  if (existing) {
    throw new ApiError(409, `City "${cleanName}" already exists in ${stateDoc.name}.`);
  }

  const lastCity = await City.findOne({}).sort({ sql_id: -1 }).select('sql_id').lean();
  const nextSqlId = (Number(lastCity?.sql_id) || 0) + 1;

  const created = await City.create({
    sql_id: nextSqlId,
    name: cleanName,
    slug: targetSlug,
    country: countryDoc?._id || stateDoc.country || null,
    country_id: countryDoc?.sql_id ?? stateDoc.country_id ?? 1,
    state: stateDoc._id,
    state_id: stateDoc.sql_id ?? null,
    district: districtDoc?._id || null,
    district_id: districtDoc?.sql_id ?? null,
    is_major: Boolean(is_major),
    is_active: is_active !== undefined ? Boolean(is_active) : true,
    description: description ? cleanHtmlContent(description) : '',
  });

  const populated = await City.findById(created._id)
    .populate(POPULATE_COUNTRY)
    .populate(POPULATE_STATE)
    .populate(POPULATE_DISTRICT)
    .lean();

  return res.status(201).json(new ApiResponse(201, populated, 'City created successfully'));
});

/**
 * PUT /apis/v1/cities/:id
 */
export const updateCity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const city = isValidObjectId(id)
    ? await City.findById(id)
    : /^\d+$/.test(id)
      ? await City.findOne({ sql_id: Number(id) })
      : null;

  if (!city) {
    throw new ApiError(404, 'City not found');
  }

  const {
    name,
    slug,
    country,
    country_id,
    state,
    state_id,
    district,
    district_id,
    is_major,
    is_active,
    description,
  } = req.body;

  let targetStateDoc = null;
  if (state !== undefined || state_id !== undefined) {
    targetStateDoc = await resolveStateDoc(state || state_id);
    if (!targetStateDoc) {
      throw new ApiError(404, 'Selected State not found');
    }
    city.state = targetStateDoc._id;
    city.state_id = targetStateDoc.sql_id ?? null;
  } else {
    targetStateDoc = await State.findById(city.state).lean();
  }

  if (country !== undefined || country_id !== undefined) {
    const countryDoc = country || country_id ? await resolveCountryDoc(country || country_id) : null;
    if (countryDoc) {
      city.country = countryDoc._id;
      city.country_id = countryDoc.sql_id ?? null;
    }
  } else if (!city.country && targetStateDoc?.country) {
    city.country = targetStateDoc.country;
    city.country_id = targetStateDoc.country_id ?? 1;
  }

  if (district !== undefined || district_id !== undefined) {
    const rawDistrict = district ?? district_id;
    if (!rawDistrict) {
      city.district = null;
      city.district_id = null;
    } else {
      const districtDoc = await resolveDistrictDoc(rawDistrict, targetStateDoc);
      if (!districtDoc) {
        throw new ApiError(404, 'Selected District not found in the chosen State');
      }
      city.district = districtDoc._id;
      city.district_id = districtDoc.sql_id ?? null;
    }
  }

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName) throw new ApiError(400, 'City name cannot be empty');
    city.name = cleanName;
  }

  const nextSlug =
    slug !== undefined
      ? slugify(slug || city.name)
      : name !== undefined
        ? slugify(city.name)
        : city.slug;

  if (!nextSlug) {
    throw new ApiError(400, 'Valid city slug is required');
  }

  const conflict = await City.findOne({
    _id: { $ne: city._id },
    state: city.state,
    slug: nextSlug,
  }).lean();
  if (conflict) {
    throw new ApiError(409, `Another city with slug "${nextSlug}" already exists in this state.`);
  }
  city.slug = nextSlug;

  if (is_major !== undefined) city.is_major = Boolean(is_major);
  if (is_active !== undefined) city.is_active = Boolean(is_active);
  if (description !== undefined) city.description = cleanHtmlContent(description || '');

  await city.save();

  // Keep synced string name updated on linked institutes if city was renamed
  if (name !== undefined) {
    await Institute.updateMany({ city_ref: city._id }, { $set: { city: city.name } });
  }

  const populated = await City.findById(city._id)
    .populate(POPULATE_COUNTRY)
    .populate(POPULATE_STATE)
    .populate(POPULATE_DISTRICT)
    .lean();

  return res.json(new ApiResponse(200, populated, 'City updated successfully'));
});

/**
 * DELETE /apis/v1/cities/:id
 */
export const deleteCity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const city = isValidObjectId(id)
    ? await City.findById(id)
    : /^\d+$/.test(id)
      ? await City.findOne({ sql_id: Number(id) })
      : null;

  if (!city) {
    throw new ApiError(404, 'City not found');
  }

  await Institute.updateMany(
    { city_ref: city._id },
    { $set: { city_ref: null, city_id: null } }
  );

  await city.deleteOne();
  return res.json(new ApiResponse(200, null, 'City deleted successfully'));
});

/**
 * POST /apis/v1/cities/bulk
 */
export const bulkActionCities = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'Please select at least one city.');
  }

  const validIds = ids.filter((id) => isValidObjectId(id));
  if (validIds.length === 0) {
    throw new ApiError(400, 'No valid city IDs provided.');
  }

  if (action === 'activate') {
    const r = await City.updateMany({ _id: { $in: validIds } }, { $set: { is_active: true } });
    return res.json(new ApiResponse(200, { modifiedCount: r.modifiedCount }, 'Selected cities activated.'));
  }
  if (action === 'deactivate') {
    const r = await City.updateMany({ _id: { $in: validIds } }, { $set: { is_active: false } });
    return res.json(new ApiResponse(200, { modifiedCount: r.modifiedCount }, 'Selected cities deactivated.'));
  }
  if (action === 'mark_major') {
    const r = await City.updateMany({ _id: { $in: validIds } }, { $set: { is_major: true } });
    return res.json(new ApiResponse(200, { modifiedCount: r.modifiedCount }, 'Selected cities marked as major hubs.'));
  }
  if (action === 'unmark_major') {
    const r = await City.updateMany({ _id: { $in: validIds } }, { $set: { is_major: false } });
    return res.json(new ApiResponse(200, { modifiedCount: r.modifiedCount }, 'Selected cities unmarked as major hubs.'));
  }
  if (action === 'delete') {
    await Institute.updateMany(
      { city_ref: { $in: validIds } },
      { $set: { city_ref: null, city_id: null } }
    );
    const r = await City.deleteMany({ _id: { $in: validIds } });
    return res.json(new ApiResponse(200, { deletedCount: r.deletedCount }, 'Selected cities deleted.'));
  }

  throw new ApiError(400, `Unsupported bulk action "${action}".`);
});

