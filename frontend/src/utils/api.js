/**
 * Unified Backend and API URL Resolver for Education Masters
 *
 * All backend URLs throughout the application are strictly driven by
 * the single master constant defined in '@/config/api.config.js'.
 * It does NOT rely on .env variables.
 *
 * Rules:
 * 1. In Browser (Client-side):
 *    - Relative URLs ('' for BACKEND_URL, '/apis/v1' for API_BASE) are used
 *      so that all browser fetches are same-origin over HTTPS (e.g. https://educationmasters.in/apis/v1/...)
 *      preventing mixed-content blocking (HTTP on HTTPS) and CORS issues.
 *      Next.js rewrites and Apache reverse proxy route these requests directly to the backend.
 *
 * 2. On Server (SSR, Route Handlers, NextAuth, SEO Metadata):
 *    - Full absolute URLs from '@/config/api.config.js' (http://88.222.212.75:30025)
 *      are used because Node.js fetch requires an absolute origin.
 */
import { BACKEND_URL as MASTER_BACKEND_URL, API_BASE as MASTER_API_BASE } from '../config/api.config.js';

export const PROD_BACKEND_URL = MASTER_BACKEND_URL;
export const LOCAL_BACKEND_URL = MASTER_BACKEND_URL;

// On HTTPS pages (e.g. production https://educationmasters.in), calling an HTTP backend directly
// causes browser Mixed-Content blocking. In that case, use relative URL ('') so Next.js / Apache
// proxies the request over HTTPS.
// On localhost or HTTP, call the backend directly (e.g. http://localhost:5001) as configured in api.config.js.
export const shouldUseRelativeInBrowser = () => {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'https:' && MASTER_BACKEND_URL.startsWith('http://');
};

/**
 * Returns the backend URL.
 * - In HTTPS browser with HTTP backend: returns '' (empty string) so `${BACKEND_URL}/apis/v1/...` becomes `/apis/v1/...`
 * - In local development (HTTP): returns MASTER_BACKEND_URL (e.g. 'http://localhost:5001')
 * - On server: returns MASTER_BACKEND_URL
 */
export function getBackendUrl() {
  if (shouldUseRelativeInBrowser()) {
    return '';
  }
  return MASTER_BACKEND_URL;
}

/**
 * Returns the absolute backend URL guaranteed.
 */
export function getAbsoluteBackendUrl() {
  return MASTER_BACKEND_URL;
}

/**
 * Returns the API base endpoint.
 * - In HTTPS browser with HTTP backend: '/apis/v1'
 * - In local development (HTTP): `${MASTER_BACKEND_URL}/apis/v1`
 * - On server: `${MASTER_BACKEND_URL}/apis/v1`
 */
export function getApiBaseUrl() {
  if (shouldUseRelativeInBrowser()) {
    return '/apis/v1';
  }
  return MASTER_API_BASE;
}

export const BACKEND_URL = typeof window !== 'undefined' && shouldUseRelativeInBrowser()
  ? ''
  : MASTER_BACKEND_URL;

export const API_BASE = typeof window !== 'undefined' && shouldUseRelativeInBrowser()
  ? '/apis/v1'
  : MASTER_API_BASE;

export default {
  BACKEND_URL,
  API_BASE,
  getBackendUrl,
  getAbsoluteBackendUrl,
  getApiBaseUrl,
  PROD_BACKEND_URL,
  LOCAL_BACKEND_URL,
};

