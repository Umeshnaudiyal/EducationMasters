import { Blog, Job, Category, Syllabus, User, State } from '../models/index.js';
import { cleanHtmlContent } from '../utils/cleanHtml.js';
import ApiError from '../utils/apiError.js';
import { validateUniqueSlug, slugify } from '../utils/slug.js';
import {
  resolveCategoryIds,
  resolveTagIds,
  resolveStateId,
  sanitizeObjectId,
} from '../utils/resolveReferences.js';
import {
  applyListStatusFilter,
  canViewDoc,
  getPublishedStatusFilter,
} from '../utils/publishFilter.js';
import { buildStateEntityFilter } from '../utils/stateFilter.js';

const AUTHOR_SELECT =
  'name nicename email image bio website twitter facebook instagram linkedin youtube phone role';

const getDocTimestamp = (doc) => {
  for (const value of [doc?.createdAt, doc?.created_at, doc?.updatedAt]) {
    if (!value) continue;
    const ts = new Date(value).getTime();
    if (!Number.isNaN(ts)) return ts;
  }
  return 0;
};

const getBlogStatusCounts = async (baseCountQuery) => {
  const [all, draft, published, pending, trash] = await Promise.all([
    Blog.countDocuments({ ...baseCountQuery, status: { $ne: 'trash' } }),
    Blog.countDocuments({ ...baseCountQuery, status: 'draft' }),
    Blog.countDocuments({ ...baseCountQuery, status: { $in: ['publish', 'published', 'active'] } }),
    Blog.countDocuments({ ...baseCountQuery, status: { $in: ['pending', 'pending_review'] } }),
    Blog.countDocuments({ ...baseCountQuery, status: 'trash' }),
  ]);
  return { all, draft, published, pending, trash };
};

const fetchBlogsWithRelations = (filterQuery, { skip, limit } = {}) => {
  let cursor = Blog.find(filterQuery)
    .populate('author', AUTHOR_SELECT)
    .populate('categories', 'name slug')
    .populate('tags', 'name slug')
    .populate('state', 'name slug sql_id')
    .populate('featured_media')
    .sort({ createdAt: -1, created_at: -1, _id: -1 });
  if (typeof skip === 'number') cursor = cursor.skip(skip);
  if (typeof limit === 'number') cursor = cursor.limit(limit);
  return cursor.lean();
};

const formatBlogState = async (blog) => {
  if (!blog) return blog;
  if ((!blog.state || typeof blog.state !== 'object' || !blog.state.name) && blog.state_id) {
    const stateDoc = await State.findOne({ sql_id: blog.state_id }).select('name slug sql_id').lean();
    if (stateDoc) {
      blog.state = stateDoc;
    }
  } else if (typeof blog.state === 'string' && /^[0-9a-fA-F]{24}$/.test(blog.state)) {
    const stateDoc = await State.findById(blog.state).select('name slug sql_id').lean();
    if (stateDoc) {
      blog.state = stateDoc;
    }
  }
  return blog;
};

const formatBlogStates = async (blogs) => {
  if (!Array.isArray(blogs)) return blogs;
  return Promise.all(blogs.map((b) => formatBlogState(b)));
};

