'use client';

import { useEffect, useState } from 'react';
import { HardDrive, Image as ImageIcon, Globe, Loader2, Plus, Minus } from 'lucide-react';
import { api } from '@/utils/api';

const CATEGORY_META: Record<string, { label: string; icon: any; badge: string }> = {
  storage: { label: 'Image Storage', icon: HardDrive, badge: 'bg-indigo-50 text-indigo-700' },
  image_bandwidth: { label: 'Image Bandwidth', icon: ImageIcon, badge: 'bg-emerald-50 text-emerald-700' },
  general_bandwidth: { label: 'General Traffic', icon: Globe, badge: 'bg-blue-50 text-blue-700' },
};

let cachedResourceAddons: any[] | null = null;

export default function ResourceAddonsSection({
  onSelectResourceAddon,
  onLoadedCount,
  hidden = false,
}: {
  platformAccounts?: any[];
  onSelectResourceAddon?: (addon: any, qty: number) => void;
  onLoadedCount?: (count: number) => void;
  hidden?: boolean;
}) {
  const [addons, setAddons] = useState<any[]>(cachedResourceAddons || []);
  const [loading, setLoading] = useState(cachedResourceAddons === null);
  const [customQtyById, setCustomQtyById] = useState<Record<string, number>>({});

  const load = async () => {
    try {
      const aRes = await api.get('/resources/addons');
      const list = aRes.data?.data || [];
      cachedResourceAddons = list;
      setAddons(list);
      onLoadedCount?.(list.length);
    } catch {
      if (cachedResourceAddons === null) {
        onLoadedCount?.(0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cachedResourceAddons !== null) {
      onLoadedCount?.(cachedResourceAddons.length);
    }
    load();
  }, []);

  const formatTotalBytes = (bytes: number) => {
    const GB = 1024 * 1024 * 1024;
    const MB = 1024 * 1024;
    if (bytes >= GB) return `${(bytes / GB).toFixed(bytes % GB === 0 ? 0 : 2)} GB`;
    return `${Math.round(bytes / MB)} MB`;
  };

  const stepQty = (a: any, delta: number) => {
    const minQ = a.isCustomQuantity ? Math.max(1, a.minQuantity || 1) : 1;
    const maxQ = Math.max(minQ, a.remainingPurchasable || minQ);
    const cur = customQtyById[a.id] ?? minQ;
    const next = Math.max(minQ, Math.min(maxQ, cur + delta));
    setCustomQtyById((prev) => ({ ...prev, [a.id]: next }));
  };

  if (hidden || loading || addons.length === 0) return null;

  return (
    <div className="space-y-5 mt-8 pt-8 border-t border-gray-200">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Storage &amp; Bandwidth Add-ons</h2>
        <p className="text-xs text-gray-500">
          Purchase extra image storage, image CDN bandwidth, or general traffic capacity configured by the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {addons.map((a) => {
          const meta = CATEGORY_META[a.category] || CATEGORY_META.storage;
          const Icon = meta.icon;
          const soldOut = a.remainingPurchasable <= 0;
          const minQ = a.isCustomQuantity ? Math.max(1, a.minQuantity || 1) : 1;
          const maxQ = Math.max(minQ, a.remainingPurchasable || minQ);
          const qty = a.isCustomQuantity ? Math.min(maxQ, Math.max(minQ, customQtyById[a.id] ?? minQ)) : 1;
          const totalBytes = (a.quantityBytes || 0) * qty;
          const totalPrice = Math.round((a.effectivePrice || 0) * qty * 100) / 100;

          return (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {meta.label}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">
                    +{a.displayQuantity} {a.displayUnit}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">{a.name}</h3>
                  {a.isCustomQuantity && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      Custom
                    </span>
                  )}
                </div>

                {a.description && <p className="text-xs text-gray-500">{a.description}</p>}

                {a.isCustomQuantity && !soldOut && (
                  <div className="mt-2 p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700">
                        Amount ({formatTotalBytes(minQ * a.quantityBytes)} – {formatTotalBytes(maxQ * a.quantityBytes)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepQty(a, -1)}
                          disabled={qty <= minQ}
                          className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[68px] text-center font-bold text-gray-900">
                          {formatTotalBytes(totalBytes)}
                        </span>
                        <button
                          type="button"
                          onClick={() => stepQty(a, 1)}
                          disabled={qty >= maxQ}
                          className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span>Step: +{a.displayQuantity} {a.displayUnit}</span>
                      <span className="font-bold text-indigo-700">Price: ৳{totalPrice}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div>
                  <span className="text-lg font-extrabold text-gray-900">৳{totalPrice}</span>
                  {!a.isCustomQuantity && a.promoPrice != null && a.promoPrice < a.price && (
                    <span className="ml-1.5 text-xs text-gray-400 line-through">৳{a.price}</span>
                  )}
                  {a.isCustomQuantity && (
                    <span className="ml-1.5 text-[11px] text-gray-500">
                      (৳{a.effectivePrice} / {a.displayQuantity} {a.displayUnit})
                    </span>
                  )}
                  <div className="text-[11px] text-gray-400 capitalize">{a.durationType.replace('_', ' ')}</div>
                </div>
                <button
                  type="button"
                  disabled={soldOut}
                  onClick={() => onSelectResourceAddon?.(a, qty)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#122846] via-[#0369a1] to-[#0284c7] hover:from-[#0d1e35] hover:to-[#0284c7] disabled:from-gray-200 disabled:to-gray-200 disabled:text-gray-500 text-white text-xs font-semibold cursor-pointer shadow-sm"
                >
                  {soldOut ? 'Max Limit Reached' : 'Purchase'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
