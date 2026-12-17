
export const PUBLISHED_STATUSES = [
  'publish',
  'published',
  'active',
  'Publish',
  'Published',
  'Active',
];

const PUBLISHED_STATUS_SET = new Set(
  PUBLISHED_STATUSES.map((s) => s.toLowerCase())
);

const FULL_STAFF_ROLES = new Set([
  'superadmin',
  'admin',
  'editor',
  'moderator',
]);

const AUTHOR_STAFF_ROLES = new Set([
  'author',
  'writer',
  'contributor',
]);

const TRASH_STATUSES = ['trash', 'trashed', 'Trashed'];

export const getPublishedStatusFilter = () => ({ $in: [...PUBLISHED_STATUSES, null] });

export const isPublishedStatus = (status) => {
  if (status === undefined || status === null || status === '') return true;
  return PUBLISHED_STATUS_SET.has(String(status).toLowerCase().trim());
};

export const getNormalizedRole = (req) =>
  String(req?.user?.role || '').toLowerCase().trim();

export const isFullStaff = (req) => FULL_STAFF_ROLES.has(getNormalizedRole(req));

export const isAuthorStaff = (req) => AUTHOR_STAFF_ROLES.has(getNormalizedRole(req));

export const isAnyStaff = (req) => isFullStaff(req) || isAuthorStaff(req);

export const appendAndCondition = (query, condition) => {
  if (!condition || Object.keys(condition).length === 0) return query;
  if (!query.$and) {
    query.$and = [];
  }
  query.$and.push(condition);
  return query;
};

export const buildOwnerCondition = (user, { includeEmail = false } = {}) => {
  if (!user) return null;
  const orClauses = [];
  const userId = user._id || user.id;
  if (userId) {
    orClauses.push({ author: userId });
  }
  if (user.sql_id) {
    orClauses.push({ user_id: user.sql_id });
  }
  if (includeEmail && user.email) {
    orClauses.push({ email: String(user.email).trim().toLowerCase() });
  }
  return orClauses.length > 0 ? { $or: orClauses } : null;
};

export const isDocOwner = (user, doc, { includeEmail = false } = {}) => {
  if (!user || !doc) return false;
  const userId = String(user._id || user.id || '');
  const docAuthorId = doc.author?._id
    ? String(doc.author._id)
    : doc.author
      ? String(doc.author)
      : '';

  if (userId && docAuthorId && userId === docAuthorId) {
    return true;
  }
  if (user.sql_id && doc.user_id && Number(user.sql_id) === Number(doc.user_id)) {
    return true;
  }
  if (includeEmail && user.email && doc.email) {
    if (String(user.email).trim().toLowerCase() === String(doc.email).trim().toLowerCase()) {
      return true;
    }
  }
  return false;
};

/**
 * Checks whether the caller can view a single document returned by slug/ID lookup.
 * Non-published items are hidden from public/anonymous callers (returns false -> controller throws 404).
 */
export const canViewDoc = (req, doc, { includeEmail = false, allowOwner = true } = {}) => {
  if (!doc) return false;
  if (isPublishedStatus(doc.status)) return true;
  if (!req?.user) return false;
  if (isAnyStaff(req)) return true;
  if (allowOwner && isDocOwner(req.user, doc, { includeEmail })) return true;
  return false;
};

const applyRequestedStatus = (query, rawStatus) => {
  if (rawStatus === 'draft' || rawStatus === 'drafts') {
    query.status = { $in: ['draft', 'Draft'] };
  } else if (rawStatus === 'pending' || rawStatus === 'pending_review') {
    query.status = { $in: ['pending', 'Pending', 'pending_review', 'Pending_Review'] };
  } else if (rawStatus === 'rejected' || rawStatus === 'reject') {
    query.status = { $in: ['rejected', 'Rejected'] };
  } else if (rawStatus === 'trash' || rawStatus === 'trashed') {
    query.status = { $in: TRASH_STATUSES };
  } else if (rawStatus === 'published' || rawStatus === 'publish' || rawStatus === 'active') {
    query.status = getPublishedStatusFilter();
  } else {
    // 'all' tab: show all non-trashed statuses
    query.status = { $nin: TRASH_STATUSES };
  }
};

/**
 * Enforces published-only status filtering on public list queries.
 * Non-published statuses ('all', 'draft', 'pending', 'rejected', 'trash') are honored
 * ONLY when requested by authorized staff (or owner-scoped for authors/owner routes).
 */
export const applyListStatusFilter = (
  req,
  query,
  { allowOwnerScope = false, includeEmail = false } = {}
) => {
  const rawStatus = String(req.query?.status || '').toLowerCase().trim();
  const requestingNonPublished =
    rawStatus === 'all' ||
    rawStatus === 'draft' ||
    rawStatus === 'drafts' ||
    rawStatus === 'pending' ||
    rawStatus === 'pending_review' ||
    rawStatus === 'rejected' ||
    rawStatus === 'reject' ||
    rawStatus === 'trash' ||
    rawStatus === 'trashed';

  if (!requestingNonPublished) {
    query.status = getPublishedStatusFilter();
    return { statusMode: 'published', isPublishedOnly: true };
  }

  if (isFullStaff(req)) {
    applyRequestedStatus(query, rawStatus);
    return { statusMode: rawStatus, isPublishedOnly: false };
  }

  const role = getNormalizedRole(req);
  if (isAuthorStaff(req) || (allowOwnerScope && req?.user && (role === 'institute_admin' || role === 'user'))) {
    const ownerCond = buildOwnerCondition(req.user, { includeEmail });
    if (ownerCond) {
      applyRequestedStatus(query, rawStatus);
      appendAndCondition(query, ownerCond);
      return { statusMode: rawStatus, isPublishedOnly: false, ownerScoped: true };
    }
  }

  // Fallback for public or unauthorized callers: strictly published items only
  query.status = getPublishedStatusFilter();
  return { statusMode: 'published', isPublishedOnly: true };
};

