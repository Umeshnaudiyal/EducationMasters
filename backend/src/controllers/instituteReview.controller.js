import mongoose from 'mongoose';
import { Institute, InstituteReview, User } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';

const isValidObjectId = (id) => id && /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * Resolve an institute document or ObjectId from an ID or Slug
 */
async function resolveInstitute(identifier) {
  if (!identifier) return null;
  const str = String(identifier).trim();
  if (isValidObjectId(str)) {
    return await Institute.findById(str).select('_id name slug');
  }
  return await Institute.findOne({ slug: str }).select('_id name slug');
}

/**
 * Recalculate average rating and total reviews for an institute and persist to Institute document
 */
async function syncInstituteReviewStats(instituteId) {
  try {
    if (!instituteId) return;
    const targetId = new mongoose.Types.ObjectId(instituteId);
    const statsAgg = await InstituteReview.aggregate([
      { $match: { institute: targetId, status: 'published' } },
      {
        $group: {
          _id: '$institute',
          avgRating: { $avg: '$rating' },
          total: { $sum: 1 },
        },
      },
    ]);

    if (statsAgg.length > 0) {
      const avg = Number(statsAgg[0].avgRating.toFixed(1));
      const total = statsAgg[0].total;
      await Institute.findByIdAndUpdate(targetId, { rating: avg, reviews_count: total });
    } else {
      await Institute.findByIdAndUpdate(targetId, { rating: 0, reviews_count: 0 });
    }
  } catch (err) {
    console.error('Error syncing review stats:', err);
  }
}

/**
 * @desc    Create a new institute review
 * @route   POST /apis/v1/institutes/:instituteId/reviews or POST /apis/v1/institute-reviews
 * @access  Public (Authenticated or Guest)
 */
export const createReview = asyncHandler(async (req, res) => {
  // A user cannot review without login
  if (!req.user || !req.user._id) {
    return res.status(401).json({
      success: false,
      message: 'You must be logged in to submit a review.',
      requiresLogin: true,
    });
  }

  const instituteId = req.params.instituteId || req.body.instituteId || req.body.institute;
  if (!instituteId) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const instituteDoc = await resolveInstitute(instituteId);
  if (!instituteDoc) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  const { rating, comment, name } = req.body;

  if (!rating || Number(rating) < 1 || Number(rating) > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be a number between 1 and 5' });
  }

  if (!comment || !String(comment).trim()) {
    return res.status(400).json({ success: false, message: 'Review comment cannot be empty' });
  }

  const userId = req.user._id;
  // User cannot change email: strictly bound to authenticated account email
  const userEmail = (req.user.email || '').trim().toLowerCase();
  const reviewerName = (name && String(name).trim()) || (req.user.name || 'Verified Student').trim();

  const review = await InstituteReview.create({
    institute: instituteDoc._id,
    user: userId,
    name: reviewerName,
    email: userEmail,
    rating: Math.min(5, Math.max(1, Math.round(Number(rating)))),
    comment: String(comment).trim(),
    status: 'published',
    is_verified: true,
  });

  const populated = await InstituteReview.findById(review._id)
    .populate('user', 'name email avatar role')
    .lean();

  // Sync institute rating & review count in background
  syncInstituteReviewStats(instituteDoc._id).catch(() => {});

  res.status(201).json({
    success: true,
    data: populated,
    message: 'Thank you! Your review has been submitted successfully.',
  });
});

/**
 * @desc    Get paginated reviews for a specific institute (default 3 at a time)
 * @route   GET /apis/v1/institutes/:instituteId/reviews
 * @access  Public
 */
