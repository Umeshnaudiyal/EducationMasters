import { Syllabus, State, Department, Country, User } from '../models/index.js';
import ApiError from '../utils/apiError.js';
import { cleanHtmlContent } from '../utils/cleanHtml.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import {
  resolveCountryId,
  resolveStateId,
  resolveDepartmentId,
  sanitizeObjectId,
} from '../utils/resolveReferences.js';
import {
  applyListStatusFilter,
  canViewDoc,
} from '../utils/publishFilter.js';
import { buildStateEntityFilter } from '../utils/stateFilter.js';

// Default Overview Table Rows for Competitive Exam Syllabuses (Labels provided, content blank by default)
export const DEFAULT_OVERVIEW_ROWS = [
  { particular: 'Conducting authority', details: '', is_link: false, link_url: '' },
  { particular: 'Examination name', details: '', is_link: false, link_url: '' },
  { particular: 'Recruitment level', details: '', is_link: false, link_url: '' },
  { particular: 'Number of tiers', details: '', is_link: false, link_url: '' },
  { particular: 'Examination mode', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-I revised schedule', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-II tentative schedule', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-I purpose', details: '', is_link: false, link_url: '' },
  { particular: 'Final merit', details: '', is_link: false, link_url: '' },
  { particular: 'Official website', details: '', is_link: true, link_url: '' },
];

const hasValidLinkUrl = (raw) => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '#' || /^javascript:/i.test(trimmed)) return false;
  if (['null', 'undefined', 'none', 'n/a', 'na', '-', 'tba'].includes(trimmed.toLowerCase())) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  return !/\s/.test(trimmed) && /\.[a-z]{2,}/i.test(trimmed);
};

const sanitizeRelatableLinks = (links) =>
  Array.isArray(links)
    ? links
        .filter((l) => l && hasValidLinkUrl(l.url))
        .map((l) => ({
          title: String(l.title || '').trim(),
          url: String(l.url || '').trim(),
          is_external: Boolean(l.is_external),
        }))
    : [];

/**
 * Get Syllabus List with Filters, Pagination, Counts & Scoping
 */
