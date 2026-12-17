export const metadata = {
  title: "Admit Cards 2026 - Download Hall Tickets & Call Letters Online",
  description: "Download latest government exam admit cards 2026, hall tickets, call letters, exam center details, and shift schedules online on Education Masters.",
  keywords: [
    "Admit Cards 2026",
    "Download Hall Ticket",
    "Govt Exam Call Letter",
    "SSC Admit Card 2026",
    "UPSC Admit Card",
    "Railway Hall Ticket",
    "Bank Exam Admit Card",
    "Sarkari Admit Card",
    "Education Masters",
  ],
  authors: [{ name: "Education Masters", url: "https://educationmasters.in" }],
  creator: "Education Masters",
  publisher: "Education Masters",
  alternates: {
    canonical: "https://educationmasters.in/admit-cards",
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
    title: "Admit Cards 2026 - Download Hall Tickets & Call Letters Online",
    description: "Download latest government exam admit cards 2026, hall tickets, call letters, exam center details, and shift schedules online on Education Masters.",
    url: "https://educationmasters.in/admit-cards",
    siteName: "Education Masters",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://educationmasters.in/assets/img/defaults/logo_full.png",
        width: 1200,
        height: 630,
        alt: "Govt Exam Admit Cards on Education Masters",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Admit Cards 2026 - Download Hall Tickets & Call Letters Online",
    description: "Download latest government exam admit cards 2026, hall tickets, call letters, and exam dates.",
    site: "@educationmasters",
    creator: "@educationmasters",
    images: ["https://educationmasters.in/assets/img/defaults/logo_full.png"],
  },
};

const admitCardsSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Admit Cards 2026 - Download Hall Tickets & Call Letters Online",
  "description": "Download latest government exam admit cards 2026, hall tickets, call letters, exam center details, and shift schedules online.",
  "url": "https://educationmasters.in/admit-cards",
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
        "name": "Admit Cards",
        "item": "https://educationmasters.in/admit-cards"
      }
    ]
  }
};

export default function AdmitCardsLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(admitCardsSchema) }}
      />
      {children}
    </>
  );
}
