'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Ticket,
  Plus,
  Search,
  BarChart3,
  Edit3,
  Trash2,
  Power,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  CheckCircle2,
  Clock,
  Ban,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/utils/api';
import { toast } from 'react-hot-toast';
import { getClientCache, setClientCache } from '@/utils/clientCache';

type TDiscountType = 'percentage' | 'fixed' | 'free_shipping';
type TComputedStatus = 'ACTIVE' | 'INACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'EXHAUSTED';

interface CouponItem {
  _id: string;
  code: string;
  name: string;
  description?: string;
  discountType: TDiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  pendingCount: number;
  remainingQuantity: number;
  perCustomerLimit: number;
  maxTotalDiscountBudget?: number | null;
  totalDiscountGiven: number;
  pendingDiscountAmount: number;
  reversedDiscountAmount: number;
  startDate: string;
  expiryDate: string;
  applicableProducts: string[];
  applicableCategories: string[];
  customerEligibility: 'all' | 'new';
  isActive: boolean;
  autoApply: boolean;
  computedStatus: TComputedStatus;
  createdAt: string;
}

interface SummaryMeta {
  totalCoupons: number;
  maxCoupons: number;
  availableSlots: number;
  activeCoupons: number;
  totalRedemptions: number;
  totalDiscountGiven: number;
}

interface CouponAnalytics {
  couponId: string;
  code: string;
  name: string;
  status: TComputedStatus;
  totalQuantity: number;
  usedCount: number;
  pendingCount: number;
  remainingQuantity: number;
  totalSuccessfulRedemptions: number;
  totalDiscountGiven: number;
  totalCustomerSavings: number;
  pendingDiscount: number;
  reversedDiscount: number;
  totalOrdersGenerated: number;
  maxTotalDiscountBudget: number | null;
}

interface OptionItem {
  _id: string;
  title?: string;
  name?: string;
}

const toLocalDatetimeInput = (iso?: string) => {
  const d = iso ? new Date(iso) : new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

const formatDateTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

const statusBadge = (status: TComputedStatus) => {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'SCHEDULED':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'INACTIVE':
      return 'bg-gray-100 text-gray-600 border-gray-200';
    case 'EXPIRED':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'EXHAUSTED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200';
  }
};

