import HomeClient from '@/components/HomeClient';

export const metadata = {
  title: 'Education Masters - #1 Govt Job Prep, MCQs & Mock Tests',
  description: "India's leading platform for government jobs exam preparation. 15 Million+ students trust Education Masters for MCQs, syllabus, admit cards, results & mock tests.",
  alternates: {
    canonical: 'https://educationmasters.in/',
  },
  openGraph: {
    title: 'Education Masters - #1 Govt Job Prep, MCQs & Mock Tests',
    description: "India's leading platform for government jobs exam preparation. 15 Million+ students trust Education Masters for MCQs, syllabus, admit cards, results & mock tests.",
    url: 'https://educationmasters.in/',
    siteName: 'Education Masters',
    type: 'website',
  },
};

export default function Home() {
  return <HomeClient />;
}
