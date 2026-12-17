import fs from 'fs';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Country, State, District, City, Institute } from '../models/index.js';
import { INDIA_CITIES_BY_STATE } from '../data/indiaCitiesData.js';
import { slugify } from '../utils/slug.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const DEFAULT_DSOM_JSON_PATH = 'C:\\Users\\LENOVO\\Downloads\\dsom_crmn.cities.json';

// Mapping of the 36 State/UT ObjectIds in dsom_crmn.cities.json to live MongoDB State slugs
const DSOM_STATE_OID_TO_SLUG = {
  '6a17cb86fcd3b87ed4256349': 'andhra-pradesh',
  '6a17cb86fcd3b87ed425634a': 'arunchal-pradesh',
  '6a17cb86fcd3b87ed425634b': 'assam',
  '6a17cb86fcd3b87ed425634c': 'bihar',
  '6a17cb86fcd3b87ed425634d': 'chhatisgarh',
  '6a17cb86fcd3b87ed425634e': 'goa',
  '6a17cb86fcd3b87ed425634f': 'gujarat',
  '6a17cb86fcd3b87ed4256350': 'haryana',
  '6a17cb86fcd3b87ed4256351': 'himachal-pradesh',
  '6a17cb86fcd3b87ed4256352': 'jharkhand',
  '6a17cb86fcd3b87ed4256353': 'karnatka',
  '6a17cb86fcd3b87ed4256354': 'kerala',
  '6a17cb86fcd3b87ed4256355': 'madhya-pradesh',
  '6a17cb86fcd3b87ed4256356': 'maharashtra',
  '6a17cb86fcd3b87ed4256357': 'manipur',
  '6a17cb86fcd3b87ed4256358': 'meghalaya',
  '6a17cb86fcd3b87ed4256359': 'mizoram',
  '6a17cb86fcd3b87ed425635a': 'nagaland',
  '6a17cb86fcd3b87ed425635b': 'odisha',
  '6a17cb86fcd3b87ed425635c': 'punjab',
  '6a17cb86fcd3b87ed425635d': 'rajasthan',
  '6a17cb86fcd3b87ed425635e': 'sikkim',
  '6a17cb86fcd3b87ed425635f': 'tamil-nadu',
  '6a17cb86fcd3b87ed4256360': 'telangana',
  '6a17cb86fcd3b87ed4256361': 'tripura',
  '6a17cb86fcd3b87ed4256362': 'uttar-pradesh',
  '6a17cb86fcd3b87ed4256363': 'uttarakhand',
  '6a17cb86fcd3b87ed4256364': 'west-bengal',
  '6a17cb86fcd3b87ed4256365': 'andaman-nicobar',
  '6a17cb86fcd3b87ed4256366': 'chandigarh',
  '6a17cb86fcd3b87ed4256367': 'dadra-nagar-haveli-and-daman-diu',
  '6a17cb86fcd3b87ed4256368': 'delhi',
  '6a17cb86fcd3b87ed4256369': 'jammu-kashmir',
  '6a17cb86fcd3b87ed425636a': 'laddakh',
  '6a17cb86fcd3b87ed425636b': 'lakshadweep',
  '6a17cb86fcd3b87ed425636c': 'pondicherry',
};

// Known institute city spelling variations mapped cleanly to canonical city names
const INSTITUTE_CITY_ALIASES = {
  'new dehli': 'new delhi',
  'hamipur': 'hamirpur',
  'hmirpur': 'hamirpur',
  'chmba': 'chamba',
  'knnaur': 'kinnaur',
  'simaur': 'sirmaur',
  'uaipur': 'udaipur',
  'dr mukherjee nagar': 'mukherjee nagar',
  'old rajender nagar market': 'old rajinder nagar',
};

