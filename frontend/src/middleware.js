import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

const NEXTAUTH_SECRET =
  process.env.NEXTAUTH_SECRET || 'educationmasters_nextauth_secret_2026_super_secure_key';


const PAGE_SEGMENT_REGEX = /\/page\/\d+\/?$/;
const MCQ_ROUTE_REGEX = /\/mcq-questions(\/page\/\d+)?\/?$/;

export async function middleware(req) {
  const { pathname, search } = req.nextUrl;

  const isExcludedPath =
    pathname.startsWith('/edu-admin') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/apis/') ||
    pathname.startsWith('/_next/');

  const isMcqQuestionsPath =
    !isExcludedPath &&
    (pathname === '/mcq-questions' ||
      pathname.startsWith('/mcq-questions/') ||
      MCQ_ROUTE_REGEX.test(pathname));

  if (isMcqQuestionsPath) {
    const hasPageSegment = PAGE_SEGMENT_REGEX.test(pathname);
    const hasCrawlQuery =
      Boolean(search) &&
      Array.from(req.nextUrl.searchParams.keys()).some((key) => key !== '_rsc');

    if (hasCrawlQuery || hasPageSegment) {
      const cleanUrl = req.nextUrl.clone();
      let cleanPath = pathname.replace(PAGE_SEGMENT_REGEX, '');
      if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
        cleanPath = cleanPath.slice(0, -1);
      }
      cleanUrl.pathname = cleanPath || '/mcq-questions';
      cleanUrl.search = '';
      return NextResponse.redirect(cleanUrl, 301);
    }

    return NextResponse.next();
  }

  // Redirect any query on /institutes strictly to clean /institutes
  if (pathname === '/institutes' || pathname === '/institutes/') {
    const hasQuery =
      Boolean(search) &&
      Array.from(req.nextUrl.searchParams.keys()).some((key) => key !== '_rsc');

    if (hasQuery || pathname === '/institutes/') {
      const cleanUrl = req.nextUrl.clone();
      cleanUrl.pathname = '/institutes';
      cleanUrl.search = '';
      return NextResponse.redirect(cleanUrl, 301);
    }

    return NextResponse.next();
  }

  const token = await getToken({
    req,
    secret: NEXTAUTH_SECRET,
  });

  const now = new Date();
  const nowTime = now.getTime();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  // Check if token exists but has expired (passed 12:00 AM midnight, calendar day changed, or JWT expiration)
  const isDateExpired = Boolean(token?.session_date && token.session_date !== todayStr);
  const isTimeExpired = Boolean(token?.expires_at && nowTime >= new Date(token.expires_at).getTime());
  const isJwtExpired = Boolean(token?.exp && nowTime >= token.exp * 1000);
  const isMarkedExpired = Boolean(token?.isExpired);

  const isTokenExpired = Boolean(
    token && (isDateExpired || isTimeExpired || isJwtExpired || isMarkedExpired)
  );

  const isAuthenticated = Boolean(token && token.id && !isTokenExpired);

  // 0. Active Logout Guard: If user is logging out, intercept and redirect directly to home '/'
  const isLoggingOut = req.cookies.get('isLoggingOut')?.value;
  if (isLoggingOut) {
    const response = NextResponse.redirect(new URL('/', req.url));
    response.cookies.delete('isLoggingOut');
    response.cookies.delete('next-auth.session-token');
    response.cookies.delete('__Secure-next-auth.session-token');
    response.cookies.delete('next-auth.callback-url');
    response.cookies.delete('__Secure-next-auth.callback-url');
    response.cookies.delete('next-auth.csrf-token');
    response.cookies.delete('__Host-next-auth.csrf-token');
    return response;
  }

  // 1. Protected Admin Panel Routes: /edu-admin and /edu-admin/:path*
  if (pathname.startsWith('/edu-admin')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/edu-login', req.url);
      if (isTokenExpired) {
        loginUrl.searchParams.set('expired', '1');
      } else {
        loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`);
      }

      const response = NextResponse.redirect(loginUrl);
      // Clean up stale session cookies on expired / unauthenticated redirect
      response.cookies.delete('next-auth.session-token');
      response.cookies.delete('__Secure-next-auth.session-token');
      response.cookies.delete('next-auth.csrf-token');
      response.cookies.delete('__Host-next-auth.csrf-token');
      return response;
    }

    // Block deactivated/inactive accounts at the edge
    const status = (token.status || 'active').toLowerCase();
    if (status === 'inactive' || status === 'blocked' || status === 'deactivated') {
      const loginUrl = new URL('/edu-login', req.url);
      loginUrl.searchParams.set('inactive', '1');
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Authentication Login Page: /edu-login
  if (pathname === '/edu-login') {
    // Only redirect to admin if authenticated AND not expired
    if (isAuthenticated) {
      const userRole = (token.role || '').toLowerCase();
      // If student/end-user, redirect to homepage, else redirect to admin dashboard
      if (userRole === 'user' || userRole === 'subscriber') {
        return NextResponse.redirect(new URL('/', req.url));
      }
      return NextResponse.redirect(new URL('/edu-admin', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/institutes',
    '/edu-admin',
    '/edu-admin/:path*',
    '/edu-login',
    '/mcq-questions',
    '/mcq-questions/:path*',
    '/state/:slug/mcq-questions',
    '/state/:slug/mcq-questions/:path*',
    '/:slug/mcq-questions',
    '/:slug/mcq-questions/:path*',
  ],
};

