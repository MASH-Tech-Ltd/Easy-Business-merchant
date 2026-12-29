'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import LandingPageForm from '@/components/landing-pages/LandingPageForm';
import LandingPagePreviewCanvas from '@/components/landing-pages/LandingPagePreviewCanvas';
import {
  LANDING_TEMPLATES,
  safeTextOn,
  safeAccentOn,
  type LandingTemplatePreset,
} from '@/components/landing-pages/templatesCatalog';
import { getLayoutRecipe } from '@/components/landing-pages/layoutRecipes';
import {
  ArrowLeft,
  Check,
  Eye,
  X,
  ShoppingBag,
  Monitor,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';

function TemplateCardThumbnail({ tpl }: { tpl: LandingTemplatePreset }) {
  const recipe = getLayoutRecipe(tpl.templateId);
  const p = tpl.primaryColor;
  const a = tpl.accentColor;
  const c = tpl.ctaBgColor;
  const ctaText = safeTextOn(c);

  if (recipe.arch === 'countdown-flash') {
    return (
      <div className="h-48 p-3.5 bg-white border-b border-gray-200 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 py-0.5 text-center text-[9px] font-bold"
          style={{ backgroundColor: p, color: safeTextOn(p) }}
        >
          FLASH OFFER • LIMITED STOCK
        </div>
        <div className="flex items-center justify-between mt-3">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-800">
            {tpl.styleTag}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
            {tpl.category}
          </span>
        </div>
        <div className="my-auto text-center space-y-2">
          <p className="text-xs font-extrabold line-clamp-1" style={{ color: p }}>
            {tpl.heroTitle}
          </p>
          <div className="flex justify-center gap-1.5">
            {['02', '14', '36', '48'].map((n, i) => (
              <span
                key={i}
                className="px-2 py-1 rounded text-[10px] font-extrabold text-white"
                style={{ backgroundColor: p }}
              >
                {n}
              </span>
            ))}
          </div>
          <div className="text-[10px] font-bold flex justify-center gap-2">
            <span className="line-through text-gray-400">৳{Math.round(tpl.price * 1.3)}</span>
            <span style={{ color: p }}>৳{tpl.price}</span>
          </div>
        </div>
      </div>
    );
  }

  if (recipe.arch === 'dark-spotlight') {
    return (
      <div className="h-48 p-3.5 bg-[#0b0f19] border-b border-slate-800 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
            {tpl.styleTag}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
            {tpl.category}
          </span>
        </div>
        <div className="my-auto text-center space-y-2">
          <p className="text-xs font-bold text-white line-clamp-1">{tpl.heroTitle}</p>
          <div
            className="w-16 h-16 rounded-2xl mx-auto bg-slate-900 border-2 flex items-center justify-center shadow-lg"
            style={{ borderColor: a }}
          >
            <ShoppingBag className="w-6 h-6 text-sky-300" />
          </div>
          <span
            className="inline-block px-3 py-0.5 rounded-lg text-[10px] font-bold"
            style={{ backgroundColor: c, color: ctaText }}
          >
            {tpl.heroCtaText} • ৳{tpl.price}
          </span>
        </div>
      </div>
    );
  }

  if (recipe.arch === 'boutique-editorial') {
    return (
      <div className="h-48 p-3.5 bg-[#faf7f2] border-b border-stone-200 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-stone-800 border border-stone-200">
            {tpl.styleTag}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-stone-700 border border-stone-200">
            {tpl.category}
          </span>
        </div>
        <div className="my-auto flex items-center gap-3.5">
          <div
            className="w-16 h-20 bg-white border flex items-center justify-center shrink-0 shadow-xs"
            style={{
              borderColor: `${p}40`,
              borderRadius: '9999px 9999px 8px 8px',
            }}
          >
            <ShoppingBag className="w-6 h-6 text-stone-500" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs font-serif font-bold leading-snug line-clamp-2" style={{ color: p }}>
              {tpl.heroTitle}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs font-serif font-bold" style={{ color: p }}>
                ৳{tpl.price}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                style={{ backgroundColor: c, color: ctaText }}
              >
                {tpl.heroCtaText}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (recipe.arch === 'herbal-wave') {
    return (
      <div className="h-48 bg-white border-b border-gray-200 flex flex-col justify-between overflow-hidden">
        <div className="px-3 py-1.5 flex items-center justify-between border-b border-gray-100">
          <span className="px-2 py-0.5 rounded text-[9px] font-bold" style={{ backgroundColor: c, color: ctaText }}>
            অফার প্রাইজে দ্রুত অর্ডার
          </span>
          <span className="text-[9px] font-mono font-bold text-gray-800">00 : 11 : 57 : 52</span>
        </div>
        <div className="flex-1 p-3 flex flex-col justify-between" style={{ backgroundColor: p }}>
          <p className="text-xs font-extrabold text-white text-center line-clamp-1">{tpl.heroTitle}</p>
          <div className="bg-[#eaf6ee] rounded-lg p-2 flex items-center justify-between gap-2">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="h-1.5 w-3/4 rounded bg-emerald-700/30" />
              <div className="h-1.5 w-2/3 rounded bg-emerald-700/20" />
              <span className="inline-block px-2 py-0.5 rounded text-[8px] font-bold text-white" style={{ backgroundColor: p }}>
                {tpl.heroCtaText} • ৳{tpl.price}
              </span>
            </div>
            <div className="w-10 h-10 rounded bg-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-emerald-700" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (recipe.arch === 'maroon-authority') {
    return (
      <div className="h-48 flex flex-col justify-between border-b border-gray-200 overflow-hidden" style={{ backgroundColor: p }}>
        <div className="px-3 py-1.5 bg-white flex items-center justify-between">
          <span className="text-[10px] font-bold" style={{ color: p }}>{tpl.styleTag}</span>
          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold text-white" style={{ backgroundColor: p }}>Contact us</span>
        </div>
        <div className="p-3.5 my-auto flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs sm:text-sm font-extrabold leading-snug line-clamp-2" style={{ color: safeAccentOn(p, a) }}>
              {tpl.heroTitle}
            </p>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white" style={{ backgroundColor: c, color: ctaText }}>
              {tpl.heroCtaText} • ৳{tpl.price}
            </span>
          </div>
          <div className="flex flex-col items-center shrink-0">
            <div className="w-14 h-14 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-md">
              <ShoppingBag className="w-6 h-6 text-gray-500" />
            </div>
            <div className="w-14 h-1.5 rounded-full mt-1" style={{ backgroundColor: a }} />
          </div>
        </div>
      </div>
    );
  }

  // Classic Split Funnel (LP-01)
  return (
    <div
      className="h-48 p-3.5 flex flex-col justify-between border-b border-gray-200"
      style={{ backgroundColor: p }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/95 text-gray-800">
          {tpl.styleTag}
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/95 text-gray-800 font-medium">
          {tpl.category}
        </span>
      </div>
      <div className="my-auto flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p
            className="text-xs sm:text-sm font-extrabold leading-snug line-clamp-2"
            style={{ color: safeAccentOn(p, a) }}
          >
            {tpl.heroTitle}
          </p>
          <p className="text-[10px] opacity-90" style={{ color: safeTextOn(p) }}>
            ৳{tpl.price} • ক্যাশ অন ডেলিভারি
          </p>
          <span
            className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold"
            style={{ backgroundColor: c, color: ctaText }}
          >
            {tpl.heroCtaText}
          </span>
        </div>
        <div className="w-16 h-16 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-md">
          <ShoppingBag className="w-6 h-6 text-gray-500" />
        </div>
      </div>
    </div>
  );
}

export default function NewLandingPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<LandingTemplatePreset | null>(null);
  const [demoModal, setDemoModal] = useState<LandingTemplatePreset | null>(null);
  const [demoDevice, setDemoDevice] = useState<'desktop' | 'mobile'>('desktop');

  if (selectedTemplate) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-2 text-xs">
          <span className="text-blue-900 font-medium">
            Selected Template: <strong>{selectedTemplate.name}</strong> ({selectedTemplate.category})
          </span>
          <button
            type="button"
            onClick={() => setSelectedTemplate(null)}
            className="text-blue-700 hover:underline font-medium cursor-pointer"
          >
            Change Template
          </button>
        </div>
        <LandingPageForm
          initialData={{
            templateId: selectedTemplate.templateId,
            primaryColor: selectedTemplate.primaryColor,
            accentColor: selectedTemplate.accentColor,
            ctaBgColor: selectedTemplate.ctaBgColor,
            heroTitle: selectedTemplate.heroTitle,
            heroSubtitle: selectedTemplate.heroSubtitle,
            heroCtaText: selectedTemplate.heroCtaText,
            benefitsTitle: selectedTemplate.benefitsTitle,
            benefitsList: selectedTemplate.benefitsList,
            comparisonTitle: selectedTemplate.comparisonTitle,
            ourTitle: selectedTemplate.ourTitle,
            ourPoints: selectedTemplate.ourPoints,
            othersTitle: selectedTemplate.othersTitle,
            othersPoints: selectedTemplate.othersPoints,
            customPrice: selectedTemplate.price,
            countdownEnabled:
              getLayoutRecipe(selectedTemplate.templateId).arch === 'countdown-flash',
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/landing-pages"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              Choose a Landing Page Template ({LANDING_TEMPLATES.length})
            </h1>
            <p className="text-xs text-gray-500">
              প্রতিটি টেমপ্লেট সম্পূর্ণ আলাদা লেআউটে তৈরি — Preview demo দেখে আপনার পছন্দের ডিজাইন বেছে নিন।
            </p>
          </div>
        </div>
      </div>

      {/* 5 Curated Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {LANDING_TEMPLATES.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
          >
            <TemplateCardThumbnail tpl={tpl} />

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-gray-900">{tpl.name}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    {[tpl.primaryColor, tpl.accentColor, tpl.ctaBgColor].map((c, idx) => (
                      <span
                        key={idx}
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{tpl.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDemoModal(tpl)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview demo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTemplate(tpl)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Use template</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Full Real Storefront Demo Preview Modal */}
      {demoModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full h-[92vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="px-4 sm:px-5 py-3 border-b border-gray-200 flex items-center justify-between gap-3 shrink-0 bg-white">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900 truncate">{demoModal.name}</h3>
                <p className="text-xs text-gray-500 truncate">
                  {demoModal.category} • {demoModal.styleTag}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDemoDevice('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      demoDevice === 'desktop'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">PC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoDevice('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      demoDevice === 'mobile'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mobile</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoModal(null)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 bg-gray-100 p-2 sm:p-4 flex justify-center">
              <LandingPagePreviewCanvas
                previewDevice={demoDevice}
                storeName="Demo Store"
                productTitle={demoModal.name}
                productPrice={demoModal.price}
                form={{
                  templateId: demoModal.templateId,
                  title: demoModal.name,
                  primaryColor: demoModal.primaryColor,
                  accentColor: demoModal.accentColor,
                  ctaBgColor: demoModal.ctaBgColor,
                  contactButtonText: 'যোগাযোগ করুন',
                  contactPhone: '01700000000',
                  heroTitle: demoModal.heroTitle,
                  heroSubtitle: demoModal.heroSubtitle,
                  heroCtaText: demoModal.heroCtaText,
                  heroImage: '',
                  benefitsTitle: demoModal.benefitsTitle,
                  benefitsSubtitle: 'কেন এই পণ্যটি আপনার সেরা পছন্দ হবে তা দেখে নিন',
                  benefitsImage: '',
                  benefitsList: demoModal.benefitsList,
                  benefitsCtaText: demoModal.heroCtaText,
                  comparisonTitle: demoModal.comparisonTitle,
                  comparisonSubtitle: 'সাধারণ পণ্যের সাথে আমাদের পার্থক্য দেখে নিন',
                  ourTitle: demoModal.ourTitle,
                  ourPoints: demoModal.ourPoints,
                  othersTitle: demoModal.othersTitle,
                  othersPoints: demoModal.othersPoints,
                  callBannerTitle: 'ফোনে অর্ডার করুন অথবা প্রয়োজনে কল করুন',
                  callBannerButtonText: 'কল করুন • 01700000000',
                  checkoutTitle: 'অর্ডার করতে নিচের ফর্মটি পূরণ করুন',
                  checkoutButtonText: 'অর্ডার কনফার্ম করুন',
                  insideDhakaShipping: 80,
                  customPrice: demoModal.price,
                  countdownEnabled:
                    getLayoutRecipe(demoModal.templateId).arch === 'countdown-flash',
                  countdownEndDate: new Date(
                    Date.now() + 3 * 86400000 + 8 * 3600000 + 45 * 60000
                  ).toISOString(),
                }}
              />
            </div>

            <div className="px-4 sm:px-5 py-3 border-t border-gray-200 flex justify-end gap-2 bg-gray-50 shrink-0">
              <button
                type="button"
                onClick={() => setDemoModal(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 cursor-pointer bg-white hover:bg-gray-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTemplate(demoModal);
                  setDemoModal(null);
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                Use this template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
