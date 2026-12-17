'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import HeroSection from '@/components/HeroSection';
import CategoriesSection from '@/components/CategoriesSection';
import LiveUpdatesFeed from '@/components/LiveUpdatesFeed';
import AboutSection from '@/components/AboutSection';
import SubscriptionBanner from '@/components/SubscriptionBanner';
import Footer from '@/components/Footer';
import { TypingTestModal } from '@/components/Modals';

export default function HomeClient() {
  const [isTypingModalOpen, setIsTypingModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-blue-600 selection:text-white w-full max-w-full overflow-x-clip pb-14 md:pb-0">
      {/* 1. Glass Nav Header with Predictive Search */}
      <Header />

      {/* 2. Live Announcement Ticker */}
      <LiveTicker />

      {/* 3. Main Content Sections */}

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Hero section */}
        <HeroSection />

        {/* Popular Categories Grid */}
        <CategoriesSection />

        {/* Leaderboard Ad + Latest Sarkari Naukri + Subject MCQs */}
        <LiveUpdatesFeed />

        {/* About EducationMasters Section & Products */}
        <AboutSection />

        {/* Reusable Compact Updates & Newsletter Subscription Banner */}
        <SubscriptionBanner />
      </main>

      {/* 4. Footer */}
      <Footer />

      {/* 5. Modals */}
      <TypingTestModal
        isOpen={isTypingModalOpen}
        onClose={() => setIsTypingModalOpen(false)}
      />
    </div>
  );
}
