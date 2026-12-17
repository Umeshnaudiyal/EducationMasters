export const metadata = {
  title: "Govt Exam Results 2026 - Sarkari Result, Merit List & Cut Off",
  description: "Check latest government exam results 2026, Sarkari Result announcements, scorecards, merit lists, and category-wise cut-off marks on Education Masters.",
  keywords: [
    "Govt Exam Results 2026",
    "Sarkari Result",
    "Exam Merit List",
    "Cut Off Marks",
    "SSC Result 2026",
    "UPSC Result",
    "Railway Results",
    "Bank Exam Scorecard",
    "Competitive Exam Results",
    "Education Masters",
  ],
  authors: [{ name: "Education Masters", url: "https://educationmasters.in" }],
  creator: "Education Masters",
  publisher: "Education Masters",
  alternates: {
    canonical: "https://educationmasters.in/results",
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
    title: "Govt Exam Results 2026 - Sarkari Result, Merit List & Cut Off",
    description: "Check latest government exam results 2026, Sarkari Result announcements, scorecards, merit lists, and cut-off marks on Education Masters.",
    url: "https://educationmasters.in/results",
    siteName: "Education Masters",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://educationmasters.in/assets/img/defaults/logo_full.png",
        width: 1200,
        height: 630,
        alt: "Govt Exam Results on Education Masters",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Govt Exam Results 2026 - Sarkari Result, Merit List & Cut Off",
    description: "Check latest government exam results 2026, Sarkari Result announcements, scorecards, and merit lists.",
    site: "@educationmasters",
    creator: "@educationmasters",
    images: ["https://educationmasters.in/assets/img/defaults/logo_full.png"],
  },
};

const resultsSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Govt Exam Results 2026 - Sarkari Result, Merit List & Cut Off",
  "description": "Check latest government exam results 2026, Sarkari Result announcements, scorecards, merit lists, and cut-off marks.",
  "url": "https://educationmasters.in/results",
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
        "name": "Exam Results",
        "item": "https://educationmasters.in/results"
      }
    ]
  }
};

export default function ResultsLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(resultsSchema) }}
      />
      {children}
    </>
  );
}
