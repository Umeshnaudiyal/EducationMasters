import State from '../models/state.model.js';
import { slugify } from './slug.js';

const SLUG_NAME_ALIASES = {
  'arunchal-pradesh': 'Arunachal Pradesh',
  'arunachal-pradesh': 'Arunachal Pradesh',
  'chhatisgarh': 'Chhattisgarh',
  'chhattisgarh': 'Chhattisgarh',
  'laddakh': 'Ladakh',
  'ladakh': 'Ladakh',
  'pondicherry': 'Puducherry',
  'puducherry': 'Puducherry',
  'karnatka': 'Karnataka',
  'uttaranchal': 'Uttarakhand',
  'orissa': 'Odisha',
};

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Resolves a State document by ObjectId, numeric sql_id, slug, alias, or name.
 */

export async function resolveStateDocument(identifier) {
  if (!identifier) return null;
  const raw = decodeURIComponent(String(identifier)).trim();
  if (!raw || raw.toLowerCase() === 'all') return null;

  const isObjectId = /^[0-9a-fA-F]{24}$/.test(raw);
  const numId = Number(raw);
  const aliasName = SLUG_NAME_ALIASES[raw.toLowerCase()];

  const queryConditions = [
    { slug: raw.toLowerCase() },
    { slug: slugify(raw) },
    { name: new RegExp(`^${escapeRegex(raw.replace(/[-_]/g, ' '))}$`, 'i') },
    { name: raw },
  ];

  if (aliasName) {
    queryConditions.push({ name: new RegExp(`^${escapeRegex(aliasName)}$`, 'i') });
  }
  if (isObjectId) {
    queryConditions.push({ _id: raw });
  }
  if (!isNaN(numId) && numId > 0) {
    queryConditions.push({ sql_id: numId });
  }

  let stateDoc = await State.findOne({ $or: queryConditions })
    .populate('country', 'name slug code')
    .lean();

  if (!stateDoc) {
    stateDoc = await State.findOne({
      $or: [
        { slug: new RegExp(escapeRegex(raw), 'i') },
        { name: new RegExp(escapeRegex(raw).replace(/[-_]/g, '.*'), 'i') },
      ],
    })
      .populate('country', 'name slug code')
      .lean();
  }

  return stateDoc;
}

/**
 * Builds a MongoDB filter matching records explicitly linked to a State
 * (via `state` ObjectId or legacy `state_id`) or mentioning the state's name.
 */
export async function buildStateEntityFilter(identifier, options = {}) {
  const {
    deptFields = ['dept'],
    extraTextFields = ['title'],
  } = options;

  const stateDoc = typeof identifier === 'object' && identifier?._id
    ? identifier
    : await resolveStateDocument(identifier);

  const rawText = typeof identifier === 'string'
    ? decodeURIComponent(identifier).trim()
    : stateDoc?.name || '';

  const candidateNames = new Set();
  if (stateDoc?.name) candidateNames.add(stateDoc.name.trim());
  const aliasMatch = SLUG_NAME_ALIASES[String(rawText || '').toLowerCase()];
  if (aliasMatch) candidateNames.add(aliasMatch);
  if (!stateDoc && rawText && !/^[0-9a-fA-F]{24}$/.test(rawText)) {
    candidateNames.add(rawText.replace(/[-_]/g, ' ').trim());
  }

  // Handle common "Arunachal" vs "Arunchal" typo in titles/depts
  if (
    stateDoc?.slug === 'arunchal-pradesh' ||
    Array.from(candidateNames).some((n) => /arunc?hal/i.test(n))
  ) {
    candidateNames.add('Arunachal Pradesh');
    candidateNames.add('Arunchal Pradesh');
  }

  const orConditions = [];
  if (stateDoc?._id) {
    orConditions.push({ state: stateDoc._id });
  }
  if (stateDoc?.sql_id) {
    orConditions.push({ state_id: stateDoc.sql_id });
  }

  for (const nameStr of candidateNames) {
    if (!nameStr || nameStr.length < 2) continue;
    const regex = new RegExp(escapeRegex(nameStr), 'i');
    for (const f of [...deptFields, ...extraTextFields]) {
      orConditions.push({ [f]: regex });
    }
  }

  if (orConditions.length === 0) return null;
  return { $or: orConditions };
}
