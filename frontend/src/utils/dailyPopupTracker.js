import { BACKEND_URL } from '@/utils/api';

const STORAGE_KEY = 'em_internal_link_modal_unlocked_date';

/**
 * Returns current date string (YYYY-MM-DD) in Indian Standard Time (Asia/Kolkata).
 * Ensures resets occur exactly at 12:00 AM (midnight) IST.
 */
export function getTodayDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}

/**
 * Instant local check: Has this user/device already completed/unlocked the popup today?
 */
export function isDailyPopupUnlocked() {
  if (typeof window === 'undefined') return false;
  try {
    const savedDate = localStorage.getItem(STORAGE_KEY);
    const today = getTodayDateKey();
    return savedDate === today;
  } catch {
    return false;
  }
}

/**
 * Marks popup as completed for today in localStorage
 */
export function setDailyPopupUnlockedLocal() {
  if (typeof window === 'undefined') return;
  try {
    const today = getTodayDateKey();
    localStorage.setItem(STORAGE_KEY, today);
  } catch (e) {
    console.error('Error saving daily popup unlock:', e);
  }
}

/**
 * Sync with server IP tracker:
 * If this IP already completed/unlocked the popup today on any tab or device,
 * syncs local state so the user is never prompted twice.
 */
export async function syncDailyPopupWithServer(type = 'internal_link_modal') {
  if (typeof window === 'undefined') return false;
  if (isDailyPopupUnlocked()) return true;

  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/popup-tracker/status?type=${encodeURIComponent(type)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.success && data.shownToday) {
      setDailyPopupUnlockedLocal();
      return true;
    }
  } catch (e) {
    // Graceful fallback to local check
  }
  return false;
}

/**
 * Call when user completes/unlocks the popup:
 * Saves locally in localStorage AND records IP in server MongoDB database.
 */
export async function markDailyPopupUnlocked(type = 'internal_link_modal') {
  setDailyPopupUnlockedLocal();
  try {
    await fetch(`${BACKEND_URL}/apis/v1/popup-tracker/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
  } catch (e) {
    // Continue gracefully
  }
}

const WHATSAPP_REDIRECT_STORAGE_KEY = 'em_whatsapp_redirect_completed_date';

/**
 * Check if this user/device has already performed WhatsApp redirect
 */
export function isWhatsAppRedirectDone() {
  if (typeof window === 'undefined') return false;
  try {
    const savedDate = localStorage.getItem(WHATSAPP_REDIRECT_STORAGE_KEY);
    const today = getTodayDateKey();
    return savedDate === today || savedDate === 'true';
  } catch {
    return false;
  }
}

/**
 * Marks WhatsApp redirect as completed locally
 */
export function setWhatsAppRedirectDoneLocal() {
  if (typeof window === 'undefined') return;
  try {
    const today = getTodayDateKey();
    localStorage.setItem(WHATSAPP_REDIRECT_STORAGE_KEY, today);
  } catch (e) {
    console.error('Error saving whatsapp redirect local:', e);
  }
}

/**
 * Sync WhatsApp redirect status with server IP tracker
 */
export async function syncWhatsAppRedirectWithServer(type = 'whatsapp_redirect') {
  if (typeof window === 'undefined') return false;
  if (isWhatsAppRedirectDone()) return true;

  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/popup-tracker/status?type=${encodeURIComponent(type)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.success && data.shownToday) {
      setWhatsAppRedirectDoneLocal();
      return true;
    }
  } catch (e) {
    // Graceful fallback to local check
  }
  return false;
}

/**
 * Record that WhatsApp redirect has been triggered for this IP
 */
export async function markWhatsAppRedirectDone(type = 'whatsapp_redirect') {
  setWhatsAppRedirectDoneLocal();
  try {
    await fetch(`${BACKEND_URL}/apis/v1/popup-tracker/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
  } catch (e) {
    // Continue gracefully
  }
}

