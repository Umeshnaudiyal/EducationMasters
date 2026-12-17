import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ToolsLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

