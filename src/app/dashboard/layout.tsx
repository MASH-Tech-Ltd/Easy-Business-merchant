"use client";

import { getOptimizedImageUrl, getAvatarImageUrl } from '@/utils/imageOptimizer';

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  ListTree,
  Users,
  Truck,
  Store,
  BarChart2,
  Gift,
  Coins,
  Palette,
  Paintbrush,
  LayoutTemplate,
  Smartphone,
  Star,
  Tag,
  BadgeCheck,
  RefreshCw,
  Boxes,
  UserCog,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  PhoneOff,
  Handshake,
  ChevronRight,
  Globe,
  Key,
  LifeBuoy,
  AlertTriangle,
  AlertCircle,
  Clock,
  Menu,
  X,
  Banknote,
  Bell,
  Activity,
  LogOut,
  Eye,
  ClipboardPlus,
  MessageSquare,
} from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import { api } from "@/utils/api";
import { useSocket } from "@/context/SocketContext";
import NotificationBell from "@/components/NotificationBell";
import DemoVideoFloatingButton, { extractYouTubeId } from "@/components/DemoVideoFloatingButton";
import { PwaSidebarInstallButton, PwaFloatingInstallButton } from "@/components/PwaInstallButton";
import {
  PendingOrderAlertModal,
  PendingOrderPreview,
} from "@/components/PendingOrderAlertModal";
import { FaYoutube } from "react-icons/fa";