async function seedIndiaCities() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing in backend/.env');
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  // 1. Find or create India Country
  let india = await Country.findOne({
    $or: [{ code: 'IN' }, { slug: 'india' }, { sql_id: 1 }],
  });
  if (!india) {
    india = await Country.create({
      sql_id: 1,
      name: 'India',
      code: 'IN',
      slug: 'india',
      phone_code: '+91',
    });
    console.log('Created India Country record:', india._id);
  } else {
    console.log(`Found India Country: ${india.name} (${india._id}, sql_id=${india.sql_id})`);
  }

  // 2. Load States and Districts
  const allStates = await State.find({}).lean();
  const stateBySlug = new Map(allStates.map((s) => [String(s.slug || '').toLowerCase(), s]));
  const allDistricts = await District.find({}).lean();

  // Map districts per State._id (matching either district.state ObjectId OR district.state_id Number)
  const districtsMapByStateId = new Map();
  for (const state of allStates) {
    const sKey = String(state._id);
    const list = allDistricts.filter(
      (d) =>
        (d.state && String(d.state) === sKey) ||
        (state.sql_id && Number(d.state_id) === Number(state.sql_id))
    );
    const byName = new Map();
    for (const d of list) {
      byName.set(String(d.name || '').trim().toLowerCase(), d);
      byName.set(slugify(d.name), d);
    }
    districtsMapByStateId.set(sKey, byName);
  }

  // 3. Build unified candidate map keyed by `${stateSlug}::${citySlug}`
  const mergedCities = new Map();

  for (const [stateSlug, items] of Object.entries(INDIA_CITIES_BY_STATE)) {
    for (const [cityName, districtName, isMajor] of items) {
      const cleanName = String(cityName || '').trim();
      const citySlug = slugify(cleanName);
      if (!cleanName || !citySlug) continue;
      const key = `${stateSlug}::${citySlug}`;
      mergedCities.set(key, {
        name: cleanName,
        slug: citySlug,
        stateSlug,
        districtName: districtName ? String(districtName).trim() : null,
        isMajor: Boolean(isMajor),
      });
    }
  }

  // 4. Merge any entries from reference JSON (if accessible on disk)
  const jsonPath = process.env.CITIES_JSON_PATH || DEFAULT_DSOM_JSON_PATH;
  let refCount = 0;
  if (fs.existsSync(jsonPath)) {
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        const oid = entry?.state?.$oid || entry?.state;
        const stateSlug = DSOM_STATE_OID_TO_SLUG[String(oid)];
        const cleanName = String(entry?.name || '').trim();
        if (!stateSlug || !cleanName) continue;
        // Skip Chandigarh duplicate entries stored under Haryana/Punjab in reference file; keep in chandigarh UT
        if (cleanName.toLowerCase() === 'chandigarh' && stateSlug !== 'chandigarh') continue;

        const citySlug = slugify(cleanName);
        if (!citySlug) continue;
        const key = `${stateSlug}::${citySlug}`;
        refCount++;
        if (!mergedCities.has(key)) {
          mergedCities.set(key, {
            name: cleanName,
            slug: citySlug,
            stateSlug,
            districtName: null,
            isMajor: false,
            isActive: entry?.isActive !== false,
          });
        }
      }
      console.log(`Merged reference file (${jsonPath}): inspected ${refCount} records.`);
    }
  } else {
    console.log(`Reference JSON not present at ${jsonPath}; using curated INDIA_CITIES_BY_STATE.`);
  }

  // 5. Determine starting sql_id cleanly without colliding with existing Cities
  const existingCities = await City.find({}).lean();
  const existingMap = new Map(
    existingCities.map((c) => [`${String(c.state)}::${String(c.slug)}`, c])
  );
  let maxSqlId = existingCities.reduce((max, c) => Math.max(max, Number(c.sql_id) || 0), 0);

  let createdCount = 0;
  let updatedCount = 0;
  let districtLinkedCount = 0;
  const unmappedStates = new Set();
  const unmappedDistrictRefs = [];
  const stateBreakdown = new Map();

  for (const cityItem of mergedCities.values()) {
    const stateDoc = stateBySlug.get(cityItem.stateSlug);
    if (!stateDoc) {
      unmappedStates.add(cityItem.stateSlug);
      continue;
    }

    const districtLookup = districtsMapByStateId.get(String(stateDoc._id));
    let districtDoc = null;
    if (districtLookup) {
      if (cityItem.districtName) {
        districtDoc =
          districtLookup.get(cityItem.districtName.toLowerCase()) ||
          districtLookup.get(slugify(cityItem.districtName)) ||
          null;
        if (!districtDoc) {
          unmappedDistrictRefs.push(`${cityItem.stateSlug}: ${cityItem.name} -> ${cityItem.districtName}`);
        }
      }
      // Fallback: if city has same name/slug as a district in the state
      if (!districtDoc) {
        districtDoc =
          districtLookup.get(cityItem.name.toLowerCase()) ||
          districtLookup.get(cityItem.slug) ||
          null;
      }
    }

    if (districtDoc) districtLinkedCount++;

    const compositeKey = `${String(stateDoc._id)}::${cityItem.slug}`;
    const existing = existingMap.get(compositeKey);
    const sqlId = existing?.sql_id || ++maxSqlId;

    const payload = {
      sql_id: sqlId,
      name: cityItem.name,
      slug: cityItem.slug,
      country: india._id,
      country_id: india.sql_id ?? 1,
      state: stateDoc._id,
      state_id: stateDoc.sql_id ?? null,
      district: districtDoc?._id || null,
      district_id: districtDoc?.sql_id ?? null,
      is_major: Boolean(cityItem.isMajor),
      is_active: cityItem.isActive !== undefined ? Boolean(cityItem.isActive) : true,
    };

    await City.findOneAndUpdate(
      { state: stateDoc._id, slug: cityItem.slug },
      { $set: payload },
      { upsert: true, new: true }
    );

    if (existing) updatedCount++;
    else createdCount++;

    stateBreakdown.set(stateDoc.name, (stateBreakdown.get(stateDoc.name) || 0) + 1);
  }

  // 6. Link existing Institute documents to their matching City record (`city_ref`, `city_id`)
  const allCitiesAfterSeed = await City.find({}).lean();
  const cityByStateAndName = new Map();
  const cityBySlugGlobal = new Map();
  for (const c of allCitiesAfterSeed) {
    cityByStateAndName.set(`${String(c.state)}::${c.name.toLowerCase()}`, c);
    cityByStateAndName.set(`${String(c.state)}::${c.slug}`, c);
    if (!cityBySlugGlobal.has(c.slug)) {
      cityBySlugGlobal.set(c.slug, c);
    }
  }

  const institutes = await Institute.find({}).select('_id city state city_ref city_id').lean();
  let linkedInstitutes = 0;
  for (const inst of institutes) {
    const rawCity = String(inst.city || '').trim();
    if (!rawCity) continue;

    const lowered = rawCity.toLowerCase();
    const normalizedName = INSTITUTE_CITY_ALIASES[lowered] || lowered;
    const normalizedSlug = slugify(normalizedName);

    let matchedCity = null;
    if (inst.state) {
      matchedCity =
        cityByStateAndName.get(`${String(inst.state)}::${normalizedName}`) ||
        cityByStateAndName.get(`${String(inst.state)}::${normalizedSlug}`) ||
        null;
    }
    if (!matchedCity && normalizedSlug) {
      matchedCity = cityBySlugGlobal.get(normalizedSlug) || null;
    }

    if (matchedCity && String(inst.city_ref || '') !== String(matchedCity._id)) {
      await Institute.updateOne(
        { _id: inst._id },
        {
          $set: {
            city_ref: matchedCity._id,
            city_id: matchedCity.sql_id ?? null,
          },
        }
      );
      linkedInstitutes++;
    }
  }

  console.log('\n=== SEED SUMMARY ===');
  console.log(`Total distinct cities processed: ${mergedCities.size}`);
  console.log(`Created: ${createdCount}, Updated: ${updatedCount}`);
  console.log(`District-linked cities: ${districtLinkedCount}/${createdCount + updatedCount}`);
  console.log(`Institutes linked to City refs (newly updated): ${linkedInstitutes}`);
  console.log(`States covered: ${stateBreakdown.size}`);
  for (const [stName, cnt] of [...stateBreakdown.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(`  - ${stName}: ${cnt} cities`);
  }
  if (unmappedStates.size > 0) {
    console.warn('Unmapped states:', [...unmappedStates]);
  }
  if (unmappedDistrictRefs.length > 0) {
    console.warn(`Unmapped district names (${unmappedDistrictRefs.length}):`, unmappedDistrictRefs.slice(0, 25));
  }

  await mongoose.disconnect();
}

seedIndiaCities().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

