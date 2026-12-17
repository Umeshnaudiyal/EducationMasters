'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, CheckCircle2, Smartphone, Briefcase, LayoutGrid } from 'lucide-react';

const NAV_ITEMS = [
  {
    name: 'Home',
    href: '/',
    icon: Home,
    exact: true,
  },
  {
    name: 'Current Affair',
    href: '/category/current-affairs',
    icon: CheckCircle2,
    aliases: ['/category/current-affairs', '/category/current-affair', '/current-affairs'],
  },
  {
    name: 'Jobs',
    href: '/jobs',
    icon: Smartphone,
    aliases: ['/jobs', '/job'],
  },
  {
    name: 'Articles',
    href: '/category/articles',
    icon: Briefcase,
    aliases: ['/category/articles', '/articles', '/article'],
  },
  {
    name: 'MCQ',
    href: '/mcq-questions',
    icon: LayoutGrid,
    aliases: ['/mcq-questions', '/general-knowledge/mcq-questions'],
  },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  // Only visible on the homepage ('/') and hidden on all other pages
  if (pathname !== '/' && pathname !== '') {
    return null;
  }

  const isItemActive = (item) => {
    if (!pathname) return false;
    if (item.exact) {
      return pathname === item.href;
    }
    if (item.aliases) {
      return item.aliases.some((alias) => pathname === alias || pathname.startsWith(`${alias}/`));
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14">
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item);
          const IconComponent = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-0.5 border-r border-slate-200 last:border-r-0 transition-colors select-none no-underline ${
                active ? 'text-[#0d5ea6] bg-blue-50/40' : 'text-slate-600 hover:text-slate-900 active:bg-slate-50'
              }`}
            >
              <IconComponent
                size={18}
                strokeWidth={active ? 2.3 : 1.8}
                className={`transition-transform duration-150 ${active ? 'scale-110 text-[#0d5ea6]' : 'text-slate-600'}`}
              />
              <span
                className={`text-[10px] leading-tight mt-1 truncate max-w-full px-1 ${
                  active ? 'font-bold text-[#0d5ea6]' : 'font-medium text-slate-600'
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