export const getBlogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';
    const type = req.query.type || '';
    const category = req.query.category || req.query.cat || '';

    const query = { title: { $exists: true, $ne: '' } };
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    // Author Scoping (Authors only see their own blogs)
    const authorParam = req.query.author || req.query.authorId || req.query.user_id || (req.user && (req.user.role === 'author' || req.user.role === 'writer') ? req.user._id : null);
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

    // Filter status handling: Public callers strictly receive published blogs; staff can access non-published tabs
    const { isPublishedOnly } = applyListStatusFilter(req, query);

    // Optional state filtering (used by /state/[slug]/articles)
    let stateEntityFilter = null;
    if (req.query.state && String(req.query.state).toLowerCase() !== 'all') {
      stateEntityFilter = await buildStateEntityFilter(req.query.state, {
        deptFields: [],
        extraTextFields: ['title'],
      });
      if (stateEntityFilter) {
        query.$and = query.$and ? [...query.$and, stateEntityFilter] : [stateEntityFilter];
      }
    }

    const targetFilter = (category || type || '').toLowerCase().trim();

    // Special handler for Results & Admit Cards (combines Jobs & Blogs)
    if (['result', 'results', 'admit-card', 'admit', 'admit-cards'].includes(targetFilter)) {
      const isResult = targetFilter.includes('result');
      const catSearch = isResult ? /result/i : /admit/i;
      const titleRegex = isResult ? /result|answer key|merit|cutoff|scorecard/i : /admit|hall ticket|call letter/i;

      const matchingCats = await Category.find({
        $or: [{ slug: catSearch }, { name: catSearch }]
      }).lean();
      const catIds = matchingCats.map(c => c._id);

      const jobQuery = {
        status: { $in: ['active', 'publish', 'published'] },
        $or: isResult ? [
          { categories: { $in: catIds } },
          { 'resultNotification.down_url': { $type: 'string', $ne: '' } },
          { 'dates.result_date': { $type: 'string', $ne: '' } },
          { title: titleRegex }
        ] : [
          { categories: { $in: catIds } },
          { 'admitCardNotification.down_url': { $type: 'string', $ne: '' } },
          { 'dates.admit_date': { $type: 'string', $ne: '' } },
          { title: titleRegex }
        ],
        ...(stateEntityFilter ? { $and: [stateEntityFilter] } : {}),
      };

      const blogQuery = {
        status: { $in: ['publish', 'published', 'active'] },
        $or: [
          { categories: { $in: catIds } },
          { title: titleRegex }
        ],
        ...(stateEntityFilter ? { $and: [stateEntityFilter] } : {}),
      };

      const [jobs, blogs] = await Promise.all([
        Job.find(jobQuery)
          .populate('author', 'name nicename email image bio website twitter facebook instagram linkedin youtube phone role')
          .populate('categories', 'name slug')
          .populate('state', 'name slug sql_id')
          .populate('featured_media', 'path file alt name')
          .lean(),
        Blog.find(blogQuery)
          .populate('author', 'name nicename email image bio website twitter facebook instagram linkedin youtube phone role')
          .populate('categories', 'name slug')
          .populate('tags', 'name slug')
          .populate('state', 'name slug sql_id')
          .populate('featured_media', 'path file alt name')
          .lean()
      ]);

      const formattedBlogs = await formatBlogStates(blogs);

      const combined = [...jobs, ...formattedBlogs].sort((a, b) => {
        const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
        const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
        return dateB - dateA;
      });

      const paginated = combined.slice(skip, skip + limit);

      return res.status(200).json({
        success: true,
        count: paginated.length,
        total: combined.length,
        page,
        pages: Math.ceil(combined.length / limit),
        data: paginated,
      });
    }

    if (targetFilter) {
      // General article/articles/education filter should list all published articles in chronological order
      if (!['article', 'articles', 'education', 'educational-resources', 'all'].includes(targetFilter)) {
        const cleanCat = targetFilter.replace(/-/g, ' ');
        const safeCat = cleanCat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const isCatObjectId = /^[0-9a-fA-F]{24}$/.test(targetFilter);

        const matchingCats = await Category.find({
          $or: [
            ...(isCatObjectId ? [{ _id: targetFilter }] : []),
            { slug: targetFilter },
            { name: new RegExp(`^${safeCat}$`, 'i') },
          ],
        })
          .select('_id sql_id')
          .lean();

        if (matchingCats.length > 0) {
          const catIds = matchingCats.map((c) => c._id);
          const catSqlIds = matchingCats.map((c) => c.sql_id).filter(Boolean);
          const categoryCondition = {
            $or: [
              { categories: { $in: catIds } },
              ...(catSqlIds.length > 0 ? [{ category_ids: { $in: catSqlIds } }] : []),
            ],
          };
          query.$and = query.$and ? [...query.$and, categoryCondition] : [categoryCondition];
        } else {
          const CATEGORY_MAP = {
            'current-affair': 'current|affair|samayik',
            'current-affairs': 'current|affair|samayik',
            'syllabus': 'syllabus|exam pattern|pathyakram',
            'gk': 'gk|general knowledge|samanya gyan',
            'general-knowledge': 'gk|general knowledge|samanya gyan',
            'defence': 'defence|army|navy|air force|nda|cds|agniveer',
            'biography': 'biography|jeewan parichay|katha|story',
            'railway': 'railway|rrb|rrc',
            'bank': 'bank|sbi|ibps|rbi',
            'ssc': 'ssc|cgl|chsl|cpo|mts|gd',
            'upsc': 'upsc|ias|ips|civil services',
            'funzone': 'fact|interesting|paheliyan|funzone',
            'tips': 'tip|guide|strategy|preparation|exam tips',
            'exam-tips': 'tip|guide|strategy|preparation|exam tips',
          };

          const regexPattern = CATEGORY_MAP[targetFilter] || safeCat;
          const titleCondition = { title: { $regex: regexPattern, $options: 'i' } };
          query.$and = query.$and ? [...query.$and, titleCondition] : [titleCondition];
        }
      }
    }

    const baseCountQuery = authorFilter ? { $and: [authorFilter] } : {};

    // Combine dedicated Syllabus documents with Syllabus-category Blogs for public syllabus listings
    if (targetFilter === 'syllabus' && isPublishedOnly) {
      const syllabusQuery = {
        title: { $exists: true, $ne: '' },
        status: getPublishedStatusFilter(),
      };

      if (search) {
        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        syllabusQuery.$and = [
          ...(syllabusQuery.$and || []),
          {
            $or: [
              { title: { $regex: safeSearch, $options: 'i' } },
              { post: { $regex: safeSearch, $options: 'i' } },
              { exam_name: { $regex: safeSearch, $options: 'i' } },
              { dept: { $regex: safeSearch, $options: 'i' } },
              { conducting_authority: { $regex: safeSearch, $options: 'i' } },
            ],
          },
        ];
      }

      if (authorFilter) {
        syllabusQuery.$and = syllabusQuery.$and
          ? [...syllabusQuery.$and, authorFilter]
          : [authorFilter];
      }

      if (req.query.state && String(req.query.state).toLowerCase() !== 'all') {
        const syllabusStateFilter = await buildStateEntityFilter(req.query.state, {
          deptFields: ['dept', 'conducting_authority'],
          extraTextFields: ['title', 'exam_name'],
        });
        if (syllabusStateFilter) {
          syllabusQuery.$and = syllabusQuery.$and
            ? [...syllabusQuery.$and, syllabusStateFilter]
            : [syllabusStateFilter];
        }
      }

      const [blogs, syllabi, statusCounts] = await Promise.all([
        fetchBlogsWithRelations(query),
        Syllabus.find(syllabusQuery)
          .populate('author', AUTHOR_SELECT)
          .populate('state', 'name slug sql_id')
          .populate('department', 'name slug')
          .populate('featured_media')
          .sort({ createdAt: -1, created_at: -1, _id: -1 })
          .lean(),
        getBlogStatusCounts(baseCountQuery),
      ]);

      const [formattedBlogs, formattedRawSyllabi] = await Promise.all([
        formatBlogStates(blogs),
        formatBlogStates(syllabi),
      ]);

      const formattedSyllabi = formattedRawSyllabi.map((s) => ({
        ...s,
        itemType: 'syllabus',
        href: `/syllabus/${s.slug || s._id}`,
        categories:
          Array.isArray(s.categories) && s.categories.length > 0
            ? s.categories
            : [{ name: 'Syllabus', slug: 'syllabus' }],
        dept: s.dept || s.department?.name || s.conducting_authority || '',
        description: s.description || s.exam_pattern || s.detailed_syllabus || '',
      }));

      const syllabusSlugs = new Set(
        formattedSyllabi
          .map((s) => (s.slug ? String(s.slug).toLowerCase().trim() : ''))
          .filter(Boolean)
      );
      const uniqueBlogs = formattedBlogs.filter(
        (b) => !b.slug || !syllabusSlugs.has(String(b.slug).toLowerCase().trim())
      );

      const combined = [...formattedSyllabi, ...uniqueBlogs].sort((a, b) => {
        const diff = getDocTimestamp(b) - getDocTimestamp(a);
        if (diff !== 0) return diff;
        return String(b._id || '').localeCompare(String(a._id || ''));
      });

      const paginated = combined.slice(skip, skip + limit);

      return res.status(200).json({
        success: true,
        count: paginated.length,
        total: combined.length,
        page,
        pages: Math.ceil(combined.length / limit) || 1,
        statusCounts,
        data: paginated,
      });
    }

    const [blogs, total, statusCounts] = await Promise.all([
      fetchBlogsWithRelations(query, { skip, limit }),
      Blog.countDocuments(query),
      getBlogStatusCounts(baseCountQuery),
    ]);

    const formattedBlogs = await formatBlogStates(blogs);

    res.status(200).json({
      success: true,
      count: formattedBlogs.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      statusCounts,
      data: formattedBlogs,
    });
  } catch (error) {
    next(error);
  }
};