const Badge = ({
  children,
  type = "NEW",
}: {
  children: React.ReactNode;
  type?: "NEW" | "BETA" | "COUNT" | "OPEN";
}) => (
  <span
    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ml-auto leading-none ${
      type === "BETA" || type === "NEW"
        ? "bg-white/10 text-slate-200 border border-white/15"
        : type === "COUNT" || type === "OPEN"
          ? "bg-red-500 text-white min-w-[20px] text-center rounded-full px-2"
          : "bg-blue-600 text-white"
    }`}
  >
    {children}
  </span>
);

let audioCtx: AudioContext | null = null;
if (typeof window !== "undefined") {
  const unlockAudio = () => {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) {
        audioCtx = new AC();
        audioCtx.resume();
      }
    }
    window.removeEventListener("click", unlockAudio);
  };
  window.addEventListener("click", unlockAudio);
}

const playNotificationSound = () => {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.1);

    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.5);
  } catch (e) {
    console.error("Audio play error", e);
  }
};

const SidebarItem = ({ item, pathname }: { item: any; pathname: string }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (item.subItems) {
    const isActive = item.subItems.some(
      (sub: any) =>
        pathname === sub.path || pathname.startsWith(sub.path + "/"),
    );

    useEffect(() => {
      if (isActive) setIsExpanded(true);
    }, [isActive]);

    return (
      <div className="flex flex-col gap-0.5">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`flex items-center px-3 py-2 w-full rounded-lg text-sm transition-colors group ${
            isActive
              ? "bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 text-white font-medium"
              : "text-slate-300 hover:bg-white/5 hover:text-white"
          }`}
        >
          <item.icon
            className={`w-5 h-5 mr-3 ${isActive ? "text-white" : "text-slate-400 group-hover:text-white"}`}
          />
          <span>{item.name}</span>
          <ChevronRight
            className={`w-4 h-4 ml-auto text-slate-400 transition-transform ${isExpanded ? "rotate-90" : ""}`}
          />
        </button>
        {isExpanded && (
          <div className="flex flex-col gap-0.5 pl-11 pr-2 py-1">
            {item.subItems.map((sub: any) => {
              const subActive = pathname === sub.path;
              return (
                <Link
                  key={sub.name}
                  href={sub.path}
                  className={`flex items-center px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    subActive
                      ? "bg-blue-600 text-white font-medium"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>{sub.name}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const isActive = pathname === item.path;

  if (item.isActive === false) {
    return (
      <button
        onClick={(e) => {
          e.preventDefault();
          toast(item.message || "It will be available very soon", {
            icon: "🔒",
          });
        }}
        className={`flex items-center px-3 py-2 rounded-lg text-sm transition-colors group text-slate-500 cursor-not-allowed`}
      >
        <item.icon
          className={`w-5 h-5 mr-3 text-slate-500 group-hover:text-slate-400`}
        />
        <span>{item.name}</span>
        {item.badge && (
          <Badge type={item.badgeType || item.badge}>{item.badge}</Badge>
        )}
        {item.hasArrow && (
          <ChevronRight className="w-4 h-4 ml-auto text-slate-500" />
        )}
      </button>
    );
  }

  return (
    <Link
      href={item.path}
      className={`flex items-center px-3 py-2 rounded-lg text-sm transition-colors group ${
        isActive
          ? "bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 text-white font-medium"
          : "text-slate-300 hover:bg-white/5 hover:text-white"
      }`}
    >
      <item.icon
        className={`w-5 h-5 mr-3 ${isActive ? "text-white" : "text-slate-400 group-hover:text-white"}`}
      />
      <span>{item.name}</span>
      {item.badge && (
        <Badge type={item.badgeType || item.badge}>{item.badge}</Badge>
      )}
      {item.hasArrow && (
        <ChevronRight className="w-4 h-4 ml-auto text-slate-500" />
      )}
    </Link>
  );
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [merchantUser, setMerchantUser] = useState<any>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isAccountFrozen, setIsAccountFrozen] = useState(false);
  const [storeStatus, setStoreStatus] = useState<string>("active");
  const [currentPlan, setCurrentPlan] = useState<string>("");
  const [fullSubscription, setFullSubscription] = useState<any>(null);
  const [subscriptionExpired, setSubscriptionExpired] = useState(false);
  const [openTicketsCount, setOpenTicketsCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [pendingAlertOpen, setPendingAlertOpen] = useState(false);
  const [pendingOrderCount, setPendingOrderCount] = useState(0);
  const [pendingOrderPreviews, setPendingOrderPreviews] = useState<PendingOrderPreview[]>([]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [profileMenuOpen]);

  const [referralPoints, setReferralPoints] = useState<number | null>(null);
  const [sidebarMenu, setSidebarMenu] = useState<any[] | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("publicSettings");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed.sidebarMenu)) return parsed.sidebarMenu;
        }
      } catch {}
    }
    return null;
  });
  const [demoVideos, setDemoVideos] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("publicSettings");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed.demoVideos)) return parsed.demoVideos;
        }
      } catch {}
    }
    return [];
  });
  const [demoVideosMasterEnabled, setDemoVideosMasterEnabled] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("publicSettings");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.demoVideosMasterEnabled !== undefined) return Boolean(parsed.demoVideosMasterEnabled);
        }
      } catch {}
    }
    return true;
  });
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);

  // Active page demo video check for top navbar quick access
  const currentDemoVideo = useMemo(() => {
    if (!demoVideosMasterEnabled || !Array.isArray(demoVideos) || demoVideos.length === 0) {
      return null;
    }
    let match = demoVideos.find((v) => v.path === pathname);
    if (!match && pathname !== "/dashboard") {
      match = demoVideos.find(
        (v) => v.path !== "/dashboard" && (pathname === v.path || pathname.startsWith(v.path + "/"))
      );
    }
    if (!match && pathname === "/dashboard") {
      match = demoVideos.find((v) => v.path === "/dashboard");
    }
    if (!match || !match.isActive || !extractYouTubeId(match.youtubeUrl)) {
      return null;
    }
    return match;
  }, [demoVideos, demoVideosMasterEnabled, pathname]);

  const fetchReferralPoints = async () => {
    try {
      const res = await api.get("/referrals/merchant/my-referral");
      if (res.data?.data?.wallet?.usablePoints !== undefined) {
        setReferralPoints(res.data.data.wallet.usablePoints);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleNotificationUpdate = (e: any) => {
      setUnreadNotifications(e.detail);
    };
    window.addEventListener(
      "notificationCountUpdate",
      handleNotificationUpdate,
    );
    return () =>
      window.removeEventListener(
        "notificationCountUpdate",
        handleNotificationUpdate,
      );
  }, []);

  // Close sidebar when route changes on mobile
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Initial load of public settings (demo videos & sidebar status)
  useEffect(() => {
    const fetchPublicSettings = async () => {
      try {
        const res = await api.get("/system/public-settings");
        if (res.data?.data) {
          const fresh = res.data.data;
          const cachedStr = typeof window !== "undefined" ? localStorage.getItem("publicSettings") : null;
          if (typeof window !== "undefined") {
            localStorage.setItem("publicSettings", JSON.stringify(fresh));
          }

          if (!cachedStr) {
            if (fresh.sidebarMenu) setSidebarMenu(fresh.sidebarMenu);
            if (fresh.demoVideos) setDemoVideos(fresh.demoVideos);
            if (fresh.demoVideosMasterEnabled !== undefined) {
              setDemoVideosMasterEnabled(fresh.demoVideosMasterEnabled);
            }
          } else {
            try {
              const cached = JSON.parse(cachedStr);
              if (fresh.sidebarMenu && JSON.stringify(cached.sidebarMenu) !== JSON.stringify(fresh.sidebarMenu)) {
                setSidebarMenu(fresh.sidebarMenu);
              }
              if (fresh.demoVideos && JSON.stringify(cached.demoVideos) !== JSON.stringify(fresh.demoVideos)) {
                setDemoVideos(fresh.demoVideos);
              }
              if (fresh.demoVideosMasterEnabled !== undefined && cached.demoVideosMasterEnabled !== fresh.demoVideosMasterEnabled) {
                setDemoVideosMasterEnabled(fresh.demoVideosMasterEnabled);
              }
            } catch {
              if (fresh.sidebarMenu) setSidebarMenu(fresh.sidebarMenu);
              if (fresh.demoVideos) setDemoVideos(fresh.demoVideos);
              if (fresh.demoVideosMasterEnabled !== undefined) {
                setDemoVideosMasterEnabled(fresh.demoVideosMasterEnabled);
              }
            }
          }
        }
      } catch (err) {
      } finally {
        setIsSettingsLoaded(true);
      }
    };

    fetchPublicSettings();
  }, []);

  const { socket, isConnected: isSocketConnected } = useSocket();

  useEffect(() => {
    if (!isAuthenticated || !socket) return;

    const fetchTicketsCount = async () => {
      try {
        const res = await api.get("/support/my-tickets");
        const openTickets = res.data.data.filter(
          (t: any) => t.status === "OPEN" || t.status === "PENDING",
        );
        setOpenTicketsCount(openTickets.length);
      } catch (err) {}
    };

    fetchTicketsCount();

    const handleAccountStatus = async () => {
      try {
        const res = await api.get("/tenants/my-store");
        const status = res.data?.data?.status;
        if (status === "banned") {
          handleBanned();
          return;
        }
        setStoreStatus(status || "active");
        setIsAccountFrozen(status === "suspended");
      } catch (e: any) {
        if (
          e?.response?.status === 403 &&
          e?.response?.data?.code === "ACCOUNT_BANNED"
        ) {
          handleBanned();
        }
      }
    };

    const handleBanned = () => {
      localStorage.removeItem("merchantUser");
      sessionStorage.removeItem("merchantUser");
      // Proxy clears auth cookies on logout even if backend rejects the call
      api
        .post("/auth/logout")
        .catch(() => {})
        .finally(() => {
          window.location.href = "/login?banned=1";
        });
    };

    const handleDeleted = () => {
      localStorage.removeItem("merchantUser");
      sessionStorage.removeItem("merchantUser");
      api
        .post("/auth/logout")
        .catch(() => {})
        .finally(() => {
          window.location.href = "/login";
        });
    };

    const handleSubscriptions = () => {
      window.dispatchEvent(new Event("dashboard:refresh"));
    };

    const handleNewOrder = (order: any) => {
      playNotificationSound();
      toast.success(
        `New order received from ${order.customerName || "a customer"}!`,
        { duration: 4000 },
      );
      window.dispatchEvent(new Event("dashboard:refresh"));
    };

    socket.on("refresh_tickets", fetchTicketsCount);
    socket.on("account_status_changed", handleAccountStatus);
    socket.on("account_banned", handleBanned);
    socket.on("account_deleted", handleDeleted);
    socket.on("refresh_subscriptions", handleSubscriptions);
    socket.on("new_order", handleNewOrder);

    return () => {
      socket.off("refresh_tickets", fetchTicketsCount);
      socket.off("account_status_changed", handleAccountStatus);
      socket.off("account_banned", handleBanned);
      socket.off("account_deleted", handleDeleted);
      socket.off("refresh_subscriptions", handleSubscriptions);
      socket.off("new_order", handleNewOrder);
    };
  }, [isAuthenticated, socket]);

  // Fallback to sockets: periodically re-check store status so a ban or deletion logs the merchant out automatically.
  // Socket events (account_status_changed / account_banned / account_deleted) are the primary signal,
  // so while the socket is connected we only poll rarely. Checks are throttled to avoid request bursts.
  useEffect(() => {
    if (!isAuthenticated) return;
    let lastCheck = Date.now();
    const MIN_GAP_MS = 30000;
    const checkStatus = async (force = false) => {
      const now = Date.now();
      if (!force && now - lastCheck < MIN_GAP_MS) return;
      lastCheck = now;
      try {
        const res = await api.get("/tenants/my-store");
        const status = res.data?.data?.status;
        if (!res.data?.data) {
          localStorage.removeItem("merchantUser");
          sessionStorage.removeItem("merchantUser");
          window.location.href = "/login";
          return;
        }
        setStoreStatus(status || "active");
        setIsAccountFrozen(status === "suspended");
      } catch (e: any) {
        if (
          e?.response?.status === 403 &&
          e?.response?.data?.code === "ACCOUNT_BANNED"
        ) {
          localStorage.removeItem("merchantUser");
          sessionStorage.removeItem("merchantUser");
          window.location.href = "/login?banned=1";
        } else if (
          e?.response?.status === 404 ||
          e?.response?.status === 401 ||
          e?.response?.data?.code === "ACCOUNT_DELETED"
        ) {
          localStorage.removeItem("merchantUser");
          sessionStorage.removeItem("merchantUser");
          window.location.href = "/login";
        }
      }
    };
    // Connected socket => 2 min safety net; disconnected => 30s fallback
    const interval = setInterval(
      () => checkStatus(true),
      isSocketConnected ? 120000 : 30000,
    );
    const onFocus = () => checkStatus();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [isAuthenticated, isSocketConnected]);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [merchantUser?.avatar?.secure_url]);

  useEffect(() => {
    const handleMerchantUserUpdated = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setMerchantUser(customEvent.detail);
        setAvatarLoadError(false);
        return;
      }
      try {
        const stored =
          localStorage.getItem("merchantUser") ||
          sessionStorage.getItem("merchantUser");
        if (stored) {
          setMerchantUser(JSON.parse(stored));
          setAvatarLoadError(false);
        }
      } catch {}
    };
    window.addEventListener("merchantUserUpdated", handleMerchantUserUpdated);
    return () => {
      window.removeEventListener("merchantUserUpdated", handleMerchantUserUpdated);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    const syncFreshUser = async () => {
      try {
        const res = await api.get("/users/me");
        const freshUser = res.data?.data;
        if (!cancelled && freshUser && freshUser.role === "tenant_admin") {
          const serialized = JSON.stringify(freshUser);
          localStorage.setItem("merchantUser", serialized);
          sessionStorage.setItem("merchantUser", serialized);
          setMerchantUser(freshUser);
        }
      } catch {
        // Ignore transient network errors; cached user stays active
      }
    };
    syncFreshUser();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    const storedUser =
      localStorage.getItem("merchantUser") ||
      sessionStorage.getItem("merchantUser");
    if (!storedUser) {
      router.push("/login");
    } else {
      try {
        const user = JSON.parse(storedUser);
        if (user.role !== "tenant_admin") {
          localStorage.removeItem("merchantUser");
          sessionStorage.removeItem("merchantUser");
          router.push("/login");
          return;
        }
        // Keep both storages synced
        localStorage.setItem("merchantUser", storedUser);
        sessionStorage.setItem("merchantUser", storedUser);
        setMerchantUser(user);
        setIsAuthenticated(true);
      } catch (e) {
        console.error("Error parsing user data", e);
        localStorage.removeItem("merchantUser");
        sessionStorage.removeItem("merchantUser");
        router.push("/login");
      }
    }
  }, [router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const isFreshLogin = sessionStorage.getItem("showPendingOrderAlert") === "1";
    const alreadyShownInSession = sessionStorage.getItem("pendingOrderAlertShownInSession") === "1";
    if (!isFreshLogin && alreadyShownInSession) return;

    sessionStorage.removeItem("showPendingOrderAlert");
    sessionStorage.setItem("pendingOrderAlertShownInSession", "1");

    const checkPendingOrders = async () => {
      try {
        const res = await api.get("/orders/my-orders", {
          params: { page: 1, limit: 3, status: "pending" },
        });
        const list: PendingOrderPreview[] = res.data?.data || [];
        const totalPending = Number(res.data?.meta?.total ?? list.length);
        if (totalPending > 0) {
          setPendingOrderCount(totalPending);
          setPendingOrderPreviews(list);
          setPendingAlertOpen(true);
        }
      } catch (err) {
        console.error("Failed to check pending orders on login:", err);
      }
    };

    checkPendingOrders();
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      const fetchSubscription = async () => {
        try {
          const res = await api.get("/tenants/my-store");
          const st = res.data?.data?.status;
          if (!st || st === "banned") {
            localStorage.removeItem("merchantUser");
            sessionStorage.removeItem("merchantUser");
            window.location.href = st === "banned" ? "/login?banned=1" : "/login";
            return;
          }
          setStoreStatus(st || "active");
          setIsAccountFrozen(st === "suspended");
        } catch (e: any) {
          if (
            e?.response?.status === 404 ||
            e?.response?.status === 401 ||
            e?.response?.data?.code === "ACCOUNT_DELETED"
          ) {
            localStorage.removeItem("merchantUser");
            sessionStorage.removeItem("merchantUser");
            window.location.href = "/login";
            return;
          }
        }
        try {
          const res = await api.get("/subscriptions/my-subscription");
          const sub = res.data?.data;
          if (sub) {
            setFullSubscription(sub);
            setSubscriptionExpired(false);
            if (sub.packageId?.name) {
              setCurrentPlan(sub.packageId.name);
            } else if (sub.isTrial) {
              setCurrentPlan("Free Trial");
            }
          } else {
            setSubscriptionExpired(true);
            try {
              const lastRes = await api.get(
                "/subscriptions/my-subscription?includeExpired=true",
              );
              const lastSub = lastRes.data?.data;
              if (lastSub) {
                setFullSubscription({ ...lastSub, status: "expired" });
                setCurrentPlan(
                  lastSub.isTrial
                    ? "Free Trial (Expired)"
                    : `${lastSub.packageId?.name || "Plan"} (Expired)`,
                );
              } else {
                setCurrentPlan("No Active Plan");
              }
            } catch {
              setCurrentPlan("No Active Plan");
            }
          }
        } catch (error) {
          console.error("Error fetching subscription in layout", error);
        }
      };
      fetchSubscription();
      fetchReferralPoints();

      const handlePointsUpdate = () => fetchReferralPoints();
      window.addEventListener("referralPointsUpdate", handlePointsUpdate);
      window.addEventListener("focus", handlePointsUpdate);
      return () => {
        window.removeEventListener("referralPointsUpdate", handlePointsUpdate);
        window.removeEventListener("focus", handlePointsUpdate);
      };
    }
  }, [isAuthenticated]);

  if (!isAuthenticated || !isSettingsLoaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const getSidebarItemProps = (
    id: string,
    defaultBadge?: string,
    defaultBadgeType?: string,
  ) => {
    const config = sidebarMenu?.find((item) => item.id === id);
    if (!config)
      return {
        badge: defaultBadge,
        badgeType: defaultBadgeType,
        isActive: true,
        message: "",
      };
    return {
      badge:
        config.badge && config.badge !== "none"
          ? config.badge.toUpperCase()
          : undefined,
      badgeType:
        config.badge && config.badge !== "none"
          ? config.badge.toUpperCase()
          : undefined,
      isActive: config.isActive,
      message: config.message || "",
    };
  };

  const navGroups = [
    {
      items: [
        { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
        { name: "Orders", path: "/dashboard/orders", icon: ShoppingBag },
        {
          name: "Manual Order",
          path: "/dashboard/manual-orders",
          icon: ClipboardPlus,
          ...getSidebarItemProps("manualOrders", "NEW", "NEW"),
        },
        { name: "Products", path: "/dashboard/products", icon: Package },
        { name: "Categories", path: "/dashboard/categories", icon: ListTree },
        { name: "Discount & Coupons", path: "/dashboard/coupons", icon: Tag },
        { name: "Customers", path: "/dashboard/customers", icon: Users },
        {
          name: "Courier",
          path: "/dashboard/courier-automation",
          icon: Truck,
          ...getSidebarItemProps("courier"),
        },
        {
          name: "Fraud Check",
          path: "/dashboard/fraud-check",
          icon: ShieldCheck,
          ...getSidebarItemProps("fraudCheck"),
        },
        {
          name: "Checkout Leads",
          path: "/dashboard/checkout-leads",
          icon: Users,
          ...getSidebarItemProps("checkoutLeads"),
        },
        {
          name: "Blocked Phones",
          path: "/dashboard/blocked-phones",
          icon: PhoneOff,
        },
        {
          name: "Notifications",
          path: "/dashboard/notifications",
          icon: Bell,
          badge:
            unreadNotifications > 0
              ? unreadNotifications > 99
                ? "99+"
                : String(unreadNotifications)
              : undefined,
          badgeType: "COUNT",
        },
        {
          name: "SMS Alerts",
          path: "/dashboard/sms-alerts",
          icon: MessageSquare,
        },
      ],
    },
    {
      title: "Shop & Growth",
      items: [
        {
          name: "Impressions & Clicks",
          path: "/dashboard/impressions",
          icon: Eye
        },
        { name: "Analytics", path: "/dashboard/analytics", icon: BarChart2 },
        {
          name: "Tracking & Pixels",
          path: "/dashboard/pixels",
          icon: Activity,
        },
        { name: "Themes", path: "/dashboard/themes", icon: Palette },
        {
          name: "Landing Pages",
          path: "/dashboard/landing-pages",
          icon: LayoutTemplate,
          badge: "NEW",
          badgeType: "NEW",
        },
        {
          name: "Refer & Earn (৳)",
          path: "/dashboard/refer-and-earn",
          icon: Gift,
          badge: referralPoints !== null ? `${referralPoints} PTS` : "20 PTS",
          badgeType: "NEW",
        },
      ],
    },
    {
      title: "Settings",
      items: [
        { name: "Profile", path: "/dashboard/profile", icon: UserCog },
        {
          name: "Security & 2FA",
          path: "/dashboard/security",
          icon: ShieldCheck,
        },
        { name: "Domain", path: "/dashboard/domain", icon: Globe },
        {
          name: "API Keys",
          path: "/dashboard/api-keys",
          icon: Key,
          ...getSidebarItemProps("apiKeys"),
        },
        {
          name: "Payment Methods",
          path: "/dashboard/payment-methods",
          icon: Banknote,
        },
        {
          name: "Support",
          path: "/dashboard/support",
          icon: LifeBuoy,
          badge: openTicketsCount > 0 ? String(openTicketsCount) : undefined,
          badgeType: "OPEN",
        },
        {
          name: "Subscription",
          icon: CreditCard,
          subItems: [
            { name: "My Plan", path: "/dashboard/subscription" },
            { name: "Resource Usage", path: "/dashboard/resources" },
            { name: "Add-ons", path: "/dashboard/subscription/addons" },
            {
              name: "Payment History",
              path: "/dashboard/subscription/payment",
            },
            // { name: 'Make Payment', path: '/dashboard/subscription/payment?tab=manual' }
          ],
        },
      ],
    },
  ];

  let banner = null;
  if (subscriptionExpired) {
    const isTrial = fullSubscription?.isTrial;
    banner = (
      <div className="bg-red-50 text-red-600 px-4 py-2 flex items-center justify-center gap-2 border-b border-red-100 text-sm font-medium z-50">
        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
        <span>
          {isTrial
            ? "⏱️ Your free trial has ended."
            : "🔴 Your subscription has expired."}{" "}
          Your store is currently <strong>offline</strong>.
        </span>
        <Link
          href="/dashboard/subscription"
          className="underline font-bold ml-2 hover:text-red-700 whitespace-nowrap"
        >
          {isTrial ? "Upgrade Now" : "Subscribe Now"}
        </Link>
      </div>
    );
  } else if (fullSubscription) {
    // Determine whether the subscription has an active renewal or valid extension
    const isRenewedOrExtended = Boolean(
      fullSubscription.isRenewed ||
      (fullSubscription.extendedEndDate && new Date(fullSubscription.extendedEndDate).getTime() > new Date(fullSubscription.endDate).getTime()) ||
      (fullSubscription.renewalEndDate && new Date(fullSubscription.renewalEndDate).getTime() > new Date(fullSubscription.endDate).getTime())
    );

    // Use the extended/renewal date if renewed or extended, otherwise fallback to cycle endDate
    const effectiveEnd = (isRenewedOrExtended && (fullSubscription.extendedEndDate || fullSubscription.renewalEndDate))
      ? new Date(fullSubscription.extendedEndDate || fullSubscription.renewalEndDate)
      : new Date(fullSubscription.endDate);

    const now = new Date();
    const isCurrentlyCovered = effectiveEnd.getTime() > now.getTime();

    const daysLeft = Math.max(
      0,
      Math.ceil((effectiveEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );

    const renderSubscriptionBanner = (
      variant: "red" | "amber" | "orange",
      message: React.ReactNode,
      ctaLabel: string,
    ) => {
      const styles = {
        red: {
          wrapper: "bg-red-50/95 text-red-700 border-red-200/80",
          icon: "text-red-500",
          cta: "bg-red-600 text-white hover:bg-red-700",
        },
        amber: {
          wrapper: "bg-amber-50/95 text-amber-800 border-amber-200/80",
          icon: "text-amber-500",
          cta: "bg-amber-600 text-white hover:bg-amber-700",
        },
        orange: {
          wrapper: "bg-orange-50/95 text-orange-800 border-orange-200/80",
          icon: "text-orange-500",
          cta: "bg-orange-600 text-white hover:bg-orange-700",
        },
      }[variant];

      return (
        <div
          className={`${styles.wrapper} px-3 py-2.5 sm:px-4 sm:py-2 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 border-b text-xs sm:text-sm font-medium z-30`}
        >
          <div className="flex items-start sm:items-center justify-center gap-1.5 sm:gap-2 text-center sm:text-left leading-relaxed sm:leading-normal">
            <AlertTriangle
              className={`w-4 h-4 flex-shrink-0 mt-0.5 sm:mt-0 ${styles.icon}`}
            />
            <span>{message}</span>
          </div>
          <Link
            href="/dashboard/subscription"
            className={`${styles.cta} inline-flex items-center justify-center px-3.5 py-1 rounded-full text-xs font-semibold shadow-xs transition-colors whitespace-nowrap flex-shrink-0`}
          >
            {ctaLabel}
          </Link>
        </div>
      );
    };

    if (
      !isCurrentlyCovered ||
      fullSubscription.status === "expired" ||
      fullSubscription.status === "cancelled"
    ) {
      banner = renderSubscriptionBanner(
        "red",
        <>
          {fullSubscription.isTrial
            ? "Your free trial has ended."
            : "Your subscription has expired."}{" "}
          Your store is currently <strong>offline</strong>.
        </>,
        fullSubscription.isTrial ? "Upgrade Now" : "Subscribe Now",
      );
    } else if (!isRenewedOrExtended && daysLeft <= 5 && fullSubscription.isTrial) {
      banner = renderSubscriptionBanner(
        "amber",
        <>
          Your free trial expires in{" "}
          <strong>
            {daysLeft} {daysLeft === 1 ? "day" : "days"}
          </strong>
          . Upgrade now to keep your store live after the trial.
        </>,
        "View Plans",
      );
    } else if (!isRenewedOrExtended && daysLeft <= 5 && !fullSubscription.isTrial) {
      banner = renderSubscriptionBanner(
        "orange",
        <>
          Your subscription expires in{" "}
          <strong>
            {daysLeft} {daysLeft === 1 ? "day" : "days"}
          </strong>
          . Renew now to avoid any downtime.
        </>,
        "Renew Now",
      );
    } else if (isRenewedOrExtended && daysLeft <= 5 && !fullSubscription.isTrial) {
      banner = renderSubscriptionBanner(
        "orange",
        <>
          Your extended subscription period ends in{" "}
          <strong>
            {daysLeft} {daysLeft === 1 ? "day" : "days"}
          </strong>
          . Renew now to avoid any downtime.
        </>,
        "Renew Now",
      );
    }
  }

  return (
    <div className="flex h-screen bg-gray-50 text-gray-800 font-sans overflow-hidden">
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-900/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] flex-shrink-0 border-r border-[#122846] bg-[#122846] flex flex-col h-full overflow-hidden transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/10 flex-shrink-0">
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-2">
              <img
                src="/masheco-logo.png"
                alt="MASH ECO"
                className="w-8 h-8 object-contain"
              />
              <h1 className="text-2xl font-righteous text-white tracking-tight leading-none mt-0.5">
                MASH ECO
              </h1>
            </div>
            <div className="pl-10 -mt-0.5">
              <span className="text-[8px] font-bold text-slate-400 tracking-[0.25em] uppercase leading-none">
                MERCHANT HUB
              </span>
            </div>
          </div>
          <button
            className="lg:hidden p-1 text-slate-400 hover:bg-white/10 hover:text-white rounded-md"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
          {navGroups.map((group, idx) => (
            <div key={idx} className={idx > 0 ? "mt-6" : ""}>
              {group.title && (
                <div className="flex items-center px-3 mb-2">
                  <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    {group.title}
                  </h3>
                  {(group as any).titleBadge && (
                    <Badge>{(group as any).titleBadge}</Badge>
                  )}
                </div>
              )}
              <nav className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <SidebarItem
                    key={item.name}
                    item={item}
                    pathname={pathname}
                  />
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Subscription Status Card */}
        <div className="p-4 border-t border-white/10 bg-[#122846]">
          <PwaSidebarInstallButton />
          {subscriptionExpired ? (
            <div className="border border-red-500/30 rounded-xl p-3 bg-red-500/10 shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                <span className="font-semibold text-sm text-red-400 truncate">
                  {currentPlan}
                </span>
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full ml-auto flex-shrink-0"></div>
              </div>
              <p className="text-xs text-red-300 mb-3">
                Your store is currently offline.
              </p>
              <Link
                href="/dashboard/subscription"
                className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-medium py-2 rounded-lg transition-colors flex items-center justify-center"
              >
                Subscribe Now
              </Link>
            </div>
          ) : (
            <div className="border border-white/10 rounded-xl p-3 bg-white/5 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-4 h-4 text-slate-400 flex items-center justify-center">
                  <Star className="w-3.5 h-3.5 fill-current" />
                </div>
                <span className="font-semibold text-sm text-white truncate">
                  {currentPlan || "..."}
                </span>
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full ml-auto flex-shrink-0"></div>
              </div>
              {(currentPlan.toLowerCase().includes("trial") ||
                currentPlan.toLowerCase().includes("free")) && (
                <>
                  <p className="text-xs text-slate-400 mb-3">
                    Upgrade to unlock all features.
                  </p>
                  <Link
                    href="/dashboard/subscription"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-2 rounded-lg transition-colors flex items-center justify-center"
                  >
                    Upgrade Plan
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
        {banner}
        {storeStatus === "suspended" && (
          <div className="px-5 py-3 bg-red-600 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 z-30">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-xs shrink-0">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium">
                <strong className="font-bold">Account Suspended:</strong> Your
                dashboard is in{" "}
                <span className="underline decoration-white/50 underline-offset-2">
                  Read-Only mode
                </span>
                . Data modifications are disabled.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/support"
                className="px-3.5 py-1.5 bg-white text-red-700 rounded-lg font-bold text-xs hover:bg-red-50 transition-all shadow-sm"
              >
                Contact Support
              </Link>
              <Link
                href="/dashboard/subscription"
                className="px-3.5 py-1.5 bg-red-900/80 text-white rounded-lg font-bold text-xs hover:bg-red-950 transition-all border border-red-400/30 shadow-sm"
              >
                Subscription
              </Link>
            </div>
          </div>
        )}
        {storeStatus === "pending" && (
          <div className="px-5 py-3 bg-blue-600 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 z-40">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-xs shrink-0">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium">
                <strong className="font-bold">Account Pending Approval:</strong>{" "}
                Your Account is awaiting administration review. You can set up
                your account details and products.
              </span>
            </div>
            <Link
              href="/dashboard/support"
              className="px-3.5 py-1.5 bg-white text-blue-700 rounded-lg font-bold text-xs hover:bg-blue-50 transition-all shadow-sm"
            >
              Contact Support
            </Link>
          </div>
        )}
        {storeStatus === "inactive" && (
          <div className="px-5 py-3 bg-amber-600 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 z-40">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-xs shrink-0">
                <AlertCircle className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium">
                <strong className="font-bold">Account Inactive:</strong> Your
                account is inactive. The store website is offline and customers
                cannot place orders. Contact support to reactivate it.
              </span>
            </div>
            <Link
              href="/dashboard/support"
              className="px-3.5 py-1.5 bg-white text-orange-700 rounded-lg font-bold text-xs hover:bg-orange-50 transition-all shadow-sm"
            >
              Contact Support
            </Link>
          </div>
        )}

        {/* Mobile Top Branding Bar */}
        <div className="lg:hidden h-12 px-3 border-b border-gray-100 flex flex-col items-center justify-center bg-white flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <img
              src="/masheco-logo.png"
              alt="MASH ECO"
              className="w-6 h-6 object-contain"
            />
            <h1 className="text-lg font-righteous text-gray-900 tracking-tight leading-none mt-0.5">
              MASH ECO
            </h1>
          </div>
          <div className="pl-8 -mt-0.5">
            <span className="text-[7px] font-bold text-gray-500 tracking-[0.2em] uppercase leading-none">
              MERCHANT HUB
            </span>
          </div>
        </div>

        {/* Header */}
        <header className="h-14 sm:h-16 flex items-center justify-between px-2.5 sm:px-6 border-b border-gray-100 flex-shrink-0 bg-white min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              className="lg:hidden p-1.5 text-gray-500 hover:bg-gray-100 rounded-md shrink-0"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Desktop Page Title (and mobile page title) */}
            <div className="flex flex-col justify-center min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-gray-900 truncate">
                {pathname === "/dashboard/orders"
                  ? "Orders Management"
                  : pathname === "/dashboard/manual-orders"
                    ? "Manual Order Entry"
                    : pathname === "/dashboard/products"
                    ? "Products Management"
                    : pathname === "/dashboard/categories"
                      ? "Categories Management"
                      : pathname === "/dashboard/customers"
                        ? "Customers Management"
                        : pathname === "/dashboard/security"
                          ? "Security Settings"
                          : pathname === "/dashboard/profile"
                            ? "Merchant Profile"
                            : pathname === "/dashboard/courier-automation"
                              ? "Courier"
                              : pathname === "/dashboard/fraud-check"
                                ? "Fraud Check & Risk"
                                : pathname === "/dashboard/checkout-leads"
                                  ? "Checkout Leads"
                                  : pathname === "/dashboard/blocked-phones"
                                    ? "Blocked Phone Numbers"
                                  : pathname === "/dashboard/themes"
                                    ? "Store Themes & Branding"
                                    : pathname.startsWith("/dashboard/landing-pages")
                                      ? "Landing Pages"
                                    : pathname === "/dashboard/subscription"
                                      ? "Subscription & Plan"
                                      : pathname ===
                                          "/dashboard/subscription/addons"
                                        ? "Subscription Add-ons"
                                        : pathname ===
                                            "/dashboard/notifications"
                                          ? "Notifications"
                                          : pathname === "/dashboard/sms-alerts"
                                            ? "SMS Alerts"
                                          : pathname ===
                                              "/dashboard/payment-methods"
                                            ? "Payment Methods"
                                            : pathname === "/dashboard/api-keys"
                                              ? "API Keys & Integrations"
                                              : pathname === "/dashboard/domain"
                                                ? "Domain Management"
                                                : pathname ===
                                                    "/dashboard/impressions"
                                                  ? "Product Impressions & Telemetry"
                                                  : pathname ===
                                                      "/dashboard/analytics"
                                                    ? "Analytics"
                                                  : pathname ===
                                                      "/dashboard/pixels"
                                                    ? "Marketing & Tracking"
                                                    : pathname ===
                                                        "/dashboard/support"
                                                      ? "Support"
                                                      : "Dashboard"}
              </h2>
              {pathname !== "/dashboard" && (
                <p className="text-xs text-gray-500 hidden sm:block truncate">
                  {pathname === "/dashboard/orders"
                    ? "View and process customer orders"
                    : pathname === "/dashboard/manual-orders"
                      ? "Create manual orders from Facebook, Messenger, WhatsApp, or phone calls"
                      : pathname === "/dashboard/products"
                      ? "Manage your store's inventory"
                      : pathname === "/dashboard/categories"
                        ? "Organize your products into categories"
                        : pathname === "/dashboard/customers"
                          ? "Manage your customer relationships"
                          : pathname === "/dashboard/security"
                            ? "Manage security settings and account password"
                            : pathname === "/dashboard/profile"
                              ? "Manage your merchant profile and store settings"
                              : pathname === "/dashboard/courier-automation"
                                ? "Automate courier integration and shipments"
                                : pathname === "/dashboard/fraud-check"
                                  ? "Monitor orders for fraud detection"
                                  : pathname === "/dashboard/checkout-leads"
                                    ? "Track abandoned checkout leads and recovered sales"
                                    : pathname === "/dashboard/blocked-phones"
                                      ? "Block specific customer phone numbers from ordering on your store"
                                    : pathname === "/dashboard/themes"
                                      ? "Customize your storefront appearance"
                                      : pathname.startsWith("/dashboard/landing-pages")
                                        ? "Create high-converting standalone product landing pages"
                                      : pathname === "/dashboard/subscription"
                                        ? "Manage your subscription plan and billing"
                                        : pathname ===
                                            "/dashboard/subscription/addons"
                                          ? "Browse and activate add-on services"
                                          : pathname ===
                                              "/dashboard/notifications"
                                            ? "Stay updated with your store's activity (auto-clears after 30 days)"
                                            : pathname === "/dashboard/sms-alerts"
                                              ? "Track your SMS add-on quota and order notification history"
                                            : pathname ===
                                                "/dashboard/payment-methods"
                                              ? "Configure mobile banking and manual payment options for your customers"
                                              : pathname ===
                                                  "/dashboard/api-keys"
                                                ? "Manage your third-party integrations securely. These keys allow your store to send emails and process payments."
                                                : pathname ===
                                                    "/dashboard/domain"
                                                  ? "Enter your custom domain below and configure your DNS. Our system will automatically verify the records and issue a free SSL certificate."
                                                  : pathname ===
                                                      "/dashboard/impressions"
                                                    ? "Monitor product visibility, impression counts, customer click intent, and conversion rates"
                                                    : pathname ===
                                                        "/dashboard/analytics"
                                                      ? "Track your store's performance"
                                                    : pathname ===
                                                        "/dashboard/pixels"
                                                      ? "Configure analytics and marketing tracking IDs for your store"
                                                      : pathname ===
                                                          "/dashboard/support"
                                                        ? "Contact the super admin for assistance with your store."
                                                        : ""}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              href="/dashboard/refer-and-earn"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 transition-colors shrink-0"
              title="Referral Points (1 Point = ৳1). Click to visit Refer & Earn."
            >
              <Coins className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              <span className="font-semibold text-gray-900 text-xs sm:text-sm tabular-nums">
                {referralPoints !== null ? referralPoints : 0}
              </span>
              <span className="text-[11px] font-medium text-gray-500">
                Pts
              </span>
              <span className="hidden md:inline-block text-[11px] font-medium text-gray-600 border-l border-gray-200 pl-1.5 ml-0.5 tabular-nums">
                ৳{referralPoints !== null ? referralPoints : 0}
              </span>
            </Link>

            {/* Top Navbar Demo Video Quick Button (Always available when page has active video) */}
            {currentDemoVideo && (
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("openDemoVideo"));
                }}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 border border-red-200/90 shadow-xs hover:shadow-sm transition-all text-xs font-bold shrink-0 cursor-pointer group"
                title={`Watch ${currentDemoVideo.pageName} Demonstration Video`}
              >
                <FaYoutube className="w-4 h-4 text-red-600 group-hover:scale-110 transition-transform" />
                <span className="hidden md:inline">Tutorial Video</span>
              </button>
            )}

            <NotificationBell userId={merchantUser?._id} />
            {merchantUser && (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="flex items-center gap-2 sm:gap-3 rounded-xl p-1 hover:bg-gray-50 transition-colors cursor-pointer text-left"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                >
                  <div className="text-sm text-right hidden sm:block">
                    <div className="font-medium text-gray-900">
                      {merchantUser.name || "Merchant"}
                    </div>
                    <div className="text-xs text-gray-500">
                      {merchantUser.email}
                    </div>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold overflow-hidden border border-gray-200 shrink-0">
                    {merchantUser.avatar?.secure_url && !avatarLoadError ? (
                      <img
                        src={getAvatarImageUrl(merchantUser.avatar)}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onError={() => setAvatarLoadError(true)}
                      />
                    ) : (
                      (merchantUser.name || merchantUser.email || "M")
                        .charAt(0)
                        .toUpperCase()
                    )}
                  </div>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-60 bg-white rounded-2xl shadow-[0_12px_36px_-8px_rgba(0,0,0,0.14)] border border-gray-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    <div className="px-4 py-2.5">
                      <div className="text-xs text-gray-400 font-medium">
                        Profile settings
                      </div>
                      <Link
                        href="/dashboard/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 hover:text-black transition-colors"
                      >
                        View profile
                      </Link>
                    </div>

                    <div className="border-t border-gray-100 my-1.5" />

                    <div className="px-2 space-y-0.5">
                      <Link
                        href="/dashboard/domain"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                      >
                        <Globe className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Store domain</span>
                      </Link>
                      <Link
                        href="/dashboard/payment-methods"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                      >
                        <Banknote className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Payment methods</span>
                      </Link>
                      <Link
                        href="/dashboard/subscription"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Subscription</span>
                      </Link>
                      <Link
                        href="/dashboard/security"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Security &amp; 2FA</span>
                      </Link>
                      <Link
                        href="/dashboard/support"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                      >
                        <LifeBuoy className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Help &amp; support</span>
                      </Link>
                    </div>

                    <div className="border-t border-gray-100 my-1.5" />

                    <div className="px-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setProfileMenuOpen(false);
                          try {
                            await api.post("/auth/logout");
                          } catch (err) {
                            console.error("Logout error", err);
                          }
                          localStorage.removeItem("merchantUser");
                          sessionStorage.removeItem("merchantUser");
                          window.location.href = "/login";
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-600 hover:text-red-600 hover:bg-red-50/70 transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">{children}</div>

        {/* Floating Page Demonstration Video Button (Conditionally Rendered Per-Page) */}
        <DemoVideoFloatingButton
          demoVideos={demoVideos}
          masterEnabled={demoVideosMasterEnabled}
        />

        {/* Mobile Floating PWA Get App Button */}
        <PwaFloatingInstallButton />
      </main>

      <Toaster position="top-right" />

      <PendingOrderAlertModal
        isOpen={pendingAlertOpen}
        pendingCount={pendingOrderCount}
        recentOrders={pendingOrderPreviews}
        onClose={() => setPendingAlertOpen(false)}
        onViewOrders={() => {
          setPendingAlertOpen(false);
          router.push("/dashboard/orders?status=pending");
        }}
      />

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e7eb;
          border-radius: 4px;
        }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb {
          background: #d1d5db;
        }
      `}</style>
    </div>
  );
}