export default function CouponsPage() {
  const initialCacheKey = 'merchant:coupons:1:10::all:all:::newest';
  const cachedInitial = getClientCache<any>(initialCacheKey);
  const cachedOptions = getClientCache<{ products: OptionItem[]; categories: OptionItem[] }>('merchant:coupon-options');

  const [coupons, setCoupons] = useState<CouponItem[]>(cachedInitial?.data || []);
  const [summary, setSummary] = useState<SummaryMeta>(
    cachedInitial?.summary || {
      totalCoupons: 0,
      maxCoupons: 20,
      availableSlots: 20,
      activeCoupons: 0,
      totalRedemptions: 0,
      totalDiscountGiven: 0,
    }
  );
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState('');

  // Server-side filters & pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(cachedInitial?.totalPages || 1);
  const [totalRecords, setTotalRecords] = useState(cachedInitial?.totalRecords || 0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [discountTypeFilter, setDiscountTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Products & Categories for scoping
  const [products, setProducts] = useState<OptionItem[]>(cachedOptions?.products || []);
  const [categories, setCategories] = useState<OptionItem[]>(cachedOptions?.categories || []);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<TDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [usageLimit, setUsageLimit] = useState('50');
  const [perCustomerLimit, setPerCustomerLimit] = useState('1');
  const [maxTotalDiscountBudget, setMaxTotalDiscountBudget] = useState('');
  const [startDate, setStartDate] = useState(toLocalDatetimeInput());
  const [expiryDate, setExpiryDate] = useState(
    toLocalDatetimeInput(new Date(Date.now() + 7 * 86400000).toISOString())
  );
  const [customerEligibility, setCustomerEligibility] = useState<'all' | 'new'>('all');
  const [applicableProducts, setApplicableProducts] = useState<string[]>([]);
  const [applicableCategories, setApplicableCategories] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [autoApply, setAutoApply] = useState(false);

  // Analytics Modal
  const [analyticsData, setAnalyticsData] = useState<CouponAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Confirmation Dialog
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete' | 'toggle';
    coupon: CouponItem;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCoupons = useCallback(async (forceLoader = false) => {
    const cacheKey = `merchant:coupons:${page}:${limit}:${search.trim()}:${statusFilter}:${discountTypeFilter}:${dateFrom}:${dateTo}:${sortBy}`;
    const cached = getClientCache<any>(cacheKey);

    if (cached && !forceLoader) {
      setCoupons(cached.data || []);
      setTotalPages(cached.totalPages || 1);
      setTotalRecords(cached.totalRecords || 0);
      if (cached.summary) setSummary(cached.summary);
      setLoading(false);
    } else if (!cached) {
      setLoading(true);
    }

    setError('');
    try {
      const res = await api.get('/coupons', {
        params: {
          page,
          limit,
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          discountType: discountTypeFilter !== 'all' ? discountTypeFilter : undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortBy,
        },
      });
      const data = res.data?.data || [];
      const meta = res.data?.meta || {};
      const nextPages = meta.totalPages || 1;
      const nextTotal = meta.total || 0;

      setCoupons(data);
      setTotalPages(nextPages);
      setTotalRecords(nextTotal);
      if (meta.summary) {
        setSummary(meta.summary);
      }

      setClientCache(cacheKey, {
        data,
        totalPages: nextPages,
        totalRecords: nextTotal,
        summary: meta.summary,
      });
    } catch (err: any) {
      if (!cached) {
        const msg = err?.response?.data?.message || 'Failed to load coupons';
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter, discountTypeFilter, dateFrom, dateTo, sortBy]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get('/products', { params: { page: 1, limit: 100 } }),
          api.get('/categories', { params: { page: 1, limit: 100 } }),
        ]);
        const nextProducts = prodRes.data?.data || prodRes.data?.data?.data || [];
        const nextCategories = catRes.data?.data || catRes.data?.data?.data || [];
        setProducts(nextProducts);
        setCategories(nextCategories);
        setClientCache('merchant:coupon-options', {
          products: nextProducts,
          categories: nextCategories,
        });
      } catch {
        // Non-blocking
      }
    };
    loadOptions();
  }, []);

  const isLimitReached = summary.totalCoupons >= summary.maxCoupons;

  const openCreateModal = () => {
    if (isLimitReached) {
      toast.error(`Maximum coupon limit (${summary.maxCoupons}) reached.`);
      return;
    }
    setEditingCoupon(null);
    setCode('');
    setName('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('10');
    setMaxDiscountAmount('');
    setMinOrderAmount('0');
    setUsageLimit('50');
    setPerCustomerLimit('1');
    setMaxTotalDiscountBudget('');
    setStartDate(toLocalDatetimeInput());
    setExpiryDate(
      toLocalDatetimeInput(new Date(Date.now() + 7 * 86400000).toISOString())
    );
    setCustomerEligibility('all');
    setApplicableProducts([]);
    setApplicableCategories([]);
    setIsActive(true);
    setAutoApply(false);
    setIsFormOpen(true);
  };

  const openEditModal = (coupon: CouponItem) => {
    setEditingCoupon(coupon);
    setCode(coupon.code);
    setName(coupon.name);
    setDescription(coupon.description || '');
    setDiscountType(coupon.discountType);
    setDiscountValue(String(coupon.discountValue ?? 0));
    setMaxDiscountAmount(
      coupon.maxDiscountAmount != null ? String(coupon.maxDiscountAmount) : ''
    );
    setMinOrderAmount(String(coupon.minOrderAmount ?? 0));
    setUsageLimit(String(coupon.usageLimit));
    setPerCustomerLimit(String(coupon.perCustomerLimit ?? 1));
    setMaxTotalDiscountBudget(
      coupon.maxTotalDiscountBudget != null ? String(coupon.maxTotalDiscountBudget) : ''
    );
    setStartDate(toLocalDatetimeInput(coupon.startDate));
    setExpiryDate(toLocalDatetimeInput(coupon.expiryDate));
    setCustomerEligibility(coupon.customerEligibility || 'all');
    setApplicableProducts(coupon.applicableProducts || []);
    setApplicableCategories(coupon.applicableCategories || []);
    setIsActive(coupon.isActive);
    setAutoApply(Boolean(coupon.autoApply));
    setIsFormOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error('Coupon code and name are required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim(),
        discountType,
        discountValue: discountType === 'free_shipping' ? 0 : Number(discountValue) || 0,
        maxDiscountAmount:
          discountType === 'percentage' && maxDiscountAmount.trim() !== ''
            ? Number(maxDiscountAmount)
            : null,
        minOrderAmount: Number(minOrderAmount) || 0,
        usageLimit: Number(usageLimit) || 1,
        perCustomerLimit: Number(perCustomerLimit) || 1,
        maxTotalDiscountBudget:
          maxTotalDiscountBudget.trim() !== '' ? Number(maxTotalDiscountBudget) : null,
        startDate: new Date(startDate).toISOString(),
        expiryDate: new Date(expiryDate).toISOString(),
        customerEligibility,
        applicableProducts,
        applicableCategories,
        isActive,
        autoApply,
      };

      if (editingCoupon) {
        await api.patch(`/coupons/${editingCoupon._id}`, payload);
        toast.success('Coupon updated successfully');
      } else {
        await api.post('/coupons', payload);
        toast.success('Coupon created successfully');
      }

      setIsFormOpen(false);
      fetchCoupons();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save coupon';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const openAnalytics = async (coupon: CouponItem) => {
    setAnalyticsLoading(true);
    setAnalyticsData(null);
    try {
      const res = await api.get(`/coupons/${coupon._id}/analytics`);
      setAnalyticsData(res.data?.data || null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load coupon analytics');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction.type === 'delete') {
        await api.delete(`/coupons/${confirmAction.coupon._id}`);
        toast.success(`Coupon "${confirmAction.coupon.code}" deleted`);
      } else {
        const nextActive = !confirmAction.coupon.isActive;
        await api.patch(`/coupons/${confirmAction.coupon._id}/status`, {
          isActive: nextActive,
        });
        toast.success(
          `Coupon "${confirmAction.coupon.code}" ${nextActive ? 'activated' : 'deactivated'}`
        );
      }
      setConfirmAction(null);
      fetchCoupons();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleMultiSelect = (id: string, list: string[], setter: (v: string[]) => void) => {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  return (
    <div className="w-full p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Discount & Coupons
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">
                Create, monitor, and manage store discount codes & redemptions
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-700 shadow-xs">
            Total Coupons:{' '}
            <span className={isLimitReached ? 'text-red-600 font-bold' : 'text-blue-600 font-bold'}>
              {summary.totalCoupons} / {summary.maxCoupons}
            </span>
            <span className="mx-2 text-gray-300">|</span>
            Available Slots:{' '}
            <span className="font-bold text-gray-900">{summary.availableSlots}</span>
          </div>

          <button
            onClick={openCreateModal}
            disabled={isLimitReached}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>
      </div>

      {/* 20-Coupon Limit Banner */}
      {isLimitReached && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 text-amber-800 text-xs sm:text-sm">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <div>
            <strong>Coupon limit reached ({summary.maxCoupons} / {summary.maxCoupons}).</strong>{' '}
            Expired or deactivated coupons still count toward your store limit. Edit an existing
            coupon or delete an unused coupon to free up a slot.
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Total Coupons</p>
          <p className="text-xl font-bold text-gray-900 mt-1">
            {summary.totalCoupons} <span className="text-xs font-normal text-gray-400">/ {summary.maxCoupons}</span>
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Active Coupons</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">{summary.activeCoupons}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Total Redemptions</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{summary.totalRedemptions}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Total Discount Given</p>
          <p className="text-xl font-bold text-blue-600 mt-1">
            ৳{Number(summary.totalDiscountGiven || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-gray-500">Remaining Slots</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{summary.availableSlots}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by coupon code or name..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:border-blue-600"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="EXPIRED">Expired</option>
            <option value="EXHAUSTED">Exhausted</option>
          </select>

          <select
            value={discountTypeFilter}
            onChange={(e) => {
              setDiscountTypeFilter(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:border-blue-600"
          >
            <option value="all">All Discount Types</option>
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (৳)</option>
            <option value="free_shipping">Free Shipping</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:border-blue-600"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="most_used">Sort: Most Used</option>
            <option value="highest_discount">Sort: Highest Discount</option>
          </select>

          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:border-blue-600"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-gray-500 font-medium">Expiry Date Range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
          />
          {(dateFrom || dateTo || search || statusFilter !== 'all' || discountTypeFilter !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setDiscountTypeFilter('all');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="text-blue-600 hover:underline font-medium ml-1 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <span className="text-xs sm:text-sm text-red-700">{error}</span>
          <button
            onClick={() => fetchCoupons(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <Ticket className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-gray-900">No coupons found</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Create your first discount coupon to boost conversions and track customer savings.
            </p>
            {!isLimitReached && (
              <button
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Coupon
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="px-4 py-3">Coupon Code</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Remaining</th>
                    <th className="px-4 py-3">Total Savings</th>
                    <th className="px-4 py-3">Start Date</th>
                    <th className="px-4 py-3">Expiry Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {coupons.map((c) => (
                    <tr key={c._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded text-xs">
                            {c.code}
                          </span>
                          {c.autoApply && (
                            <span className="text-[10px] font-semibold bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                              AUTO
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[180px]">
                          {c.name}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-gray-800">
                        {c.discountType === 'percentage' && (
                          <span>
                            {c.discountValue}% OFF
                            {c.maxDiscountAmount ? (
                              <span className="block text-[10px] text-gray-400 font-normal">
                                Max ৳{c.maxDiscountAmount}
                              </span>
                            ) : null}
                          </span>
                        )}
                        {c.discountType === 'fixed' && (
                          <span>৳{c.discountValue.toLocaleString()} OFF</span>
                        )}
                        {c.discountType === 'free_shipping' && (
                          <span className="text-blue-600">Free Shipping</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-700">
                        <span className="font-semibold">{c.usedCount}</span> / {c.usageLimit}
                        {c.pendingCount > 0 && (
                          <span className="block text-[10px] text-amber-600">
                            {c.pendingCount} pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-gray-800">
                        {c.remainingQuantity}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-emerald-700">
                        ৳{Number(c.totalDiscountGiven || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {formatDateTime(c.startDate)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {formatDateTime(c.expiryDate)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge(
                            c.computedStatus
                          )}`}
                        >
                          {c.computedStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openAnalytics(c)}
                            title="View Analytics"
                            className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <BarChart3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(c)}
                            title="Edit Coupon"
                            className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setConfirmAction({ type: 'toggle', coupon: c })}
                            title={c.isActive ? 'Deactivate' : 'Activate'}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              c.isActive
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-gray-400 hover:bg-gray-100'
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setConfirmAction({ type: 'delete', coupon: c })}
                            title="Delete Coupon"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden divide-y divide-gray-100">
              {coupons.map((c) => (
                <div key={c._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded text-xs">
                          {c.code}
                        </span>
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(
                            c.computedStatus
                          )}`}
                        >
                          {c.computedStatus}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-gray-700 mt-1">{c.name}</p>
                    </div>
                    <div className="text-right text-xs font-bold text-blue-600">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}% OFF`
                        : c.discountType === 'fixed'
                          ? `৳${c.discountValue} OFF`
                          : 'Free Shipping'}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-gray-50 p-2.5 rounded-lg">
                    <div>
                      <span className="text-gray-400 block text-[10px]">Used / Total</span>
                      <span className="font-semibold text-gray-800">
                        {c.usedCount} / {c.usageLimit}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">Remaining</span>
                      <span className="font-semibold text-gray-800">{c.remainingQuantity}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">Savings</span>
                      <span className="font-semibold text-emerald-700">
                        ৳{Number(c.totalDiscountGiven || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>
                      {formatDateTime(c.startDate)} → {formatDateTime(c.expiryDate)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openAnalytics(c)}
                        className="p-1.5 text-gray-600 hover:text-blue-600"
                      >
                        <BarChart3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEditModal(c)}
                        className="p-1.5 text-gray-600 hover:text-blue-600"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmAction({ type: 'toggle', coupon: c })}
                        className="p-1.5 text-gray-600 hover:text-emerald-600"
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmAction({ type: 'delete', coupon: c })}
                        className="p-1.5 text-gray-600 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-gray-200 bg-gray-50/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
              <span>
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalRecords}{' '}
                coupons)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                {editingCoupon ? `Edit Coupon (${editingCoupon.code})` : 'Create New Coupon'}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="p-5 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="e.g. SAVE100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono uppercase text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Coupon Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Eid Flash Sale 10% Off"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Internal Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional internal note for your team..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Discount Type *
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as TDiscountType)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed / Flat (৳)</option>
                    <option value="free_shipping">Free Shipping</option>
                  </select>
                </div>

                {discountType !== 'free_shipping' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {discountType === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount (৳)'} *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={discountType === 'percentage' ? 100 : undefined}
                      required
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                {discountType === 'percentage' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Max Discount Cap (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={maxDiscountAmount}
                      onChange={(e) => setMaxDiscountAmount(e.target.value)}
                      placeholder="No cap"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Min Order Amount (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Total Quantity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Per Customer Limit *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={perCustomerLimit}
                    onChange={(e) => setPerCustomerLimit(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Max Total Budget (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxTotalDiscountBudget}
                    onChange={(e) => setMaxTotalDiscountBudget(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Expiry Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Customer Eligibility
                  </label>
                  <select
                    value={customerEligibility}
                    onChange={(e) => setCustomerEligibility(e.target.value as 'all' | 'new')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="all">All Customers</option>
                    <option value="new">New Customers Only</option>
                  </select>
                </div>
              </div>

              {/* Applicable Categories & Products */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Applicable Categories ({applicableCategories.length || 'All'})
                  </label>
                  <div className="border border-gray-200 rounded-lg max-h-28 overflow-y-auto p-2 space-y-1 bg-gray-50/50">
                    {categories.length === 0 ? (
                      <p className="text-[11px] text-gray-400">No categories loaded</p>
                    ) : (
                      categories.map((cat) => (
                        <label
                          key={cat._id}
                          className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={applicableCategories.includes(cat._id)}
                            onChange={() =>
                              toggleMultiSelect(
                                cat._id,
                                applicableCategories,
                                setApplicableCategories
                              )
                            }
                            className="accent-blue-600"
                          />
                          <span className="truncate">{cat.name || cat.title}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Applicable Products ({applicableProducts.length || 'All'})
                  </label>
                  <div className="border border-gray-200 rounded-lg max-h-28 overflow-y-auto p-2 space-y-1 bg-gray-50/50">
                    {products.length === 0 ? (
                      <p className="text-[11px] text-gray-400">No products loaded</p>
                    ) : (
                      products.map((prod) => (
                        <label
                          key={prod._id}
                          className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={applicableProducts.includes(prod._id)}
                            onChange={() =>
                              toggleMultiSelect(
                                prod._id,
                                applicableProducts,
                                setApplicableProducts
                              )
                            }
                            className="accent-blue-600"
                          />
                          <span className="truncate">{prod.title || prod.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-blue-600 w-4 h-4"
                  />
                  <span>Active immediately</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoApply}
                    onChange={(e) => setAutoApply(e.target.checked)}
                    className="accent-blue-600 w-4 h-4"
                  />
                  <span>Auto Apply (eligible checkout)</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : editingCoupon
                      ? 'Save Changes'
                      : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {(analyticsLoading || analyticsData) && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Coupon Analytics {analyticsData ? `— ${analyticsData.code}` : ''}
                </h2>
                {analyticsData && (
                  <p className="text-xs text-gray-500">{analyticsData.name}</p>
                )}
              </div>
              <button
                onClick={() => {
                  setAnalyticsData(null);
                  setAnalyticsLoading(false);
                }}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {analyticsLoading ? (
              <div className="p-6 space-y-3">
                <div className="h-16 bg-gray-100 rounded-xl animate-pulse" />
                <div className="h-16 bg-gray-100 rounded-xl animate-pulse" />
              </div>
            ) : analyticsData ? (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <span className="text-gray-500 block">Total Quantity</span>
                    <span className="text-base font-bold text-gray-900">
                      {analyticsData.totalQuantity}
                    </span>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-xl">
                    <span className="text-emerald-700 block">Successful Used</span>
                    <span className="text-base font-bold text-emerald-700">
                      {analyticsData.totalSuccessfulRedemptions}
                    </span>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-xl">
                    <span className="text-blue-700 block">Remaining Qty</span>
                    <span className="text-base font-bold text-blue-700">
                      {analyticsData.remainingQuantity}
                    </span>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-xl">
                    <span className="text-emerald-700 block">Total Discount Given</span>
                    <span className="text-base font-bold text-emerald-700">
                      ৳{analyticsData.totalDiscountGiven.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl">
                    <span className="text-amber-700 block">Pending Discount</span>
                    <span className="text-base font-bold text-amber-700">
                      ৳{analyticsData.pendingDiscount.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-rose-50 p-3 rounded-xl">
                    <span className="text-rose-700 block">Reversed Discount</span>
                    <span className="text-base font-bold text-rose-700">
                      ৳{analyticsData.reversedDiscount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs text-gray-600">
                  <span>Total Orders Generated:</span>
                  <span className="font-bold text-gray-900">
                    {analyticsData.totalOrdersGenerated}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>Total Customer Savings:</span>
                  <span className="font-bold text-emerald-700">
                    ৳{analyticsData.totalCustomerSavings.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-base font-bold text-gray-900">
              {confirmAction.type === 'delete'
                ? `Delete Coupon "${confirmAction.coupon.code}"?`
                : `${confirmAction.coupon.isActive ? 'Deactivate' : 'Activate'} "${confirmAction.coupon.code}"?`}
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              {confirmAction.type === 'delete'
                ? 'Deleting an unused coupon will free up a coupon slot. Coupons with existing order redemptions cannot be deleted.'
                : confirmAction.coupon.isActive
                  ? 'Customers will no longer be able to apply this coupon at checkout. Deactivating does not free a coupon slot.'
                  : 'Customers will be able to apply this coupon according to its dates and usage limits.'}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmedAction}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {actionLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
