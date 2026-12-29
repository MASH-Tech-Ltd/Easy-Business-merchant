'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRightCircle,
  Check,
  CheckCircle2,
  Dot,
  Lock,
  Phone,
  Plus,
  ShoppingBag,
  Upload,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { safeAccentOn, safeTextOn } from './templatesCatalog';
import { getLayoutRecipe } from './layoutRecipes';

export interface PreviewFormState {
  templateId: string;
  title: string;
  primaryColor: string;
  accentColor: string;
  ctaBgColor: string;
  logoUrl?: string;
  contactButtonText: string;
  contactPhone?: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroImage?: string;
  benefitsTitle: string;
  benefitsSubtitle: string;
  benefitsImage?: string;
  benefitsList: string[];
  benefitsCtaText: string;
  comparisonTitle: string;
  comparisonSubtitle: string;
  ourTitle: string;
  ourPoints: string[];
  othersTitle: string;
  othersPoints: string[];
  callBannerTitle: string;
  callBannerButtonText: string;
  checkoutTitle: string;
  checkoutButtonText: string;
  insideDhakaShipping: number;
  customPrice?: string | number;
  countdownEnabled?: boolean;
  countdownEndDate?: string;
  sectionColors?: {
    heroBg?: string;
    heroText?: string;
    benefitsBg?: string;
    benefitsText?: string;
    comparisonBg?: string;
    comparisonText?: string;
    callBannerBg?: string;
    callBannerText?: string;
    checkoutBg?: string;
    checkoutText?: string;
  };
  footerText?: string;
}

interface LandingPagePreviewCanvasProps {
  form: PreviewFormState;
  previewDevice: 'desktop' | 'mobile';
  storeName?: string;
  storeLogo?: string;
  productTitle?: string;
  productPrice?: number;
  editable?: boolean;
  compressingField?: 'heroImage' | 'benefitsImage' | 'logoUrl' | null;
  onFieldChange?: (field: string, value: string) => void;
  onUpdateList?: (
    field: 'benefitsList' | 'ourPoints' | 'othersPoints',
    index: number,
    value: string
  ) => void;
  onAddListItem?: (field: 'benefitsList' | 'ourPoints' | 'othersPoints') => void;
  onRemoveListItem?: (
    field: 'benefitsList' | 'ourPoints' | 'othersPoints',
    index: number
  ) => void;
  onSelectImage?: (field: 'heroImage' | 'benefitsImage' | 'logoUrl', file: File) => void;
}

