import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Providers from "@/components/Providers";
import MobileBottomNav from "@/components/MobileBottomNav";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-inter",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: true,
});

export const metadata = {
  metadataBase: new URL("https://educationmasters.in"),
  title: {
    default: "Education Masters - #1 Govt Job Prep, MCQs & Mock Tests",
  },
  description: "India's leading platform for government jobs exam preparation. 15 Million+ students trust Education Masters for MCQs, syllabus, admit cards, results & mock tests.",
  keywords: [
    "Govt Jobs 2026",
    "Sarkari Naukri",
    "Sarkari Result",
    "Admit Card 2026",
    "Govt Exam Syllabus",
    "Free Mock Tests",
    "MCQ Questions",
    "Current Affairs 2026",
    "Government Job Vacancies",
    "Education Masters",
  ],
  authors: [{ name: "Education Masters", url: "https://educationmasters.in" }],
  creator: "Education Masters",
  publisher: "Education Masters",
  applicationName: "Education Masters",
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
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
    type: "website",
    locale: "en_IN",
    url: "https://educationmasters.in/",
    siteName: "Education Masters",
    title: "Education Masters - #1 Govt Job Prep, MCQs & Mock Tests",
    description: "India's leading platform for government jobs exam preparation. 15 Million+ students trust Education Masters for MCQs, syllabus, admit cards, results & mock tests.",
    images: [
      {
        url: "https://educationmasters.in/assets/img/defaults/logo_full.png",
        width: 1200,
        height: 630,
        alt: "Education Masters - Govt Job Prep & Free Mock Tests",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Education Masters - #1 Govt Job Prep, MCQs & Mock Tests",
    description: "India's leading platform for government job exam preparation, MCQs, syllabus, admit cards, results & mock tests.",
    site: "@educationmasters",
    creator: "@educationmasters",
    images: ["https://educationmasters.in/assets/img/defaults/logo_full.png"],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/icon.png",
  },
  verification: {
    google: "r0QVWdCQTIad08D1YF3bD0SOewTyDup_jslcKSty0q4",
  },
};

const globalOrganizationAndWebsiteSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://educationmasters.in/#organization",
      "name": "Education Masters",
      "url": "https://educationmasters.in/",
      "sameAs": [
        "https://www.facebook.com/educationmasters.in",
        "https://twitter.com/educationmasters",
        "https://t.me/educationmasters"
      ],
      "logo": {
        "@type": "ImageObject",
        "@id": "https://educationmasters.in/#logo",
        "url": "https://educationmasters.in/assets/img/defaults/logo_full.png",
        "contentUrl": "https://educationmasters.in/assets/img/defaults/logo_full.png",
        "width": 1200,
        "height": 480,
        "caption": "Education Masters"
      },
      "image": {
        "@id": "https://educationmasters.in/#logo"
      },
      "contactPoint": [
        {
          "@type": "ContactPoint",
          "contactType": "Customer Support",
          "email": "support@educationmasters.in",
          "availableLanguage": ["English", "Hindi"]
        }
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://educationmasters.in/#website",
      "url": "https://educationmasters.in/",
      "name": "Education Masters",
      "inLanguage": "en-IN",
      "description": "India's leading platform for government jobs exam preparation, MCQs, Syllabus, Admit Cards, Results, Current Affairs, and Typing Tests.",
      "publisher": {
        "@id": "https://educationmasters.in/#organization"
      },
      "potentialAction": [
        {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://educationmasters.in/search?q={search_term_string}"
          },
          "query-input": "required name=search_term_string"
        }
      ]
    }
  ]
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`h-full antialiased ${inter.className} ${inter.variable}`}>
      <head>
        <meta name="google-site-verification" content="r0QVWdCQTIad08D1YF3bD0SOewTyDup_jslcKSty0q4" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://googleads.g.doubleclick.net" crossOrigin="anonymous" />
        {/* Google AdSense official global tag */}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2134983051137550"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(globalOrganizationAndWebsiteSchema) }}
        />
        {/* Google tag (gtag.js) - Google Analytics 4 */}
        <Script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-MFP32RCFW3"
          strategy="afterInteractive"
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-MFP32RCFW3');
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-white text-slate-800 font-sans selection:bg-blue-600 selection:text-white w-full max-w-full overflow-x-clip">
        <Providers>{children}</Providers>
        <MobileBottomNav />
      </body>
    </html>
  );
}
