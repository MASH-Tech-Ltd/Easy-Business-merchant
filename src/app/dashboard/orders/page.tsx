"use client";

import { getMerchantProductThumbnailUrl } from '@/utils/imageOptimizer';

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  Eye,
  Edit,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Printer,
  ShieldCheck,
  Truck,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  ClipboardPlus,
  MessageSquare,
} from "lucide-react";
import { api } from "@/utils/api";
import { toast } from "react-hot-toast";
import { PageStatsGrid } from "@/components/ui/PageStatsGrid";
import { FiShoppingBag, FiClock, FiTruck, FiCheckCircle } from "react-icons/fi";
import { EditOrderModal } from "./EditOrderModal";
import { CourierModal } from "./CourierModal";
import { getCourierTrackingUrl, getCourierIcon } from "@/config/couriers";

interface OrderItem {
  productId: string;
  variantId?: string;
  color?: string;
  size?: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

interface Order {
  _id: string;
  orderId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  note: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
  subTotal: number;
  shippingCharge: number;
  discount?: number;
  paymentStatus: string;
  isDeliveryChargePaid?: boolean;
  orderSourceType?: "storefront" | "manual";
  orderSource?: string;
  consignmentId?: string;
  courierProvider?: string;
  trackingUrl?: string;
  courierTrackingUrl?: string;
}

let globalOrdersCache: Order[] = [];
let globalTotalPages = 1;
let globalTotalRecords = 0;

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(globalOrdersCache);
  const [loading, setLoading] = useState(globalOrdersCache.length === 0);

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(globalTotalPages);
  const [totalRecords, setTotalRecords] = useState(globalTotalRecords);
  const [orderStats, setOrderStats] = useState({ total: 0, pending: 0, confirmed: 0, delivered: 0 });

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceTypeFilter, setSourceTypeFilter] = useState("all");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const statusParam = params.get("status");
      if (statusParam) {
        setStatusFilter(statusParam);
      }
    }
  }, []);

  const router = useRouter();
  // Modals
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [deleteOrder, setDeleteOrder] = useState<Order | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null);
  const [smsAddonQuota, setSmsAddonQuota] = useState<{
    hasAddon: boolean;
    limit: number;
    used: number;
    remaining: number;
  } | null>(null);
  const [sendingSmsOrderId, setSendingSmsOrderId] = useState<string | null>(null);
  const [sentSmsOrderIds, setSentSmsOrderIds] = useState<Record<string, boolean>>({});
  const [checkingFraud, setCheckingFraud] = useState<string | null>(null);
  const [fraudErrorModal, setFraudErrorModal] = useState<{
    show: boolean;
    message: string;
  } | null>(null);
  const [fraudResultModal, setFraudResultModal] = useState<any>(null);

  const [courierModal, setCourierModal] = useState<{
    show: boolean;
    orderId: string;
    configuredProviders: string[];
    providerDetails?: Record<string, { isConfigured: boolean; isActive: boolean }>;
  } | null>(null);
  const [checkingCourier, setCheckingCourier] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [forwardedInfoModal, setForwardedInfoModal] = useState<{
    show: boolean;
    order: Order;
  } | null>(null);
  const [trackingIframeUrl, setTrackingIframeUrl] = useState<string | null>(
    null,
  );
  const [storeName, setStoreName] = useState("Your Store");
  const [storeLogo, setStoreLogo] = useState("");

  useEffect(() => {
    try {
      const storedUser =
        localStorage.getItem("merchantUser") ||
        sessionStorage.getItem("merchantUser");
      if (storedUser) {
        const user = JSON.parse(storedUser);
        let sName = user.name || "Your Store";
        if (user.details && user.details.startsWith("{")) {
          const extraDetails = JSON.parse(user.details);
          if (extraDetails.storeName) sName = extraDetails.storeName;
        }
        setStoreName(sName);
      }
    } catch (e) {}

    const fetchStoreSettings = async () => {
      try {
        const res = await api.get("/tenants/my-store");
        const data = res.data?.data;
        if (data?.logo) {
          setStoreLogo(data.logo);
        }
      } catch (err) {
        console.error("Failed to fetch store settings", err);
      }
    };
    fetchStoreSettings();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 1000);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchOrders();
    window.addEventListener("dashboard:refresh", fetchOrders);
    return () => window.removeEventListener("dashboard:refresh", fetchOrders);
  }, [page, statusFilter, sourceTypeFilter, debouncedSearch]);

  const fetchOrders = async () => {
    if (globalOrdersCache.length === 0) setLoading(true);
    try {
      const response = await api.get("/orders/my-orders", {
        params: {
          page,
          limit,
          status: statusFilter,
          orderSourceType: sourceTypeFilter,
          search: debouncedSearch,
        },
      });
      const newOrders = response.data.data || [];
      const newTotalPages = response.data.meta?.totalPages || 1;
      const newTotalRecords = response.data.meta?.total || 0;

      globalOrdersCache = newOrders;
      globalTotalPages = newTotalPages;
      globalTotalRecords = newTotalRecords;

      setOrders(newOrders);
      setTotalPages(newTotalPages);
      setTotalRecords(newTotalRecords);
      if (response.data.meta?.stats) {
        setOrderStats(response.data.meta.stats);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrder = async (id: string, payload: any) => {
    try {
      const response = await api.patch(`/orders/update-order/${id}`, payload);
      setEditOrder(null);
      if (viewOrder && viewOrder._id === id) {
        setViewOrder({ ...viewOrder, ...payload });
      }
      fetchOrders();
      toast.success(response.data?.message || "Order updated successfully");
    } catch (error: any) {
      console.error("Failed to update order", error);
      const errorMessage =
        error.response?.data?.message || "Failed to update order";
      toast.error(errorMessage);
      throw error;
    }
  };

  const handleQuickConfirmOrder = async (order: Order) => {
    setConfirmingOrderId(order._id);
    try {
      const response = await api.patch(`/orders/update-order/${order._id}`, {
        status: "confirmed",
      });
      toast.success(response.data?.message || "Order confirmed and stock updated!");
      if (viewOrder && viewOrder._id === order._id) {
        setViewOrder({ ...viewOrder, status: "confirmed" });
      }
      fetchOrders();
    } catch (error: any) {
      console.error("Failed to confirm order", error);
      toast.error(
        error.response?.data?.message || "Failed to confirm order",
      );
    } finally {
      setConfirmingOrderId(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    api
      .get("/notifications/sms/my-stats")
      .then((res) => {
        const stats = res.data?.data;
        if (mounted && stats?.addonQuota) {
          setSmsAddonQuota(stats.addonQuota);
        }
        if (mounted && Array.isArray(stats?.recentLogs)) {
          const map: Record<string, boolean> = {};
          for (const log of stats.recentLogs) {
            if (log.triggerType === "order_confirmation" && log.status === "sent" && log.orderId) {
              map[String(log.orderId)] = true;
            }
          }
          setSentSmsOrderIds(map);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleSendOrderSms = async (order: Order) => {
    setSendingSmsOrderId(order._id);
    try {
      await api.post(`/notifications/sms/send-order-confirmation/${order._id}`);
      toast.success("Confirmation SMS sent to customer!");
      setSentSmsOrderIds((prev) => ({ ...prev, [order._id]: true }));
      setSmsAddonQuota((prev) =>
        prev
          ? {
              ...prev,
              used: prev.used + 1,
              remaining: Math.max(0, prev.remaining - 1),
            }
          : prev,
      );
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to send confirmation SMS");
    } finally {
      setSendingSmsOrderId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteOrder) return;
    setIsDeleting(true);
    try {
      const response = await api.delete(`/orders/delete-order/${deleteOrder._id}`);
      setDeleteOrder(null);
      fetchOrders();
      toast.success(response.data?.message || "Order deleted successfully");
    } catch (error: any) {
      console.error("Failed to delete order", error);
      toast.error(error.response?.data?.message || "Failed to delete order");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFraudCheck = async (orderId: string, force: boolean = false) => {
    setCheckingFraud(orderId);
    try {
      const response = await api.post("/fraud/check", { orderId, force });
      const data = response.data?.data;
      if (data) {
        setFraudResultModal(data);
      }
    } catch (error: any) {
      if (error.response?.status === 403 || error.response?.status === 402) {
        setFraudErrorModal({
          show: true,
          message:
            error.response?.data?.message ||
            "Fraud check add-on is not active or limit reached for this subscription.",
        });
      } else {
        toast.error("Failed to check fraud score");
      }
    } finally {
      setCheckingFraud(null);
    }
  };

  const handleCourierCheck = async (order: Order) => {
    if (order.consignmentId) {
      setForwardedInfoModal({ show: true, order });
      return;
    }
    if (order.status === "cancelled") {
      toast.error("This order is cancelled and cannot be forwarded to courier.");
      return;
    }
    if (order.status === "pending") {
      toast.error("Please confirm the order first before forwarding it to a courier.");
      return;
    }
    setCheckingCourier(order._id);
    try {
      const response = await api.get("/courier/check-addon");
      if (response.data?.data?.allowed) {
        setCourierModal({
          show: true,
          orderId: order._id,
          configuredProviders: response.data.data.configuredProviders || [],
          providerDetails: response.data.data.providerDetails || {},
        });
      }
    } catch (error: any) {
      if (error.response?.status === 403 || error.response?.status === 402) {
        setFraudErrorModal({
          show: true,
          message:
            error.response?.data?.message ||
            "Courier automation add-on is not active or limit reached for this subscription.",
        });
      } else {
        toast.error("Failed to verify courier add-on status.");
      }
    } finally {
      setCheckingCourier(null);
    }
  };

  const handleSyncOrderStatus = async (order: Order) => {
    setSyncingOrderId(order._id);
    try {
      const res = await api.post(`/courier/sync-order/${order._id}`);
      if (res.data?.success) {
        toast.success(res.data?.message || "Order status refreshed from courier!");
        fetchOrders();
        if (res.data?.data?.order) {
          setForwardedInfoModal({
            show: true,
            order: { ...order, ...res.data.data.order }
          });
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to sync order status");
    } finally {
      setSyncingOrderId(null);
    }
  };

  const handleForwardOrder = async (orderId: string, providerId: string) => {
    try {
      await api.post("/courier/forward", { orderId, provider: providerId });
      toast.success(`Order forwarded to ${providerId} successfully!`);
      setCourierModal(null);
      fetchOrders(); // refresh order list
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to forward order");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50/90 text-amber-700 border border-amber-200/80 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Pending
          </span>
        );
      case "confirmed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50/90 text-blue-700 border border-blue-200/80 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Confirmed
          </span>
        );
      case "shipped":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50/90 text-slate-700 border border-slate-200/80 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            Shipped
          </span>
        );
      case "delivered":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50/90 text-emerald-700 border border-emerald-200/80 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Delivered
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50/90 text-rose-700 border border-rose-200/80 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
            {status}
          </span>
        );
    }
  };

  const isLandingPageOrder = (order: any) =>
    Boolean(order?.note && String(order.note).startsWith("Landing Page:"));

  const parseLandingPageNote = (note?: string) => {
    if (!note || !note.startsWith("Landing Page:")) return null;
    const parts = note.split("|").map((s) => s.trim());
    const info: { page?: string; shipping?: string; payment?: string } = {};
    for (const part of parts) {
      if (part.startsWith("Landing Page:")) {
        info.page = part.replace("Landing Page:", "").trim();
      } else if (part.startsWith("Shipping:")) {
        info.shipping = part.replace("Shipping:", "").trim();
      } else if (part.startsWith("Payment:")) {
        info.payment = part.replace("Payment:", "").trim();
      }
    }
    return info;
  };

  const getOrderSourceBadges = (order: Order) => {
    const isManual = order.orderSourceType === "manual";
    if (isManual) {
      return (
        <div className="flex flex-wrap items-center gap-1 mt-1">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-blue-600 border border-blue-200">
            Manual Order
          </span>
          {order.orderSource && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-50 text-slate-700 border border-slate-200">
              {order.orderSource}
            </span>
          )}
        </div>
      );
    }
    if (isLandingPageOrder(order)) {
      return (
        <div className="flex flex-wrap items-center gap-1 mt-1">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            L-Page
          </span>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-1 mt-1">
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
          Storefront
        </span>
      </div>
    );
  };

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0">
        <PageStatsGrid
          items={[
            {
              label: "Total Orders",
              value: orderStats.total || totalRecords,
              icon: <FiShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-slate-100",
              iconTextClass: "text-slate-700",
            },
            {
              label: "Pending Orders",
              value: orderStats.pending,
              icon: <FiClock className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-amber-50",
              iconTextClass: "text-amber-600",
            },
            {
              label: "Confirmed & Shipped",
              value: orderStats.confirmed,
              icon: <FiTruck className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-blue-50",
              iconTextClass: "text-blue-600",
            },
            {
              label: "Delivered",
              value: orderStats.delivered,
              icon: <FiCheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-emerald-50",
              iconTextClass: "text-emerald-600",
            },
          ]}
        />
        {/* Filters Bar */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3 bg-[#fcfcfc] shrink-0">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by ID, customer name or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 w-full bg-white transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
            <select
              value={sourceTypeFilter}
              onChange={(e) => {
                setSourceTypeFilter(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg text-xs sm:text-sm px-3 py-2 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 flex-1 sm:flex-none font-medium text-gray-700"
            >
              <option value="all">All Order Types</option>
              <option value="storefront">Storefront Orders</option>
              <option value="manual">Manual Orders</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg text-xs sm:text-sm px-3 py-2 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 flex-1 sm:flex-none font-medium text-gray-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <Link
              href="/dashboard/manual-orders"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-lg transition-colors shadow-sm whitespace-nowrap w-full sm:w-auto"
            >
              <ClipboardPlus className="w-4 h-4" />
              <span>+ Manual Order</span>
            </Link>
          </div>
        </div>

        {/* Mobile View (Cards) */}
        <div className="md:hidden flex-1 p-3 sm:p-4 space-y-3 bg-gray-50/50 overflow-y-auto">
          {loading ? (
            <div className="text-center py-10 text-gray-500">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">
                No orders found
              </h3>
              <p className="text-gray-500 text-sm">
                Adjust your filters or wait for new orders.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order._id}
                className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex justify-between items-start gap-2 mb-1">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 bg-slate-50 px-2 py-1 rounded">
                      #
                      {order.orderId ||
                        order._id
                          ?.substring(order._id.length - 6)
                          .toUpperCase()}
                    </span>
                    {getOrderSourceBadges(order)}
                    <div className="text-xs text-gray-500 mt-1.5 font-medium">
                      {new Date(order.createdAt).toLocaleDateString("en-GB")} at{" "}
                      {new Date(order.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                  <div className="shrink-0">{getStatusBadge(order.status)}</div>
                </div>

                <div className="grid grid-cols-1 min-[320px]:grid-cols-2 gap-2 mt-1 border-t border-b border-gray-50 py-2.5">
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">
                      Customer
                    </div>
                    <div className="font-bold text-gray-900 text-sm truncate">
                      {order.customerName}
                    </div>
                    <div className="text-xs text-gray-500">
                      {order.customerPhone}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">
                      Total
                    </div>
                    <div className="font-bold text-gray-900 text-sm">
                      {order.totalPrice.toLocaleString()} BDT
                    </div>
                    <div className="text-xs text-gray-500">
                      {order.items?.length || 0} item(s)
                    </div>
                  </div>
                  <div className="col-span-2 mt-1">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">
                      Location
                    </div>
                    <div
                      className="text-sm text-gray-700 truncate"
                      title={order.shippingAddress}
                    >
                      {order.shippingAddress}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end items-center gap-2 mt-1.5 flex-wrap">
                  {order.status === "pending" && (
                    <button
                      onClick={() => handleQuickConfirmOrder(order)}
                      disabled={confirmingOrderId === order._id}
                      className="px-3 h-9 flex items-center gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 rounded-lg text-xs font-semibold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                      title="Confirm Order"
                    >
                      {confirmingOrderId === order._id ? (
                        <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Confirm</span>
                    </button>
                  )}
                  <div className="inline-flex items-center rounded-lg border border-gray-200/90 bg-white shadow-2xs divide-x divide-gray-200/80 overflow-hidden">
                    <button
                      onClick={() => handleFraudCheck(order._id)}
                      disabled={checkingFraud === order._id}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-slate-700 hover:bg-slate-50/70 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Check Fraud"
                    >
                      {checkingFraud === order._id ? (
                        <div className="w-3.5 h-3.5 border-2 border-slate-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleCourierCheck(order)}
                      disabled={checkingCourier === order._id}
                      className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                        order.consignmentId
                          ? "text-emerald-600 bg-emerald-50/60 hover:bg-emerald-50"
                          : order.status === "cancelled"
                            ? "text-gray-300 bg-gray-50/60 cursor-not-allowed"
                            : order.status === "pending"
                              ? "text-amber-600 hover:bg-amber-50/70"
                              : "text-blue-600 hover:bg-blue-50/70"
                      }`}
                      title={
                        order.consignmentId
                          ? "Already forwarded"
                          : order.status === "pending"
                            ? "Confirm order before forwarding to courier"
                            : "Forward to Courier"
                      }
                    >
                      {checkingCourier === order._id ? (
                        <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Truck className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => setViewOrder(order)}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50/70 transition-colors cursor-pointer"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditOrder(order)}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
                      title="Update Status"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => order.status === "pending" && setDeleteOrder(order)}
                      disabled={order.status !== "pending"}
                      className={`w-9 h-9 flex items-center justify-center transition-colors ${
                        order.status === "pending"
                          ? "text-gray-500 hover:text-red-600 hover:bg-red-50/80 cursor-pointer"
                          : "text-gray-300 bg-gray-50/60 cursor-not-allowed"
                      }`}
                      title={order.status === "pending" ? "Delete Order" : "Only pending orders can be deleted"}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b border-gray-200">
                <th className="px-6 py-4 font-bold">Order ID</th>
                <th className="px-6 py-4 font-bold">Customer</th>
                <th className="px-6 py-4 font-bold">Location</th>
                <th className="px-6 py-4 font-bold">Date</th>
                <th className="px-6 py-4 font-bold">Total</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="pl-6 pr-10 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-20 text-gray-500">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-20">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No orders found
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Adjust your filters or wait for new orders.
                    </p>
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order._id}
                    className="hover:bg-gray-50/80 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs font-medium text-blue-600 bg-slate-50 px-2 py-1 rounded">
                        #
                        {order.orderId ||
                          order._id
                            ?.substring(order._id.length - 6)
                            .toUpperCase()}
                      </span>
                      {getOrderSourceBadges(order)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 text-sm">
                        {order.customerName}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {order.customerPhone}
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-[200px]">
                      <div
                        className="text-sm text-gray-700 truncate"
                        title={order.shippingAddress}
                      >
                        {order.shippingAddress}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {new Date(order.createdAt).toLocaleDateString("en-GB")}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 text-sm">
                        {order.totalPrice.toLocaleString()} BDT
                      </div>
                      <div className="text-xs text-gray-500 font-medium">
                        {order.items?.length || 0} item(s)
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="pl-6 pr-8 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {order.status === "pending" && (
                          <button
                            onClick={() => handleQuickConfirmOrder(order)}
                            disabled={confirmingOrderId === order._id}
                            className="px-3 h-9 inline-flex items-center gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 rounded-lg text-xs font-semibold shadow-2xs transition-all tooltip disabled:opacity-50 cursor-pointer"
                            title="Confirm Order (Deduct Stock)"
                          >
                            {confirmingOrderId === order._id ? (
                              <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Confirm</span>
                          </button>
                        )}
                        {smsAddonQuota?.hasAddon &&
                          order.status === "confirmed" && (
                            <button
                              onClick={() => handleSendOrderSms(order)}
                              disabled={
                                sendingSmsOrderId === order._id ||
                                smsAddonQuota.remaining <= 0
                              }
                              className={`px-2.5 h-8 flex items-center gap-1 rounded-lg text-[11px] font-semibold border transition-colors disabled:opacity-50 cursor-pointer ${
                                sentSmsOrderIds[order._id]
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-slate-50 text-slate-700 hover:bg-slate-900 hover:text-white border-slate-200 hover:border-slate-900"
                              }`}
                              title={
                                smsAddonQuota.remaining <= 0
                                  ? "SMS quota reached"
                                  : "Send English Confirmation SMS to Customer"
                              }
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>
                                {sendingSmsOrderId === order._id
                                  ? "Sending..."
                                  : sentSmsOrderIds[order._id]
                                    ? "SMS Sent"
                                    : "Send SMS"}
                              </span>
                            </button>
                          )}
                        <div className="inline-flex items-center rounded-lg border border-gray-200/90 bg-white shadow-2xs divide-x divide-gray-200/80 overflow-hidden">
                          <button
                            onClick={() => handleFraudCheck(order._id)}
                            disabled={checkingFraud === order._id}
                            className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-slate-700 hover:bg-slate-50/70 transition-colors tooltip disabled:opacity-50 cursor-pointer"
                            title="Check Fraud"
                          >
                            {checkingFraud === order._id ? (
                              <div className="w-3.5 h-3.5 border-2 border-slate-600 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <ShieldCheck className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleCourierCheck(order)}
                            disabled={checkingCourier === order._id || (!order.consignmentId && order.status === "cancelled")}
                            className={`w-9 h-9 flex items-center justify-center transition-colors tooltip ${
                              order.consignmentId && order.status === "cancelled"
                                ? "text-rose-600 bg-rose-50/70 hover:bg-rose-50 cursor-pointer"
                                : order.consignmentId
                                  ? "text-emerald-600 bg-emerald-50/70 hover:bg-emerald-50 cursor-pointer"
                                  : order.status === "cancelled"
                                    ? "text-gray-300 bg-gray-50/60 cursor-not-allowed"
                                    : order.status === "pending"
                                      ? "text-amber-600 hover:bg-amber-50/70 cursor-pointer"
                                      : "text-blue-600 hover:bg-blue-50/70 cursor-pointer"
                            }`}
                            title={
                              order.consignmentId && order.status === "cancelled"
                                ? `Courier: ${order.courierProvider?.toUpperCase() || "Courier"} (Cancelled)`
                                : order.consignmentId
                                  ? `Courier: ${order.courierProvider?.toUpperCase() || "Courier"} (Forwarded)`
                                  : order.status === "cancelled"
                                    ? "Order is cancelled"
                                    : order.status === "pending"
                                      ? "Confirm order first before forwarding to courier"
                                      : "Forward to Courier"
                            }
                          >
                            {checkingCourier === order._id ? (
                              <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <Truck className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => setViewOrder(order)}
                            className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50/70 transition-colors tooltip cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditOrder(order)}
                            className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors tooltip cursor-pointer"
                            title="Update Status"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => order.status === "pending" && setDeleteOrder(order)}
                            disabled={order.status !== "pending"}
                            className={`w-9 h-9 flex items-center justify-center transition-colors tooltip ${
                              order.status === "pending"
                                ? "text-gray-500 hover:text-red-600 hover:bg-red-50/80 cursor-pointer"
                                : "text-gray-300 bg-gray-50/60 cursor-not-allowed"
                            }`}
                            title={order.status === "pending" ? "Delete Order" : "Only pending orders can be deleted"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && orders.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-col md:flex-row items-center justify-between gap-4 shrink-0 mt-auto">
            <div className="text-sm text-gray-500 font-medium whitespace-nowrap">
              Showing{" "}
              <span className="font-bold text-gray-900">
                {(page - 1) * limit + 1}
              </span>{" "}
              to{" "}
              <span className="font-bold text-gray-900">
                {Math.min(page * limit, totalRecords)}
              </span>{" "}
              of <span className="font-bold text-gray-900">{totalRecords}</span>{" "}
              results
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {[...Array(totalPages)].map((_, i) => {
                // To avoid rendering thousands of buttons, we will render a sliding window of pages
                // If total pages is very large, this logic prevents the UI from breaking.
                if (totalPages > 10) {
                  if (
                    i !== 0 &&
                    i !== totalPages - 1 &&
                    (i < page - 3 || i > page + 1)
                  ) {
                    if (i === page - 4 || i === page + 2)
                      return (
                        <span key={i} className="px-1 flex items-end">
                          ...
                        </span>
                      );
                    return null;
                  }
                }

                return (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
                      page === i + 1
                        ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Order Modal (Printable) */}
      {viewOrder && (
        <div
          id="printable-wrapper"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans print:absolute print:inset-0 print:bg-white print:z-[9999] print:block print:p-0"
        >
          <style type="text/css" media="print">
            {`
              @page { size: auto; margin: 0mm; }
              html, body { height: auto !important; overflow: visible !important; background: white !important; }
              body * { visibility: hidden !important; }
              #printable-wrapper, #printable-wrapper * { 
                visibility: visible !important; 
                -webkit-print-color-adjust: exact !important; 
                print-color-adjust: exact !important; 
              }
              #printable-wrapper {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                height: auto !important;
                background-color: white !important;
                margin: 0 !important;
                padding: 15mm !important;
              }
            `}
          </style>

          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl print:shadow-none print:w-full print:max-w-none print:max-h-none print:h-auto print:rounded-none">
            {/* Modal Header (Hidden on Print) */}
            <div className="p-4 sm:p-6 border-b border-gray-100 flex justify-between items-center gap-2 print:hidden">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-gray-900">
                    Order Details
                  </h2>
                  {viewOrder.orderSourceType === "manual" ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-blue-600 border border-blue-200">
                      Manual Order{viewOrder.orderSource ? ` • ${viewOrder.orderSource}` : ""}
                    </span>
                  ) : isLandingPageOrder(viewOrder) ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      L-Page Order
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                      Storefront Order
                    </span>
                  )}
                </div>
                <div className="text-sm font-mono text-blue-600 mt-1 bg-slate-50 inline-block px-2 py-0.5 rounded">
                  #
                  {viewOrder.orderId ||
                    viewOrder._id
                      ?.substring(viewOrder._id.length - 6)
                      .toUpperCase()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="p-2.5 text-blue-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors flex items-center gap-2 sm:px-4 font-semibold text-sm"
                  aria-label="Print Slip"
                >
                  <Printer className="w-4 h-4" />{" "}
                  <span className="hidden sm:inline">Print Slip</span>
                </button>
                <button
                  onClick={() => setViewOrder(null)}
                  className="p-2.5 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div className="p-4 sm:p-8 overflow-y-auto space-y-6 sm:space-y-8 flex-1 print:overflow-visible">
              {/* Slip Header (Visible mainly on print or as nice UI) */}
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 border-b border-gray-200 pb-4 sm:pb-6 print:flex-row print:justify-between">
                <div className="flex items-center gap-3">
                  {storeLogo && (
                    <img
                      src={storeLogo}
                      alt="Store Logo"
                      className="w-12 h-12 object-contain"
                    />
                  )}
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight break-words">
                      {storeName}
                    </h1>
                    <p className="text-gray-500 mt-1 font-medium tracking-widest text-sm uppercase">
                      Packing Slip
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm font-bold text-gray-900">
                    Order #
                    {viewOrder.orderId ||
                      viewOrder._id
                        ?.substring(viewOrder._id.length - 6)
                        .toUpperCase()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Date: {new Date(viewOrder.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Source:{" "}
                    <span className="font-semibold text-gray-700">
                      {viewOrder.orderSourceType === "manual"
                        ? `Manual Order (${viewOrder.orderSource || "Manual"})`
                        : isLandingPageOrder(viewOrder)
                          ? "L-Page"
                          : "Storefront"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 sm:gap-8">
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                    Customer Info
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 print:border-none print:bg-transparent print:p-0">
                    <p className="font-bold text-gray-900 text-lg">
                      {viewOrder.customerName}
                    </p>
                    <p className="text-gray-600 mt-1">
                      {viewOrder.customerPhone}
                    </p>
                    {viewOrder.customerEmail && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {viewOrder.customerEmail}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                    Shipping Address
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 print:border-none print:bg-transparent print:p-0">
                    <p className="text-gray-800 leading-relaxed">
                      {viewOrder.shippingAddress}
                    </p>
                  </div>
                </div>
              </div>

              {viewOrder.note && (() => {
                const lpMeta = parseLandingPageNote(viewOrder.note);
                if (lpMeta) {
                  return (
                    <div className="pt-2">
                      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Landing Page Details
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-purple-50/50 p-4 rounded-xl border border-purple-100 print:bg-transparent print:border-gray-200">
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            Page URL
                          </span>
                          <span className="text-xs font-mono font-semibold text-purple-700 break-all">
                            {lpMeta.page || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            Delivery Zone
                          </span>
                          <span className="text-xs font-semibold text-gray-800">
                            {lpMeta.shipping || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            Payment Method
                          </span>
                          <span className="text-xs font-semibold text-gray-800">
                            {lpMeta.payment || "Cash on Delivery"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="pt-2">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                      <FileText className="w-3 h-3" /> Order Note
                    </h3>
                    <p className="text-sm text-gray-700 bg-yellow-50 p-4 rounded-xl border border-yellow-100 italic print:bg-transparent print:border-gray-200">
                      {viewOrder.note}
                    </p>
                  </div>
                );
              })()}

              <div className="pt-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
                  Order Items
                </h3>

                <div className="border border-gray-200 rounded-xl overflow-x-auto print:overflow-visible print:border-gray-300">
                  <table className="w-full min-w-[420px] print:min-w-0 text-left border-collapse text-sm sm:text-base">
                    <thead className="bg-gray-50 print:bg-gray-100">
                      <tr>
                        <th className="py-3 px-4 text-xs font-bold text-gray-600 uppercase tracking-wider border-b border-gray-200">
                          Item
                        </th>
                        <th className="py-3 px-4 text-xs font-bold text-gray-600 uppercase tracking-wider border-b border-gray-200 text-center">
                          Qty
                        </th>
                        <th className="py-3 px-4 text-xs font-bold text-gray-600 uppercase tracking-wider border-b border-gray-200 text-right">
                          Price
                        </th>
                        <th className="py-3 px-4 text-xs font-bold text-gray-600 uppercase tracking-wider border-b border-gray-200 text-right">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {viewOrder.items.map((item, idx) => (
                        <tr key={idx} className="bg-white">
                          <td className="py-3 px-3 sm:py-4 sm:px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-gray-50 rounded overflow-hidden border border-gray-100 shrink-0">
                                {item.image && (
                                  <img
                                    src={getMerchantProductThumbnailUrl(item.image)}
                                    alt={item.title} loading="lazy" decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div>
                                <span className="font-medium text-gray-900 block">
                                  {item.title}
                                </span>
                                {(item.color || item.size) && (
                                  <div className="flex flex-wrap gap-1.5 mt-1">
                                    {item.color && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-50 text-slate-700 border border-blue-200">
                                        Color: {item.color}
                                      </span>
                                    )}
                                    {item.size && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                        Size: {item.size}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 sm:py-4 sm:px-4 text-center text-gray-700 font-medium">
                            {item.quantity}
                          </td>
                          <td className="py-3 px-3 sm:py-4 sm:px-4 text-right text-gray-600 whitespace-nowrap">
                            {item.price.toLocaleString()} BDT
                          </td>
                          <td className="py-3 px-3 sm:py-4 sm:px-4 text-right font-bold text-gray-900 whitespace-nowrap">
                            {(item.price * item.quantity).toLocaleString()} BDT
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-end gap-4 pt-4 print:flex-row print:justify-between">
                <div className="flex items-center gap-2">
                  {viewOrder.isDeliveryChargePaid && (
                    <div className="border-2 border-green-500 text-green-600 rounded px-4 py-2 transform -rotate-6 flex flex-col items-center justify-center opacity-90 print:opacity-100 print:border-gray-900 print:text-gray-900 sm:ml-4 sm:mb-4">
                      <span className="text-lg font-black uppercase tracking-wider">
                        Paid
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest">
                        Delivery Charge
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative w-full sm:max-w-sm space-y-3">
                  {viewOrder.paymentStatus === "paid" && (
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 border-4 border-green-500 text-green-600 rounded-lg px-5 py-2 sm:px-8 sm:py-3 flex flex-col items-center justify-center opacity-30 print:opacity-40 print:border-gray-900 print:text-gray-900 z-10">
                      <span className="text-3xl sm:text-5xl font-black uppercase tracking-widest leading-none">
                        Paid
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.3em] mt-1">
                        Payment
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Subtotal</span>
                    <span>
                      {viewOrder.items
                        .reduce(
                          (acc, item) => acc + item.price * item.quantity,
                          0,
                        )
                        .toLocaleString()}{" "}
                      BDT
                    </span>
                  </div>
                  {(viewOrder.discount || 0) > 0 && (
                    <div className="flex justify-between items-center text-emerald-600 font-medium">
                      <span>Discount</span>
                      <span>- {(viewOrder.discount || 0).toLocaleString()} BDT</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Shipping</span>
                    <span>
                      {(viewOrder.shippingCharge ??
                        Math.max(
                          0,
                          viewOrder.totalPrice -
                            Math.max(
                              0,
                              viewOrder.items.reduce(
                                (acc, item) => acc + item.price * item.quantity,
                                0,
                              ) - (viewOrder.discount || 0),
                            ),
                        )) > 0
                        ? (
                            viewOrder.shippingCharge ??
                            Math.max(
                              0,
                              viewOrder.totalPrice -
                                Math.max(
                                  0,
                                  viewOrder.items.reduce(
                                    (acc, item) =>
                                      acc + item.price * item.quantity,
                                    0,
                                  ) - (viewOrder.discount || 0),
                                ),
                            )
                          ).toLocaleString() + " BDT"
                        : "Free"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2 text-lg sm:text-xl font-black text-gray-900 border-t border-gray-200 pt-3">
                    <span>Total Amount</span>
                    <span className="text-blue-600 print:text-gray-900">
                      {viewOrder.totalPrice.toLocaleString()} BDT
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer (Hidden on Print) */}
            <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex flex-wrap justify-between items-center gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Current Status
                  </div>
                  {getStatusBadge(viewOrder.status)}
                </div>
                {viewOrder.status === "pending" && (
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                    Awaiting Customer Confirmation
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {viewOrder.status === "pending" && (
                  <button
                    onClick={() => handleQuickConfirmOrder(viewOrder)}
                    disabled={confirmingOrderId === viewOrder._id}
                    className="px-4 sm:px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors flex items-center gap-1.5 text-sm shadow-sm disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {confirmingOrderId === viewOrder._id
                        ? "Confirming..."
                        : "Confirm Order"}
                    </span>
                  </button>
                )}
                <button
                  onClick={() => setViewOrder(null)}
                  className="px-5 sm:px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl transition-colors text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Status Modal */}
      {editOrder && (
        <EditOrderModal
          order={editOrder}
          onClose={() => setEditOrder(null)}
          onSave={handleUpdateOrder}
        />
      )}

      {/* Delete Order Modal */}
      {deleteOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl text-center">
            <div className="p-8">
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5">
                <Trash2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Delete Order?
              </h2>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete order{" "}
                <span className="font-bold text-gray-700">
                  #
                  {deleteOrder.orderId ||
                    deleteOrder._id
                      ?.substring(deleteOrder._id.length - 6)
                      .toUpperCase()}
                </span>
                ? This action cannot be undone.
              </p>
            </div>
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button
                onClick={() => setDeleteOrder(null)}
                className="flex-1 py-3 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-3 text-sm font-bold bg-red-600 text-white hover:bg-red-700 rounded-xl transition-colors shadow-md disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fraud Result Modal */}
      {fraudResultModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden">
            <div className="text-center mb-6">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  fraudResultModal.status === "safe"
                    ? "bg-green-100 text-green-600"
                    : fraudResultModal.status === "suspicious"
                      ? "bg-yellow-100 text-yellow-600"
                      : "bg-red-100 text-red-600"
                }`}
              >
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                Fraud Score: {fraudResultModal.score}
              </h3>
              <p className="text-sm text-gray-500 uppercase tracking-wider font-semibold">
                {fraudResultModal.status}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
              <p className="text-sm text-gray-700 text-center leading-relaxed">
                {fraudResultModal.details}
              </p>
              {fraudResultModal.isCached && (
                <div className="mt-3 text-xs text-amber-600 text-center bg-amber-50 py-1.5 px-3 rounded-lg border border-amber-200">
                  This is your previous check history.
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setFraudResultModal(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold transition-colors"
              >
                Close
              </button>
              {fraudResultModal.isCached && (
                <button
                  onClick={() => {
                    handleFraudCheck(fraudResultModal.orderId, true);
                    setFraudResultModal(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-[#4319a3] text-white text-sm font-semibold transition-colors"
                >
                  Check Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fraud Error Modal */}
      {fraudErrorModal?.show && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl text-center">
            <div className="p-8">
              <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-5">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Action Required
              </h2>
              <p className="text-sm text-gray-500 mb-6">
                {fraudErrorModal.message}
              </p>
            </div>
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button
                onClick={() => setFraudErrorModal(null)}
                className="flex-1 py-3 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setFraudErrorModal(null);
                  router.push("/dashboard/subscription/addons");
                }}
                className="flex-1 py-3 text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-xl transition-colors shadow-md"
              >
                Purchase Add-on
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Courier Modal */}
      {courierModal?.show && (
        <CourierModal
          orderId={courierModal.orderId}
          configuredProviders={courierModal.configuredProviders}
          onClose={() => setCourierModal(null)}
          onForward={handleForwardOrder}
        />
      )}

      {/* Forwarded Info Modal */}
      {forwardedInfoModal?.show && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl text-center">
            <div className="p-8">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 ${
                  forwardedInfoModal.order.status === "cancelled"
                    ? "bg-rose-50 text-rose-500 border border-rose-100"
                    : "bg-green-50 text-green-500"
                }`}
              >
                <Truck className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {forwardedInfoModal.order.status === "cancelled"
                  ? "Courier Parcel Cancelled"
                  : "Order Forwarded"}
              </h2>
              <p className="text-sm text-gray-500 mb-4">
                {forwardedInfoModal.order.status === "cancelled"
                  ? "This parcel was forwarded to the courier but is currently cancelled or deleted."
                  : "This order has already been successfully forwarded to the courier."}
              </p>
              <div className="bg-gray-50 rounded-xl p-4 text-left border border-gray-100 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Courier
                  </span>
                  <div className="flex items-center gap-1.5">
                    <img
                      src={getCourierIcon(forwardedInfoModal.order.courierProvider)}
                      alt={forwardedInfoModal.order.courierProvider || "Courier"}
                      className="w-4 h-4 object-contain rounded"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                    <span className="text-sm font-bold text-gray-900 uppercase">
                      {forwardedInfoModal.order.courierProvider || "Unknown"}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Courier Status
                  </span>
                  {forwardedInfoModal.order.status === "cancelled" ? (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                      Cancelled
                    </span>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 capitalize">
                      {forwardedInfoModal.order.status || "Forwarded"}
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Consignment ID
                  </span>
                  <span className="text-sm font-mono text-blue-600 bg-slate-50 px-2 py-0.5 rounded font-semibold">
                    {forwardedInfoModal.order.consignmentId}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex gap-2">
              <button
                onClick={() => setForwardedInfoModal(null)}
                className="py-3 px-4 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => handleSyncOrderStatus(forwardedInfoModal.order)}
                disabled={syncingOrderId === forwardedInfoModal.order._id}
                className="py-3 px-4 text-sm font-bold bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                title="Refresh order status from courier"
              >
                <RefreshCw className={`w-4 h-4 text-slate-600 ${syncingOrderId === forwardedInfoModal.order._id ? "animate-spin" : ""}`} />
                <span>{syncingOrderId === forwardedInfoModal.order._id ? "Syncing..." : "Sync Status"}</span>
              </button>
              <button
                onClick={() => {
                  const provider =
                    forwardedInfoModal.order.courierProvider?.toLowerCase() ||
                    "";
                  const cid = forwardedInfoModal.order.consignmentId;
                  if (!cid) return;

                  const url =
                    forwardedInfoModal.order.trackingUrl ||
                    forwardedInfoModal.order.courierTrackingUrl ||
                    getCourierTrackingUrl(provider, cid);

                  window.open(url, "_blank", "noopener,noreferrer");
                }}
                className="flex-1 py-3 text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-xl transition-colors shadow-md flex items-center justify-center gap-2"
              >
                Track Order
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tracking Iframe Modal */}
      {trackingIframeUrl && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] sm:p-4 font-sans">
          <div className="bg-white sm:rounded-2xl w-full h-full sm:h-[90vh] sm:max-w-5xl flex flex-col overflow-hidden shadow-2xl relative">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50 shrink-0">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                Live Tracking
              </h2>
              <div className="flex items-center gap-2">
                <a
                  href={trackingIframeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-600 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-blue-600/20 flex items-center gap-1.5 transition-colors"
                >
                  <span>Open in new tab</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setTrackingIframeUrl(null)}
                  className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500 hover:text-gray-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 w-full bg-gray-100 relative">
              <iframe
                src={trackingIframeUrl}
                className="w-full h-full border-0"
                title="Order Tracking"
                allow="fullscreen"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
