import React from 'react';
import { notFound } from 'next/navigation';
import SingleSyllabusClient from './SingleSyllabusClient';
import { BACKEND_URL } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { stripTitleBrandSuffix } from '@/utils/seo';

export const dynamic = 'force-dynamic';

const SITE_URL = 'https://educationmasters.in';
const SITE_NAME = 'Education Masters';
const DEFAULT_OG_IMAGE = 'https://educationmasters.in/assets/img/defaults/logo_full.png';

async function getSyllabusData(slug) {
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/${slug}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.data : null;
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching syllabus details:', err);
    return null;
  }
}

async function getRecentSyllabuses() {
  try {
    const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus?status=publish&limit=6`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.success && Array.isArray(data.data) ? data.data : [];
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching recent syllabuses:', err);
    return [];
  }
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
  const syllabus = await getSyllabusData(slug);

  if (!syllabus) {
    return {
      title: 'Syllabus Not Found',
      description: 'The requested examination syllabus was not found.',
    };
  }

  const title = stripTitleBrandSuffix(
    syllabus?.metadata?.m_title || `${syllabus.title} - Exam Pattern & Syllabus PDF`
  );
  const description =
    syllabus?.metadata?.m_desc ||
    `Download ${syllabus.title} syllabus PDF, check exam pattern, marking scheme, selection stages, and complete topic-wise guide at Education Masters.`;
  const canonicalUrl = `${SITE_URL}/syllabus/${slug}`;
  const ogImage = syllabus?.featured_media
    ? getImageUrl(syllabus.featured_media)
    : syllabus?.image || DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    keywords: syllabus?.metadata?.m_keys
      ? syllabus.metadata.m_keys.split(',').map((k) => k.trim())
      : [
          syllabus.title,
          `${syllabus.exam_name || syllabus.post || 'Govt Exam'} Syllabus 2026`,
          'Exam Pattern',
          'Marking Scheme',
          'Syllabus PDF',
        ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: 'article',
      images: [{ url: ogImage, width: 1200, height: 630, alt: syllabus.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function SingleSyllabusPage({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
  const syllabus = await getSyllabusData(slug);

  if (!syllabus) {
    notFound();
  }

  const recentSyllabuses = await getRecentSyllabuses();
  const canonicalUrl = `${SITE_URL}/syllabus/${slug}`;
  const ogImage = syllabus?.featured_media
    ? getImageUrl(syllabus.featured_media)
    : syllabus?.image || DEFAULT_OG_IMAGE;

  // 1. Breadcrumb JSON-LD
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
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
        name: 'Syllabus',
        item: `${SITE_URL}/syllabus`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: syllabus.title,
        item: canonicalUrl,
      },
    ],
  };

  // 2. Article JSON-LD
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    headline: syllabus.title,
    description: syllabus?.metadata?.m_desc || `Exam syllabus, pattern and marking scheme for ${syllabus.title}`,
    image: [ogImage],
    datePublished: syllabus.created_at || new Date().toISOString(),
    dateModified: syllabus.updated_at || syllabus.created_at || new Date().toISOString(),
    author: {
      '@type': 'Organization',
      name: 'Education Masters',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Education Masters',
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_OG_IMAGE,
      },
    },
  };

  // 3. FAQ JSON-LD (if FAQs present)
  let faqJsonLd = null;
  if (Array.isArray(syllabus?.faqs) && syllabus.faqs.length > 0) {
    faqJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: syllabus.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      <SingleSyllabusClient syllabus={syllabus} recentSyllabuses={recentSyllabuses} />
    </>
  );
}

