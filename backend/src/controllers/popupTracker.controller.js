import asyncHandler from '../utils/asyncHandler.js';
import PopupLog from '../models/popupLog.model.js';

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || '127.0.0.1';
}

export function getIndianDateKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function getNextMidnightIST(d = new Date()) {
  const istString = d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istString);
  const nextDay = new Date(istDate);
  nextDay.setDate(nextDay.getDate() + 1);
  nextDay.setHours(0, 0, 0, 0);

  const msUntilMidnight = nextDay.getTime() - istDate.getTime();
  return new Date(d.getTime() + msUntilMidnight + 60000); // 1 min buffer past midnight
}

/**
 * Check if the current client IP has already shown/unlocked the popup today
 * GET /apis/v1/popup-tracker/status?type=internal_link_modal
 */
export const checkPopupStatus = asyncHandler(async (req, res) => {
  const clientIp = getClientIp(req);
  const today = getIndianDateKey();
  const type = req.query.type || 'internal_link_modal';

  const existing = await PopupLog.findOne({ ip: clientIp, date: today, type }).lean();

  res.status(200).json({
    success: true,
    ip: clientIp,
    date: today,
    shownToday: Boolean(existing),
  });
});

/**
 * Record that the current client IP has completed/unlocked the popup today
 * POST /apis/v1/popup-tracker/unlock
 */
export const recordPopupUnlock = asyncHandler(async (req, res) => {
  const clientIp = getClientIp(req);
  const today = getIndianDateKey();
  const type = req.body?.type || 'internal_link_modal';
  const expiresAt = getNextMidnightIST();

  await PopupLog.updateOne(
    { ip: clientIp, date: today, type },
    {
      $set: {
        ip: clientIp,
        date: today,
        type,
        unlocked_at: new Date(),
        expires_at: expiresAt,
      },
    },
    { upsert: true }
  );

  res.status(200).json({
    success: true,
    message: 'Popup marked as completed for today',
    ip: clientIp,
    date: today,
    shownToday: true,
  });
});

