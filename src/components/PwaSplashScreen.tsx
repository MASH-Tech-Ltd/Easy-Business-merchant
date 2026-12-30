'use client';

import React, { useEffect, useState } from 'react';

export default function PwaSplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (!isStandalone) return;
    if (sessionStorage.getItem('pwa_splash_shown')) return;

    sessionStorage.setItem('pwa_splash_shown', '1');
    setVisible(true);

    const fadeTimer = setTimeout(() => setFadingOut(true), 850);
    const hideTimer = setTimeout(() => setVisible(false), 1150);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0F2342] transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center">
        <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center p-3 shadow-lg">
          <img
            src="/masheco-logo.png"
            alt="MASH ECO"
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-wider text-white">
          MASH <span className="text-[#38bdf8]">ECO</span>
        </h1>
        <div className="mt-5 w-28 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-[#38bdf8] animate-[pulse_1s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}
