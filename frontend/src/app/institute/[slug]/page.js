import React from 'react';
import { notFound } from 'next/navigation';
import SingleInstituteClient from './SingleInstituteClient';
import { BACKEND_URL } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { getImageUrl } from '@/utils/image';
import { stripTitleBrandSuffix } from '@/utils/seo';

export const dynamic = 'force-dynamic';

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const convertTo24Hour = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const modifier = match[3] ? match[3].toUpperCase() : null;
  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
};

const getDaySchedule = (hoursObj, day) => {
  if (!hoursObj) return { enabled: true, time: "08:30 AM – 08:30 PM" };
  const dayData = hoursObj[day];
  if (typeof dayData === "string") {
    return { enabled: !dayData.toLowerCase().includes("closed"), time: dayData };
  }
  if (dayData && typeof dayData === "object") {
    if (dayData.enabled === false) return { enabled: false, time: "Closed" };
    if (dayData.open24h) return { enabled: true, time: "Open 24 Hours" };
    if (dayData.from && dayData.to) return { enabled: true, time: `${dayData.from} – ${dayData.to}` };
  }
  return { enabled: true, time: "08:30 AM – 08:30 PM" };
};

async function getInstituteData(slug) {
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/${slug}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? (json.data || json) : null;
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching institute server data:', err);
    return null;
  }
}

async function getSimilarInstitutes(stateId, currentId, currentSlug) {
  if (!stateId) return [];
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/institutes?state=${stateId}&status=publish&limit=4`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const json = await res.json();
    const items = (json.data || json.institutes || []).filter(
      (item) => item._id !== currentId && item.slug !== currentSlug
    );
    return items.slice(0, 3);
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching similar institutes:', err);
    return [];
  }
}

async function getRecentPosts() {
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/blogs?status=publish&limit=10`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const json = await res.json();
    const posts = json.data || json.blogs || [];
    return posts.filter((p) => p.title && !p.title.includes('test')).slice(0, 5);
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching recent posts:', err);
    return [];
  }
}

async function getInstituteReviews(instituteId) {
  if (!instituteId) return { data: [], total: 0, averageRating: null, hasMore: false };
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/${instituteId}/reviews?page=1&limit=3`, {
      cache: 'no-store',
    });
    if (!res.ok) return { data: [], total: 0, averageRating: null, hasMore: false };
    const json = await res.json();
    return {
      data: json.data || [],
      total: json.total || 0,
      averageRating: json.averageRating ?? null,
      hasMore: Boolean(json.hasMore),
    };
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching institute reviews:', err);
    return { data: [], total: 0, averageRating: null, hasMore: false };
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const institute = await getInstituteData(slug);

  if (!institute) {
    return {
      title: 'Institute Profile Not Found',
      description: 'The requested coaching institute could not be found on Education Masters.',
      robots: { index: false, follow: false },
    };
  }

  const statusNorm = String(institute.status || 'publish').toLowerCase().trim();
  const isPublished = ['publish', 'published', 'active'].includes(statusNorm);

  const displayCity = institute.city || (typeof institute.district === 'object' ? institute.district?.name : institute.district) || 'India';
  const displayState = typeof institute.state === 'object' ? institute.state?.name : institute.state || '';
  const locationLabel = [displayCity, displayState].filter(Boolean).join(', ');

  const metaTitle = stripTitleBrandSuffix(
    institute.seo?.meta_title || `${institute.name} - Courses, Fees, Reviews, Rating & Admissions`
  );

  const cleanAbout = stripHtmlToPlainText(institute.about || institute.description || '');
  const metaDescription = institute.seo?.meta_description || (
    cleanAbout.length > 20
      ? (cleanAbout.length > 155 ? `${cleanAbout.substring(0, 152)}...` : cleanAbout)
      : `Explore ${institute.name} in ${locationLabel}. Check coaching courses, fee structure, student reviews, ratings, phone number, address, and admission enquiry on Education Masters.`
  );

  const canonicalUrl = `https://educationmasters.in/institute/${slug}`;
  const rawImage = institute.cover || institute.logo;
  const ogImageUrl = rawImage ? getImageUrl(rawImage) : 'https://educationmasters.in/logo.png';

  const keywords = institute.seo?.meta_keywords || [
    institute.name,
    `${institute.name} fees`,
    `${institute.name} courses`,
    `${institute.name} reviews`,
    `${displayCity} coaching institute`,
    `${displayState} coaching`,
    'competitive exam preparation',
    'admission enquiry',
  ].join(', ');

  return {
    title: metaTitle,
    description: metaDescription,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: isPublished
      ? {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        }
      : {
          index: false,
          follow: false,
        },
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: canonicalUrl,
      siteName: 'Education Masters',
      locale: 'en_IN',
      type: 'article',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: institute.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      images: [ogImageUrl],
      site: '@educationmaster',
      creator: '@educationmaster',
    },
  };
}

