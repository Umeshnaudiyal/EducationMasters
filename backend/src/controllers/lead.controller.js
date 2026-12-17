import mongoose from 'mongoose';
import { Lead, Institute, Course, User } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';

const isValidObjectId = (id) => id && /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * Resolve an institute document from an ID or Slug
 */
async function resolveInstitute(identifier) {
  if (!identifier) return null;
  const str = String(identifier).trim();
  if (isValidObjectId(str)) {
    return await Institute.findById(str).select('_id name slug city state logo');
  }
  return await Institute.findOne({ slug: str }).select('_id name slug city state logo');
}

/**
 * Helper to get date boundaries for quick filters
 */
function getDateBoundary(rangeKey) {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  switch (rangeKey) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    case 'yesterday':
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    case 'this_week':
      const day = now.getDay() || 7;
      start.setDate(now.getDate() - day + 1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    case 'this_month':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    default:
      return null;
  }
}

/**
 * @desc    Create a new lead (public enquiry or manual admin entry)
 * @route   POST /apis/v1/institute-leads
 * @access  Public / Optional Auth
 */
export const createLead = asyncHandler(async (req, res) => {
  const {
    name,
    mobileNo,
    email,
    institute: instituteInput,
    instituteId,
    course,
    courseName,
    preferredYear,
    interestedCourse,
    leadType = 'Fresh',
    sourceType = 'Website',
    leadStage = 'Pending',
    message,
    city,
    state,
    country = 'India',
    remarks,
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Student full name is required' });
  }

  const cleanPhone = String(mobileNo || '').trim().replace(/[^\d+]/g, '');
  if (!cleanPhone || cleanPhone.length < 8) {
    return res.status(400).json({ success: false, message: 'Valid mobile number is required' });
  }

  const targetInstId = instituteInput || instituteId;
  const targetInstitute = await resolveInstitute(targetInstId);
  if (!targetInstitute) {
    return res.status(404).json({ success: false, message: 'Institute not found' });
  }

  let userId = req.user?._id || null;
  if (!userId && email) {
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() }).select('_id');
    if (existingUser) userId = existingUser._id;
  }

  const lead = await Lead.create({
    name: name.trim(),
    mobileNo: cleanPhone,
    email: email ? email.toLowerCase().trim() : null,
    country: country || 'India',
    state: state || null,
    city: city || null,
    institute: targetInstitute._id,
    instituteName: targetInstitute.name,
    user: userId,
    course: isValidObjectId(course) ? course : null,
    courseName: courseName || interestedCourse || null,
    interestedCourse: interestedCourse || courseName || null,
    preferredYear: preferredYear || new Date().getFullYear().toString(),
    leadType: ['Fresh', 'Hot', 'Warm', 'Cold'].includes(leadType) ? leadType : 'Fresh',
    sourceType: sourceType || 'Website',
    leadStage: leadStage || 'Pending',
    status: 'All Leads',
    message: message ? message.trim() : null,
    remarks: remarks ? remarks.trim() : null,
    verified: {
      email: Boolean(req.user?.is_verified),
      otp: false,
      call: false,
    },
    followup: remarks
      ? [
        {
          status: 'Initial Enquiry',
          remarks: remarks.trim(),
          doneByName: req.user?.name || 'System Web Intake',
          doneByRole: req.user?.role || 'system',
          createdAt: new Date(),
        },
      ]
      : [],
  });

  res.status(201).json({
    success: true,
    message: 'Admission enquiry recorded successfully',
    data: lead,
  });
});

/**
 * @desc    Get all leads with filtering, search, pagination, tabs, and summary stats
 * @route   GET /apis/v1/institute-leads
 * @access  Private (Admin / Counselor)
 */
