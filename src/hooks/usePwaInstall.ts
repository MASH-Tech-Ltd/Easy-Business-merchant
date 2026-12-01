'use client';

import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
let globalIsMobileChrome = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  globalIsInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;

  const ua = window.navigator.userAgent || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isChrome =
    (/Chrome\//.test(ua) && !/Edg\/|EdgA\/|OPR\/|SamsungBrowser|Firefox|UCBrowser/i.test(ua)) ||
    /CriOS/.test(ua);
  globalIsMobileChrome = isMobile && isChrome;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    notifyListeners();
  });
}

export function usePwaInstall() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick((t) => t + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!globalDeferredPrompt) {
      toast('Open Chrome menu (⋮) and tap "Install app" or "Add to Home screen".');
      return;
    }
    await globalDeferredPrompt.prompt();
    const choice = await globalDeferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      globalDeferredPrompt = null;
      globalIsInstalled = true;
      notifyListeners();
    }
  }, []);

  return {
    isInstalled: globalIsInstalled,
    canShowInstall: !globalIsInstalled && globalIsMobileChrome,
    canNativeInstall: Boolean(globalDeferredPrompt),
    promptInstall,
  };
}
