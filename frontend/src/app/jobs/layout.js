export const metadata = {
  title: "Latest Govt Jobs 2026 - Sarkari Naukri & Vacancy Notifications",
  description: "Find latest government jobs 2026, Sarkari Naukri vacancies, online application forms, eligibility criteria, and state-wise recruitment updates on Education Masters.",
  keywords: [
    "Govt Jobs 2026",
    "Latest Sarkari Naukri",
    "Government Job Vacancies",
    "Central Govt Jobs",
    "State Govt Jobs",
    "Railway Recruitment 2026",
    "SSC Recruitment 2026",
    "Bank Jobs 2026",
    "Police Bharti",
    "Defense Jobs",
    "Education Masters",
  ],
  authors: [{ name: "Education Masters", url: "https://educationmasters.in" }],
  creator: "Education Masters",
  publisher: "Education Masters",
  alternates: {
    canonical: "https://educationmasters.in/jobs",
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
    title: "Latest Govt Jobs 2026 - Sarkari Naukri & Vacancy Notifications",
    description: "Find latest government jobs 2026, Sarkari Naukri vacancies, online application forms, eligibility criteria, and state-wise recruitment updates.",
    url: "https://educationmasters.in/jobs",
    siteName: "Education Masters",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://educationmasters.in/assets/img/defaults/logo_full.png",
        width: 1200,
        height: 630,
        alt: "Latest Govt Jobs on Education Masters",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Latest Govt Jobs 2026 - Sarkari Naukri & Vacancy Notifications",
    description: "Find latest government jobs 2026, Sarkari Naukri vacancies, online application forms, and recruitment updates.",
    site: "@educationmasters",
    creator: "@educationmasters",
    images: ["https://educationmasters.in/assets/img/defaults/logo_full.png"],
  },
};

const jobsSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Latest Govt Jobs 2026 - Sarkari Naukri & Vacancy Notifications",
  "description": "Find latest government jobs 2026, Sarkari Naukri vacancies, online application forms, eligibility criteria, and state-wise recruitment updates.",
  "url": "https://educationmasters.in/jobs",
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
        "name": "Govt Jobs",
        "item": "https://educationmasters.in/jobs"
      }
    ]
  }
};

export default function JobsLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobsSchema) }}
      />
      {children}
    </>
  );
}
