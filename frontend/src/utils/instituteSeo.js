import { cache } from 'react';
import { getBackendUrl } from '@/utils/api';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { sortInstitutesPaidFirst } from '@/utils/institutePlanHelpers';

const SITE_URL = 'https://educationmasters.in';

/**
 * Convert a city/state/course label into a clean URL-safe lowercase slug.
 */
export function slugifySegment(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Compute canonical clean URL path for any institute filter combination:
 * - State only -> /institutes/{state}
 * - City only -> /institutes/{city}
 * - Course only -> /institutes/{course}
 * - State + Course -> /institutes/{state}/{course}
 * - City + Course -> /institutes/{city}/{course}
 * - Default -> /institutes
 */
export function buildInstitutesRoute({ stateSlug = '', citySlug = '', courseSlug = '' } = {}) {
  const s = slugifySegment(stateSlug);
  const ct = slugifySegment(citySlug);
  const c = slugifySegment(courseSlug);

  if (ct && c) return `/institutes/${ct}/${c}`;
  if (s && c) return `/institutes/${s}/${c}`;
  if (ct) return `/institutes/${ct}`;
  if (s) return `/institutes/${s}`;
  if (c) return `/institutes/${c}`;
  return '/institutes';
}

/**
 * Build exact Title, Meta Title, Meta Description, Canonical URL, and Breadcrumbs
 * matching all user SEO templates.
 */
export function resolveInstitutesSeo({
  mode = 'all',
  state = null,
  city = null,
  course = null,
  coursePage = null,
  canonicalPath = '/institutes',
} = {}) {
  const stateName = state?.name || '';
  const cityName = city?.name || '';
  const courseName = course?.name || '';

  let title = 'Best Coaching Institutes in India';
  let description =
    'Explore top coaching institutes across India with EducationMasters. Discover coaching centres, available courses, institute profiles, and contact details to find the right institute for your exam preparation.';

  if (mode === 'state' && stateName) {
    title = `Best Coaching Institutes in ${stateName}`;
    description = `Find the best coaching institutes in ${stateName} with EducationMasters. Explore top coaching centres, available courses, institute profiles, and contact details for your exam preparation.`;
  } else if (mode === 'city' && cityName) {
    title = `Best Coaching Institutes in ${cityName}`;
    description = `Discover top coaching institutes in ${cityName} with EducationMasters. Explore available courses, institute profiles, and contact details to find the right coaching centre for your exam preparation.`;
  } else if (mode === 'course' && courseName) {
    title = `Best ${courseName} Coaching Institutes in India`;
    description = `Looking for the best ${courseName} coaching in India? Explore leading coaching institutes on EducationMasters, discover available courses, and check complete institute details for exam preparation.`;
  } else if (mode === 'city_course' && cityName && courseName) {
    title = `Best ${courseName} Coaching Institutes in ${cityName}`;
    description = `Explore the best ${courseName} coaching institutes in ${cityName} with EducationMasters. Discover coaching centres, available courses, institute profiles, and contact details for your exam preparation.`;
  } else if (mode === 'state_course' && stateName && courseName) {
    title = `Best ${courseName} Coaching Institutes in ${stateName}`;
    description = `Explore the best ${courseName} coaching institutes in ${stateName} with EducationMasters. Discover coaching centres, available courses, institute profiles, and contact details for your exam preparation.`;
  }

  const normalizedPath = canonicalPath.startsWith('/institutes') ? canonicalPath : '/institutes';
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const customMetaTitle = coursePage?.seo?.meta_title?.trim();
  const customMetaDescription = coursePage?.seo?.meta_description?.trim();
  const allowIndexing =
    coursePage?.seo?.allow_indexing !== undefined
      ? Boolean(coursePage.seo.allow_indexing)
      : true;

  return {
    title,
    metaTitle: customMetaTitle || title,
    metaDescription: customMetaDescription || description,
    allowIndexing,
    canonicalPath: normalizedPath,
    canonicalUrl,
  };
}

/**
 * Construct Next.js App Router Metadata object with canonical, OpenGraph, and Twitter tags.
 */
export function buildInstitutesMetadata(seo) {
  const allowIndex = seo?.allowIndexing !== false;
  return {
    title: {
      absolute: seo.metaTitle,
    },
    description: seo.metaDescription,
    alternates: {
      canonical: seo.canonicalUrl,
    },
    robots: {
      index: allowIndex,
      follow: allowIndex,
      googleBot: {
        index: allowIndex,
        follow: allowIndex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title: seo.metaTitle,
      description: seo.metaDescription,
      url: seo.canonicalUrl,
      siteName: 'Education Masters',
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.metaTitle,
      description: seo.metaDescription,
    },
  };
}

function escapeHtmlBasic(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeEditorialHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = cleanHtmlContent(raw);
  const plain = stripHtmlToPlainText(cleaned);
  if (!plain) return '';

  // If plain text without HTML markup, wrap line-separated paragraphs cleanly
  if (!/<[a-z][\s\S]*>/i.test(cleaned)) {
    return cleaned
      .split(/\n{2,}/)
      .map((para) => para.trim())
      .filter(Boolean)
      .map((para) => `<p>${escapeHtmlBasic(para).replace(/\n/g, '<br />')}</p>`)
      .join('\n');
  }

  return cleaned.replace(
    /<table\b[^>]*>[\s\S]*?<\/table>/gi,
    (tableHtml) =>
      `<div class="institute-editorial-table-wrap"><div class="institute-editorial-table-scroll">${tableHtml}</div></div>`
  );
}

/**
 * Build ordered editorial bottom sections:
 * - State/City ALWAYS appears FIRST when combined with Course
 * - Course appears AFTER State/City (or alone for course-only routes)
 */
export function buildInstituteBottomSections({
  mode = 'all',
  state = null,
  city = null,
  course = null,
  coursePage = null,
  coursePageResolved = false,
} = {}) {
  const sections = [];

  if ((mode === 'state' || mode === 'state_course') && state?.name) {
    const stateHtml = normalizeEditorialHtml(state.institute_description);

    if (stateHtml) {
      sections.push({
        id: 'state-overview',

        title: `Coaching Institutes in ${state.name}`,
        html: stateHtml,
      });
    }
  } else if ((mode === 'city' || mode === 'city_course') && city?.name) {
    const cityHtml = normalizeEditorialHtml(city.description);
    if (cityHtml) {
      sections.push({
        id: 'city-overview',

        title: `Coaching Institutes in ${city.name}`,
        html: cityHtml,
      });
    }
  }

  if ((mode === 'course' || mode === 'state_course' || mode === 'city_course') && course?.name) {
    let rawCourseHtml = '';
    if (coursePage && coursePage.is_active !== false) {
      rawCourseHtml = coursePage.description || '';
    } else if (!coursePageResolved) {
      rawCourseHtml = course.description || course.info || '';
    }
    if (!rawCourseHtml) {
      rawCourseHtml = course.description || course.info || '';
    }

    const courseHtml = normalizeEditorialHtml(rawCourseHtml);

    if (courseHtml) {
      sections.push({
        id: 'course-overview',
        kicker: 'Course & Exam Guide',
        title: coursePage?.title?.trim() || `About ${course.name} Coaching`,
        duration: course.duration || course.course_duration || '',
        fees: course.fees || course.course_fees || '',
        html: courseHtml,
      });
    }
  }

  return sections;
}

const STATE_SLUG_ALIASES = {
  uttaranchal: 'uttarakhand',
  'andaman-and-nicobar-islands': 'andaman-nicobar',
  'andaman-and-nicobar': 'andaman-nicobar',
  'arunachal-pradesh': 'arunachal-pradesh',
  delhi: 'delhi',
  'new-delhi': 'delhi',
  'delhi-ncr': 'delhi',
  nct: 'delhi',
  orissa: 'odisha',
  pondicherry: 'puducherry',
  'jammu-and-kashmir': 'jammu-kashmir',
  'dadra-and-nagar-haveli': 'dadra-nagar-haveli',
  'daman-and-diu': 'daman-diu',
};

function decodeSegmentSafe(raw) {
  try {
    return decodeURIComponent(String(raw || '').trim()).toLowerCase();
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}

async function fetchJsonSafe(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  if (!res.ok) return null;
  return await res.json();
}

function normalizeListPayload(payload, preferredKeys = []) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  for (const key of preferredKeys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

/**
 * Fallback resolver when the configured backend (e.g. remote production) does not yet expose
 * /apis/v1/institutes/directory-resolve and routes it into /:slug -> 404.
 */
async function resolveDirectoryViaLegacyEndpoints(backendUrl, segmentsKey) {
  const segments = segmentsKey
    ? segmentsKey.split(',').map(decodeSegmentSafe).filter(Boolean)
    : [];

  if (segments.length > 3) {
    return { notFound: true };
  }

  let mode = 'all';
  let stateDoc = null;
  let cityDoc = null;
  let courseDoc = null;
  let cityMultiStateScoped = false;

  if (segments.length > 0) {
    try {
      const [statesPayload, citiesPayload, coursesPayload] = await Promise.all([
        fetchJsonSafe(`${backendUrl}/apis/v1/states?all=true`).catch(() => null),
        fetchJsonSafe(`${backendUrl}/apis/v1/cities?all=true`).catch(() => null),
        fetchJsonSafe(`${backendUrl}/apis/v1/courses?limit=500`).catch(() => null),
      ]);

      const states = normalizeListPayload(statesPayload, ['states']);
      const cities = normalizeListPayload(citiesPayload, ['cities']);
      const courses = normalizeListPayload(coursesPayload, ['courses']);

      // If metadata endpoints all failed, keep directory functional via client fetch rather than 404ing
      if (!statesPayload && !citiesPayload && !coursesPayload) {
        return {
          success: false,
          mode: 'all',
          canonicalPath: '/institutes',
          institutes: [],
          total: 0,
          page: 1,
          pages: 1,
        };
      }

      const matchState = (seg) => {
        const clean = slugifySegment(seg);
        const aliased = STATE_SLUG_ALIASES[seg] || STATE_SLUG_ALIASES[clean] || clean;
        return (
          states.find((s) => {
            const sSlug = slugifySegment(s.slug || '');
            const sName = slugifySegment(s.name || '');
            return sSlug === clean || sSlug === aliased || sName === clean || sName === aliased;
          }) || null
        );
      };

      const matchCity = (seg, scopedState = null) => {
        const clean = slugifySegment(seg);
        const matches = cities.filter((c) => {
          const cSlug = slugifySegment(c.slug || '');
          const cName = slugifySegment(c.name || '');
          return cSlug === clean || cName === clean;
        });
        if (matches.length === 0) return null;
        if (scopedState?._id) {
          const inState = matches.find(
            (c) =>
              String(c.state?._id || c.state) === String(scopedState._id) ||
              c.state?.slug === scopedState.slug
          );
          if (inState) return { cityDoc: inState, multiStateAmbiguous: true };
          return null;
        }
        return { cityDoc: matches[0], multiStateAmbiguous: matches.length > 1 };
      };

      const matchCourse = (seg) => {
        const clean = slugifySegment(seg);
        return (
          courses.find((c) => {
            const cSlug = slugifySegment(c.slug || '');
            const cName = slugifySegment(c.name || '');
            return cSlug === clean || cName === clean;
          }) || null
        );
      };

      if (segments.length === 1) {
        const [seg1] = segments;
        const matchedState = matchState(seg1);
        const matchedCityRes = matchCity(seg1);
        const matchedCourse = matchCourse(seg1);

        if (matchedState) {
          mode = 'state';
          stateDoc = matchedState;
        } else if (matchedCityRes?.cityDoc) {
          mode = 'city';
          cityDoc = matchedCityRes.cityDoc;
          cityMultiStateScoped = matchedCityRes.multiStateAmbiguous;
        } else if (matchedCourse) {
          mode = 'course';
          courseDoc = matchedCourse;
        } else {
          const legacyInst = await fetchJsonSafe(
            `${backendUrl}/apis/v1/institutes/${encodeURIComponent(seg1)}`
          ).catch(() => null);
          const instObj = legacyInst?.data || legacyInst;
          if (instObj?.slug) {
            return { redirectTo: `/institute/${instObj.slug}` };
          }
          return { notFound: true };
        }
      } else if (segments.length === 2) {
        const [seg1, seg2] = segments;
        const matchedState1 = matchState(seg1);
        const matchedCityRes1 = matchCity(seg1);
        const matchedCourse2 = matchCourse(seg2);

        if (matchedState1 && matchedCourse2) {
          mode = 'state_course';
          stateDoc = matchedState1;
          courseDoc = matchedCourse2;
        } else if (matchedCityRes1?.cityDoc && matchedCourse2) {
          mode = 'city_course';
          cityDoc = matchedCityRes1.cityDoc;
          courseDoc = matchedCourse2;
          cityMultiStateScoped = matchedCityRes1.multiStateAmbiguous;
        } else if (matchedState1) {
          const nestedCity = matchCity(seg2, matchedState1);
          if (nestedCity?.cityDoc) {
            mode = 'city';
            stateDoc = matchedState1;
            cityDoc = nestedCity.cityDoc;
            cityMultiStateScoped = true;
          } else {
            return { notFound: true };
          }
        } else {
          return { notFound: true };
        }
      } else if (segments.length === 3) {
        const [seg1, seg2, seg3] = segments;
        const matchedState1 = matchState(seg1);
        const nestedCity = matchedState1 ? matchCity(seg2, matchedState1) : null;
        const matchedCourse3 = matchCourse(seg3);
        if (matchedState1 && nestedCity?.cityDoc && matchedCourse3) {
          mode = 'city_course';
          stateDoc = matchedState1;
          cityDoc = nestedCity.cityDoc;
          courseDoc = matchedCourse3;
          cityMultiStateScoped = true;
        } else {
          return { notFound: true };
        }
      }
    } catch {
      return {
        success: false,
        mode: 'all',
        canonicalPath: '/institutes',
        institutes: [],
        total: 0,
        page: 1,
        pages: 1,
      };
    }
  }

  let canonicalPath = '/institutes';
  if (mode === 'state' && stateDoc?.slug) {
    canonicalPath = `/institutes/${stateDoc.slug}`;
  } else if (mode === 'city' && cityDoc?.slug) {
    canonicalPath = `/institutes/${cityDoc.slug}`;
  } else if (mode === 'course' && courseDoc?.slug) {
    canonicalPath = `/institutes/${courseDoc.slug}`;
  } else if (mode === 'state_course' && stateDoc?.slug && courseDoc?.slug) {
    canonicalPath = `/institutes/${stateDoc.slug}/${courseDoc.slug}`;
  } else if (mode === 'city_course' && cityDoc?.slug && courseDoc?.slug) {
    canonicalPath = `/institutes/${cityDoc.slug}/${courseDoc.slug}`;
  }

  try {
    const qs = new URLSearchParams({ limit: '20', page: '1', status: 'publish', paidFirst: 'true' });
    if (stateDoc?._id && (mode === 'state' || mode === 'state_course' || cityMultiStateScoped)) {
      qs.set('state', stateDoc._id);
    }
    if (cityDoc?.name) {
      qs.set('city', cityDoc.name);
    }
    if (courseDoc?._id) {
      qs.set('course', courseDoc._id);
    }

    const [instPayload, scopedPagesPayload] = await Promise.all([
      fetchJsonSafe(`${backendUrl}/apis/v1/institutes?${qs.toString()}`),
      courseDoc?._id
        ? fetchJsonSafe(`${backendUrl}/apis/v1/courses/${courseDoc._id}/pages`).catch(() => null)
        : Promise.resolve(null),
    ]);

    const items = sortInstitutesPaidFirst(instPayload?.data || instPayload?.institutes || []);
    const total = instPayload?.total ?? items.length;

    let coursePage = null;
    let coursePageResolved = false;
    const coursePagesList = Array.isArray(scopedPagesPayload?.data) ? scopedPagesPayload.data : null;

    if (courseDoc?._id && coursePagesList) {
      if (mode === 'city_course' && cityDoc) {
        coursePageResolved = true;
        const matched =
          coursePagesList.find(
            (p) =>
              p.scope_type === 'city' &&
              (String(p.city?._id || p.city) === String(cityDoc._id) ||
                p.city_slug === cityDoc.slug)
          ) || null;
        coursePage = matched?.is_active ? matched : null;
      } else if (mode === 'state_course' && stateDoc) {
        coursePageResolved = true;
        const matched =
          coursePagesList.find(
            (p) =>
              p.scope_type === 'state' &&
              (String(p.state?._id || p.state) === String(stateDoc._id) ||
                p.state_slug === stateDoc.slug)
          ) || null;
        coursePage = matched?.is_active ? matched : null;
      } else if (mode === 'course') {
        const countryPages = coursePagesList.filter((p) => p.scope_type === 'country');
        if (countryPages.length > 0) {
          coursePageResolved = true;
          const preferred =
            countryPages.find((p) => p.country_slug === 'india') || countryPages[0];
          coursePage = preferred?.is_active ? preferred : null;
        }
      }
    } else if (mode === 'state_course' || mode === 'city_course') {
      coursePageResolved = true;
    }

    return {
      success: Boolean(instPayload),
      mode,
      canonicalPath,
      state: stateDoc,
      city: cityDoc,
      course: courseDoc,
      coursePage,
      coursePageResolved,
      shuffleSeed: instPayload?.shuffleSeed || '',
      institutes: items,
      total,
      page: 1,
      pages: instPayload?.pages || Math.ceil(total / 20) || 1,
    };
  } catch {
    return {
      success: false,
      mode,
      canonicalPath,
      state: stateDoc,
      city: cityDoc,
      course: courseDoc,
      institutes: [],
      total: 0,
      page: 1,
      pages: 1,
    };
  }
}

const fetchDirectoryByKey = cache(async (segmentsKey) => {
  try {
    const backendUrl = getBackendUrl();
    const qs = new URLSearchParams({ limit: '20', page: '1' });
    if (segmentsKey) {
      qs.set('segments', segmentsKey);
    }

    const res = await fetch(`${backendUrl}/apis/v1/institutes/directory-resolve?${qs.toString()}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined,
    });

    if (res.status === 404) {
      let errBody = null;
      try {
        errBody = await res.json();
      } catch {
        errBody = null;
      }
      // Only treat 404 as genuine directory not-found when resolveInstituteDirectory explicitly responded with notFound: true
      // AND segmentsKey is non-empty; otherwise fall back for backends that do not expose /directory-resolve yet.
      if (segmentsKey && (errBody?.directoryResolved === true || errBody?.notFound === true)) {
        return { notFound: true };
      }
      return await resolveDirectoryViaLegacyEndpoints(backendUrl, segmentsKey);
    }
    if (!res.ok) {
      return await resolveDirectoryViaLegacyEndpoints(backendUrl, segmentsKey);
    }

    return await res.json();
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error resolving institute directory SSR data:', err?.message || err);
    return null;
  }
});

/**
 * Server-side resolver used by both /institutes and /institutes/[...slug] pages.
 * Request-level cached via React cache() so generateMetadata and page render share one fetch.
 */
export async function fetchDirectoryPageData(segments = []) {
  const segmentsKey = Array.isArray(segments)
    ? segments.map((s) => String(s || '').trim()).filter(Boolean).join(',')
    : '';
  return fetchDirectoryByKey(segmentsKey);
}

/**
 * Shared generateMetadata helper for both /institutes and /institutes/[...slug]
 */
export async function generateDirectoryMetadata(segments = []) {
  const data = await fetchDirectoryPageData(segments);

  if (data?.notFound) {
    return {
      title: { absolute: 'Directory Page Not Found' },
      description: 'The requested coaching institutes page could not be found on Education Masters.',
      robots: { index: false, follow: false },
    };
  }

  const seo = resolveInstitutesSeo(data || { mode: 'all', canonicalPath: '/institutes' });
  return buildInstitutesMetadata(seo);
}

/**
 * Build Google Schema.org BreadcrumbList + CollectionPage JSON-LD for /institutes pages.
 */
export function buildInstitutesJsonLd({ seo, data }) {
  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${SITE_URL}/`,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Institutes',
      item: `${SITE_URL}/institutes`,
    },
  ];

  let pos = 3;
  if (data?.state?.name && data?.state?.slug && (data.mode === 'state' || data.mode === 'state_course')) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: pos++,
      name: data.state.name,
      item: `${SITE_URL}/institutes/${data.state.slug}`,
    });
  } else if (data?.city?.name && data?.city?.slug && (data.mode === 'city' || data.mode === 'city_course')) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: pos++,
      name: data.city.name,
      item: `${SITE_URL}/institutes/${data.city.slug}`,
    });
  }

  if (data?.course?.name && (data.mode === 'course' || data.mode === 'state_course' || data.mode === 'city_course')) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: pos++,
      name: data.course.name,
      item: seo.canonicalUrl,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: seo.title,
        description: seo.metaDescription,
        url: seo.canonicalUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
    ],
  };
}

