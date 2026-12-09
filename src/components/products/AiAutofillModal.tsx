'use client';

import { useEffect, useState } from 'react';
import {
  HiSparkles,
  HiOutlineXMark,
  HiOutlineArrowPath,
  HiOutlineExclamationCircle,
  HiOutlineCheck,
  HiOutlineTrash,
  HiOutlineLanguage,
  HiOutlineCheckCircle,
  HiOutlineBanknotes,
  HiOutlineCube,
  HiOutlineQrCode,
  HiOutlineFolderOpen,
  HiOutlineScale,
  HiOutlineChatBubbleLeftRight,
} from 'react-icons/hi2';
import { FaWandMagicSparkles } from 'react-icons/fa6';
import { api } from '@/utils/api';

export interface AiAutofillData {
  title: string;
  shortDescription?: string | null;
  description?: string | null;
  features: string[];
  specifications: Array<{
    group: string;
    entries: Array<{ name: string; value: string }>;
  }>;
  suggestedCategoryId?: string | null;
  brand?: string | null;
  condition?: 'New' | 'Refurbished' | 'Used' | null;
}

export interface MerchantQuickInputs {
  discountedPrice: string;
  originalPrice: string;
  stock: string;
  sku: string;
  categoryId: string;
  weight: string;
}

interface UsageInfo {
  used: number;
  limit: number;
  remaining: number;
}

interface AiAutofillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (
    data: AiAutofillData,
    options: { overwriteExisting: boolean; quickInputs: MerchantQuickInputs }
  ) => void;
  hasExistingContent: boolean;
  categories: Array<{ _id: string; name: string }>;
}

const MAX_INPUT_CHARS = 4000;
const MIN_INPUT_CHARS = 10;

