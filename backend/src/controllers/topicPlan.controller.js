import crypto from 'crypto';
import Razorpay from 'razorpay';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import TopicPlan from '../models/topicPlan.model.js';
import Payment from '../models/payment.model.js';
import User from '../models/user.model.js';
import { slugify } from '../utils/slug.js';

const calcValidityDays = (durationType, durationValue) => {
  const val = Math.max(0, Number(durationValue) || 0);
  if (durationType === 'lifetime' || val === 0) return 36500;
  if (durationType === 'days') return val;
  if (durationType === 'months') return val * 30;
  if (durationType === 'years') return val * 365;
  return 36500;
};

const formatValidityLabel = (durationType, durationValue) => {
  const val = Math.max(0, Number(durationValue) || 0);
  if (durationType === 'lifetime' || val === 0) return 'Lifetime Access';
  const unitMap = {
    days: val === 1 ? 'Day' : 'Days',
    months: val === 1 ? 'Month' : 'Months',
    years: val === 1 ? 'Year' : 'Years',
  };
  return `${val} ${unitMap[durationType] || 'Days'}`;
};

export async function ensureDefaultTopicPlan() {
  const count = await TopicPlan.countDocuments();
  if (count > 0) {
    const existingDefault = await TopicPlan.findOne({ isActive: true })
      .sort({ isDefault: -1, displayOrder: 1, createdAt: 1 })
      .lean();
    return existingDefault;
  }

  const created = await TopicPlan.create({
    name: 'Lifetime Topic Notes Pass',
    slug: 'lifetime-99',
    price: 99,
    originalPrice: 299,
    durationType: 'lifetime',
    durationValue: 0,
    validityLabel: 'Lifetime Access',
    badge: 'LIFETIME PASS',
    description:
      'One-time ₹99 payment for lifetime access to all locked study topics, notes, and practice materials.',
    features: [
      'Unlock all locked study topics & detailed notes',
      'Lifetime validity with zero recurring fees',
      'Instant activation after Razorpay payment',
    ],
    isDefault: true,
    isActive: true,
    displayOrder: 1,
  });
  return created.toObject();
}

export const getPublicTopicPlans = asyncHandler(async (req, res) => {
  await ensureDefaultTopicPlan();
  const plans = await TopicPlan.find({ isActive: true })
    .sort({ isDefault: -1, displayOrder: 1, price: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, plans, 'Topic plans fetched successfully'));
});

export const getAdminTopicPlans = asyncHandler(async (req, res) => {
  await ensureDefaultTopicPlan();
  const plans = await TopicPlan.find({})
    .sort({ isDefault: -1, displayOrder: 1, createdAt: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, plans, 'Admin topic plans fetched successfully'));
});

export const createTopicPlan = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name) throw new ApiError(400, 'Plan name is required');

  const rawSlug = slugify(body.slug || name);
  const exists = await TopicPlan.findOne({ slug: rawSlug }).lean();
  const finalSlug = exists ? `${rawSlug}-${Date.now().toString().slice(-4)}` : rawSlug;

  const durationType = ['lifetime', 'days', 'months', 'years'].includes(body.durationType)
    ? body.durationType
    : 'lifetime';
  const durationValue = durationType === 'lifetime' ? 0 : Math.max(1, Number(body.durationValue) || 1);
  const isDefault = Boolean(body.isDefault);

  if (isDefault) {
    await TopicPlan.updateMany({}, { $set: { isDefault: false } });
  }

  const created = await TopicPlan.create({
    name,
    slug: finalSlug,
    price: Math.max(0, Number(body.price) || 0),
    originalPrice: Math.max(0, Number(body.originalPrice) || 0),
    durationType,
    durationValue,
    validityLabel: String(body.validityLabel || formatValidityLabel(durationType, durationValue)).trim(),
    badge: String(body.badge || (durationType === 'lifetime' ? 'LIFETIME PASS' : 'PRO ACCESS')).trim(),
    description: String(body.description || '').trim(),
    features: Array.isArray(body.features)
      ? body.features.map((f) => String(f || '').trim()).filter(Boolean)
      : [],
    isDefault,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    displayOrder: Number(body.displayOrder) || 0,
  });

  res.status(201).json(new ApiResponse(201, created, 'Topic plan created successfully'));
});