export default function LandingPagePreviewCanvas({
  form,
  previewDevice,
  storeName = 'Your Store',
  storeLogo = '',
  productTitle,
  productPrice = 500,
  editable = false,
  compressingField = null,
  onFieldChange,
  onUpdateList,
  onAddListItem,
  onRemoveListItem,
  onSelectImage,
}: LandingPagePreviewCanvasProps) {
  const recipe = getLayoutRecipe(form.templateId);
  const arch = recipe.arch;
  const isMobile = previewDevice === 'mobile';

  const p = form.primaryColor || '#008a3b';
  const a = form.accentColor || '#f5c518';
  const c = form.ctaBgColor || '#dc2626';
  const sc = form.sectionColors || {};

  const logoSrc = form.logoUrl || storeLogo || '';
  const unitPrice = Number(form.customPrice) > 0 ? Number(form.customPrice) : productPrice;
  const regPrice = Math.round(unitPrice * 1.3);
  const shipping = Number(form.insideDhakaShipping || 0);
  const total = unitPrice + shipping;
  const phoneDisplay = form.contactPhone || '01700000000';

  const [nowTick, setNowTick] = useState(() => Date.now());
  const showCountdown =
    Boolean(form.countdownEnabled) || arch === 'herbal-wave' || arch === 'countdown-flash';

  useEffect(() => {
    if (!showCountdown) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [showCountdown]);

  const targetMs = form.countdownEndDate
    ? new Date(form.countdownEndDate).getTime()
    : nowTick + 2 * 86400000;
  const diff = Math.max(0, targetMs - nowTick);
  const cd = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
  };

  const renderInlineText = (
    field: string,
    value: string,
    className: string,
    style?: React.CSSProperties,
    placeholder?: string
  ) => {
    if (!editable) {
      return (
        <div className={`break-words whitespace-pre-wrap ${className}`} style={style}>
          {value || placeholder}
        </div>
      );
    }
    return (
      <textarea
        rows={field.includes('Subtitle') ? 3 : 2}
        value={value}
        onChange={(e) => {
          e.target.style.height = 'auto';
          e.target.style.height = `${e.target.scrollHeight}px`;
          onFieldChange?.(field, e.target.value);
        }}
        placeholder={placeholder}
        className={`lp-inline-input w-full bg-transparent outline-none hover:bg-black/5 focus:bg-white/20 rounded px-1 -mx-1 transition-colors resize-none overflow-hidden leading-snug ${className}`}
        style={style}
      />
    );
  };

  const renderImageBox = (
    field: 'heroImage' | 'benefitsImage',
    imgSrc: string | undefined,
    aspectClass: string,
    roundedClass = 'rounded-xl',
    extraStyle?: React.CSSProperties
  ) => {
    const ratioClass = aspectClass.includes('aspect-') ? aspectClass : 'aspect-[4/3]';
    const content = imgSrc ? (
      <img
        src={imgSrc}
        alt={field}
        className={`w-full ${ratioClass} object-cover ${roundedClass}`}
        style={extraStyle}
      />
    ) : (
      <div
        className={`w-full ${ratioClass} ${roundedClass} bg-gray-100 border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 gap-1.5`}
        style={extraStyle}
      >
        <ShoppingBag className="w-8 h-8 opacity-60" />
        <span className="text-xs font-medium">
          {editable ? 'Click to upload image' : 'Product Image'}
        </span>
      </div>
    );

    if (!editable) return content;

    return (
      <label className="cursor-pointer block relative group">
        {content}
        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl text-white text-xs font-semibold gap-1.5">
          <Upload className="w-4 h-4" />
          <span>{compressingField === field ? 'Compressing...' : 'Change Image'}</span>
        </div>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSelectImage?.(field, f);
            e.target.value = '';
          }}
        />
      </label>
    );
  };

  const renderHeaderLogo = (textColor: string) => {
    const inner = logoSrc ? (
      <img src={logoSrc} alt={storeName} className="h-8 w-auto object-contain" />
    ) : (
      <span className="text-sm font-extrabold tracking-tight truncate" style={{ color: textColor }}>
        {storeName}
      </span>
    );
    if (!editable) return inner;
    return (
      <label className="cursor-pointer flex items-center gap-1.5 group">
        {inner}
        <span className="opacity-0 group-hover:opacity-100 text-[10px] text-gray-400 transition">
          (Edit)
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSelectImage?.('logoUrl', f);
            e.target.value = '';
          }}
        />
      </label>
    );
  };

  const renderCheckoutBlock = (
    checkoutBg: string,
    headingColor: string,
    borderColor: string,
    btnBg: string = c
  ) => (
    <div style={{ backgroundColor: checkoutBg }} className={isMobile ? 'p-4' : 'p-7'}>
      <div
        className="max-w-4xl mx-auto rounded-2xl border-2 bg-white p-4 sm:p-6 shadow-xs"
        style={{ borderColor }}
      >
        <div className="text-center mb-5">
          {renderInlineText(
            'checkoutTitle',
            form.checkoutTitle || 'অর্ডার করতে নিচের ফর্মটি পূরণ করুন',
            'text-base sm:text-xl font-extrabold text-center',
            { color: headingColor }
          )}
        </div>

        <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
          <div className={`${isMobile ? '' : 'col-span-6'} space-y-2.5 text-xs`}>
            <div className="font-bold text-gray-800">বিলিং তথ্য</div>
            <div className="border border-gray-300 rounded-lg px-3 py-2 text-gray-400 bg-gray-50">
              আপনার নাম *
            </div>
            <div className="border border-gray-300 rounded-lg px-3 py-2 text-gray-400 bg-gray-50">
              মোবাইল নাম্বার *
            </div>
            <div className="border border-gray-300 rounded-lg px-3 py-2 text-gray-400 bg-gray-50 h-14">
              সম্পূর্ণ ঠিকানা *
            </div>
          </div>

          <div className={`${isMobile ? '' : 'col-span-6'} space-y-3 text-xs`}>
            <div className="font-bold text-gray-800">আপনার অর্ডার</div>
            <div className="border border-gray-200 rounded-xl p-3 space-y-2 bg-gray-50/70">
              <div className="flex justify-between font-medium text-gray-700">
                <span className="truncate pr-2">{productTitle || form.title || 'পণ্য'}</span>
                <span>{unitPrice}৳</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>ডেলিভারি চার্জ (ঢাকা)</span>
                <span>{shipping}৳</span>
              </div>
              <div className="border-t border-gray-200 pt-2 flex justify-between font-extrabold text-gray-900 text-sm">
                <span>মোট</span>
                <span>{total}৳</span>
              </div>
            </div>

            <div
              className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm"
              style={{ backgroundColor: btnBg, color: safeTextOn(btnBg) }}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {form.checkoutButtonText || 'অর্ডার কনফার্ম করুন'} {total}৳
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEditablePointList = (
    field: 'benefitsList' | 'ourPoints' | 'othersPoints',
    items: string[],
    iconType: 'check' | 'x' | 'arrow' | 'dot',
    accentCol?: string,
    textClass = ''
  ) => (
    <div className="space-y-2">
      {items.map((pt, i) => (
        <div key={i} className="flex items-start gap-2 group">
          {iconType === 'check' && (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentCol || '#059669' }} />
          )}
          {iconType === 'arrow' && (
            <ArrowRightCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentCol || '#059669' }} />
          )}
          {iconType === 'dot' && (
            <Dot className="w-5 h-5 shrink-0" style={{ color: accentCol || '#f5c518' }} />
          )}
          {iconType === 'x' && <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}

          {editable ? (
            <>
              <textarea
                rows={1}
                value={pt}
                onChange={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = `${e.target.scrollHeight}px`;
                  onUpdateList?.(field, i, e.target.value);
                }}
                className={`lp-inline-input flex-1 min-w-0 text-xs sm:text-sm bg-transparent outline-none hover:bg-black/5 rounded px-1 -mx-1 resize-none overflow-hidden leading-snug ${textClass}`}
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveListItem?.(field, i)}
                  className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <span className={`text-xs sm:text-sm leading-relaxed ${textClass}`}>{pt}</span>
          )}
        </div>
      ))}
      {editable && (
        <button
          type="button"
          onClick={() => onAddListItem?.(field)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer pt-1"
        >
          <Plus className="w-3 h-3" /> Add point
        </button>
      )}
    </div>
  );

  const frameClass = isMobile
    ? 'w-[375px] max-w-full h-fit shrink-0 rounded-2xl border-4 border-gray-800 shadow-xl overflow-hidden bg-white'
    : 'w-full h-fit shrink-0 rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-white';

  // ============================================================================
  // LP-01: HERBAL OFFER & WAVE (Reference 1)
  // ============================================================================
  if (arch === 'herbal-wave') {
    const heroBg = sc.heroBg || p;
    const benefitsBg = sc.benefitsBg || '#ffffff';
    const compBg = sc.comparisonBg || p;
    const callBg = sc.callBannerBg || '#111827';
    return (
      <div className={frameClass}>
        <div className="px-4 py-2 bg-white border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
          <span
            className="px-3 py-1 rounded text-[11px] font-bold"
            style={{ backgroundColor: c, color: safeTextOn(c) }}
          >
            {form.contactButtonText || 'অফার প্রাইজে দ্রুত অর্ডার করুন'}
          </span>
          <div className="flex items-center gap-1.5 font-mono text-gray-900">
            {[
              { label: 'DAYS', val: cd.days },
              { label: 'HRS', val: cd.hours },
              { label: 'MINS', val: cd.mins },
              { label: 'SECS', val: cd.secs },
            ].map((t, idx) => (
              <React.Fragment key={t.label}>
                <div className="text-center leading-none">
                  <div className="text-sm font-extrabold">{String(t.val).padStart(2, '0')}</div>
                  <div className="text-[8px] font-sans text-gray-500">{t.label}</div>
                </div>
                {idx < 3 && <span className="text-xs font-bold text-gray-400 -mt-2">:</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="pt-6 pb-16 px-4 text-center space-y-4" style={{ backgroundColor: heroBg }}>
          {renderInlineText(
            'heroTitle',
            form.heroTitle,
            isMobile ? 'text-xl font-extrabold text-center' : 'text-2xl sm:text-3xl font-extrabold text-center',
            { color: sc.heroText || '#ffffff' }
          )}
          {renderInlineText(
            'heroSubtitle',
            form.heroSubtitle,
            'text-xs text-white/90 max-w-lg mx-auto text-center'
          )}

          <div className={`max-w-xl mx-auto rounded-2xl bg-[#eaf6ee] text-gray-900 p-4 shadow-xl grid gap-4 items-center text-left ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
            <div className={`${isMobile ? '' : 'col-span-7'} space-y-2`}>
              <div className="text-sm font-extrabold" style={{ color: p }}>{form.benefitsTitle}</div>
              <div className="rounded-xl border p-2.5 bg-white/85" style={{ borderColor: `${p}50` }}>
                {renderEditablePointList('benefitsList', form.benefitsList.slice(0, 4), 'check', p)}
              </div>
            </div>
            <div className={isMobile ? '' : 'col-span-5'}>
              {renderImageBox('heroImage', form.heroImage, 'h-40')}
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm border-2 border-white shadow-md"
            style={{ backgroundColor: p, color: '#ffffff' }}
          >
            <ShoppingBag className="w-4 h-4" /> {form.heroCtaText} • ৳{unitPrice}
          </span>
        </div>

        <div className="px-4 -mt-10 relative z-10 pb-8">
          <div className="max-w-3xl mx-auto rounded-2xl shadow-lg border border-gray-200 p-5 pt-8 relative" style={{ backgroundColor: benefitsBg }}>
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="px-4 py-1 rounded-full text-[11px] font-extrabold shadow" style={{ backgroundColor: p, color: safeTextOn(p) }}>
                {form.benefitsTitle}
              </span>
            </div>
            <div className={`grid gap-5 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
              <div className={isMobile ? '' : 'col-span-7'}>
                {renderEditablePointList('benefitsList', form.benefitsList, 'arrow', p)}
              </div>
              <div className={isMobile ? '' : 'col-span-5'}>
                {renderImageBox('benefitsImage', form.benefitsImage, 'h-44')}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden pt-10 pb-10 px-4" style={{ backgroundColor: compBg }}>
          <div className="absolute top-0 inset-x-0 h-6 bg-white" style={{ clipPath: 'ellipse(60% 100% at 50% 0%)' }} />
          <div className="max-w-4xl mx-auto relative z-10 space-y-5">
            <h3 className="text-center text-lg sm:text-xl font-extrabold" style={{ color: sc.comparisonText || a }}>
              {form.comparisonTitle}
            </h3>
            <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <div className="bg-white rounded-xl p-4 shadow-md">
                <h4 className="font-bold text-sm mb-2" style={{ color: p }}>{form.ourTitle}</h4>
                {renderEditablePointList('ourPoints', form.ourPoints, 'check', '#059669')}
              </div>
              <div className="bg-white/95 rounded-xl p-4 shadow-md">
                <h4 className="font-bold text-sm mb-2 text-gray-700">{form.othersTitle}</h4>
                {renderEditablePointList('othersPoints', form.othersPoints, 'x')}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white">
          <div className="rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-2" style={{ backgroundColor: callBg, color: sc.callBannerText || '#ffffff' }}>
            <span className="font-bold text-xs sm:text-sm">{form.callBannerTitle}</span>
            <span className="px-4 py-1.5 rounded-full bg-white text-gray-900 text-xs font-bold flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" /> {form.callBannerButtonText || phoneDisplay}
            </span>
          </div>
        </div>

        {renderCheckoutBlock(sc.checkoutBg || '#f8fafc', sc.checkoutText || p, p)}
      </div>
    );
  }

  // ============================================================================
  // LP-02: WHITE FLASH COUNTDOWN (Reference 2)
  // ============================================================================
  if (arch === 'countdown-flash') {
    const heroBg = sc.heroBg || '#ffffff';
    const benefitsBg = sc.benefitsBg || '#ffffff';
    const compBg = sc.comparisonBg || '#ffffff';
    const callBg = sc.callBannerBg || p;
    return (
      <div className={frameClass}>
        <div className="p-5 sm:p-8 text-center space-y-4" style={{ backgroundColor: heroBg }}>
          {logoSrc && <img src={logoSrc} alt={storeName} className="h-8 mx-auto object-contain" />}
          {renderInlineText(
            'heroTitle',
            form.heroTitle,
            isMobile ? 'text-xl font-extrabold text-center' : 'text-2xl sm:text-3xl font-extrabold text-center',
            { color: sc.heroText || p }
          )}
          <div className="max-w-xs mx-auto rounded-lg overflow-hidden border-4 shadow-md" style={{ borderColor: p }}>
            {renderImageBox('heroImage', form.heroImage, 'h-48 sm:h-56', 'rounded-none')}
          </div>

          <div className="flex justify-center gap-2">
            {[
              { label: 'Days', val: cd.days },
              { label: 'Hours', val: cd.hours },
              { label: 'Minutes', val: cd.mins },
              { label: 'Seconds', val: cd.secs },
            ].map((t) => (
              <div key={t.label} className="w-14 py-2 rounded-md text-center" style={{ backgroundColor: p, color: safeTextOn(p) }}>
                <div className="text-base font-extrabold leading-none">{String(t.val).padStart(2, '0')}</div>
                <div className="text-[9px] opacity-90 mt-0.5">{t.label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base font-extrabold">
            <span className="line-through text-gray-500">রেগুলার মূল্য {regPrice}৳</span>
            <span style={{ color: p }}>
              বর্তমান ডিসকাউন্ট মূল্য{' '}
              <span className="px-2 py-0.5 rounded-full border-2 border-rose-500 text-rose-600">{unitPrice}</span> টাকা
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-md font-extrabold text-xs sm:text-sm shadow-md" style={{ backgroundColor: c, color: safeTextOn(c) }}>
            <ShoppingBag className="w-4 h-4" /> {form.heroCtaText || 'অর্ডার করতে চাই'}
          </span>
        </div>

        <div className="py-2.5 px-4 text-center text-sm sm:text-base font-extrabold" style={{ backgroundColor: p, color: safeTextOn(p) }}>
          {form.benefitsTitle}
        </div>
        <div className="p-5 sm:p-7 space-y-4" style={{ backgroundColor: benefitsBg, color: sc.benefitsText || '#1f2937' }}>
          {renderInlineText('heroSubtitle', form.heroSubtitle, 'text-center text-xs font-bold text-rose-600')}
          {renderEditablePointList('benefitsList', form.benefitsList, 'check', p)}
          <div className="text-center text-lg font-extrabold" style={{ color: p }}>অফার মূল্য {unitPrice} টাকা মাত্র</div>
        </div>

        <div className="py-2.5 px-4 text-center text-sm sm:text-base font-extrabold" style={{ backgroundColor: p, color: safeTextOn(p) }}>
          {form.comparisonTitle || 'আমাদের কাছে কেনো কিনবেন?'}
        </div>
        <div className="p-5 space-y-4" style={{ backgroundColor: compBg }}>
          <div className="border border-gray-200 rounded-xl p-4 space-y-2">
            {renderEditablePointList('ourPoints', form.ourPoints, 'check', p)}
            {renderEditablePointList('othersPoints', form.othersPoints, 'x')}
          </div>
          <div className="max-w-xs mx-auto rounded-lg overflow-hidden border-4" style={{ borderColor: p }}>
            {renderImageBox('benefitsImage', form.benefitsImage, 'h-44', 'rounded-none')}
          </div>
        </div>

        <div className="py-3 px-4 text-center text-sm font-extrabold" style={{ backgroundColor: callBg, color: sc.callBannerText || safeTextOn(callBg) }}>
          {form.callBannerTitle || 'যে কোন প্রয়োজনে যোগাযোগ করুন'} {phoneDisplay}
        </div>

        {renderCheckoutBlock(sc.checkoutBg || '#ffffff', sc.checkoutText || p, p)}
      </div>
    );
  }

  // ============================================================================
  // LP-03: MAROON & GOLD AUTHORITY (Reference 3)
  // ============================================================================
  if (arch === 'maroon-authority') {
    const heroBg = sc.heroBg || p;
    const heroTitleCol = sc.heroText || safeAccentOn(heroBg, a);
    const benefitsBg = sc.benefitsBg || '#ffffff';
    const compBg = sc.comparisonBg || p;
    const callBg = sc.callBannerBg || p;
    return (
      <div className={frameClass}>
        <div className="px-4 h-12 bg-white border-b border-gray-100 flex items-center justify-between">
          {renderHeaderLogo(p)}
          <span className="px-4 py-1 rounded-full text-[11px] font-bold" style={{ backgroundColor: p, color: safeTextOn(p) }}>
            {form.contactButtonText || 'Contact us'}
          </span>
        </div>

        <div className={`p-5 sm:p-8 grid gap-6 items-center ${isMobile ? 'grid-cols-1 text-center' : 'grid-cols-12'}`} style={{ backgroundColor: heroBg }}>
          <div className={`${isMobile ? '' : 'col-span-7'} space-y-3`}>
            {renderInlineText(
              'heroTitle',
              form.heroTitle,
              isMobile ? 'text-xl font-extrabold text-center' : 'text-2xl sm:text-3xl font-extrabold',
              { color: heroTitleCol }
            )}
            {renderInlineText(
              'heroSubtitle',
              form.heroSubtitle,
              'text-xs sm:text-sm opacity-90',
              { color: safeTextOn(heroBg) }
            )}
            <span className="inline-flex items-center gap-1.5 px-6 py-2 rounded-full font-bold text-xs border-2 border-white shadow-md" style={{ backgroundColor: c, color: safeTextOn(c) }}>
              <ShoppingBag className="w-3.5 h-3.5" /> {form.heroCtaText} • ৳{unitPrice}
            </span>
          </div>
          <div className={`${isMobile ? '' : 'col-span-5'} flex flex-col items-center`}>
            <div className="w-44 sm:w-52">
              {renderImageBox('heroImage', form.heroImage, 'h-48')}
            </div>
            <div className="w-48 h-3 rounded-full -mt-1.5 opacity-90" style={{ background: `linear-gradient(90deg, ${a}60, ${a}, ${a}60)` }} />
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-5" style={{ backgroundColor: benefitsBg, color: sc.benefitsText || '#1f2937' }}>
          <div className="text-center font-extrabold text-lg sm:text-xl" style={{ color: sc.benefitsText || p }}>{form.benefitsTitle}</div>
          <div className={`grid gap-6 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
            <div className={isMobile ? '' : 'col-span-5'}>
              {renderImageBox('benefitsImage', form.benefitsImage, 'h-48')}
            </div>
            <div className={isMobile ? '' : 'col-span-7'}>
              {renderEditablePointList('benefitsList', form.benefitsList, 'check', p)}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-5" style={{ backgroundColor: compBg }}>
          <div className="text-center">
            <h3 className="text-lg sm:text-2xl font-extrabold" style={{ color: sc.comparisonText || a }}>{form.comparisonTitle || 'আমরা VS অন্যান্য'}</h3>
          </div>
          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="rounded-lg p-4 border-2 bg-black/15" style={{ borderColor: a }}>
              <h4 className="font-bold text-sm text-center mb-2.5 pb-1.5 border-b border-white/15" style={{ color: a }}>{form.ourTitle}</h4>
              {renderEditablePointList('ourPoints', form.ourPoints, 'dot', a, 'text-white/95')}
            </div>
            <div className="rounded-lg p-4 border-2 bg-black/15" style={{ borderColor: a }}>
              <h4 className="font-bold text-sm text-center mb-2.5 pb-1.5 border-b border-white/15" style={{ color: a }}>{form.othersTitle}</h4>
              {renderEditablePointList('othersPoints', form.othersPoints, 'dot', a, 'text-white/85')}
            </div>
          </div>
        </div>

        <div className="p-5 bg-white">
          <div className="rounded-xl p-5 text-center space-y-2.5 border" style={{ backgroundColor: callBg, borderColor: a, color: sc.callBannerText || '#ffffff' }}>
            <div className="font-bold text-sm sm:text-base">{form.callBannerTitle}</div>
            <span className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-white text-gray-900 text-xs font-bold">
              <Phone className="w-3.5 h-3.5" /> {form.callBannerButtonText || 'ফোন করুন'}
            </span>
          </div>
        </div>

        {renderCheckoutBlock(sc.checkoutBg || '#f5f0f2', sc.checkoutText || p, p, '#334155')}
      </div>
    );
  }

  // ============================================================================
  // LP-04: DARK TECH SPOTLIGHT (Dynamic Color Palette)
  // ============================================================================
  if (arch === 'dark-spotlight') {
    const heroBg = sc.heroBg || p;
    const heroTitleCol = sc.heroText || safeAccentOn(heroBg, a);
    const heroTextCol = sc.heroText || safeTextOn(heroBg);
    const benefitsBg = sc.benefitsBg || p;
    const benefitsTextCol = sc.benefitsText || safeTextOn(benefitsBg);
    const compBg = sc.comparisonBg || '#f8fafc';
    const callBg = sc.callBannerBg || p;
    return (
      <div className={frameClass} style={{ backgroundColor: heroBg, color: heroTextCol }}>
        <div
          className="px-4 h-12 border-b border-white/15 flex items-center justify-between"
          style={{ backgroundColor: heroBg }}
        >
          {renderHeaderLogo(heroTextCol)}
          <span
            className="px-3 py-1 rounded-lg border border-white/25 text-[11px] font-medium flex items-center gap-1"
            style={{ color: heroTextCol }}
          >
            <Phone className="w-3 h-3" style={{ color: safeAccentOn(heroBg, a) }} /> {form.contactButtonText || 'সাপোর্ট'}
          </span>
        </div>

        <div className="p-6 sm:p-10 text-center space-y-4" style={{ backgroundColor: heroBg, color: heroTextCol }}>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-white/20 bg-black/15"
            style={{ color: safeAccentOn(heroBg, a) }}
          >
            <Zap className="w-3 h-3" /> প্রিমিয়াম কোয়ালিটি
          </span>
          {renderInlineText('heroTitle', form.heroTitle, isMobile ? 'text-xl font-extrabold text-center' : 'text-2xl sm:text-4xl font-extrabold text-center', { color: heroTitleCol })}
          {renderInlineText('heroSubtitle', form.heroSubtitle, 'text-xs sm:text-sm opacity-90 max-w-lg mx-auto text-center', { color: heroTextCol })}
          <span className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg" style={{ backgroundColor: c, color: safeTextOn(c) }}>
            <ShoppingBag className="w-4 h-4" /> {form.heroCtaText || 'অর্ডার করুন'} • ৳{unitPrice}
          </span>
          <div className="max-w-sm mx-auto pt-2">
            <div className="p-1.5 rounded-2xl bg-black/25 border" style={{ borderColor: `${a}60` }}>
              {renderImageBox('heroImage', form.heroImage, 'aspect-[4/3]')}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-5 border-t border-white/10" style={{ backgroundColor: benefitsBg, color: benefitsTextCol }}>
          <div className="text-center font-extrabold text-lg sm:text-xl" style={{ color: sc.benefitsText || safeAccentOn(benefitsBg, a) }}>{form.benefitsTitle}</div>
          <div className={`grid gap-4 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
            <div className={`${isMobile ? '' : 'col-span-7'} bg-black/20 border border-white/15 rounded-xl p-4`}>
              {renderEditablePointList('benefitsList', form.benefitsList, 'check', safeAccentOn(benefitsBg, a))}
            </div>
            <div className={isMobile ? '' : 'col-span-5'}>
              {renderImageBox('benefitsImage', form.benefitsImage, 'aspect-[4/3]')}
            </div>
          </div>
        </div>

        <div className={`p-5 sm:p-7 grid gap-4 text-gray-900 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`} style={{ backgroundColor: compBg }}>
          <div className="bg-white rounded-xl p-4 border-2" style={{ borderColor: p }}>
            <h4 className="font-bold text-sm mb-2.5" style={{ color: p }}>{form.ourTitle}</h4>
            {renderEditablePointList('ourPoints', form.ourPoints, 'check', '#059669')}
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h4 className="font-bold text-sm mb-2.5 text-slate-600">{form.othersTitle}</h4>
            {renderEditablePointList('othersPoints', form.othersPoints, 'x')}
          </div>
        </div>

        <div className="py-6 px-4 text-center space-y-2 border-y border-white/15" style={{ backgroundColor: callBg, color: sc.callBannerText || safeTextOn(callBg) }}>
          <div className="font-bold text-sm sm:text-base">{form.callBannerTitle}</div>
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: a, color: safeTextOn(a) }}>
            <Phone className="w-3.5 h-3.5" /> {form.callBannerButtonText || phoneDisplay}
          </span>
        </div>

        <div className="text-gray-900">
          {renderCheckoutBlock(sc.checkoutBg || '#f1f5f9', sc.checkoutText || p, p)}
        </div>
      </div>
    );
  }

  // ============================================================================
  // LP-05: BOUTIQUE EDITORIAL (Dynamic Color Palette)
  // ============================================================================
  const heroBg = sc.heroBg || `${p}16`;
  const benefitsBg = sc.benefitsBg || '#ffffff';
  const compBg = sc.comparisonBg || `${p}10`;
  const callBg = sc.callBannerBg || p;
  return (
    <div className={`${frameClass} bg-white text-stone-900`} style={{ borderTop: `4px solid ${p}` }}>
      <div className="px-4 h-12 border-b border-stone-200 flex items-center justify-between" style={{ backgroundColor: `${p}0d` }}>
        <span className="text-[10px] uppercase tracking-widest text-stone-500 hidden sm:inline">Collection</span>
        {renderHeaderLogo(p)}
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full border" style={{ borderColor: p, color: p }}>
          {form.contactButtonText || 'যোগাযোগ'}
        </span>
      </div>

      <div className={`p-5 sm:p-8 grid gap-6 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`} style={{ backgroundColor: heroBg }}>
        <div className={isMobile ? '' : 'col-span-5'}>
          <div className="p-2 bg-white border-2 shadow-sm mx-auto max-w-[240px]" style={{ borderColor: p, borderRadius: '9999px 9999px 12px 12px' }}>
            {renderImageBox('heroImage', form.heroImage, 'aspect-[4/5]', '', { borderRadius: '9999px 9999px 8px 8px' })}
          </div>
        </div>
        <div className={`${isMobile ? 'text-center' : 'col-span-7'} space-y-3`}>
          <span className="inline-block text-[10px] font-semibold uppercase tracking-widest px-2.5 py-0.5 rounded-full" style={{ backgroundColor: a, color: safeTextOn(a) }}>
            হ্যান্ডপিকড কালেকশন
          </span>
          {renderInlineText('heroTitle', form.heroTitle, isMobile ? 'text-xl font-serif font-bold text-center' : 'text-2xl sm:text-3xl font-serif font-bold', { color: sc.heroText || p })}
          {renderInlineText('heroSubtitle', form.heroSubtitle, 'text-xs sm:text-sm text-stone-700', sc.heroText ? { color: sc.heroText } : undefined)}
          <div className={`flex items-center gap-3 pt-1 ${isMobile ? 'justify-center' : ''}`}>
            <span className="text-xl font-serif font-bold" style={{ color: p }}>৳{unitPrice}</span>
            <span className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold shadow-sm" style={{ backgroundColor: c, color: safeTextOn(c) }}>
              <ShoppingBag className="w-3.5 h-3.5" /> {form.heroCtaText}
            </span>
          </div>
        </div>
      </div>

      <div className={`p-5 sm:p-8 grid gap-6 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`} style={{ backgroundColor: benefitsBg, color: sc.benefitsText || '#292524' }}>
        <div className={`${isMobile ? '' : 'col-span-6'} space-y-3`}>
          <h3 className="text-lg sm:text-xl font-serif font-bold" style={{ color: sc.benefitsText || p }}>{form.benefitsTitle}</h3>
          {renderEditablePointList('benefitsList', form.benefitsList, 'check', p)}
        </div>
        <div className={isMobile ? '' : 'col-span-6'}>
          {renderImageBox('benefitsImage', form.benefitsImage, 'aspect-[4/3]')}
        </div>
      </div>

      <div className={`p-5 sm:p-7 grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`} style={{ backgroundColor: compBg }}>
        <div className="bg-white rounded-xl p-4 border-2" style={{ borderColor: p }}>
          <h4 className="font-serif font-bold text-sm mb-2.5" style={{ color: p }}>{form.ourTitle}</h4>
          {renderEditablePointList('ourPoints', form.ourPoints, 'check', '#15803d')}
        </div>
        <div className="bg-white/85 rounded-xl p-4 border border-stone-200">
          <h4 className="font-serif font-bold text-sm mb-2.5 text-stone-600">{form.othersTitle}</h4>
          {renderEditablePointList('othersPoints', form.othersPoints, 'x')}
        </div>
      </div>

      <div className="py-6 px-4 text-center space-y-2" style={{ backgroundColor: callBg, color: sc.callBannerText || safeTextOn(callBg) }}>
        <div className="font-serif font-bold text-base">{form.callBannerTitle}</div>
        <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-stone-900 text-xs font-bold">
          <Phone className="w-3.5 h-3.5" /> {form.callBannerButtonText || phoneDisplay}
        </span>
      </div>

      {renderCheckoutBlock(sc.checkoutBg || `${p}0d`, sc.checkoutText || p, p)}
    </div>
  );
}
