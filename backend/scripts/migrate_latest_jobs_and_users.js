import fs from 'fs';
import readline from 'readline';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const SQL_FILE_PATH = 'D:\\EducationMasters\\bookmziw_edums (3).sql';
const MONGO_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://invincibleumesh28_db_user:htx9Tc74HRdqE403@cluster28.ktzer3o.mongodb.net/educationmasters?retryWrites=true&w=majority';

function cleanVal(v) {
  if (v === undefined || v === null) return null;
  v = String(v).trim();
  if (v.toUpperCase() === 'NULL' || v === 'null') return null;
  if (/^-?\d+$/.test(v)) return parseInt(v, 10);
  if (/^-?\d+\.\d+$/.test(v)) return parseFloat(v);
  return v;
}

function parseSqlTupleValues(str) {
  str = str.trim();
  if (str.startsWith('(')) str = str.substring(1);
  if (str.endsWith(');')) str = str.slice(0, -2);
  else if (str.endsWith('),')) str = str.slice(0, -2);
  else if (str.endsWith(')')) str = str.slice(0, -1);

  const values = [];
  let inStr = false;
  let qChar = null;
  let escaped = false;
  let cur = '';

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      cur += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (!inStr && (ch === "'" || ch === '"')) {
      inStr = true;
      qChar = ch;
      continue;
    }
    if (inStr && ch === qChar) {
      if (i + 1 < str.length && str[i + 1] === qChar) {
        cur += qChar;
        i++;
      } else {
        inStr = false;
        qChar = null;
      }
      continue;
    }
    if (inStr) {
      cur += ch;
      continue;
    }
    if (ch === ',') {
      values.push(cleanVal(cur));
      cur = '';
      continue;
    }
    cur += ch;
  }
  values.push(cleanVal(cur));
  return values;
}