export const updateTopicPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const doc = await TopicPlan.findById(id);
  if (!doc) throw new ApiError(404, 'Topic plan not found');

  if (body.name !== undefined) doc.name = String(body.name).trim();
  if (body.price !== undefined) doc.price = Math.max(0, Number(body.price) || 0);
  if (body.originalPrice !== undefined) doc.originalPrice = Math.max(0, Number(body.originalPrice) || 0);
  if (body.durationType !== undefined && ['lifetime', 'days', 'months', 'years'].includes(body.durationType)) {
    doc.durationType = body.durationType;
  }
  if (body.durationValue !== undefined) {
    doc.durationValue = doc.durationType === 'lifetime' ? 0 : Math.max(1, Number(body.durationValue) || 1);
  }
  if (body.validityLabel !== undefined) {
    doc.validityLabel = String(body.validityLabel || formatValidityLabel(doc.durationType, doc.durationValue)).trim();
  } else {
    doc.validityLabel = formatValidityLabel(doc.durationType, doc.durationValue);
  }
  if (body.badge !== undefined) doc.badge = String(body.badge).trim();
  if (body.description !== undefined) doc.description = String(body.description).trim();
  if (Array.isArray(body.features)) {
    doc.features = body.features.map((f) => String(f || '').trim()).filter(Boolean);
  }
  if (body.displayOrder !== undefined) doc.displayOrder = Number(body.displayOrder) || 0;
  if (body.isActive !== undefined) doc.isActive = Boolean(body.isActive);
  if (body.isDefault !== undefined) {
    if (body.isDefault) {
      await TopicPlan.updateMany({ _id: { $ne: id } }, { $set: { isDefault: false } });
    }
    doc.isDefault = Boolean(body.isDefault);
  }

  await doc.save();
  res.status(200).json(new ApiResponse(200, doc, 'Topic plan updated successfully'));
});

export const deleteTopicPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await TopicPlan.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Topic plan not found');
  res.status(200).json(new ApiResponse(200, { deletedId: id }, 'Topic plan deleted'));
});

export const checkTopicAccess = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(200).json(new ApiResponse(200, { hasAccess: false, subscription: null }));
  }

  const user = await User.findById(req.user._id).select('role topicSubscription email').lean();
  if (!user) {
    return res.status(200).json(new ApiResponse(200, { hasAccess: false, subscription: null }));
  }

  const sub = user.topicSubscription;
  if (sub?.isActive) {
    if (sub.isLifetime || !sub.expiryDate || new Date(sub.expiryDate) > new Date()) {
      return res.status(200).json(new ApiResponse(200, { hasAccess: true, subscription: sub }));
    }
  }

  // Fallback check in Payment collection
  const paidRecord = await Payment.findOne({
    $or: [{ user: user._id }, ...(user.email ? [{ user_email: user.email }] : [])],
    status: { $in: ['paid', 'free_activated'] },
    'plan.slug': /^topic-plan:/,
  })
    .sort({ createdAt: -1 })
    .lean();

  if (paidRecord) {
    return res.status(200).json(
      new ApiResponse(200, {
        hasAccess: true,
        subscription: {
          planName: paidRecord.plan?.name || 'Lifetime Topic Access',
          isLifetime: (paidRecord.plan?.validity_days || 0) >= 36500,
          startDate: paidRecord.createdAt,
        },
      })
    );
  }

  res.status(200).json(new ApiResponse(200, { hasAccess: false, subscription: null }));
});

