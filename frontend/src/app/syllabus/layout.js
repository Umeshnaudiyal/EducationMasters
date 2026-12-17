export const metadata = {
  title: "Govt Exam Syllabus 2026 - Subject-wise Syllabus & Exam Pattern",
  description: "Download latest government exam syllabus 2026, exam patterns, subject-wise marking schemes, and preparation guides for SSC, UPSC, Banking, and Railways.",
  keywords: [
    "Exam Syllabus 2026",
    "Govt Exam Syllabus",
    "SSC Syllabus 2026",
    "UPSC Syllabus",
    "Railway Exam Pattern",
    "Bank PO Syllabus",
    "Competitive Exam Syllabus",
    "Exam Marking Scheme",
    "Education Masters",
  ],
  authors: [{ name: "Education Masters", url: "https://educationmasters.in" }],
  creator: "Education Masters",
  publisher: "Education Masters",
  alternates: {
    canonical: "https://educationmasters.in/syllabus",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Govt Exam Syllabus 2026 - Subject-wise Syllabus & Exam Pattern",
    description: "Download latest government exam syllabus 2026, exam patterns, subject-wise marking schemes, and preparation guides for competitive exams.",
    url: "https://educationmasters.in/syllabus",
    siteName: "Education Masters",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://educationmasters.in/assets/img/defaults/logo_full.png",
        width: 1200,
        height: 630,
        alt: "Govt Exam Syllabus on Education Masters",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Govt Exam Syllabus 2026 - Subject-wise Syllabus & Exam Pattern",
    description: "Download latest government exam syllabus 2026, exam patterns, subject-wise marking schemes, and preparation guides.",
    site: "@educationmasters",
    creator: "@educationmasters",
    images: ["https://educationmasters.in/assets/img/defaults/logo_full.png"],
  },
};

const syllabusSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Govt Exam Syllabus 2026 - Subject-wise Syllabus & Exam Pattern",
  "description": "Download latest government exam syllabus 2026, exam patterns, subject-wise marking schemes, and preparation guides for SSC, UPSC, Banking, and Railways.",
  "url": "https://educationmasters.in/syllabus",
  "publisher": {
    "@type": "Organization",
    "name": "Education Masters",
    "url": "https://educationmasters.in/",
    "logo": "https://educationmasters.in/assets/img/defaults/logo_full.png"
  },
  "breadcrumb": {
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://educationmasters.in/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Exam Syllabus",
        "item": "https://educationmasters.in/syllabus"
      }
    ]
  }
};

export default function SyllabusLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(syllabusSchema) }}
      />
      {children}
    </>
  );
}
