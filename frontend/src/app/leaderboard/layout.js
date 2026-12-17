export const metadata = {
  title: 'All-India Student Leaderboard & Top Performers',
  description: 'Check the All-India student leaderboard, top mock test rankings, accuracy badges, and weekly streaks on Education Masters.',
  alternates: {
    canonical: 'https://educationmasters.in/leaderboard/',
  },
  openGraph: {
    title: 'All-India Student Leaderboard',
    description: 'Check student rankings, accuracy scores, and top performers on Education Masters.',
    url: 'https://educationmasters.in/leaderboard/',
    siteName: 'Education Masters',
    type: 'website',
  },
};

export default function LeaderboardLayout({ children }) {
  return children;
}
