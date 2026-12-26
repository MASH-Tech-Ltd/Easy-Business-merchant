'use client';

import Link from 'next/link';
import { Headphones } from 'lucide-react';

export default function AuthSupportButton() {
  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      <Link
        href="https://www.masheco.com/landing/contact"
        target="_self"
        rel="noopener noreferrer"
        aria-label="Need Help? Contact Support"
        className="group flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:gap-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium sm:px-4 sm:py-3 rounded-full shadow-lg transition-all cursor-pointer"
        title="Need help or facing login issues? Contact Support"
      >
        <Headphones className="w-5 h-5 shrink-0 transition-transform group-hover:rotate-12" />
        <span className="hidden sm:inline text-sm font-semibold tracking-wide pr-1">Need Help?</span>
        <span className="hidden sm:flex relative h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
        </span>
      </Link>
    </div>
  );
}
