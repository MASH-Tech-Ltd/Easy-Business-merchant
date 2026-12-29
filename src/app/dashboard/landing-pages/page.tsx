'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';
import {
  Plus,
  ExternalLink,
  Copy,
  Edit3,
  Trash2,
  Search,
  ShoppingBag,
  Users,
  Lightbulb,
} from 'lucide-react';

export default function LandingPagesListPage() {
  const [pages, setPages] = useState<any[]>([]);
  const [quota, setQuota] = useState<{
    hasAddon: boolean;
    limit: number;
    used: number;
    remaining: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [storeOrigin, setStoreOrigin] = useState('');
  const [search, setSearch] = useState('');
  const [perPage, setPerPage] = useState(15);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const [lpRes, summaryRes] = await Promise.all([
        api.get('/landing-pages'),
        api.get('/analytics/dashboard-summary').catch(() => null),
      ]);
      setPages(Array.isArray(lpRes.data?.data) ? lpRes.data.data : []);
      if (lpRes.data?.meta?.quota) {
        setQuota(lpRes.data.meta.quota);
      }
      const store = summaryRes?.data?.data?.store;
      if (store) {
        const rawBaseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || '';
        const baseDomain =
          rawBaseDomain && !rawBaseDomain.includes('localhost')
            ? rawBaseDomain
            : 'masheco.com';
        const cleanCustomDomain = store.customDomain
          ? String(store.customDomain).replace(/^https?:\/\//i, '').replace(/\/+$/, '')
          : '';
        const displayHost = cleanCustomDomain
          ? cleanCustomDomain
          : store.slug
            ? `${store.slug}.${baseDomain}`
            : '';
        if (displayHost) {
          setStoreOrigin(`https://${displayHost}`);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to load landing pages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, []);

  const handleTogglePublish = async (item: any) => {
    try {
      const nextState = !item.isPublished;
      await api.patch(`/landing-pages/${item._id}`, { isPublished: nextState });
      setPages((prev) =>
        prev.map((p) => (p._id === item._id ? { ...p, isPublished: nextState } : p))
      );
      toast.success(nextState ? 'Landing page published' : 'Landing page set to draft');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete landing page "${title}"?`)) return;
    try {
      await api.delete(`/landing-pages/${id}`);
      setPages((prev) => prev.filter((p) => p._id !== id));
      toast.success('Landing page deleted');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete landing page');
    }
  };

  const getPublicUrl = (slug: string) => {
    const cleanSlug = String(slug || '').replace(/^\/?(lp\/)+/i, '');
    return storeOrigin ? `${storeOrigin}/lp/${cleanSlug}` : `/lp/${cleanSlug}`;
  };

  const handleCopyLink = (slug: string) => {
    const url = getPublicUrl(slug);
    navigator.clipboard.writeText(url);
    toast.success('Landing page link copied!');
  };

  const filteredPages = pages.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (item.title || '').toLowerCase().includes(q) ||
      (item.heroTitle || '').toLowerCase().includes(q) ||
      (item.slug || '').toLowerCase().includes(q) ||
      (item.productId?.title || '').toLowerCase().includes(q)
    );
  });

  const visiblePages = filteredPages.slice(0, perPage);

  return (
    <div className="w-full px-4 sm:px-6 py-4 space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        {/* Top Toolbar */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">
            Landing Pages
            {quota && (
              <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                {quota.hasAddon ? `${quota.used} / ${quota.limit} Used` : 'Add-on Required'}
              </span>
            )}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search headline or URL"
                className="pl-3 pr-8 py-1.5 border border-gray-300 rounded-lg text-xs sm:text-sm w-48 sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <Link
              href="/dashboard/landing-pages/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add New</span>
            </Link>

            <Link
              href="/dashboard/checkout-leads"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-medium transition"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Incomplete orders</span>
            </Link>
          </div>
        </div>

        {/* Quota / Add-on Callout */}
        {quota && (!quota.hasAddon || quota.remaining === 0) && (
          <div className="mx-4 mt-3 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              {!quota.hasAddon
                ? 'Landing Pages add-on (3 pages / ৳199 per month) is required to create new landing pages.'
                : `You have reached your Landing Pages limit (${quota.used}/${quota.limit}).`}
            </span>
            <Link
              href="/dashboard/subscription/addons"
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0"
            >
              Get Landing Pages Add-on (৳199/mo)
            </Link>
          </div>
        )}

        {/* Tip Bar */}
        <div className="mx-4 my-3 px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-200/80 text-xs text-gray-600 flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            Each landing page runs standalone on <code className="font-mono text-gray-800">/lp/your-slug</code> without your main store header or footer, ideal for Facebook &amp; TikTok ad campaigns.
          </span>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-gray-200 bg-gray-50/70 text-xs font-semibold text-gray-700">
                <th className="py-3 px-4 w-10">#</th>
                <th className="py-3 px-4">Headline</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Style</th>
                <th className="py-3 px-4">URL</th>
                <th className="py-3 px-4 text-center">Views</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-500">
                    Loading landing pages...
                  </td>
                </tr>
              ) : visiblePages.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-500">
                    No landing pages created yet.
                  </td>
                </tr>
              ) : (
                visiblePages.map((item, idx) => {
                  const prod = item.productId;
                  const thumb = prod?.images?.[0]?.secure_url || item.heroImage;
                  const publicUrl = getPublicUrl(item.slug);
                  return (
                    <tr key={item._id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3 px-4 text-gray-500 text-xs">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {thumb ? (
                              <img src={thumb} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <ShoppingBag className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 truncate max-w-[220px]">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate max-w-[220px]">
                              {item.heroTitle}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-700 max-w-[180px] truncate">
                        {prod?.title || 'Linked Product'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-mono text-[11px] uppercase">
                            {item.templateId || 'lp-01'}
                          </span>
                          <span
                            className="w-3 h-3 rounded-full border border-black/10"
                            style={{ backgroundColor: item.primaryColor || '#5e112e' }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs text-gray-600 truncate max-w-[160px]">
                            /lp/{item.slug}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(item.slug)}
                            title="Copy URL"
                            className="text-blue-600 hover:text-blue-700 p-1 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center text-gray-700">{item.views || 0}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(item)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer ${
                            item.isPublished
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          {item.isPublished ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Live Page"
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <Link
                            href={`/dashboard/landing-pages/${item._id}/edit`}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id, item.title)}
                            title="Delete"
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-4 py-3 bg-gray-50/70 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span>
            {filteredPages.length === 0
              ? 'No results'
              : `Showing ${visiblePages.length} of ${filteredPages.length} landing pages`}
          </span>
          <div className="flex items-center gap-2">
            <span>Per page</span>
            <select
              value={perPage}
              onChange={(e) => setPerPage(Number(e.target.value))}
              className="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700 text-xs"
            >
              <option value={15}>15</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
