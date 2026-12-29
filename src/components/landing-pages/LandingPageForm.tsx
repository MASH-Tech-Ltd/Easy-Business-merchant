'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/utils/api';
import { compressImageToWebp } from '@/utils/imageCompressor';
import { LANDING_TEMPLATES, safeTextOn, safeAccentOn } from './templatesCatalog';
import { getLayoutRecipe } from './layoutRecipes';
import LandingPagePreviewCanvas from './LandingPagePreviewCanvas';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Monitor,
  Smartphone,
  Phone,
  Lock,
  Check,
  Upload,
  CheckCircle2,
  X,
  Pencil,
} from 'lucide-react';

interface LandingPageFormProps {
  initialData?: any;
  isEdit?: boolean;
}

interface ColorPalettePreset {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  ctaBgColor: string;
}

const COLOR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'maroon-gold',
    name: 'Maroon & Gold',
    primaryColor: '#5e112e',
    accentColor: '#f5c518',
    ctaBgColor: '#e11d48',
  },
  {
    id: 'emerald-green',
    name: 'Forest Green',
    primaryColor: '#064e3b',
    accentColor: '#fde047',
    ctaBgColor: '#16a34a',
  },
  {
    id: 'charcoal-amber',
    name: 'Charcoal & Gold',
    primaryColor: '#18181b',
    accentColor: '#fbbf24',
    ctaBgColor: '#d97706',
  },
  {
    id: 'navy-blue',
    name: 'Navy & Sky',
    primaryColor: '#1e1b4b',
    accentColor: '#38bdf8',
    ctaBgColor: '#2563eb',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    primaryColor: '#7c2d12',
    accentColor: '#fed7aa',
    ctaBgColor: '#ea580c',
  },
  {
    id: 'rose-pink',
    name: 'Rose',
    primaryColor: '#831843',
    accentColor: '#fbcfe8',
    ctaBgColor: '#db2777',
  },
  {
    id: 'herbal-emerald',
    name: 'Herbal Emerald',
    primaryColor: '#008a3b',
    accentColor: '#fde047',
    ctaBgColor: '#dc2626',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    primaryColor: '#4c1d95',
    accentColor: '#ddd6fe',
    ctaBgColor: '#7c3aed',
  },
  {
    id: 'teal-mint',
    name: 'Teal & Mint',
    primaryColor: '#115e59',
    accentColor: '#99f6e4',
    ctaBgColor: '#0d9488',
  },
  {
    id: 'crimson-slate',
    name: 'Crimson & Gold',
    primaryColor: '#991b1b',
    accentColor: '#fef08a',
    ctaBgColor: '#dc2626',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    primaryColor: '#0c4a6e',
    accentColor: '#bae6fd',
    ctaBgColor: '#0284c7',
  },
  {
    id: 'espresso-gold',
    name: 'Espresso Gold',
    primaryColor: '#3f2305',
    accentColor: '#f5c518',
    ctaBgColor: '#b45309',
  },
];

const DEFAULT_BENEFITS = [
  '১০০% প্রাকৃতিক ও খাঁটি মানের নিশ্চয়তা',
  'উচ্চ রক্তচাপ ও শর্করা নিয়ন্ত্রণে সহায়ক',
  'রোগ প্রতিরোধ ক্ষমতা ও শক্তি বৃদ্ধি করে',
  'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
];

const DEFAULT_OUR_POINTS = [
  'কোনো কৃত্রিম রঙ বা প্রিজারভেটিভ নেই',
  'ফ্রেশ ও সরাসরি বাছাইকৃত উপাদান থেকে তৈরি',
  'হাইজেনিক ও সিলড প্যাকেজিং',
];

const DEFAULT_OTHERS_POINTS = [
  'কৃত্রিম রঙ ও কেমিক্যাল মেশানো থাকে',
  'দীর্ঘদিন সংরক্ষণের ফলে গুণগত মান কমে যায়',
  'সঠিক মান নিয়ন্ত্রণ ও গ্যারান্টি থাকে না',
];