export default async function SingleInstitutePage({ params }) {
  const { slug } = await params;
  const institute = await getInstituteData(slug);

  if (!institute) {
    notFound();
  }

  const stateId = typeof institute.state === 'object' ? institute.state?._id || institute.state?.slug : institute.state;
  const [similarInstitutes, recentPosts, reviews] = await Promise.all([
    getSimilarInstitutes(stateId, institute._id, institute.slug),
    getRecentPosts(),
    getInstituteReviews(institute._id || slug),
  ]);

  // Construct Google Schema.org Structured Data
  const SITE_URL = 'https://educationmasters.in';
  const canonicalUrl = `${SITE_URL}/institute/${slug}`;
  const displayCity = institute.city || (typeof institute.district === 'object' ? institute.district?.name : institute.district) || 'India';
  const displayState = typeof institute.state === 'object' ? institute.state?.name : institute.state || '';
  const rawPhone = institute.phone || institute.whatsapp || "";
  const logoUrl = institute.logo ? getImageUrl(institute.logo) : (institute.cover ? getImageUrl(institute.cover) : `${SITE_URL}/logo.png`);
  const imageSrc = institute.cover ? getImageUrl(institute.cover) : logoUrl;

  // Collect all gallery images
  const allGalleryImages = [];
  if (institute.cover) {
    const src = getImageUrl(institute.cover);
    if (src && !allGalleryImages.includes(src)) allGalleryImages.push(src);
  }
  if (Array.isArray(institute.media) && institute.media.length > 0) {
    institute.media.forEach((item) => {
      const raw = typeof item === 'object' && item ? (item.file || item.url || item.path || item.img_url) : item;
      if (raw) {
        const src = getImageUrl(raw);
        if (src && !allGalleryImages.includes(src)) allGalleryImages.push(src);
      }
    });
  }
  if (allGalleryImages.length === 0 && institute.logo) {
    const src = getImageUrl(institute.logo);
    if (src && !allGalleryImages.includes(src)) allGalleryImages.push(src);
  }

  // 1. Organizational Schema (EducationalOrganization + LocalBusiness)
  const orgSchema = {
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': `${canonicalUrl}#organization`,
    name: institute.name,
    url: canonicalUrl,
    logo: logoUrl,
    image: allGalleryImages.length > 0 ? allGalleryImages : [imageSrc],
    description: stripHtmlToPlainText(
      institute.about ||
      institute.description ||
      `${institute.name} is a premier educational coaching and training institute located in ${displayCity}, ${displayState}, offering professional courses, test series, and competitive exam preparation.`
    ),
    telephone: rawPhone || undefined,
    email: institute.email || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: institute.address || undefined,
      addressLocality: displayCity,
      addressRegion: displayState,
      addressCountry: 'IN',
      postalCode: institute.pincode || undefined,
    },
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: Array.isArray(institute.paymentMode) && institute.paymentMode.length > 0
      ? institute.paymentMode.join(', ')
      : 'Cash, UPI, Debit Card, Credit Card, Net Banking',
  };

  // Social & Official links
  const sameAsList = [];
  if (institute.website && typeof institute.website === 'string' && institute.website.startsWith('http')) {
    sameAsList.push(institute.website);
  }
  if (institute.socialLinks && typeof institute.socialLinks === 'object') {
    Object.values(institute.socialLinks).forEach((link) => {
      if (typeof link === 'string' && link.startsWith('http') && !sameAsList.includes(link)) {
        sameAsList.push(link);
      }
    });
  }
  if (sameAsList.length > 0) {
    orgSchema.sameAs = sameAsList;
  }

  // Operating Hours Specification
  const hoursSpec = [];
  if (institute.openingHours && typeof institute.openingHours === 'object') {
    DAYS.forEach((day) => {
      const sched = getDaySchedule(institute.openingHours, day);
      if (sched.enabled && sched.time) {
        if (sched.time.toLowerCase().includes('24 hour')) {
          hoursSpec.push({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: day,
            opens: '00:00',
            closes: '23:59',
          });
        } else if (sched.time.includes('–') || sched.time.includes('-')) {
          const parts = sched.time.split(/[–-]/).map((p) => p.trim());
          if (parts.length === 2) {
            const open24 = convertTo24Hour(parts[0]) || '08:30';
            const close24 = convertTo24Hour(parts[1]) || '20:30';
            hoursSpec.push({
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: day,
              opens: open24,
              closes: close24,
            });
          }
        }
      }
    });
  }
  if (hoursSpec.length > 0) {
    orgSchema.openingHoursSpecification = hoursSpec;
  }

  // Course Catalog
  if (Array.isArray(institute.courses) && institute.courses.length > 0) {
    orgSchema.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name: 'Coaching Programs & Courses',
      itemListElement: institute.courses.slice(0, 20).map((c) => {
        const cName = typeof c === 'object' && c ? c.name : String(c);
        return {
          '@type': 'Course',
          name: cName,
          description: typeof c === 'object' && c?.description
            ? stripHtmlToPlainText(c.description)
            : `${cName} coaching and classroom preparation program at ${institute.name}`,
          provider: {
            '@type': 'EducationalOrganization',
            name: institute.name,
            sameAs: canonicalUrl,
          },
        };
      }),
    };
  }

  // 2. Rating & Review Schema (AggregateRating + Student Reviews)
  const effectiveReviewCount = Math.max(
    Number(reviews.total) || 0,
    reviews.data?.length || 0,
    Number(institute.reviews_count) || 0
  );

  const effectiveAvgRating = Number(
    reviews.averageRating !== null && reviews.averageRating !== undefined
      ? reviews.averageRating
      : institute.rating || 5
  );

  if (effectiveReviewCount > 0) {
    orgSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: effectiveAvgRating.toFixed(1),
      bestRating: '5',
      worstRating: '1',
      ratingCount: effectiveReviewCount,
      reviewCount: effectiveReviewCount,
    };

    if (reviews.data && reviews.data.length > 0) {
      orgSchema.review = reviews.data.slice(0, 10).map((r) => ({
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: r.name || 'Verified Student',
        },
        datePublished: r.createdAt
          ? new Date(r.createdAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        reviewRating: {
          '@type': 'Rating',
          ratingValue: String(r.rating || 5),
          bestRating: '5',
          worstRating: '1',
        },
        reviewBody: r.comment || r.content || `Great coaching institute with experienced faculty at ${institute.name}.`,
      }));
    }
  }

  // 3. FAQ Schema (FAQPage)
  const customFaqs = (Array.isArray(institute.faqs) ? institute.faqs : []).filter(
    (f) => f && (f.question?.trim() || f.answer?.trim())
  );

  const allFaqs = customFaqs.length > 0 ? customFaqs : [
    {
      question: `What courses are offered by ${institute.name}?`,
      answer: Array.isArray(institute.courses) && institute.courses.length > 0
        ? `${institute.name} offers specialized coaching and training programs for ${institute.courses.map((c) => (typeof c === 'object' ? c.name : c)).slice(0, 6).join(', ')} with experienced faculty, mock tests, and comprehensive study notes.`
        : `${institute.name} provides coaching classes, test series, and study batches for competitive exams and skill training in ${displayCity}.`,
    },
    {
      question: `Where is ${institute.name} located?`,
      answer: `${institute.name} is located at ${institute.address ? `${institute.address}, ` : ''}${displayCity}, ${displayState}, India.`,
    },
    {
      question: `How can I contact ${institute.name} for admission inquiries?`,
      answer: `You can contact ${institute.name} by calling ${rawPhone || 'the admissions contact number'}, sending an email to ${institute.email || 'info@educationmasters.in'}, or by submitting the online enquiry form on Education Masters.`,
    },
    {
      question: `What are the operating hours of ${institute.name}?`,
      answer: `Operating hours for ${institute.name} are typically Monday to Saturday from 08:30 AM to 08:30 PM.`,
    },
    {
      question: `Does ${institute.name} offer demo classes or study materials?`,
      answer: `Yes, ${institute.name} provides demo counseling sessions for prospective students along with well-structured study notes, doubt sessions, and periodic practice mock tests.`,
    },
  ];

  const faqSchema = {
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    mainEntity: allFaqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };

  // 4. BreadcrumbList Schema
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Institutes',
        item: `${SITE_URL}/institutes`,
      },
      ...(displayState
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: `${displayState} Institutes`,
              item: `${SITE_URL}/institutes?state=${encodeURIComponent(displayState)}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: institute.name,
              item: canonicalUrl,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 3,
              name: institute.name,
              item: canonicalUrl,
            },
          ]),
    ],
  };

  const instituteJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      orgSchema,
      faqSchema,
      breadcrumbSchema,
    ],
  };

  return (
    <>
      {/* ================= SERVER-RENDERED SCHEMA STRUCTURED DATA (ORGANIZATIONAL, RATING, FAQ, BREADCRUMB) ================= */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(instituteJsonLd) }}
      />
      <SingleInstituteClient
        slug={slug}
        initialInstitute={institute}
        initialSimilarInstitutes={similarInstitutes}
        initialRecentPosts={recentPosts}
        initialReviews={reviews}
      />
    </>
  );
}