export const getBlogBySlug = async (req, res, next) => {
  try {
    const isId = req.params.slug.match(/^[0-9a-fA-F]{24}$/);
    let blog = await Blog.findOne(isId ? { _id: req.params.slug } : { slug: req.params.slug })
      .populate('author', 'name nicename email image bio website twitter facebook instagram linkedin youtube phone role')
      .populate('categories', 'name slug description')
      .populate('tags', 'name slug')
      .populate('state', 'name slug sql_id')
      .populate('featured_media', 'path file alt caption')
      .lean();

    if (!blog || !canViewDoc(req, blog)) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }

    blog = await formatBlogState(blog);

    res.status(200).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

export const createBlog = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    let { slug } = req.body;

    const validationErrors = {};
    if (!title || !title.trim()) {
      validationErrors.title = 'Blog post title is required.';
    } else if (title.trim().length < 3) {
      validationErrors.title = 'Blog title must be at least 3 characters long.';
    }

    const strippedContent = (content || '').replace(/<[^>]*>/g, '').trim();
    if (!content || !content.trim() || strippedContent === '') {
      validationErrors.content = 'Article content is required. Please write your article content.';
    }

    const mTitle = req.body.metadata?.m_title || req.body.metaTitle || req.body.m_title;
    if (!mTitle || !String(mTitle).trim()) {
      validationErrors.metaTitle = 'SEO Meta Title is required.';
    }

    const mDesc = req.body.metadata?.m_desc || req.body.metaDescription || req.body.m_desc;
    if (!mDesc || !String(mDesc).trim()) {
      validationErrors.metaDescription = 'SEO Meta Description is required.';
    }

    if (req.body.categories && Array.isArray(req.body.categories) && req.body.categories.length === 0) {
      validationErrors.categories = 'Please select at least one category for this post.';
    }

    const slugValidation = await validateUniqueSlug(Blog, {
      slug,
      fallbackText: title,
      modelLabel: 'article',
      isRequired: true,
    });

    if (!slugValidation.isValid) {
      validationErrors.slug = slugValidation.error;
    } else {
      req.body.slug = slugValidation.slug;
    }

    if (Object.keys(validationErrors).length > 0) {
      throw new ApiError(400, Object.values(validationErrors)[0], validationErrors);
    }

    if (req.body.content && typeof req.body.content === 'string') {
      req.body.content = cleanHtmlContent(req.body.content);
    }

    if (req.body.faqs !== undefined) {
      let parsedFaqs = req.body.faqs;
      if (typeof parsedFaqs === 'string') {
        try {
          parsedFaqs = JSON.parse(parsedFaqs);
        } catch (e) {
          parsedFaqs = [];
        }
      }
      if (Array.isArray(parsedFaqs)) {
        req.body.faqs = parsedFaqs
          .filter((f) => f && typeof f === 'object' && (f.question || f.answer))
          .map((f) => ({
            question: String(f.question || '').trim(),
            answer: String(f.answer || '').trim(),
          }));
      } else {
        req.body.faqs = [];
      }
    }

    // Resolve ObjectId references
    if (req.body.categories !== undefined) {
      req.body.categories = await resolveCategoryIds(req.body.categories);
    }
    if (req.body.tags !== undefined) {
      req.body.tags = await resolveTagIds(req.body.tags);
    }
    if (req.body.state !== undefined) {
      req.body.state = await resolveStateId(req.body.state);
      if (req.body.state) {
        const stateDoc = await State.findById(req.body.state).select('sql_id').lean();
        if (stateDoc && stateDoc.sql_id) {
          req.body.state_id = stateDoc.sql_id;
        }
      } else {
        req.body.state_id = 0;
      }
    }
    if (req.body.featured_media !== undefined) {
      req.body.featured_media = sanitizeObjectId(req.body.featured_media);
    }
    // Enforce Author status restrictions: Authors cannot publish directly, forced to 'pending' or 'draft'
    const actingRole =
      req.user?.role ||
      req.headers?.['x-user-role'] ||
      req.body?.role ||
      req.body?.authorRole;
    const isAuthor = actingRole === 'author' || actingRole === 'writer';

    if (isAuthor) {
      if (req.body.status === 'publish' || req.body.status === 'published' || req.body.status === 'active') {
        req.body.status = 'pending';
      } else if (!req.body.status) {
        req.body.status = 'draft';
      }
      if (req.user?._id) {
        req.body.author = req.user._id;
        req.body.user_id = req.user.sql_id || undefined;
      }
    } else {
      if (req.body.author) {
        req.body.author = sanitizeObjectId(req.body.author);
      } else if (req.user?._id) {
        req.body.author = req.user._id;
        req.body.user_id = req.user.sql_id || undefined;
      }
    }

    const now = new Date();
    const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);
    if (!req.body.created_at) req.body.created_at = dateStr;
    req.body.updated_at = dateStr;

    const blog = await Blog.create(req.body);
    const populatedBlog = await formatBlogState(await Blog.findById(blog._id).populate('state', 'name slug sql_id').lean());
    res.status(201).json({ success: true, message: 'Blog created successfully', data: populatedBlog || blog });
  } catch (error) {
    next(error);
  }
};