async function runMigration() {
  console.log('\n================================================================');
  console.log('  MIGRATING LATEST JOBS AND USERS FROM bookmziw_edums (3).sql  ');
  console.log('================================================================\n');

  if (!fs.existsSync(SQL_FILE_PATH)) {
    throw new Error(`SQL file not found at: ${SQL_FILE_PATH}`);
  }

  // 1. Stream and parse required tables from the SQL file
  console.log('[1/4] Reading and extracting tables from SQL dump...');
  const fileStream = fs.createReadStream(SQL_FILE_PATH, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  // In-memory tables needed for jobs and users
  const usersMap = new Map();
  const jobsMap = new Map();
  const metadataMap = new Map();
  const mediaMap = new Map();
  const categoryJobMap = new Map(); // job_id -> [category_id]
  const jobAdmitCardsMap = new Map(); // job_id -> admitCard
  const jobResultsMap = new Map(); // job_id -> result

  const NEEDED_TABLES = new Set([
    'users',
    'jobs',
    'metadata',
    'media',
    'category_job',
    'job_admit_cards',
    'job_results',
  ]);

  let currentInsertTable = null;
  let currentCols = [];
  let lineCount = 0;

  for await (const line of rl) {
    lineCount++;
    const trimmed = line.trim();

    if (trimmed.startsWith('INSERT INTO')) {
      const match = trimmed.match(/^INSERT INTO `?([a-zA-Z0-9_]+)`?\s*\(([^)]+)\)\s*VALUES/i);
      if (match) {
        const tName = match[1];
        if (NEEDED_TABLES.has(tName)) {
          currentInsertTable = tName;
          currentCols = match[2].split(',').map((c) => c.replace(/[`\s]/g, ''));
        } else {
          currentInsertTable = null;
        }
      } else {
        currentInsertTable = null;
      }
      continue;
    }

    if (currentInsertTable && trimmed.startsWith('(')) {
      const vals = parseSqlTupleValues(trimmed);
      const row = {};
      currentCols.forEach((col, idx) => {
        row[col] = vals[idx] !== undefined ? vals[idx] : null;
      });

      const rowId = parseInt(row.id, 10);

      if (currentInsertTable === 'users' && !isNaN(rowId)) {
        usersMap.set(rowId, row);
      } else if (currentInsertTable === 'jobs' && !isNaN(rowId)) {
        jobsMap.set(rowId, row);
      } else if (currentInsertTable === 'metadata' && !isNaN(rowId)) {
        metadataMap.set(rowId, row);
      } else if (currentInsertTable === 'media' && !isNaN(rowId)) {
        mediaMap.set(rowId, row);
      } else if (currentInsertTable === 'category_job') {
        const jobId = parseInt(row.job_id, 10);
        const catId = parseInt(row.category_id, 10);
        if (!isNaN(jobId) && !isNaN(catId)) {
          if (!categoryJobMap.has(jobId)) categoryJobMap.set(jobId, []);
          categoryJobMap.get(jobId).push(catId);
        }
      } else if (currentInsertTable === 'job_admit_cards') {
        const jobId = parseInt(row.job_id, 10);
        if (!isNaN(jobId)) {
          jobAdmitCardsMap.set(jobId, row);
        }
      } else if (currentInsertTable === 'job_results') {
        const jobId = parseInt(row.job_id, 10);
        if (!isNaN(jobId)) {
          jobResultsMap.set(jobId, row);
        }
      }
    }
  }

  console.log(`✓ Scanned ${lineCount.toLocaleString()} SQL lines.`);
  console.log(`✓ Parsed counts from bookmziw_edums (3).sql:`);
  console.log(`   - users:             ${usersMap.size.toLocaleString()}`);
  console.log(`   - jobs:              ${jobsMap.size.toLocaleString()}`);
  console.log(`   - metadata:          ${metadataMap.size.toLocaleString()}`);
  console.log(`   - media:             ${mediaMap.size.toLocaleString()}`);
  console.log(`   - category_job:      ${categoryJobMap.size.toLocaleString()} distinct job mappings`);
  console.log(`   - job_admit_cards:   ${jobAdmitCardsMap.size.toLocaleString()}`);
  console.log(`   - job_results:       ${jobResultsMap.size.toLocaleString()}`);

  // 2. Connect to MongoDB
  console.log('\n[2/4] Connecting to MongoDB Atlas...');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log('✓ Connected successfully to MongoDB Atlas!');

  // Preload existing Mongo lookup maps
  console.log('Preloading existing references from MongoDB...');
  const existingUsers = await db.collection('users').find({}, { projection: { sql_id: 1, email: 1, role: 1 } }).toArray();
  const mongoUserIdMap = new Map(); // sql_id -> ObjectId
  const mongoUserEmailMap = new Map(); // email -> existing user doc
  existingUsers.forEach((u) => {
    if (u.sql_id) mongoUserIdMap.set(u.sql_id, u._id);
    if (u.email) mongoUserEmailMap.set(u.email.toLowerCase().trim(), u);
  });

  const existingCategories = await db.collection('categories').find({}, { projection: { sql_id: 1 } }).toArray();
  const mongoCatIdMap = new Map();
  existingCategories.forEach((c) => {
    if (c.sql_id) mongoCatIdMap.set(c.sql_id, c._id);
  });

  const existingStates = await db.collection('states').find({}, { projection: { sql_id: 1 } }).toArray();
  const mongoStateIdMap = new Map();
  existingStates.forEach((s) => {
    if (s.sql_id) mongoStateIdMap.set(s.sql_id, s._id);
  });

  const existingDepartments = await db.collection('departments').find({}, { projection: { sql_id: 1 } }).toArray();
  const mongoDeptIdMap = new Map();
  existingDepartments.forEach((d) => {
    if (d.sql_id) mongoDeptIdMap.set(d.sql_id, d._id);
  });

  const existingMedia = await db.collection('media').find({}, { projection: { sql_id: 1 } }).toArray();
  const mongoMediaIdMap = new Map();
  existingMedia.forEach((m) => {
    if (m.sql_id) mongoMediaIdMap.set(m.sql_id, m._id);
  });

  console.log(`✓ Preloaded lookups:`);
  console.log(`   - Existing Mongo Users:       ${mongoUserIdMap.size}`);
  console.log(`   - Existing Mongo Categories:  ${mongoCatIdMap.size}`);
  console.log(`   - Existing Mongo States:      ${mongoStateIdMap.size}`);
  console.log(`   - Existing Mongo Departments: ${mongoDeptIdMap.size}`);
  console.log(`   - Existing Mongo Media:       ${mongoMediaIdMap.size}`);

  // Sync any missing media from SQL into Mongo media collection so jobs have valid ObjectIds
  const missingMediaDocs = [];
  for (const m of mediaMap.values()) {
    const sql_id = parseInt(m.id, 10);
    if (!isNaN(sql_id) && !mongoMediaIdMap.has(sql_id)) {
      missingMediaDocs.push({
        sql_id,
        name: m.name || '',
        slug: m.slug || '',
        file: m.file || '',
        path: m.path || '',
        size: m.size || null,
        ext: m.ext || '',
        alt: m.alt || '',
        created_at: m.created_at || null,
      });
    }
  }

  if (missingMediaDocs.length > 0) {
    console.log(`Syncing ${missingMediaDocs.length} new media records into MongoDB...`);
    const insertRes = await db.collection('media').insertMany(missingMediaDocs, { ordered: false });
    // Update media lookup map with newly inserted IDs
    for (let i = 0; i < missingMediaDocs.length; i++) {
      mongoMediaIdMap.set(missingMediaDocs[i].sql_id, insertRes.insertedIds[i]);
    }
    console.log(`✓ Media lookup updated. Total media: ${mongoMediaIdMap.size}`);
  }

  // 3. Migrate & Upsert USERS
  console.log('\n[3/4] Migrating & Upserting USERS into MongoDB...');
  const ROLE_MAP = { 1: 'admin', 2: 'editor', 3: 'author' };
  const userOps = [];

  for (const u of usersMap.values()) {
    const sql_id = parseInt(u.id, 10);
    if (isNaN(sql_id)) continue;

    const email = (u.email || '').toLowerCase().trim();
    const existingUser = mongoUserIdMap.has(sql_id)
      ? { _id: mongoUserIdMap.get(sql_id) }
      : mongoUserEmailMap.get(email);

    // If existing user in Mongo is superadmin/admin, preserve high privilege
    let targetRole = ROLE_MAP[parseInt(u.role_id, 10)] || 'user';
    if (existingUser && existingUser.role) {
      if (existingUser.role === 'superadmin') {
        targetRole = 'superadmin';
      } else if (existingUser.role === 'admin' && targetRole !== 'superadmin') {
        targetRole = 'admin';
      }
    }

    const passwordHash = u.password ? u.password.replace(/^\$2y\$/, '$2a$') : null;

    const userDoc = {
      sql_id,
      role_id: parseInt(u.role_id, 10) || 3,
      social_id: parseInt(u.social_id, 10) || 0,
      name: u.name || 'User',
      nicename: u.nicename || u.name || 'user',
      email,
      phone: u.phone || null,
      role: targetRole,
      image: u.image || null,
      bio: u.bio || null,
      active: u.active !== undefined && u.active !== null ? parseInt(u.active, 10) : 1,
      backend: parseInt(u.backend, 10) || 0,
      gender: (u.gender === 1 || u.gender === '1' || String(u.gender).toLowerCase() === 'male')
        ? 'Male'
        : (u.gender === 2 || u.gender === '2' || String(u.gender).toLowerCase() === 'female')
        ? 'Female'
        : (u.gender === 0 || u.gender === '0' || String(u.gender).toLowerCase() === 'other')
        ? 'Other'
        : null,
      otp: u.otp || null,
      phone_verified_at: u.phone_verified_at || null,
      email_verified_at: u.email_verified_at || null,
      remember_token: u.remember_token || null,
      email_token: u.email_token || null,
      phone_token: u.phone_token || null,
      status: u.status || null,
      created_at: u.created_at || null,
      updated_at: u.updated_at || null,
      deleted_at: u.deleted_at || null,
    };

    if (passwordHash) {
      userDoc.password = passwordHash;
    }

    userOps.push({
      updateOne: {
        filter: { sql_id },
        update: {
          $set: userDoc,
          $setOnInsert: {
            permissions: [],
            subscription: { plan: 'free', isActive: true, maxUsers: 5 },
          },
        },
        upsert: true,
      },
    });
  }

  console.log(`Executing ${userOps.length.toLocaleString()} bulk write operations on 'users'...`);
  const BATCH_SIZE = 500;
  let userUpserted = 0;
  let userModified = 0;

  for (let i = 0; i < userOps.length; i += BATCH_SIZE) {
    const chunk = userOps.slice(i, i + BATCH_SIZE);
    const res = await db.collection('users').bulkWrite(chunk, { ordered: false });
    userUpserted += res.upsertedCount || 0;
    userModified += res.modifiedCount || 0;
    if ((i + BATCH_SIZE) % 2000 === 0 || i + BATCH_SIZE >= userOps.length) {
      console.log(`   - Processed ${Math.min(i + BATCH_SIZE, userOps.length)} / ${userOps.length} users...`);
    }
  }

  // Refresh user ID map after upserts
  const allUsersNow = await db.collection('users').find({}, { projection: { sql_id: 1, email: 1 } }).toArray();
  allUsersNow.forEach((u) => {
    if (u.sql_id) mongoUserIdMap.set(u.sql_id, u._id);
    if (u.email) mongoUserEmailMap.set(u.email.toLowerCase().trim(), u);
  });
  console.log(`✓ USERS SYNC COMPLETE! (Upserted: ${userUpserted}, Updated: ${userModified}, Total in DB: ${allUsersNow.length})`);

  // 4. Migrate & Upsert JOBS
  console.log('\n[4/4] Migrating & Upserting JOBS into MongoDB...');
  const jobOps = [];

  for (const j of jobsMap.values()) {
    const sql_id = parseInt(j.id, 10);
    if (isNaN(sql_id)) continue;

    const meta = metadataMap.get(j.meta_id);
    const admitCard = jobAdmitCardsMap.get(sql_id);
    const result = jobResultsMap.get(sql_id);

    const catIds = categoryJobMap.get(sql_id) || [];
    const catObjectIds = catIds
      .map((id) => mongoCatIdMap.get(id))
      .filter((id) => Boolean(id));

    const authorObjectId = j.user_id ? mongoUserIdMap.get(parseInt(j.user_id, 10)) || null : null;
    const mediaObjectId = j.media_id ? mongoMediaIdMap.get(parseInt(j.media_id, 10)) || null : null;
    const stateObjectId = j.state_id ? mongoStateIdMap.get(parseInt(j.state_id, 10)) || null : null;
    const deptObjectId = j.department_id ? mongoDeptIdMap.get(parseInt(j.department_id, 10)) || null : null;

    const parsedMinAge = j.min_age !== null && j.min_age !== undefined ? parseInt(j.min_age, 10) || j.min_age : null;
    const parsedMaxAge = j.max_age !== null && j.max_age !== undefined ? parseInt(j.max_age, 10) || j.max_age : null;

    const jobDoc = {
      sql_id,
      user_id: j.user_id ? parseInt(j.user_id, 10) : null,
      editor_id: j.editor_id ? parseInt(j.editor_id, 10) : null,
      approver_id: j.approver_id ? parseInt(j.approver_id, 10) : null,
      department_id: j.department_id ? parseInt(j.department_id, 10) : null,
      state_id: j.state_id ? parseInt(j.state_id, 10) : null,
      media_id: j.media_id ? parseInt(j.media_id, 10) : null,
      meta_id: j.meta_id ? parseInt(j.meta_id, 10) : null,

      title: j.title || '',
      slug: j.slug || '',
      name: j.name || j.title || '',
      status: j.status || 'publish',
      post: j.name || j.title || '',
      posts: j.posts || null,
      total_posts: j.posts ? String(j.posts) : null,
      dept: j.dept || null,
      desig: j.desig || null,
      app_link: j.app_link || null,
      noti_link: j.noti_link || null,
      released: j.released || null,
      app_start: j.app_start || null,
      app_ends: j.app_ends || null,
      exam_date: j.exam_date || null,
      min_age: j.min_age || null,
      max_age: j.max_age || null,
      fees: j.fees || null,
      application_fee: j.fees || null,
      salary: j.salary || null,
      pay_scale: j.salary || null,
      eligibility: j.eligibility || null,
      description: j.description || null,

      author: authorObjectId,
      featured_media: mediaObjectId,
      state: stateObjectId,
      department: deptObjectId,
      categories: catObjectIds,
      category_ids: catIds,

      dates: {
        start_date: j.app_start || null,
        last_date: j.app_ends || null,
        fee_date: null,
        exam_date: j.exam_date || null,
        admit_date: null,
        result_date: null,
      },
      age_limit: {
        min_age: parsedMinAge,
        max_age: parsedMaxAge,
      },
      links: {
        site_url: j.noti_link || null,
        down_url: j.app_link || null,
      },

      admitCardNotification: admitCard
        ? {
            title: admitCard.title || '',
            slug: admitCard.slug || '',
            down_url: admitCard.down_url || '',
          }
        : null,

      resultNotification: result
        ? {
            title: result.title || '',
            slug: result.slug || '',
            down_url: result.down_url || '',
          }
        : null,

      metadata: meta
        ? {
            m_title: meta.m_title || '',
            m_desc: meta.m_desc || '',
            m_keys: meta.m_keys || '',
            canonical: meta.canonical || null,
            robots: meta.robots !== undefined ? meta.robots : 1,
            schema: meta.schema || null,
          }
        : null,

      created_at: j.created_at || null,
      updated_at: j.updated_at || null,
      deleted_at: j.deleted_at || null,
      createdAt: j.created_at ? new Date(j.created_at) : new Date(),
      updatedAt: j.updated_at ? new Date(j.updated_at) : new Date(),
    };

    jobOps.push({
      updateOne: {
        filter: { sql_id },
        update: { $set: jobDoc },
        upsert: true,
      },
    });
  }

  console.log(`Executing ${jobOps.length.toLocaleString()} bulk write operations on 'jobs'...`);
  let jobUpserted = 0;
  let jobModified = 0;

  for (let i = 0; i < jobOps.length; i += BATCH_SIZE) {
    const chunk = jobOps.slice(i, i + BATCH_SIZE);
    const res = await db.collection('jobs').bulkWrite(chunk, { ordered: false });
    jobUpserted += res.upsertedCount || 0;
    jobModified += res.modifiedCount || 0;
    console.log(`   - Processed ${Math.min(i + BATCH_SIZE, jobOps.length)} / ${jobOps.length} jobs...`);
  }

  const totalMongoJobs = await db.collection('jobs').countDocuments({});
  console.log(`✓ JOBS SYNC COMPLETE! (Upserted: ${jobUpserted}, Updated: ${jobModified}, Total in DB: ${totalMongoJobs})`);

  console.log('\n================================================================');
  console.log('                 MIGRATION SUCCESSFULLY FINISHED!               ');
  console.log('================================================================');
  console.log(`✓ Total Users in MongoDB: ${allUsersNow.length.toLocaleString()}`);
  console.log(`✓ Total Jobs in MongoDB:  ${totalMongoJobs.toLocaleString()}`);
  console.log('================================================================\n');

  process.exit(0);
}

runMigration().catch((err) => {
  console.error('\n❌ Migration Failed:', err);
  process.exit(1);
});