function getProductImgUrl(img: any): string {
  if (!img) return '';
  if (typeof img === 'string') return img;
  return img.secure_url || img.url || '';
}

function toAsciiSlug(text: string): string {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/(^-|-$)/g, '');
  return ascii || `offer-${Math.random().toString(36).slice(2, 7)}`;
}

export default function LandingPageForm({ initialData, isEdit = false }: LandingPageFormProps) {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [storeInfo, setStoreInfo] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [compressingField, setCompressingField] = useState<'logoUrl' | 'heroImage' | 'benefitsImage' | null>(null);
  const [pendingFiles, setPendingFiles] = useState<{
    logoUrl?: File;
    heroImage?: File;
    benefitsImage?: File;
  }>({});
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData?.slug));
  const [timeLeft, setTimeLeft] = useState({ d: '00', h: '11', m: '57', s: '52' });

  const initialProductId =
    typeof initialData?.productId === 'object'
      ? String(initialData.productId?._id || '')
      : String(initialData?.productId || '');

  const [form, setForm] = useState({
    productId: initialProductId,
    templateId: initialData?.templateId || 'lp-01',
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    isPublished: initialData?.isPublished ?? true,
    primaryColor: initialData?.primaryColor || '#5e112e',
    accentColor: initialData?.accentColor || '#f5c518',
    ctaBgColor: initialData?.ctaBgColor || '#e11d48',
    logoUrl: initialData?.logoUrl || '',
    contactButtonText: initialData?.contactButtonText || 'Contact us',
    contactPhone: initialData?.contactPhone || '',
    heroTitle: initialData?.heroTitle || '',
    heroSubtitle: initialData?.heroSubtitle || '',
    heroCtaText: initialData?.heroCtaText || 'অর্ডার করুন',
    heroImage: initialData?.heroImage || '',
    benefitsTitle: initialData?.benefitsTitle || 'প্রোডাক্টের উপকারিতা',
    benefitsSubtitle: initialData?.benefitsSubtitle || 'নিয়মিত ব্যবহারে আপনি যে সকল উপকারিতা পাবেন:',
    benefitsImage: initialData?.benefitsImage || '',
    benefitsList: initialData?.benefitsList?.length ? initialData.benefitsList : DEFAULT_BENEFITS,
    benefitsCtaText: initialData?.benefitsCtaText || 'অর্ডার করুন',
    comparisonTitle: initialData?.comparisonTitle || 'আমরা VS অন্যরা',
    comparisonSubtitle:
      initialData?.comparisonSubtitle ||
      'চলুন জেনে নেওয়া যাক বাজারের প্রোডাক্ট আর আমাদের প্রোডাক্টের পার্থক্য',
    ourTitle: initialData?.ourTitle || 'আমাদের প্রোডাক্ট',
    ourPoints: initialData?.ourPoints?.length ? initialData.ourPoints : DEFAULT_OUR_POINTS,
    othersTitle: initialData?.othersTitle || 'বাজারের অন্যান্য প্রোডাক্ট',
    othersPoints: initialData?.othersPoints?.length ? initialData.othersPoints : DEFAULT_OTHERS_POINTS,
    callBannerTitle: initialData?.callBannerTitle || 'ফোনে অর্ডার করুন অথবা প্রয়োজনে কল করুন',
    callBannerButtonText: initialData?.callBannerButtonText || 'ফোন করুন',
    checkoutTitle: initialData?.checkoutTitle || 'অর্ডার করতে নিচের ফর্মটি পূরণ করুন',
    checkoutButtonText: initialData?.checkoutButtonText || 'অর্ডার করুন',
    insideDhakaShipping: initialData?.insideDhakaShipping ?? 80,
    outsideDhakaShipping: initialData?.outsideDhakaShipping ?? 120,
    customPrice: initialData?.customPrice ?? '',
    countdownEnabled: initialData?.countdownEnabled ?? true,
    countdownEndDate: initialData?.countdownEndDate || '',
    sectionColors: {
      heroBg: initialData?.sectionColors?.heroBg || '',
      heroText: initialData?.sectionColors?.heroText || '',
      benefitsBg: initialData?.sectionColors?.benefitsBg || '',
      benefitsText: initialData?.sectionColors?.benefitsText || '',
      comparisonBg: initialData?.sectionColors?.comparisonBg || '',
      comparisonText: initialData?.sectionColors?.comparisonText || '',
      callBannerBg: initialData?.sectionColors?.callBannerBg || '',
      callBannerText: initialData?.sectionColors?.callBannerText || '',
      checkoutBg: initialData?.sectionColors?.checkoutBg || '',
      checkoutText: initialData?.sectionColors?.checkoutText || '',
    },
    footerText: initialData?.footerText || '',
  });

  useEffect(() => {
    const targetMs = form.countdownEndDate
      ? new Date(form.countdownEndDate).getTime()
      : Date.now() + 12 * 3600 * 1000;

    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft({
        d: String(d).padStart(2, '0'),
        h: String(h).padStart(2, '0'),
        m: String(m).padStart(2, '0'),
        s: String(s).padStart(2, '0'),
      });
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [form.countdownEndDate]);

  useEffect(() => {
    Promise.all([
      api.get('/products?limit=150').catch(() => null),
      api.get('/analytics/dashboard-summary').catch(() => null),
    ]).then(([prodRes, summaryRes]) => {
      const rawProducts = prodRes?.data?.data?.products || prodRes?.data?.data || [];
      const list = Array.isArray(rawProducts) ? rawProducts : [];
      setProducts(list);

      const store = summaryRes?.data?.data?.store;
      if (store) {
        setStoreInfo(store);
        setForm((prev) => ({
          ...prev,
          logoUrl: prev.logoUrl || store.logo || '',
          contactPhone: prev.contactPhone || store.phone || store.contactPhone || '',
        }));
      }
    });
  }, []);

  const selectedProduct =
    products.find((p) => String(p._id) === String(form.productId)) ||
    (typeof initialData?.productId === 'object' ? initialData.productId : null);

  const productImages: string[] = (selectedProduct?.images || [])
    .map(getProductImgUrl)
    .filter(Boolean);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleProductSelect = (pid: string) => {
    const selected = products.find((p) => String(p._id) === String(pid));
    const firstImg = getProductImgUrl(selected?.images?.[0]);
    const secondImg = getProductImgUrl(selected?.images?.[1]) || firstImg;
    setForm((prev) => {
      const nextTitle = prev.title || selected?.title || '';
      return {
        ...prev,
        productId: pid,
        title: nextTitle,
        slug: !slugTouched && !prev.slug ? toAsciiSlug(selected?.slug || nextTitle) : prev.slug,
        heroTitle: prev.heroTitle || selected?.title || '',
        heroSubtitle: prev.heroSubtitle || selected?.shortDescription || '',
        heroImage: prev.heroImage || firstImg,
        benefitsImage: prev.benefitsImage || secondImg,
      };
    });
  };

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: !slugTouched && !isEdit ? toAsciiSlug(val) : prev.slug,
    }));
  };

  const handleImageSelect = async (
    field: 'logoUrl' | 'heroImage' | 'benefitsImage',
    file?: File
  ) => {
    if (!file) return;
    try {
      setCompressingField(field);
      const compressed = await compressImageToWebp(file, { maxDimension: 1400, quality: 0.82 });
      const blobUrl = URL.createObjectURL(compressed);

      setForm((prev) => {
        const oldVal = (prev as any)[field];
        if (typeof oldVal === 'string' && oldVal.startsWith('blob:')) {
          URL.revokeObjectURL(oldVal);
        }
        return { ...prev, [field]: blobUrl };
      });
      setPendingFiles((prev) => ({ ...prev, [field]: compressed }));
    } catch {
      toast.error('Failed to process image');
    } finally {
      setCompressingField(null);
    }
  };

  const clearImageField = (field: 'logoUrl' | 'heroImage' | 'benefitsImage') => {
    setForm((prev) => {
      const oldVal = (prev as any)[field];
      if (typeof oldVal === 'string' && oldVal.startsWith('blob:')) {
        URL.revokeObjectURL(oldVal);
      }
      return { ...prev, [field]: '' };
    });
    setPendingFiles((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const applyPalette = (preset: ColorPalettePreset) => {
    setForm((prev) => ({
      ...prev,
      primaryColor: preset.primaryColor,
      accentColor: preset.accentColor,
      ctaBgColor: preset.ctaBgColor,
      sectionColors: {
        heroBg: '',
        heroText: '',
        benefitsBg: '',
        benefitsText: '',
        comparisonBg: '',
        comparisonText: '',
        callBannerBg: '',
        callBannerText: '',
        checkoutBg: '',
        checkoutText: '',
      },
    }));
  };

  const updateListItem = (key: 'benefitsList' | 'ourPoints' | 'othersPoints', idx: number, value: string) => {
    setForm((prev) => {
      const next = [...prev[key]];
      next[idx] = value;
      return { ...prev, [key]: next };
    });
  };

  const addListItem = (key: 'benefitsList' | 'ourPoints' | 'othersPoints') => {
    setForm((prev) => ({ ...prev, [key]: [...prev[key], ''] }));
  };

  const removeListItem = (key: 'benefitsList' | 'ourPoints' | 'othersPoints', idx: number) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].filter((_: string, i: number) => i !== idx),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.heroTitle.trim()) {
      toast.error('Page Title and Hero Headline are required');
      return;
    }

    const cleanPayload: Record<string, any> = {
      ...form,
      slug: form.slug.trim() ? toAsciiSlug(form.slug) : toAsciiSlug(form.title),
      insideDhakaShipping: Number(form.insideDhakaShipping) || 0,
      outsideDhakaShipping: Number(form.outsideDhakaShipping) || 0,
      customPrice: form.customPrice === '' ? null : Number(form.customPrice),
      benefitsList: form.benefitsList.map((s: string) => s.trim()).filter(Boolean),
      ourPoints: form.ourPoints.map((s: string) => s.trim()).filter(Boolean),
      othersPoints: form.othersPoints.map((s: string) => s.trim()).filter(Boolean),
    };

    // Never persist temporary local blob: URLs to database
    for (const imgField of ['logoUrl', 'heroImage', 'benefitsImage'] as const) {
      if (typeof cleanPayload[imgField] === 'string' && cleanPayload[imgField].startsWith('blob:')) {
        delete cleanPayload[imgField];
      }
    }

    const hasPendingFiles = Boolean(
      pendingFiles.logoUrl || pendingFiles.heroImage || pendingFiles.benefitsImage
    );

    try {
      setSaving(true);
      let requestBody: any = cleanPayload;
      let headers: Record<string, string> | undefined;

      if (hasPendingFiles) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(cleanPayload)) {
          if (v === undefined) continue;
          if (v === null) {
            fd.append(k, 'null');
          } else if (typeof v === 'object') {
            fd.append(k, JSON.stringify(v));
          } else {
            fd.append(k, String(v));
          }
        }
        if (pendingFiles.logoUrl) fd.append('logoFile', pendingFiles.logoUrl);
        if (pendingFiles.heroImage) fd.append('heroImageFile', pendingFiles.heroImage);
        if (pendingFiles.benefitsImage) fd.append('benefitsImageFile', pendingFiles.benefitsImage);
        requestBody = fd;
        headers = { 'Content-Type': 'multipart/form-data' };
      }

      if (isEdit && initialData?._id) {
        await api.patch(`/landing-pages/${initialData._id}`, requestBody, { headers });
        toast.success('Landing page updated!');
      } else {
        await api.post('/landing-pages', requestBody, { headers });
        toast.success('Landing page created!');
      }
      router.push('/dashboard/landing-pages');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save landing page');
    } finally {
      setSaving(false);
    }
  };

  const previewPrice =
    form.customPrice !== '' && Number(form.customPrice) > 0
      ? Number(form.customPrice)
      : selectedProduct?.discountedPrice || selectedProduct?.originalPrice || selectedProduct?.price || 500;
  const previewHeroImg = form.heroImage || productImages[0] || '';
  const previewBenefitsImg = form.benefitsImage || productImages[1] || productImages[0] || '';
  const previewLogo = form.logoUrl || storeInfo?.logo || '';
  const previewStoreName = storeInfo?.name || form.title || 'Your Store';
  const insideFee = Number(form.insideDhakaShipping ?? 80);

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4 pb-8">
      {/* Top Action Bar */}
      <div className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/dashboard/landing-pages"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-medium text-gray-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>

          <span className="hidden sm:inline-block text-xs text-gray-500 font-mono bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-md truncate max-w-[240px]">
            /lp/{form.slug || 'auto-slug'}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, isPublished: !p.isPublished }))}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              form.isPublished
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-gray-50 border-gray-200 text-gray-600'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                form.isPublished ? 'bg-emerald-500' : 'bg-gray-400'
              }`}
            />
            <span>{form.isPublished ? 'Published' : 'Draft'}</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium disabled:opacity-50 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Card-Grouped Scrollable Editor (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 flex flex-col lg:h-[calc(100vh-165px)] overflow-hidden">
          <div className="grid grid-cols-4 border-b border-gray-200 bg-gray-50 p-1.5 gap-1 shrink-0">
            {[
              { id: 'lp-sec-design', label: 'Setup & Colors' },
              { id: 'lp-sec-hero', label: 'Hero' },
              { id: 'lp-sec-benefits', label: 'Benefits & VS' },
              { id: 'lp-sec-checkout', label: 'Checkout' },
            ].map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="py-1.5 px-2 rounded-lg text-[11px] sm:text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-white hover:shadow-2xs transition cursor-pointer truncate"
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1 bg-gray-50/40">
            {/* SECTION 1: SETUP & COLORS */}
            <div id="lp-sec-design" className="bg-white rounded-xl border border-gray-200/90 p-4 space-y-4 scroll-mt-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  1. Setup &amp; Color Palette
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Template Style
                </label>
                <select
                  value={form.templateId}
                  onChange={(e) => setForm({ ...form, templateId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                >
                  {LANDING_TEMPLATES.map((tpl) => (
                    <option key={tpl.templateId} value={tpl.templateId}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Page Title *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Product Offer Title"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-gray-700">URL Slug</label>
                    <button
                      type="button"
                      onClick={() => {
                        setSlugTouched(false);
                        setForm((p) => ({ ...p, slug: toAsciiSlug(p.title) }));
                      }}
                      className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                    >
                      Auto
                    </button>
                  </div>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm({
                        ...form,
                        slug: e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, '-')
                          .replace(/(^-|-$)/g, ''),
                      });
                    }}
                    placeholder="auto-generated"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono bg-gray-50/50"
                  />
                </div>
              </div>

              {/* Color Palettes */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-700">Color Palette</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {COLOR_PALETTES.map((preset) => {
                    const isSelected =
                      form.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase() &&
                      form.accentColor.toLowerCase() === preset.accentColor.toLowerCase() &&
                      form.ctaBgColor.toLowerCase() === preset.ctaBgColor.toLowerCase();

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPalette(preset)}
                        className={`text-left p-2 rounded-lg border transition cursor-pointer ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/40'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1">
                            <span
                              className="w-4 h-4 rounded border border-black/10"
                              style={{ backgroundColor: preset.primaryColor }}
                            />
                            <span
                              className="w-4 h-4 rounded border border-black/10"
                              style={{ backgroundColor: preset.accentColor }}
                            />
                            <span
                              className="w-4 h-4 rounded border border-black/10"
                              style={{ backgroundColor: preset.ctaBgColor }}
                            />
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                        </div>
                        <p className="text-[11px] font-medium text-gray-800 truncate">{preset.name}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { key: 'primaryColor', label: 'Primary' },
                  { key: 'accentColor', label: 'Accent' },
                  { key: 'ctaBgColor', label: 'Button' },
                ].map((c) => (
                  <div key={c.key} className="space-y-1">
                    <span className="block text-[11px] font-medium text-gray-600">{c.label}</span>
                    <div className="flex items-center gap-1.5 border border-gray-300 rounded-lg px-2 py-1 bg-white">
                      <input
                        type="color"
                        value={(form as any)[c.key]}
                        onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                      />
                      <input
                        type="text"
                        value={(form as any)[c.key]}
                        onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                        className="w-full text-[11px] font-mono focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Section-Wise Dynamic Colors */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700">Section Colors (Bg &amp; Text)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        sectionColors: {
                          heroBg: '',
                          heroText: '',
                          benefitsBg: '',
                          benefitsText: '',
                          comparisonBg: '',
                          comparisonText: '',
                          callBannerBg: '',
                          callBannerText: '',
                          checkoutBg: '',
                          checkoutText: '',
                        },
                      }))
                    }
                    className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset all
                  </button>
                </div>
                <div className="space-y-1.5">
                  {[
                    { label: 'Hero', bgKey: 'heroBg', textKey: 'heroText' },
                    { label: 'Benefits', bgKey: 'benefitsBg', textKey: 'benefitsText' },
                    { label: 'Compare', bgKey: 'comparisonBg', textKey: 'comparisonText' },
                    { label: 'Call Box', bgKey: 'callBannerBg', textKey: 'callBannerText' },
                    { label: 'Checkout', bgKey: 'checkoutBg', textKey: 'checkoutText' },
                  ].map((sec) => (
                    <div
                      key={sec.label}
                      className="flex items-center justify-between gap-2 bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-200/80"
                    >
                      <span className="text-[11px] font-medium text-gray-700 w-16">{sec.label}</span>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1 text-[10px] text-gray-500 cursor-pointer">
                          <span>Bg</span>
                          <input
                            type="color"
                            value={(form.sectionColors as any)[sec.bgKey] || form.primaryColor}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                sectionColors: { ...p.sectionColors, [sec.bgKey]: e.target.value },
                              }))
                            }
                            className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-[10px] text-gray-500 cursor-pointer">
                          <span>Text</span>
                          <input
                            type="color"
                            value={(form.sectionColors as any)[sec.textKey] || '#111827'}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                sectionColors: { ...p.sectionColors, [sec.textKey]: e.target.value },
                              }))
                            }
                            className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION 2: HERO & TOP BAR */}
            <div id="lp-sec-hero" className="bg-white rounded-xl border border-gray-200/90 p-4 space-y-4 scroll-mt-4">
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2.5">
                2. Top Bar &amp; Hero
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Contact Button
                  </label>
                  <input
                    type="text"
                    value={form.contactButtonText}
                    onChange={(e) => setForm({ ...form, contactButtonText: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Logo Image</label>
                <div className="flex items-center gap-3 p-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50/50">
                  {form.logoUrl && (
                    <div className="relative w-11 h-11 rounded-md border border-gray-200 bg-white p-1 shrink-0">
                      <img src={form.logoUrl} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => clearImageField('logoUrl')}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gray-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{compressingField === 'logoUrl' ? 'Compressing...' : 'Select Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageSelect('logoUrl', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Hero Headline *
                </label>
                <input
                  type="text"
                  value={form.heroTitle}
                  onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Hero Description
                </label>
                <textarea
                  rows={3}
                  value={form.heroSubtitle}
                  onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Hero CTA Button
                </label>
                <input
                  type="text"
                  value={form.heroCtaText}
                  onChange={(e) => setForm({ ...form, heroCtaText: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-700">Hero Product Image</label>
                <div className="flex items-center gap-3 flex-wrap p-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50/50">
                  {form.heroImage && (
                    <div className="relative w-14 h-14 rounded-md border border-gray-200 bg-white p-1 shrink-0">
                      <img src={form.heroImage} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => clearImageField('heroImage')}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gray-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{compressingField === 'heroImage' ? 'Compressing...' : 'Select Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageSelect('heroImage', e.target.files?.[0])}
                    />
                  </label>
                </div>
                {productImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {productImages.map((imgUrl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setForm({ ...form, heroImage: imgUrl })}
                        className={`w-11 h-11 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                          form.heroImage === imgUrl ? 'border-blue-600' : 'border-gray-200'
                        }`}
                      >
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 3: BENEFITS & COMPARISON */}
            <div id="lp-sec-benefits" className="bg-white rounded-xl border border-gray-200/90 p-4 space-y-4 scroll-mt-4">
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2.5">
                3. Benefits &amp; Comparison
              </h3>

              <input
                type="text"
                value={form.benefitsTitle}
                onChange={(e) => setForm({ ...form, benefitsTitle: e.target.value })}
                placeholder="Benefits Heading"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={form.benefitsSubtitle}
                onChange={(e) => setForm({ ...form, benefitsSubtitle: e.target.value })}
                placeholder="Benefits Subtitle"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />

              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-700">Benefits Image</label>
                <div className="flex items-center gap-3 flex-wrap p-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50/50">
                  {form.benefitsImage && (
                    <div className="relative w-14 h-14 rounded-md border border-gray-200 bg-white p-1 shrink-0">
                      <img src={form.benefitsImage} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => clearImageField('benefitsImage')}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gray-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{compressingField === 'benefitsImage' ? 'Compressing...' : 'Select Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageSelect('benefitsImage', e.target.files?.[0])}
                    />
                  </label>
                </div>
                {productImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {productImages.map((imgUrl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setForm({ ...form, benefitsImage: imgUrl })}
                        className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                          form.benefitsImage === imgUrl ? 'border-blue-600' : 'border-gray-200'
                        }`}
                      >
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700">Benefit Points</span>
                  <button
                    type="button"
                    onClick={() => addListItem('benefitsList')}
                    className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                {form.benefitsList.map((item: string, idx: number) => (
                  <div key={idx} className="flex gap-1.5">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => updateListItem('benefitsList', idx, e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('benefitsList', idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-gray-100 space-y-3">
                <h4 className="text-xs font-semibold text-gray-800">Comparison</h4>
                <input
                  type="text"
                  value={form.comparisonTitle}
                  onChange={(e) => setForm({ ...form, comparisonTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <input
                  type="text"
                  value={form.comparisonSubtitle}
                  onChange={(e) => setForm({ ...form, comparisonSubtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />

                <div className="space-y-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={form.ourTitle}
                      onChange={(e) => setForm({ ...form, ourTitle: e.target.value })}
                      className="font-medium text-xs bg-white px-2.5 py-1 rounded border border-gray-300 w-44"
                    />
                    <button
                      type="button"
                      onClick={() => addListItem('ourPoints')}
                      className="text-xs font-medium text-blue-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                  {form.ourPoints.map((pt: string, idx: number) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={pt}
                        onChange={(e) => updateListItem('ourPoints', idx, e.target.value)}
                        className="flex-1 px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem('ourPoints', idx)}
                        className="p-1 text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={form.othersTitle}
                      onChange={(e) => setForm({ ...form, othersTitle: e.target.value })}
                      className="font-medium text-xs bg-white px-2.5 py-1 rounded border border-gray-300 w-44"
                    />
                    <button
                      type="button"
                      onClick={() => addListItem('othersPoints')}
                      className="text-xs font-medium text-blue-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                  {form.othersPoints.map((pt: string, idx: number) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={pt}
                        onChange={(e) => updateListItem('othersPoints', idx, e.target.value)}
                        className="flex-1 px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem('othersPoints', idx)}
                        className="p-1 text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION 4: ORDER & FOOTER */}
            <div id="lp-sec-checkout" className="bg-white rounded-xl border border-gray-200/90 p-4 space-y-4 scroll-mt-4">
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2.5">
                4. Call Banner, Checkout &amp; Footer
              </h3>

              <input
                type="text"
                value={form.callBannerTitle}
                onChange={(e) => setForm({ ...form, callBannerTitle: e.target.value })}
                placeholder="Call Banner Heading"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={form.callBannerButtonText}
                onChange={(e) => setForm({ ...form, callBannerButtonText: e.target.value })}
                placeholder="Call Banner Button"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={form.checkoutTitle}
                onChange={(e) => setForm({ ...form, checkoutTitle: e.target.value })}
                placeholder="Checkout Form Heading"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Checkout Button
                  </label>
                  <input
                    type="text"
                    value={form.checkoutButtonText}
                    onChange={(e) => setForm({ ...form, checkoutButtonText: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Custom Price (৳)
                  </label>
                  <input
                    type="number"
                    value={form.customPrice}
                    onChange={(e) => setForm({ ...form, customPrice: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Inside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    value={form.insideDhakaShipping}
                    onChange={(e) =>
                      setForm({ ...form, insideDhakaShipping: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Outside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    value={form.outsideDhakaShipping}
                    onChange={(e) =>
                      setForm({ ...form, outsideDhakaShipping: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Countdown Timer Settings */}
              <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-medium text-gray-800 cursor-pointer">
                  <span>Countdown Timer (সময় কাউন্টডাউন)</span>
                  <input
                    type="checkbox"
                    checked={form.countdownEnabled}
                    onChange={(e) => setForm({ ...form, countdownEnabled: e.target.checked })}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                  />
                </label>
                {form.countdownEnabled && (
                  <div>
                    <label className="block text-[11px] text-gray-600 mb-1">
                      Offer End Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={form.countdownEndDate}
                      onChange={(e) => setForm({ ...form, countdownEndDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Footer Copyright
                </label>
                <input
                  type="text"
                  value={form.footerText}
                  onChange={(e) => setForm({ ...form, footerText: e.target.value })}
                  placeholder="Copyright © 2026 Your Store"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: INLINE-EDITABLE LIVE PREVIEW (7 cols) */}
        <div className="lg:col-span-7 bg-gray-100 rounded-xl border border-gray-200 p-3 flex flex-col lg:h-[calc(100vh-165px)]">
          <div className="flex items-center justify-between gap-3 mb-2.5 px-1 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-700">Live Preview</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-md">
                <Pencil className="w-3 h-3" />
                Click text or image to edit inline
              </span>
            </div>

            <div className="flex items-center bg-white rounded-lg p-0.5 border border-gray-200">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>PC</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto flex justify-center items-start pb-4">
            <LandingPagePreviewCanvas
              form={form}
              previewDevice={previewDevice}
              storeName={previewStoreName}
              storeLogo={previewLogo}
              productTitle={selectedProduct?.title}
              productPrice={previewPrice}
              editable
              compressingField={compressingField}
              onFieldChange={(field, val) => setForm((prev) => ({ ...prev, [field]: val }))}
              onUpdateList={updateListItem}
              onAddListItem={addListItem}
              onRemoveListItem={removeListItem}
              onSelectImage={handleImageSelect}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