export const getSyllabusList = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const requestedLimit = parseInt(req.query.limit, 10) || 15;
    const limit = Math.min(Math.max(requestedLimit, 1), 1000);
    const skip = (page - 1) * limit;

    const query = {};

    // Status Tab Filter (Public callers strictly receive published syllabuses)
    applyListStatusFilter(req, query);

    // Search Filter
    if (req.query.search) {
      const searchRegex = { $regex: req.query.search, $options: 'i' };
      query.$or = [
        { title: searchRegex },
        { post: searchRegex },
        { slug: searchRegex },
        { dept: searchRegex },
        { desig: searchRegex },
        { exam_name: searchRegex },
        { conducting_authority: searchRegex },
      ];
    }

    // State Filter (matches state ObjectId, sql_id, or state name mention)
    if (req.query.state && String(req.query.state).toLowerCase() !== 'all') {
      const stateEntityFilter = await buildStateEntityFilter(req.query.state, {
        deptFields: ['dept', 'conducting_authority'],
        extraTextFields: ['title', 'exam_name'],
      });
      if (stateEntityFilter) {
        query.$and = query.$and ? [...query.$and, stateEntityFilter] : [stateEntityFilter];
      }
    }

    // Department Filter
    if (req.query.department) {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(req.query.department).trim());
      if (isObjectId) {
        query.department = req.query.department;
      } else {
        const matchedDept = await Department.findOne({ slug: req.query.department }).select('_id').lean();
        if (matchedDept) query.department = matchedDept._id;
      }
    }

    // Author Scoping (Authors & Writers only see their own content)
    const authorParam =
      req.query.author ||
      req.query.authorId ||
      req.query.user_id ||
      (req.user && (req.user.role === 'author' || req.user.role === 'writer') ? req.user._id : null);

    let authorFilter = null;
    if (authorParam) {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(authorParam).trim());
      const numId = Number(authorParam);
      const authorConditions = [];
      if (isObjectId) {
        authorConditions.push({ author: authorParam });
      }
      if (!isNaN(numId) && numId > 0) {
        authorConditions.push({ user_id: numId });
      }
      if (authorConditions.length > 0) {
        authorFilter = { $or: authorConditions };
        query.$and = query.$and ? [...query.$and, authorFilter] : [authorFilter];
      }
    }

    const baseCountQuery = authorFilter ? { $and: [authorFilter] } : {};

    const [
      syllabuses,
      total,
      allCount,
      draftCount,
      publishedCount,
      pendingCount,
      trashCount,
    ] = await Promise.all([
      Syllabus.find(query)
        .populate('author', 'name email nicename image role bio website twitter facebook instagram linkedin')
        .populate('featured_media', 'path file alt name')
        .populate('country', 'name slug code')
        .populate('state', 'name slug')
        .populate('department', 'name slug')
        .sort({ createdAt: -1, created_at: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Syllabus.countDocuments(query),
      Syllabus.countDocuments({ ...baseCountQuery, status: { $ne: 'trash' } }),
      Syllabus.countDocuments({ ...baseCountQuery, status: 'draft' }),
      Syllabus.countDocuments({ ...baseCountQuery, status: { $in: ['publish', 'published', 'active', 'Published'] } }),
      Syllabus.countDocuments({ ...baseCountQuery, status: { $in: ['pending', 'pending_review', 'Pending'] } }),
      Syllabus.countDocuments({ ...baseCountQuery, status: 'trash' }),
    ]);

    res.status(200).json({
      success: true,
      count: syllabuses.length,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      data: syllabuses,
      counts: {
        all: allCount,
        published: publishedCount,
        draft: draftCount,
        pending: pendingCount,
        trash: trashCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Single Syllabus by Slug or ID
 */
export const getSyllabusBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    let syllabus = null;

    if (/^[0-9a-fA-F]{24}$/.test(slug)) {
      syllabus = await Syllabus.findById(slug)
        .populate('author', 'name email nicename image role bio website twitter facebook instagram linkedin')
        .populate('featured_media', 'path file alt name')
        .populate('country', 'name slug code')
        .populate('state', 'name slug')
        .populate('department', 'name slug')
        .lean();
    }

    if (!syllabus) {
      syllabus = await Syllabus.findOne({ slug })
        .populate('author', 'name email nicename image role bio website twitter facebook instagram linkedin')
        .populate('featured_media', 'path file alt name')
        .populate('country', 'name slug code')
        .populate('state', 'name slug')
        .populate('department', 'name slug')
        .lean();
    }

    if (!syllabus && !isNaN(Number(slug))) {
      syllabus = await Syllabus.findOne({ sql_id: Number(slug) })
        .populate('author', 'name email nicename image role bio website twitter facebook instagram linkedin')
        .populate('featured_media', 'path file alt name')
        .populate('country', 'name slug code')
        .populate('state', 'name slug')
        .populate('department', 'name slug')
        .lean();
    }

    if (syllabus && !syllabus.author && (syllabus.user_id || syllabus.editor_id || syllabus.editor)) {
      const fallbackUser = syllabus.user_id
        ? await User.findOne({ sql_id: syllabus.user_id })
            .select('name email nicename image role bio website twitter facebook instagram linkedin')
            .lean()
        : syllabus.editor
        ? await User.findById(syllabus.editor)
            .select('name email nicename image role bio website twitter facebook instagram linkedin')
            .lean()
        : null;
      if (fallbackUser) {
        syllabus.author = fallbackUser;
      }
    }

    if (!syllabus || !canViewDoc(req, syllabus)) {
      throw new ApiError(404, 'Syllabus post not found');
    }

    res.status(200).json({
      success: true,
      data: syllabus,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create New Syllabus Post
 */
export const createSyllabus = async (req, res, next) => {
  try {
    const {
      title,
      slug,
      post,
      dept,
      desig,
      exam_name,
      conducting_authority,
      official_website,
      final_merit,
      total_tiers,
      description,
      exam_pattern,
      selection_process,
      detailed_syllabus,
      overview_table,
      download_box,
      relatable_links,
      faqs,
      status,
      country,
      state,
      department,
      featured_media,
      image,
      metadata,
    } = req.body;

    if (!title || !title.trim()) {
      throw new ApiError(400, 'Syllabus post title is required.', { title: 'Syllabus post title is required.' });
    }

    // Slug Generation & Uniqueness Validation
    const slugValidation = await validateUniqueSlug(Syllabus, {
      slug,
      fallbackText: title,
      modelLabel: 'syllabus',
      isRequired: true,
    });

    if (!slugValidation.isValid) {
      throw new ApiError(400, slugValidation.error, { slug: slugValidation.error });
    }

    const finalSlug = slugValidation.slug;

    // Resolve Foreign Keys & ObjectIds
    const resolvedCountryId = await resolveCountryId(country);
    const resolvedStateId = await resolveStateId(state);
    const resolvedDepartmentId = await resolveDepartmentId(department);
    const resolvedMediaId = sanitizeObjectId(featured_media);

    // Next sql_id
    const highest = await Syllabus.findOne({ sql_id: { $ne: null } })
      .sort({ sql_id: -1 })
      .select('sql_id')
      .lean();
    const nextSqlId = (highest?.sql_id || 0) + 1;

    // Process Overview Table Rows (Default if empty)
    let processedOverviewTable = Array.isArray(overview_table) && overview_table.length > 0
      ? overview_table.map((row) => ({
          particular: String(row.particular || '').trim(),
          details: String(row.details || '').trim(),
          is_link: Boolean(row.is_link),
          link_url: String(row.link_url || '').trim(),
        }))
      : DEFAULT_OVERVIEW_ROWS;

    // Process Download Box
    const processedDownloadBox = {
      enabled: download_box?.enabled !== undefined ? Boolean(download_box.enabled) : true,
      title: download_box?.title?.trim() || 'Direct Download Syllabus',
      subtitle:
        download_box?.subtitle?.trim() ||
        'Click the button below to visit the official website and download your syllabus.',
      button_text: download_box?.button_text?.trim() || 'Download Syllabus',
      button_url: download_box?.button_url?.trim() || '',
      file_size: download_box?.file_size?.trim() || '',
    };

    // Process Relatable Links (only persist entries that include an inserted URL)
    const processedRelatableLinks = sanitizeRelatableLinks(relatable_links);

    // Process FAQs
    const processedFaqs = Array.isArray(faqs)
      ? faqs
          .filter((f) => f && (f.question || f.answer))
          .map((f) => ({
            question: String(f.question || '').trim(),
            answer: cleanHtmlContent(f.answer || ''),
          }))
      : [];

    const now = new Date();
    const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);

    const authorId = req.user?._id || req.user?.id || null;
    const authorSqlId = req.user?.sql_id || 0;

    const newSyllabus = await Syllabus.create({
      sql_id: nextSqlId,
      title: title.trim(),
      slug: finalSlug,
      status: status || 'publish',
      post: post?.trim() || exam_name?.trim() || title.trim(),
      dept: dept?.trim() || conducting_authority?.trim() || '',
      desig: desig?.trim() || '',
      exam_name: exam_name?.trim() || post?.trim() || title.trim(),
      conducting_authority: conducting_authority?.trim() || dept?.trim() || '',
      official_website: official_website?.trim() || '',
      final_merit: final_merit?.trim() || '',
      total_tiers: total_tiers?.trim() || '',
      description: cleanHtmlContent(description || ''),
      exam_pattern: cleanHtmlContent(exam_pattern || ''),
      selection_process: cleanHtmlContent(selection_process || ''),
      detailed_syllabus: cleanHtmlContent(detailed_syllabus || ''),
      overview_table: processedOverviewTable,
      download_box: processedDownloadBox,
      relatable_links: processedRelatableLinks,
      faqs: processedFaqs,
      author: authorId,
      user_id: authorSqlId,
      editor: authorId,
      editor_id: authorSqlId,
      featured_media: resolvedMediaId,
      image: image ? image.trim() : '',
      country: resolvedCountryId,
      state: resolvedStateId,
      department: resolvedDepartmentId,
      metadata: {
        m_title: metadata?.m_title?.trim() || title.trim(),
        m_desc: metadata?.m_desc?.trim() || '',
        m_keys: metadata?.m_keys?.trim() || '',
        canonical: metadata?.canonical?.trim() || '',
        robots: metadata?.robots !== undefined ? metadata.robots : 1,
        schema: metadata?.schema || '',
      },
      created_at: dateStr,
      updated_at: dateStr,
    });

    res.status(201).json({
      success: true,
      message: 'Syllabus post created successfully.',
      data: newSyllabus,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Existing Syllabus Post
 */
export const updateSyllabus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const syllabus = isObjectId
      ? await Syllabus.findById(id)
      : await Syllabus.findOne({ slug: id });

    if (!syllabus) {
      throw new ApiError(404, 'Syllabus post not found.');
    }

    const {
      title,
      slug,
      post,
      dept,
      desig,
      exam_name,
      conducting_authority,
      official_website,
      final_merit,
      total_tiers,
      description,
      exam_pattern,
      selection_process,
      detailed_syllabus,
      overview_table,
      download_box,
      relatable_links,
      faqs,
      status,
      country,
      state,
      department,
      featured_media,
      image,
      metadata,
    } = req.body;

    if (title !== undefined) syllabus.title = title.trim();

    if (slug !== undefined && slug.trim() && slug.trim() !== syllabus.slug) {
      const slugValidation = await validateUniqueSlug(Syllabus, {
        slug,
        fallbackText: syllabus.title,
        currentId: syllabus._id,
        modelLabel: 'syllabus',
        isRequired: true,
      });

      if (!slugValidation.isValid) {
        throw new ApiError(400, slugValidation.error, { slug: slugValidation.error });
      }

      syllabus.slug = slugValidation.slug;
    }

    if (post !== undefined) syllabus.post = post.trim();
    if (dept !== undefined) syllabus.dept = dept.trim();
    if (desig !== undefined) syllabus.desig = desig.trim();
    if (exam_name !== undefined) syllabus.exam_name = exam_name.trim();
    if (conducting_authority !== undefined) syllabus.conducting_authority = conducting_authority.trim();
    if (official_website !== undefined) syllabus.official_website = official_website.trim();
    if (final_merit !== undefined) syllabus.final_merit = final_merit.trim();
    if (total_tiers !== undefined) syllabus.total_tiers = total_tiers.trim();

    // Update 4 Rich Text Editors
    if (description !== undefined) syllabus.description = cleanHtmlContent(description || '');
    if (exam_pattern !== undefined) syllabus.exam_pattern = cleanHtmlContent(exam_pattern || '');
    if (selection_process !== undefined) syllabus.selection_process = cleanHtmlContent(selection_process || '');
    if (detailed_syllabus !== undefined) syllabus.detailed_syllabus = cleanHtmlContent(detailed_syllabus || '');

    // Update Overview Table Rows
    if (overview_table !== undefined && Array.isArray(overview_table)) {
      syllabus.overview_table = overview_table.map((row) => ({
        particular: String(row.particular || '').trim(),
        details: String(row.details || '').trim(),
        is_link: Boolean(row.is_link),
        link_url: String(row.link_url || '').trim(),
      }));
    }

    // Update Download Box
    if (download_box !== undefined) {
      syllabus.download_box = {
        enabled: download_box.enabled !== undefined ? Boolean(download_box.enabled) : syllabus.download_box?.enabled ?? true,
        title: download_box.title !== undefined ? download_box.title.trim() : (syllabus.download_box?.title || 'Direct Download Syllabus'),
        subtitle: download_box.subtitle !== undefined ? download_box.subtitle.trim() : (syllabus.download_box?.subtitle || ''),
        button_text: download_box.button_text !== undefined ? download_box.button_text.trim() : (syllabus.download_box?.button_text || 'Download Syllabus'),
        button_url: download_box.button_url !== undefined ? download_box.button_url.trim() : (syllabus.download_box?.button_url || ''),
        file_size: download_box.file_size !== undefined ? download_box.file_size.trim() : (syllabus.download_box?.file_size || ''),
      };
    }

    // Update Relatable Links (only persist entries with an inserted URL)
    if (relatable_links !== undefined && Array.isArray(relatable_links)) {
      syllabus.relatable_links = sanitizeRelatableLinks(relatable_links);
    }

    // Update FAQs
    if (faqs !== undefined && Array.isArray(faqs)) {
      syllabus.faqs = faqs
        .filter((f) => f && (f.question || f.answer))
        .map((f) => ({
          question: String(f.question || '').trim(),
          answer: cleanHtmlContent(f.answer || ''),
        }));
    }

    if (status !== undefined) syllabus.status = status;

    if (country !== undefined) syllabus.country = await resolveCountryId(country);
    if (state !== undefined) syllabus.state = await resolveStateId(state);
    if (department !== undefined) syllabus.department = await resolveDepartmentId(department);
    if (featured_media !== undefined) syllabus.featured_media = sanitizeObjectId(featured_media);
    if (image !== undefined) syllabus.image = image ? image.trim() : '';

    if (metadata) {
      syllabus.metadata = {
        m_title: metadata.m_title !== undefined ? metadata.m_title.trim() : syllabus.metadata?.m_title || '',
        m_desc: metadata.m_desc !== undefined ? metadata.m_desc.trim() : syllabus.metadata?.m_desc || '',
        m_keys: metadata.m_keys !== undefined ? metadata.m_keys.trim() : syllabus.metadata?.m_keys || '',
        canonical: metadata.canonical !== undefined ? metadata.canonical.trim() : syllabus.metadata?.canonical || '',
        robots: metadata.robots !== undefined ? metadata.robots : syllabus.metadata?.robots ?? 1,
        schema: metadata.schema !== undefined ? metadata.schema : syllabus.metadata?.schema || '',
      };
    }

    syllabus.editor = req.user?._id || req.user?.id || syllabus.editor;
    syllabus.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await syllabus.save();

    res.status(200).json({
      success: true,
      message: 'Syllabus post updated successfully.',
      data: syllabus,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Syllabus Post (Soft delete to trash or permanent delete)
 */
export const deleteSyllabus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const syllabus = isObjectId
      ? await Syllabus.findById(id)
      : await Syllabus.findOne({ slug: id });

    if (!syllabus) {
      throw new ApiError(404, 'Syllabus post not found.');
    }

    // Permanent delete if already in trash or force requested
    if (syllabus.status === 'trash' || req.query.force === 'true') {
      await Syllabus.findByIdAndDelete(syllabus._id);
      return res.status(200).json({
        success: true,
        message: 'Syllabus post deleted permanently.',
      });
    }

    // Soft delete to trash
    syllabus.status = 'trash';
    syllabus.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);
    await syllabus.save();

    res.status(200).json({
      success: true,
      message: 'Syllabus post moved to trash successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Restore Syllabus Post from Trash
 */
export const restoreSyllabus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const syllabus = isObjectId
      ? await Syllabus.findById(id)
      : await Syllabus.findOne({ slug: id });

    if (!syllabus) {
      throw new ApiError(404, 'Syllabus post not found.');
    }

    syllabus.status = 'draft';
    syllabus.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);
    await syllabus.save();

    res.status(200).json({
      success: true,
      message: 'Syllabus post restored successfully as draft.',
      data: syllabus,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk Actions for Syllabus Posts
 */
export const bulkActionSyllabus = async (req, res, next) => {
  try {
    const { action, ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new ApiError(400, 'Please select at least one syllabus post.');
    }

    if (action === 'trash') {
      await Syllabus.updateMany(
        { _id: { $in: ids } },
        { status: 'trash', updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19) }
      );
    } else if (action === 'restore') {
      await Syllabus.updateMany(
        { _id: { $in: ids } },
        { status: 'draft', updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19) }
      );
    } else if (action === 'publish') {
      await Syllabus.updateMany(
        { _id: { $in: ids } },
        { status: 'publish', updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19) }
      );
    } else if (action === 'draft') {
      await Syllabus.updateMany(
        { _id: { $in: ids } },
        { status: 'draft', updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19) }
      );
    } else if (action === 'delete') {
      await Syllabus.deleteMany({ _id: { $in: ids } });
    } else {
      throw new ApiError(400, 'Invalid bulk action specified.');
    }

    res.status(200).json({
      success: true,
      message: `Bulk action '${action}' completed successfully for ${ids.length} syllabus posts.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload Syllabus PDF or document file via Multer
 */
export const uploadSyllabusPdf = async (req, res, next) => {
  try {
    const file = req.file || (req.files && req.files[0]);
    if (!file) {
      throw new ApiError(400, 'Please select a PDF document to upload.');
    }

    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const relativeFilePath = `/uploads/${year}/${month}/${file.filename}`;

    const sizeInMB = file.size / (1024 * 1024);
    const formattedSize =
      sizeInMB >= 1
        ? `${sizeInMB.toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;

    res.status(200).json({
      success: true,
      message: 'Syllabus PDF uploaded successfully.',
      data: {
        url: relativeFilePath,
        filename: file.filename,
        originalName: file.originalname,
        size: formattedSize,
      },
    });
  } catch (error) {
    next(error);
  }
};

