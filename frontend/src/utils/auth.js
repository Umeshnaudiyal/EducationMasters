/**
 * Safe Auth Token & Header Utilities for Education Masters Admin & Client
 */

function isValidJwtStructure(tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string') return false;
  const parts = tokenStr.trim().split('.');
  return parts.length === 3 && parts[0] && parts[1] && parts[2];
}

export function clearAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
  }
}

export function getAuthToken(session = null) {
  // 1. NextAuth Session access token (highest priority and freshest)
  if (session?.user?.accessToken) {
    const token = session.user.accessToken;
    if (typeof token === 'string' && isValidJwtStructure(token)) {
      return token.trim();
    }
  }

  // 2. Client-side LocalStorage token fallback
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (raw && typeof raw === 'string') {
      const trimmed = raw.trim();
      if (isValidJwtStructure(trimmed)) {
        return trimmed;
      }
      // Purge corrupted/invalid token from browser storage
      clearAuthToken();
    }
  }

  return null;
}

export function getAuthHeaders(session = null, customHeaders = {}) {
  const token = getAuthToken(session);
  const headers = { ...customHeaders };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}