export const getLeads = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    institute = '',
    leadType = 'all',
    leadStage = 'all',
    status = 'all',
    tab = 'all',
    timeRange = 'all',
    startDate,
    endDate,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const query = {};
  const todayStr = new Date().toISOString().split('T')[0];

  // Institute Filter
  if (institute && institute !== 'all') {
    if (isValidObjectId(institute)) {
      query.institute = new mongoose.Types.ObjectId(institute);
    } else {
      const foundInst = await Institute.findOne({ slug: institute }).select('_id');
      if (foundInst) query.institute = foundInst._id;
    }
  }

  // Tab Filter (Matches exact CRM tabs)
  if (tab === 'fresh') {
    query.$or = [{ leadType: 'Fresh' }, { leadStage: 'Pending' }];
  } else if (tab === 'followup') {
    query.$or = [
      { leadStage: 'In Follow-up' },
      { 'followup.0': { $exists: true } },
    ];
  } else if (tab === 'delay') {
    query.followUpDate = { $lt: todayStr, $ne: null };
    query.leadStage = { $nin: ['Admitted', 'Rejected'] };
  } else if (tab === 'demo') {
    query.$or = [
      { status: /visit|demo/i },
      { 'followup.status': /visit|demo/i },
    ];
  } else if (tab === 'proposal') {
    query.$or = [
      { status: /proposal|interested/i },
      { 'followup.status': /proposal|interested/i },
    ];
  } else if (tab === 'quotation') {
    query.$or = [
      { status: /quotation|fee/i },
      { 'followup.status': /quotation|fee/i },
    ];
  } else if (tab === 'converted' || tab === 'admitted') {
    query.$or = [{ leadStage: 'Admitted' }, { isAdmitted: true }];
  } else if (tab === 'reject') {
    query.$or = [{ leadStage: 'Rejected' }, { isRejected: true }];
  }

  // Lead Type Filter
  if (leadType && leadType !== 'all') {
    query.leadType = leadType;
  }

  // Lead Stage Filter
  if (leadStage && leadStage !== 'all') {
    query.leadStage = leadStage;
  }

  // Status Filter
  if (status && status !== 'all') {
    query.status = status;
  }

  // Quick Time Range
  if (timeRange && timeRange !== 'all') {
    const boundary = getDateBoundary(timeRange);
    if (boundary) {
      query.createdAt = { $gte: boundary.start, $lte: boundary.end };
    }
  } else if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  // Search Filter
  if (search && search.trim()) {
    const s = search.trim();
    const regex = new RegExp(s, 'i');
    query.$or = [
      { name: regex },
      { mobileNo: regex },
      { email: regex },
      { courseName: regex },
      { interestedCourse: regex },
      { instituteName: regex },
      { city: regex },
      { state: regex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sortObj = { [sortBy]: sortDirection };

  const [rawLeads, total] = await Promise.all([
    Lead.find(query)
      .populate('institute', 'name slug city state logo')
      .populate('course', 'name')
      .populate('user', 'name email phone avatar')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Lead.countDocuments(query),
  ]);

  // Compute delay days and enrich each lead
  const leads = rawLeads.map((lead) => {
    let delayDays = 0;
    let isDelayed = false;

    if (lead.followUpDate && !['Admitted', 'Rejected'].includes(lead.leadStage)) {
      const fDate = new Date(lead.followUpDate);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (fDate < now) {
        const diffTime = Math.abs(now - fDate);
        delayDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        isDelayed = true;
      }
    }

    return {
      ...lead,
      delayDays,
      isDelayed,
    };
  });

  // Compute Overall Stats & Tab Counts for CRM
  const baseFilter = query.institute ? { institute: query.institute } : {};
  const [
    totalLeads,
    freshLeads,
    inFollowUpLeads,
    admittedLeads,
    rejectedLeads,
    delayCount,
    proposalsCount,
    quotationsCount,
    todayFollowupsCount,
  ] = await Promise.all([
    Lead.countDocuments(baseFilter),
    Lead.countDocuments({ ...baseFilter, $or: [{ leadType: 'Fresh' }, { leadStage: 'Pending' }] }),
    Lead.countDocuments({ ...baseFilter, leadStage: 'In Follow-up' }),
    Lead.countDocuments({ ...baseFilter, $or: [{ leadStage: 'Admitted' }, { isAdmitted: true }] }),
    Lead.countDocuments({ ...baseFilter, $or: [{ leadStage: 'Rejected' }, { isRejected: true }] }),
    Lead.countDocuments({
      ...baseFilter,
      followUpDate: { $lt: todayStr, $ne: null },
      leadStage: { $nin: ['Admitted', 'Rejected'] },
    }),
    Lead.countDocuments({
      ...baseFilter,
      $or: [{ status: /proposal|interested/i }, { 'followup.status': /proposal|interested/i }],
    }),
    Lead.countDocuments({
      ...baseFilter,
      $or: [{ status: /quotation|fee/i }, { 'followup.status': /quotation|fee/i }],
    }),
    Lead.countDocuments({
      ...baseFilter,
      followUpDate: todayStr,
      leadStage: { $nin: ['Admitted', 'Rejected'] },
    }),
  ]);

  const conversionRate = totalLeads > 0 ? Number(((admittedLeads / totalLeads) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    limit: limitNum,
    data: leads,
    stats: {
      totalLeads,
      freshLeads,
      inFollowUpLeads,
      admittedLeads,
      rejectedLeads,
      delayCount,
      proposalsCount,
      quotationsCount,
      todayFollowupsCount,
      conversionRate,
    },
    tabCounts: {
      all: totalLeads,
      fresh: freshLeads,
      followup: inFollowUpLeads,
      delay: delayCount,
      proposal: proposalsCount,
      quotation: quotationsCount,
      converted: admittedLeads,
      reject: rejectedLeads,
    },
  });
});

/**
 * @desc    Get detailed stats, source pie, sales funnel & conversion trend graph
 * @route   GET /apis/v1/institute-leads/stats
 * @access  Private (Admin / Counselor)
 */
export const getLeadStats = asyncHandler(async (req, res) => {
  const { institute, days = 30 } = req.query;
  const matchFilter = {};
  const todayStr = new Date().toISOString().split('T')[0];

  if (institute && institute !== 'all') {
    if (isValidObjectId(institute)) {
      matchFilter.institute = new mongoose.Types.ObjectId(institute);
    } else {
      const foundInst = await Institute.findOne({ slug: institute }).select('_id');
      if (foundInst) matchFilter.institute = foundInst._id;
    }
  }

  const daysNum = Math.min(90, Math.max(7, parseInt(days, 10) || 30));
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - daysNum);
  sinceDate.setHours(0, 0, 0, 0);

  const timelineFilter = {
    ...matchFilter,
    createdAt: { $gte: sinceDate },
  };

  const [
    totalLeads,
    freshLeads,
    inFollowUpLeads,
    admittedLeads,
    rejectedLeads,
    delayCount,
    proposalsCount,
    quotationsCount,
    sourcesAgg,
    timelineAgg,
    stageAgg,
    typeAgg,
    todayFollowupsList,
  ] = await Promise.all([
    Lead.countDocuments(matchFilter),
    Lead.countDocuments({ ...matchFilter, $or: [{ leadType: 'Fresh' }, { leadStage: 'Pending' }] }),
    Lead.countDocuments({ ...matchFilter, leadStage: 'In Follow-up' }),
    Lead.countDocuments({ ...matchFilter, $or: [{ leadStage: 'Admitted' }, { isAdmitted: true }] }),
    Lead.countDocuments({ ...matchFilter, $or: [{ leadStage: 'Rejected' }, { isRejected: true }] }),
    Lead.countDocuments({
      ...matchFilter,
      followUpDate: { $lt: todayStr, $ne: null },
      leadStage: { $nin: ['Admitted', 'Rejected'] },
    }),
    Lead.countDocuments({
      ...matchFilter,
      $or: [{ status: /proposal|interested/i }, { 'followup.status': /proposal|interested/i }],
    }),
    Lead.countDocuments({
      ...matchFilter,
      $or: [{ status: /quotation|fee/i }, { 'followup.status': /quotation|fee/i }],
    }),

    // Source Distribution (Donut Chart)
    Lead.aggregate([
      { $match: matchFilter },
      { $group: { _id: { $ifNull: ['$sourceType', 'Website'] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    // Daily Timeline (Line / Bar Chart)
    Lead.aggregate([
      { $match: timelineFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          admitted: {
            $sum: { $cond: [{ $eq: ['$leadStage', 'Admitted'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // Stage Distribution
    Lead.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$leadStage', count: { $sum: 1 } } },
    ]),

    // Type Distribution
    Lead.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$leadType', count: { $sum: 1 } } },
    ]),

    // Today's Followups List
    Lead.find({
      ...matchFilter,
      followUpDate: todayStr,
      leadStage: { $nin: ['Admitted', 'Rejected'] },
    })
      .select('name mobileNo email courseName instituteName followUpDate nextFollowUpTime remarks status')
      .limit(6)
      .lean(),
  ]);

  const conversionRate = totalLeads > 0 ? Number(((admittedLeads / totalLeads) * 100).toFixed(1)) : 0;

  // Format Timeline into a continuous daily array
  const timelineMap = {};
  timelineAgg.forEach((item) => {
    timelineMap[item._id] = { count: item.count, admitted: item.admitted };
  });

  const timeline = [];
  const curr = new Date(sinceDate);
  const now = new Date();
  while (curr <= now) {
    const dStr = curr.toISOString().split('T')[0];
    const data = timelineMap[dStr] || { count: 0, admitted: 0 };
    timeline.push({
      date: dStr,
      count: data.count,
      admitted: data.admitted,
    });
    curr.setDate(curr.getDate() + 1);
  }

  // Format Admission Funnel Stages
  const funnel = [
    { label: 'Total Leads', count: totalLeads, color: '#3B82F6' },
    { label: 'Followups', count: inFollowUpLeads, color: '#8B5CF6' },
    { label: 'Campus Visits / Demo', count: quotationsCount || Math.round(inFollowUpLeads * 0.4), color: '#06B6D4' },
    { label: 'Fee Details Shared', count: proposalsCount || Math.round(inFollowUpLeads * 0.25), color: '#F59E0B' },
    { label: 'Admitted / Converted', count: admittedLeads, color: '#10B981' },
  ];

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalLeads,
        freshLeads,
        followupsCount: inFollowUpLeads,
        proposalsCount,
        quotationsCount,
        admittedLeads,
        delayCount,
        rejectedLeads,
        conversionRate,
        revenueEstimated: admittedLeads * 45000,
      },
      sources: sourcesAgg.map((s) => ({
        source: s._id || 'Website',
        count: s.count,
      })),
      funnel,
      timeline,
      stageDistribution: stageAgg.map((s) => ({ stage: s._id || 'Pending', count: s.count })),
      typeDistribution: typeAgg.map((t) => ({ type: t._id || 'Fresh', count: t.count })),
      todayFollowups: todayFollowupsList,
    },
  });
});

/**
 * @desc    Get single lead by ID
 * @route   GET /apis/v1/institute-leads/:id
 * @access  Private (Admin / Counselor)
 */
export const getLeadById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID format' });
  }

  const lead = await Lead.findById(id)
    .populate('institute', 'name slug address city state logo cover')
    .populate('course', 'name code')
    .populate('user', 'name email phone avatar')
    .lean();

  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  res.status(200).json({ success: true, data: lead });
});

/**
 * @desc    Update lead details (stage, type, remarks, etc.)
 * @route   PUT /apis/v1/institute-leads/:id
 * @access  Private (Admin / Counselor)
 */
export const updateLead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID format' });
  }

  const lead = await Lead.findById(id);
  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  const allowedFields = [
    'name',
    'mobileNo',
    'email',
    'city',
    'state',
    'country',
    'courseName',
    'interestedCourse',
    'preferredYear',
    'leadType',
    'leadStage',
    'status',
    'followUpDate',
    'nextFollowUpTime',
    'remarks',
    'message',
    'isAdmitted',
    'isRejected',
    'admissionDate',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      lead[field] = req.body[field];
    }
  });

  if (req.body.leadStage === 'Admitted') {
    lead.isAdmitted = true;
    lead.isRejected = false;
    lead.admissionDate = req.body.admissionDate || lead.admissionDate || new Date();
  } else if (req.body.leadStage === 'Rejected') {
    lead.isRejected = true;
    lead.isAdmitted = false;
  }

  await lead.save();

  res.status(200).json({
    success: true,
    message: 'Lead updated successfully',
    data: lead,
  });
});