export const getInstituteReviews = asyncHandler(async (req, res) => {
  const instituteId = req.params.instituteId || req.query.instituteId || req.query.institute;
  if (!instituteId) {
    return res.status(400).json({ success: false, message: 'Institute identifier is required' });
  }

  const instituteDoc = await resolveInstitute(instituteId);
  if (!instituteDoc) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, parseInt(req.query.limit, 10) || 3); // Default 3 per batch
  const skip = (page - 1) * limit;

  // Check if staff
  const userRole = (req.user?.role || '').toLowerCase();
  const isStaff = ['superadmin', 'admin', 'editor', 'moderator'].includes(userRole);
  const statusFilter = isStaff && req.query.status ? req.query.status : 'published';

  const filter = {
    institute: instituteDoc._id,
    status: statusFilter,
  };

  const [reviews, statsAgg] = await Promise.all([
    InstituteReview.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email avatar role')
      .lean(),
    InstituteReview.aggregate([
      { $match: { institute: instituteDoc._id, status: 'published' } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          total: { $sum: 1 },
          star5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          star4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          star3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          star2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          star1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const stats = statsAgg[0] || {
    avgRating: 0,
    total: 0,
    star5: 0,
    star4: 0,
    star3: 0,
    star2: 0,
    star1: 0,
  };

  const total = stats.total;
  const pages = Math.ceil(total / limit) || 1;
  const hasMore = page < pages;
  const averageRating = total > 0 ? Number(stats.avgRating.toFixed(1)) : null;

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    page,
    pages,
    limit,
    hasMore,
    averageRating,
    ratingCounts: {
      5: stats.star5,
      4: stats.star4,
      3: stats.star3,
      2: stats.star2,
      1: stats.star1,
    },
    data: reviews,
  });
});

/**
 * @desc    Get all reviews across all institutes (Admin / Management)
 * @route   GET /apis/v1/institute-reviews
 * @access  Staff / Admin
 */
export const getAllReviews = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  if (req.query.institute && isValidObjectId(req.query.institute)) {
    filter.institute = req.query.institute;
  }

  if (req.query.search) {
    const s = String(req.query.search).trim();
    filter.$or = [
      { name: { $regex: s, $options: 'i' } },
      { email: { $regex: s, $options: 'i' } },
      { comment: { $regex: s, $options: 'i' } },
    ];
  }

  const [reviews, total] = await Promise.all([
    InstituteReview.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('institute', 'name slug logo')
      .populate('user', 'name email avatar role')
      .lean(),
    InstituteReview.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    data: reviews,
  });
});

/**
 * @desc    Get single review by ID
 * @route   GET /apis/v1/institute-reviews/:id
 * @access  Public / Staff
 */
export const getReviewById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid review ID' });
  }

  const review = await InstituteReview.findById(id)
    .populate('institute', 'name slug logo')
    .populate('user', 'name email avatar role')
    .lean();

  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  res.status(200).json({ success: true, data: review });
});

/**
 * @desc    Update a review (rating, comment, status)
 * @route   PUT/PATCH /apis/v1/institute-reviews/:id
 * @access  Author or Staff
 */
export const updateReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid review ID' });
  }

  const review = await InstituteReview.findById(id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  const userRole = (req.user?.role || '').toLowerCase();
  const isStaff = ['superadmin', 'admin', 'editor', 'moderator'].includes(userRole);
  const isAuthor = req.user && review.user && review.user.toString() === req.user._id.toString();

  if (!isStaff && !isAuthor) {
    return res.status(403).json({ success: false, message: 'You are not authorized to edit this review' });
  }

  if (req.body.rating !== undefined) {
    const r = Number(req.body.rating);
    if (r >= 1 && r <= 5) {
      review.rating = Math.round(r);
    }
  }

  if (req.body.comment !== undefined && String(req.body.comment).trim()) {
    review.comment = String(req.body.comment).trim();
  }

  if (req.body.name !== undefined && String(req.body.name).trim() && !review.is_verified) {
    review.name = String(req.body.name).trim();
  }

  // Only staff can change status
  if (isStaff && req.body.status !== undefined) {
    const validStatuses = ['published', 'pending', 'rejected', 'trash'];
    if (validStatuses.includes(req.body.status)) {
      review.status = req.body.status;
    }
  }

  await review.save();
  syncInstituteReviewStats(review.institute).catch(() => {});

  const populated = await InstituteReview.findById(review._id)
    .populate('user', 'name email avatar role')
    .populate('institute', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    data: populated,
    message: 'Review updated successfully',
  });
});

/**
 * @desc    Delete a review
 * @route   DELETE /apis/v1/institute-reviews/:id
 * @access  Author or Staff
 */
export const deleteReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid review ID' });
  }

  const review = await InstituteReview.findById(id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  const userRole = (req.user?.role || '').toLowerCase();
  const isStaff = ['superadmin', 'admin', 'editor', 'moderator'].includes(userRole);
  const isAuthor = req.user && review.user && review.user.toString() === req.user._id.toString();

  if (!isStaff && !isAuthor) {
    return res.status(403).json({ success: false, message: 'You are not authorized to delete this review' });
  }

  const instituteId = review.institute;
  await InstituteReview.deleteOne({ _id: id });
  syncInstituteReviewStats(instituteId).catch(() => {});

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully',
  });
});