export const updateBlog = async (req, res, next) => {
  try {
    const isId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const existingBlog = await Blog.findOne(isId ? { _id: req.params.id } : { slug: req.params.id });
    if (!existingBlog) {
      throw new ApiError(404, 'Blog post not found or has been deleted.');
    }

    // Preserve the original author and user_id - NEVER allow author change on update/edit
    delete req.body.author;
    delete req.body.user_id;

    let { slug, title, content } = req.body;

    // Enforce Author status restrictions only if the acting user is an author/writer
    const actingRole =
      req.user?.role ||
      req.headers?.['x-user-role'] ||
      req.body?.role ||
      req.body?.authorRole;
    const isAuthor = actingRole === 'author' || actingRole === 'writer';

    if (isAuthor) {
      if (req.body.status === 'publish' || req.body.status === 'published' || req.body.status === 'active') {
        req.body.status = 'pending';
      }
    }

    const validationErrors = {};
    if (title !== undefined) {
      if (!title || !title.trim()) {
        validationErrors.title = 'Blog post title cannot be empty.';
      } else if (title.trim().length < 3) {
        validationErrors.title = 'Blog title must be at least 3 characters long.';
      }
    }

    if (content !== undefined) {
      const strippedContent = (content || '').replace(/<[^>]*>/g, '').trim();
      if (!content || !content.trim() || strippedContent === '') {
        validationErrors.content = 'Article content cannot be empty.';
      }
    }

    if (req.body.metadata?.m_title !== undefined || req.body.metaTitle !== undefined) {
      const mTitle = req.body.metadata?.m_title || req.body.metaTitle;
      if (!mTitle || !String(mTitle).trim()) {
        validationErrors.metaTitle = 'SEO Meta Title is required.';
      }
    }

    if (req.body.metadata?.m_desc !== undefined || req.body.metaDescription !== undefined) {
      const mDesc = req.body.metadata?.m_desc || req.body.metaDescription;
      if (!mDesc || !String(mDesc).trim()) {
        validationErrors.metaDescription = 'SEO Meta Description is required.';
      }
    }

    if (req.body.categories !== undefined && Array.isArray(req.body.categories) && req.body.categories.length === 0) {
      validationErrors.categories = 'Please select at least one category for this post.';
    }

    if (slug !== undefined && String(slug).trim()) {
      const slugValidation = await validateUniqueSlug(Blog, {
        slug,
        currentId: existingBlog._id,
        modelLabel: 'article',
        isRequired: true,
      });

      if (!slugValidation.isValid) {
        validationErrors.slug = slugValidation.error;
      } else {
        req.body.slug = slugValidation.slug;
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      throw new ApiError(400, Object.values(validationErrors)[0], validationErrors);
    }

    if (req.body.content && typeof req.body.content === 'string') {
      req.body.content = cleanHtmlContent(req.body.content);
    }

    if (req.body.faqs !== undefined) {
      let parsedFaqs = req.body.faqs;
      if (typeof parsedFaqs === 'string') {
        try {
          parsedFaqs = JSON.parse(parsedFaqs);
        } catch (e) {
          parsedFaqs = [];
        }
      }
      if (Array.isArray(parsedFaqs)) {
        req.body.faqs = parsedFaqs
          .filter((f) => f && typeof f === 'object' && (f.question || f.answer))
          .map((f) => ({
            question: String(f.question || '').trim(),
            answer: String(f.answer || '').trim(),
          }));
      } else {
        req.body.faqs = [];
      }
    }

    // Resolve ObjectId references
    if (req.body.categories !== undefined) {
      req.body.categories = await resolveCategoryIds(req.body.categories);
    }
    if (req.body.tags !== undefined) {
      req.body.tags = await resolveTagIds(req.body.tags);
    }
    if (req.body.state !== undefined) {
      req.body.state = await resolveStateId(req.body.state);
      if (req.body.state) {
        const stateDoc = await State.findById(req.body.state).select('sql_id').lean();
        if (stateDoc && stateDoc.sql_id) {
          req.body.state_id = stateDoc.sql_id;
        }
      } else {
        req.body.state_id = 0;
      }
    }
    if (req.body.featured_media !== undefined) {
      req.body.featured_media = sanitizeObjectId(req.body.featured_media);
    }

    req.body.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const blog = await Blog.findByIdAndUpdate(
      existingBlog._id,
      req.body,
      { new: true, runValidators: true }
    ).populate('state', 'name slug sql_id').lean();
    if (!blog) {
      throw new ApiError(404, 'Blog post not found or has been deleted.');
    }
    const formattedBlog = await formatBlogState(blog);
    res.status(200).json({ success: true, message: 'Blog updated successfully', data: formattedBlog });
  } catch (error) {
    next(error);
  }
};

export const deleteBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findByIdAndUpdate(req.params.id, { status: 'trash' }, { new: true });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }
    res.status(200).json({ success: true, message: 'Blog moved to trash' });
  } catch (error) {
    next(error);
  }
};