export const createTopicPlanOrder = asyncHandler(async (req, res) => {
  const { planId } = req.body || {};
  await ensureDefaultTopicPlan();

  const planDoc = planId
    ? await TopicPlan.findById(planId).lean()
    : await TopicPlan.findOne({ isActive: true }).sort({ isDefault: -1, displayOrder: 1 }).lean();

  if (!planDoc || !planDoc.isActive) {
    throw new ApiError(404, 'Selected topic plan is unavailable');
  }

  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(401, 'Please login to continue');

  const price = Math.max(0, Number(planDoc.price) || 0);
  const validityDays = calcValidityDays(planDoc.durationType, planDoc.durationValue);
  const isLifetime = planDoc.durationType === 'lifetime' || validityDays >= 36500;

  if (price === 0) {
    const expiryDate = isLifetime ? null : new Date(Date.now() + validityDays * 86400000);
    user.topicSubscription = {
      planId: planDoc._id,
      planName: planDoc.name,
      isLifetime,
      startDate: new Date(),
      expiryDate,
      isActive: true,
    };
    await user.save();

    await Payment.create({
      user: user._id,
      user_name: user.name || 'Student',
      user_email: user.email || '',
      user_phone: user.phone || '',
      plan: {
        id: String(planDoc._id),
        name: planDoc.name,
        slug: `topic-plan:${planDoc.slug}`,
        price: 0,
        original_price: Number(planDoc.originalPrice) || 0,
        validity: planDoc.validityLabel || 'Lifetime Access',
        validity_days: validityDays,
        badge: planDoc.badge || 'FREE',
      },
      amount: 0,
      currency: 'INR',
      status: 'free_activated',
      payment_method: 'free',
    });

    return res.status(200).json(
      new ApiResponse(200, { free: true, hasAccess: true, plan: planDoc }, 'Topic access activated')
    );
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    throw new ApiError(500, 'Razorpay credentials are not configured on server.');
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  const order = await razorpay.orders.create({
    amount: Math.round(price * 100),
    currency: 'INR',
    receipt: `topic_${Date.now()}`,
    notes: {
      purpose: 'topic_unlock',
      planId: String(planDoc._id),
      planName: planDoc.name,
      userId: String(user._id),
    },
  });

  await Payment.create({
    user: user._id,
    user_name: user.name || 'Student',
    user_email: user.email || '',
    user_phone: user.phone || '',
    plan: {
      id: String(planDoc._id),
      name: planDoc.name,
      slug: `topic-plan:${planDoc.slug}`,
      price,
      original_price: Number(planDoc.originalPrice) || 0,
      validity: planDoc.validityLabel || 'Lifetime Access',
      validity_days: validityDays,
      badge: planDoc.badge || 'LIFETIME PASS',
    },
    amount: price,
    currency: 'INR',
    razorpay_order_id: order.id,
    status: 'created',
    payment_method: 'razorpay',
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        free: false,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        plan: planDoc,
        user: {
          name: user.name || 'Student',
          email: user.email || '',
          phone: user.phone || '',
        },
      },
      'Topic plan payment order created'
    )
  );
});

export const verifyTopicPlanPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Missing payment verification details');
  }

  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (keySecret) {
    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      await Payment.findOneAndUpdate(
        { razorpay_order_id },
        { razorpay_payment_id, razorpay_signature, status: 'failed', error_message: 'Signature mismatch' }
      );
      throw new ApiError(400, 'Payment signature verification failed');
    }
  }

  const paymentRecord = await Payment.findOneAndUpdate(
    { razorpay_order_id },
    { razorpay_payment_id, razorpay_signature, status: 'paid' },
    { new: true }
  );

  const planDoc = planId
    ? await TopicPlan.findById(planId).lean()
    : paymentRecord?.plan?.id
      ? await TopicPlan.findById(paymentRecord.plan.id).lean()
      : null;

  const validityDays = planDoc
    ? calcValidityDays(planDoc.durationType, planDoc.durationValue)
    : Number(paymentRecord?.plan?.validity_days) || 36500;
  const isLifetime = (planDoc?.durationType === 'lifetime') || validityDays >= 36500;
  const expiryDate = isLifetime ? null : new Date(Date.now() + validityDays * 86400000);

  const user = await User.findById(req.user._id);
  if (user) {
    user.topicSubscription = {
      planId: planDoc?._id || null,
      planName: planDoc?.name || paymentRecord?.plan?.name || 'Lifetime Topic Access',
      isLifetime,
      startDate: new Date(),
      expiryDate,
      isActive: true,
    };
    await user.save();
  }

  res.status(200).json(
    new ApiResponse(200, { hasAccess: true, subscription: user?.topicSubscription || null }, 'Payment verified and topics unlocked!')
  );
});
