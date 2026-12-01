'use client';

import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported, Messaging } from 'firebase/messaging';
import { api } from './api';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let messagingInstance: Messaging | null = null;
let foregroundListenerBound = false;
let lastAttemptedUserId: string | null = null;

async function getMessagingClient(): Promise<Messaging | null> {
  if (typeof window === 'undefined') return null;
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.warn('[FCM] Missing NEXT_PUBLIC_FIREBASE_API_KEY or NEXT_PUBLIC_FIREBASE_PROJECT_ID. Restart Next.js dev server if you just edited .env.local.');
    return null;
  }

  const supported = await isSupported().catch(() => false);
  if (!supported) {
    console.warn('[FCM] Firebase Messaging is not supported in this browser context.');
    return null;
  }

  if (!messagingInstance) {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
}

export async function registerMerchantFcmToken(
  userId: string,
  options: { promptUser?: boolean } = {}
): Promise<string | null> {
  if (!userId || typeof window === 'undefined') return null;
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return null;
  if (!options.promptUser && lastAttemptedUserId === userId) return null;

  lastAttemptedUserId = userId;

  try {
    const messaging = await getMessagingClient();
    if (!messaging) return null;

    let permission = Notification.permission;
    if (permission === 'default' && options.promptUser) {
      permission = await Notification.requestPermission();
    }
    if (permission !== 'granted') {
      console.log('[FCM] Notification permission status:', permission);
      return null;
    }

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const readyRegistration = await navigator.serviceWorker.ready;
    console.log('[FCM] Service worker active:', readyRegistration?.active?.scriptURL || registration.scope);
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.warn('[FCM] Missing NEXT_PUBLIC_FIREBASE_VAPID_KEY in .env.local.');
    }

    const token = await getToken(
      messaging,
      vapidKey
        ? { vapidKey, serviceWorkerRegistration: readyRegistration || registration }
        : { serviceWorkerRegistration: readyRegistration || registration }
    );

    if (!token) return null;

    const cachedKey = `fcm_token_merchant_${userId}`;
    if (localStorage.getItem(cachedKey) !== token) {
      await api.post('/notifications/fcm-token', { token });
      localStorage.setItem(cachedKey, token);
      localStorage.setItem('fcm_active_merchant_token', token);
    }

    if (!foregroundListenerBound) {
      foregroundListenerBound = true;
      onMessage(messaging, () => {
        // Foreground notifications are handled by Socket.io when online
      });
    }

    return token;
  } catch (error: any) {
    console.warn('[FCM] Could not register merchant FCM token:', error?.message || error);
    return null;
  }
}

export async function unregisterMerchantFcmToken(): Promise<void> {
  lastAttemptedUserId = null;
  if (typeof window === 'undefined') return;
  const token = localStorage.getItem('fcm_active_merchant_token');
  if (!token) return;
  try {
    await api.delete('/notifications/fcm-token', { data: { token } });
  } catch {
    // Ignore errors during logout cleanup
  } finally {
    localStorage.removeItem('fcm_active_merchant_token');
  }
}
