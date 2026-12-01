'use client';

import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePwaInstall } from '@/hooks/usePwaInstall';

export function PwaSidebarInstallButton() {
  const { canShowInstall, promptInstall } = usePwaInstall();

  if (!canShowInstall) return null;

  return (
    <button
      type="button"
      onClick={promptInstall}
      className="w-full mb-2.5 px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-400/30 text-blue-200 hover:text-white text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
    >
      <Download className="w-3.5 h-3.5 text-blue-300" />
      <span>Get App</span>
    </button>
  );
}

export function PwaFloatingInstallButton() {
  const { canShowInstall, promptInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('pwa_floating_dismissed')) {
      setDismissed(true);
    }
  }, []);

  if (!canShowInstall || dismissed) return null;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    sessionStorage.setItem('pwa_floating_dismissed', '1');
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-4 left-4 z-40 md:hidden flex items-center gap-1.5 bg-[#0F2342] text-white pl-3.5 pr-2 py-2 rounded-full shadow-lg border border-white/15">
      <button
        type="button"
        onClick={promptInstall}
        className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-blue-300" />
        <span>Get App</span>
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        className="p-0.5 text-slate-300 hover:text-white rounded-full cursor-pointer"
        aria-label="Dismiss install prompt"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
