'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { io, Socket } from 'socket.io-client';
import { getWsUrl } from '@/utils/api';
import { registerMerchantFcmToken, unregisterMerchantFcmToken } from '@/utils/fcm';
import FcmPermissionPrompt from '@/components/FcmPermissionPrompt';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

let globalSocket: Socket | null = null;
let currentJoinedUserId: string | null = null;

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(globalSocket);
  const [isConnected, setIsConnected] = useState(globalSocket?.connected || false);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const storedUser = localStorage.getItem('merchantUser') || sessionStorage.getItem('merchantUser');

    if (!storedUser) {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket.close();
        globalSocket = null;
      }
      if (currentJoinedUserId) {
        unregisterMerchantFcmToken();
      }
      currentJoinedUserId = null;
      setActiveUserId(null);
      setSocket(null);
      setIsConnected(false);
      return;
    }

    let user: any = null;
    try {
      user = JSON.parse(storedUser);
    } catch (e) {}
    setActiveUserId(user?._id ? String(user._id) : null);

    if (currentJoinedUserId && currentJoinedUserId !== user?._id) {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket.close();
        globalSocket = null;
      }
      currentJoinedUserId = null;
    }

    if (!globalSocket) {
      const wsUrl = getWsUrl();
      globalSocket = io(wsUrl, {
        // Next.js strips trailing slashes with a 308 redirect; requesting
        // "/socket.io" directly avoids a redirect on every polling request.
        addTrailingSlash: false,
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
      });
    }

    const currentSocket = globalSocket;
    if (!currentSocket.connected) {
      currentSocket.connect();
    }

    setSocket(currentSocket);

    const joinRooms = () => {
      if (!user?._id) return;
      if (currentJoinedUserId !== user._id) {
        currentJoinedUserId = user._id;
        currentSocket.emit('join_user_room', user._id);
        registerMerchantFcmToken(user._id);
        const tenantId = user?.tenantId || user?._id;
        if (tenantId) {
          currentSocket.emit('join_tenant_room', tenantId);
        }
      }
    };

    const onConnect = () => {
      setIsConnected(true);
      joinRooms();
    };

    const onDisconnect = () => {
      setIsConnected(false);
      currentJoinedUserId = null;
    };

    if (currentSocket.connected) {
      setIsConnected(true);
      joinRooms();
    }

    const onStoreLogoUpdated = (p: any) => {
      if (p?.logo && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('storeLogoUpdated', { detail: p.logo }));
      }
      toast.success('Store logo synced!', { id: 'store-logo-sync' });
    };
    const onStoreLogoFailed = (p: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('storeLogoUploadFailed', { detail: p }));
      }
      toast.error(p?.message || 'Failed to upload store logo', { id: 'store-logo-sync-err' });
    };
    const onThemeBannersUpdated = (p: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('themeBannersUpdated', { detail: p?.images || [] }));
      }
      toast.success('Theme banners synced!', { id: 'theme-banners-sync' });
    };
    const onThemeBannersFailed = (p: any) => {
      toast.error(p?.message || 'Failed to upload banner images', { id: 'theme-banners-sync-err' });
    };
    const onUserAvatarUpdated = (p: any) => {
      if (p?.avatar && typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('merchantUser') || sessionStorage.getItem('merchantUser');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (!p.userId || String(parsed._id) === String(p.userId)) {
              const updated = { ...parsed, avatar: p.avatar };
              const serialized = JSON.stringify(updated);
              localStorage.setItem('merchantUser', serialized);
              sessionStorage.setItem('merchantUser', serialized);
              window.dispatchEvent(new CustomEvent('merchantUserUpdated', { detail: updated }));
            }
          }
        } catch {}
      }
      toast.success('Profile avatar synced!', { id: 'user-avatar-sync' });
    };
    const onUserAvatarFailed = (p: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('userAvatarUploadFailed', { detail: p }));
      }
      toast.error(p?.message || 'Failed to upload profile avatar', { id: 'user-avatar-sync-err' });
    };

    currentSocket.on('connect', onConnect);
    currentSocket.on('disconnect', onDisconnect);
    currentSocket.on('store_logo_updated', onStoreLogoUpdated);
    currentSocket.on('store_logo_upload_failed', onStoreLogoFailed);
    currentSocket.on('theme_banners_updated', onThemeBannersUpdated);
    currentSocket.on('theme_banners_upload_failed', onThemeBannersFailed);
    currentSocket.on('user_avatar_updated', onUserAvatarUpdated);
    currentSocket.on('user_avatar_upload_failed', onUserAvatarFailed);

    return () => {
      currentSocket.off('connect', onConnect);
      currentSocket.off('disconnect', onDisconnect);
      currentSocket.off('store_logo_updated', onStoreLogoUpdated);
      currentSocket.off('store_logo_upload_failed', onStoreLogoFailed);
      currentSocket.off('theme_banners_updated', onThemeBannersUpdated);
      currentSocket.off('theme_banners_upload_failed', onThemeBannersFailed);
      currentSocket.off('user_avatar_updated', onUserAvatarUpdated);
      currentSocket.off('user_avatar_upload_failed', onUserAvatarFailed);
    };
  }, [pathname]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
      <FcmPermissionPrompt userId={activeUserId} />
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