const generateSuggestedSku = (title: string): string => {
  const words = title
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const prefix =
    words.length > 0
      ? words
          .slice(0, 4)
          .map((w) => w[0])
          .join('')
          .slice(0, 4)
      : 'PROD';
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix || 'PROD'}-${suffix}`;
};

export function AiAutofillModal({
  isOpen,
  onClose,
  onApply,
  hasExistingContent,
  categories,
}: AiAutofillModalProps) {
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportSent, setSupportSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof MerchantQuickInputs, string>>>({});
  const [preview, setPreview] = useState<AiAutofillData | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [outputLanguage, setOutputLanguage] = useState<'auto' | 'en' | 'bn' | 'bilingual'>('auto');
  const [quickInputs, setQuickInputs] = useState<MerchantQuickInputs>({
    discountedPrice: '',
    originalPrice: '',
    stock: '1',
    sku: '',
    categoryId: '',
    weight: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    api
      .get('/products/ai-autofill/usage')
      .then((res) => {
        if (res.data?.data) {
          setUsage(res.data.data);
        }
      })
      .catch(() => {
        // Non-blocking: usage badge is informational
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const trimmedLength = rawText.trim().length;
  const isInputValid = trimmedLength >= MIN_INPUT_CHARS && trimmedLength <= MAX_INPUT_CHARS;

  const updateQuickInput = (field: keyof MerchantQuickInputs, value: string) => {
    setQuickInputs((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (error) setError('');
  };

  const handleGenerate = async (langOverride?: 'auto' | 'en' | 'bn' | 'bilingual') => {
    setError('');
    setSupportSent(false);
    setFieldErrors({});
    if (trimmedLength < MIN_INPUT_CHARS) {
      setError(`Please paste at least ${MIN_INPUT_CHARS} characters of product information.`);
      return;
    }
    if (trimmedLength > MAX_INPUT_CHARS) {
      setError(`Input is too long (${trimmedLength}/${MAX_INPUT_CHARS} characters).`);
      return;
    }

    const activeLang = langOverride ?? outputLanguage;
    setLoading(true);
    try {
      const response = await api.post('/products/ai-autofill', {
        rawText: rawText.trim(),
        outputLanguage: activeLang,
      });
      const payload = response.data?.data;
      if (!payload?.autofill) {
        throw new Error('Unexpected response from AI Autofill service.');
      }
      const generated: AiAutofillData = payload.autofill;
      setPreview(generated);
      setQuickInputs((prev) => ({
        ...prev,
        stock: prev.stock && Number(prev.stock) > 0 ? prev.stock : '1',
        sku: prev.sku.trim() ? prev.sku : generateSuggestedSku(generated.title),
        categoryId: prev.categoryId || generated.suggestedCategoryId || '',
      }));
      if (payload.usage) {
        setUsage(payload.usage);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      const serverMsg =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        'Failed to generate product details. Please try again.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setRawText('');
    setPreview(null);
    setError('');
    setSupportSent(false);
    setFieldErrors({});
    setQuickInputs({
      discountedPrice: '',
      originalPrice: '',
      stock: '1',
      sku: '',
      categoryId: '',
      weight: '',
    });
  };

  const handleApply = () => {
    if (!preview) return;
    setError('');

    const nextFieldErrors: Partial<Record<keyof MerchantQuickInputs, string>> = {};

    const sellTrimmed = quickInputs.discountedPrice.trim();
    const regTrimmed = quickInputs.originalPrice.trim();
    const sellVal = sellTrimmed ? Number(sellTrimmed) : NaN;
    const regVal = regTrimmed ? Number(regTrimmed) : NaN;

    if (!sellTrimmed || isNaN(sellVal) || sellVal <= 0) {
      nextFieldErrors.discountedPrice = 'Current selling price must be greater than 0';
    }
    if (!regTrimmed || isNaN(regVal) || regVal <= 0) {
      nextFieldErrors.originalPrice = 'Regular price must be greater than 0';
    } else if (!isNaN(sellVal) && regVal < sellVal) {
      nextFieldErrors.originalPrice = 'Regular price cannot be less than selling price';
    }

    const stockNum = Number(quickInputs.stock);
    if (!quickInputs.stock.trim() || isNaN(stockNum) || stockNum <= 0) {
      nextFieldErrors.stock = 'Stock quantity must be greater than 0';
    }

    if (!quickInputs.sku.trim()) {
      nextFieldErrors.sku = 'Product SKU is required';
    }

    if (!quickInputs.categoryId.trim()) {
      nextFieldErrors.categoryId = 'Please select a product category';
    }

    if (quickInputs.weight.trim()) {
      const weightNum = Number(quickInputs.weight);
      if (isNaN(weightNum) || weightNum < 0) {
        nextFieldErrors.weight = 'Weight cannot be negative';
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Please fill in all required pricing, stock, SKU, and category fields before applying.');
      return;
    }

    onApply(preview, { overwriteExisting, quickInputs });
    setOverwriteExisting(false);
    setFieldErrors({});
    onClose();
  };

  const handleSendSupportMessage = async () => {
    if (supportSending || supportSent) return;
    setSupportSending(true);
    try {
      await api.post('/support/ticket', {
        subject: 'AI Product Autofill Issue',
        category: 'Technical',
        priority: 'MEDIUM',
        message: `AI Product Autofill error encountered: ${error || 'General issue while generating product details.'}${
          usage ? ` (Daily quota: ${usage.used}/${usage.limit})` : ''
        }`,
      });
      setSupportSent(true);
    } catch {
      // Fallback: open support page if ticket creation fails
      if (typeof window !== 'undefined') {
        window.open('/dashboard/support', '_blank', 'noopener,noreferrer');
      }
    } finally {
      setSupportSending(false);
    }
  };

  const handleModalClose = () => {
    setOverwriteExisting(false);
    setSupportSent(false);
    setFieldErrors({});
    onClose();
  };

  const matchedCategoryName = (quickInputs.categoryId || preview?.suggestedCategoryId)
    ? categories.find((c) => c._id === (quickInputs.categoryId || preview?.suggestedCategoryId))?.name || null
    : null;

  const totalSpecEntries = preview
    ? preview.specifications.reduce((sum, g) => sum + g.entries.length, 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-autofill-title"
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-sky-100 overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-sky-100 flex items-center justify-between gap-3 bg-gradient-to-r from-sky-50 via-blue-50/80 to-cyan-50/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-sky-200">
              <FaWandMagicSparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="ai-autofill-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
                AI Product Autofill
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Paste product specs or supplier notes to populate form fields
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {usage && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-sky-200 text-sky-700 shadow-2xs">
                <HiSparkles className="w-3.5 h-3.5 text-sky-500" />
                {usage.remaining}/{usage.limit} left today
              </span>
            )}
            <button
              type="button"
              onClick={handleModalClose}
              disabled={loading}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg transition-colors disabled:opacity-50"
              aria-label="Close AI Autofill"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {usage && (
            <div className="sm:hidden flex items-center justify-between text-xs text-sky-800 bg-sky-50 px-3 py-2 rounded-xl border border-sky-200">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <HiSparkles className="w-3.5 h-3.5 text-sky-500" /> Daily AI Quota
              </span>
              <span className="font-semibold">
                {usage.remaining} / {usage.limit} remaining
              </span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="ai-autofill-input" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Product Information (Bangla / English)
              </label>
              <span
                className={`text-xs ${
                  trimmedLength > MAX_INPUT_CHARS ? 'text-red-600 font-semibold' : 'text-slate-400'
                }`}
              >
                {trimmedLength} / {MAX_INPUT_CHARS}
              </span>
            </div>
            <textarea
              id="ai-autofill-input"
              rows={6}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (error) setError('');
              }}
              disabled={loading}
              placeholder={`Paste product details here, e.g.:\nProduct Name: 1S Brushless Motor Controller & Fan Driver Board\nInput Voltage: 3V–5V\nOutput Current: Approx. 3A Max\nMaximum Power: 15W\nCharging Port: USB Type-C`}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 disabled:bg-slate-50"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              AI only extracts provided facts and never invents prices or stock. Enter your pricing, stock, and category before applying.
            </p>
          </div>

          {/* Language Selection */}
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <div className="p-1.5 rounded-lg bg-white border border-sky-200 text-sky-600 shrink-0 mt-0.5">
                <HiOutlineLanguage className="w-4 h-4" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  Output Language
                </span>
                <span className="text-[11px] text-slate-500">
                  Choose Bangla, English, or both for generated descriptions &amp; features
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Output Language">
              {(
                [
                  { value: 'auto', label: 'Auto' },
                  { value: 'en', label: 'English' },
                  { value: 'bn', label: 'বাংলা' },
                  { value: 'bilingual', label: 'Bangla + English' },
                ] as const
              ).map((opt) => {
                const active = outputLanguage === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => setOutputLanguage(opt.value)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/50'
                    } disabled:opacity-50`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {hasExistingContent && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteExisting}
                onChange={(e) => setOverwriteExisting(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
              />
              <span className="text-xs text-amber-900 leading-relaxed">
                <strong>Overwrite existing fields</strong> — Leave unchecked to preserve fields you already filled in manually and only populate empty fields.
              </span>
            </label>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
              <HiOutlineExclamationCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p>{error}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  {!preview && (
                    <button
                      type="button"
                      onClick={() => handleGenerate()}
                      disabled={loading || !isInputValid}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
                    >
                      <HiOutlineArrowPath className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSendSupportMessage}
                    disabled={supportSending || supportSent}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-red-200 text-sky-700 hover:bg-sky-50 hover:border-sky-300 transition-colors disabled:opacity-60"
                  >
                    <HiOutlineChatBubbleLeftRight className="w-3.5 h-3.5" />
                    {supportSending
                      ? 'Sending...'
                      : supportSent
                        ? 'Support Notified ✓'
                        : 'Send Support Message'}
                  </button>
                  {supportSent && (
                    <a
                      href="/dashboard/support"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-sky-700 hover:underline"
                    >
                      View Support Ticket →
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {preview && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-800 flex items-center gap-1.5">
                    <HiOutlineCheckCircle className="w-4 h-4 text-sky-600" /> Generated Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <HiOutlineTrash className="w-3.5 h-3.5" /> Clear Preview
                  </button>
                </div>
                <div className="text-xs text-slate-700 space-y-1.5">
                  <p><strong>Title:</strong> {preview.title}</p>
                  {preview.shortDescription && (
                    <p className="line-clamp-2"><strong>Short Description:</strong> {preview.shortDescription}</p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {matchedCategoryName && (
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-sky-800 font-medium">
                        Category: {matchedCategoryName}
                      </span>
                    )}
                    {preview.brand && (
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-sky-800 font-medium">
                        Brand: {preview.brand}
                      </span>
                    )}
                    {preview.condition && (
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-sky-800 font-medium">
                        Condition: {preview.condition}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-sky-800 font-medium">
                      {preview.features.length} Features
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-sky-800 font-medium">
                      {totalSpecEntries} Specs ({preview.specifications.length} Groups)
                    </span>
                  </div>
                </div>
              </div>

              {/* Merchant Pricing, Inventory & Required Info */}
              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Pricing, Inventory &amp; Required Info
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Price, stock (&gt; 0), SKU, and category are required before applying to the form.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineBanknotes className="w-3.5 h-3.5 text-sky-600" />
                      Sell / Current Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="e.g. 250"
                      value={quickInputs.discountedPrice}
                      onChange={(e) => updateQuickInput('discountedPrice', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.discountedPrice ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.discountedPrice && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.discountedPrice}</p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineBanknotes className="w-3.5 h-3.5 text-slate-500" />
                      Regular / Old Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="e.g. 320"
                      value={quickInputs.originalPrice}
                      onChange={(e) => updateQuickInput('originalPrice', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.originalPrice ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.originalPrice && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.originalPrice}</p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineCube className="w-3.5 h-3.5 text-sky-600" />
                      Stock Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Minimum 1"
                      value={quickInputs.stock}
                      onChange={(e) => updateQuickInput('stock', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.stock ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.stock && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.stock}</p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineQrCode className="w-3.5 h-3.5 text-sky-600" />
                      Product Serial / SKU <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PROD-1001"
                      value={quickInputs.sku}
                      onChange={(e) => updateQuickInput('sku', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.sku ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.sku && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.sku}</p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineFolderOpen className="w-3.5 h-3.5 text-sky-600" />
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={quickInputs.categoryId}
                      onChange={(e) => updateQuickInput('categoryId', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.categoryId ? 'border-red-400' : 'border-slate-300'
                      }`}
                    >
                      <option value="">Select category...</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categoryId && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.categoryId}</p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 mb-1">
                      <HiOutlineScale className="w-3.5 h-3.5 text-slate-500" />
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="e.g. 0.15"
                      value={quickInputs.weight}
                      onChange={(e) => updateQuickInput('weight', e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 ${
                        fieldErrors.weight ? 'border-red-400' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.weight && (
                      <p className="text-[11px] text-red-600 mt-1">{fieldErrors.weight}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={loading || (!rawText && !preview && !error)}
            className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors disabled:opacity-40"
          >
            Clear
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={loading}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            {preview ? (
              <>
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={loading || !isInputValid}
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <HiOutlineArrowPath className="w-4 h-4 animate-spin" /> Regenerating...
                    </>
                  ) : (
                    <>
                      <HiOutlineArrowPath className="w-4 h-4" /> Regenerate
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={loading}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 rounded-lg transition-all shadow-sm shadow-sky-200 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <HiOutlineCheck className="w-4 h-4" /> Apply to Form
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleGenerate()}
                disabled={loading || !isInputValid}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 rounded-lg transition-all shadow-sm shadow-sky-200 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <HiOutlineArrowPath className="w-4 h-4 animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <FaWandMagicSparkles className="w-3.5 h-3.5" /> Generate
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