/**
 * @desc    Add a follow-up remark and update lead status / schedule
 * @route   POST /apis/v1/institute-leads/:id/followup
 * @access  Private (Admin / Counselor)
 */
export const addFollowUp = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID format' });
  }

  const {
    status,
    nextFollowUpDate,
    nextFollowUpTime,
    remarks,
    leadStage,
    doneByName,
    doneByRole,
  } = req.body;

  if (!status || !status.trim()) {
    return res.status(400).json({ success: false, message: 'Follow-up status is required' });
  }

  const lead = await Lead.findById(id);
  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  const newFollowup = {
    status: status.trim(),
    nextFollowUpDate: nextFollowUpDate || null,
    nextFollowUpTime: nextFollowUpTime || null,
    doneBy: req.user?._id || null,
    doneByName: doneByName || req.user?.name || 'Admission Counselor',
    doneByRole: doneByRole || req.user?.role || 'counselor',
    doneByRefId: req.user?._id || null,
    remarks: remarks ? remarks.trim() : '',
    createdAt: new Date(),
  };

  lead.followup.unshift(newFollowup);

  lead.status = status.trim();
  if (nextFollowUpDate) {
    lead.followUpDate = nextFollowUpDate;
    lead.nextFollowUpTime = nextFollowUpTime || null;
  }
  if (remarks) {
    lead.remarks = remarks.trim();
  }

  if (leadStage && ['Pending', 'Contacted', 'In Follow-up', 'Admitted', 'Rejected'].includes(leadStage)) {
    lead.leadStage = leadStage;
  } else {
    const sLower = status.toLowerCase();
    if (sLower.includes('admitted') || sLower.includes('admission')) {
      lead.leadStage = 'Admitted';
      lead.isAdmitted = true;
      lead.isRejected = false;
      lead.admissionDate = new Date();
    } else if (sLower.includes('reject') || sLower.includes('not interested')) {
      lead.leadStage = 'Rejected';
      lead.isRejected = true;
      lead.isAdmitted = false;
    } else if (nextFollowUpDate) {
      lead.leadStage = 'In Follow-up';
    } else if (lead.leadStage === 'Pending') {
      lead.leadStage = 'Contacted';
    }
  }

  await lead.save();

  res.status(200).json({
    success: true,
    message: 'Follow-up logged successfully',
    data: lead,
  });
});

/**
 * @desc    Delete a lead
 * @route   DELETE /apis/v1/institute-leads/:id
 * @access  Private (Admin)
 */
export const deleteLead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID format' });
  }

  const lead = await Lead.findByIdAndDelete(id);
  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  res.status(200).json({
    success: true,
    message: 'Lead deleted successfully',
  });
});
