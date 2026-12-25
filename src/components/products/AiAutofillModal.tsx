'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  HiOutlineXMark,
  HiOutlineArrowPath,
  HiOutlineExclamationCircle,
  HiOutlineCheck,
  HiOutlineCheckCircle,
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
  weight?: string | null;
  unit?: string | null;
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
  isEditMode?: boolean;
  initialProductContext?: {
    title: string;
    shortDescription: string;
    description: string;
    brand: string;
    condition: string;
    features: string[];
    specifications: Array<{ group: string; entries: Array<{ name: string; value: string }> }>;
    discountedPrice: string;
    originalPrice: string;
    stock: string;
    sku: string;
    categoryId: string;
    weight: string;
  };
}

const stripHtml = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const buildRawTextFromExisting = (
  ctx: NonNullable<AiAutofillModalProps['initialProductContext']>
): string => {
  const lines: string[] = [];
  if (ctx.title.trim()) lines.push(`Product Name: ${ctx.title.trim()}`);
  if (ctx.brand.trim()) lines.push(`Brand: ${ctx.brand.trim()}`);
  if (ctx.condition.trim()) lines.push(`Condition: ${ctx.condition.trim()}`);

  const cleanShort = stripHtml(ctx.shortDescription);
  if (cleanShort && cleanShort.length > 3) lines.push(`Summary: ${cleanShort}`);

  const cleanDesc = stripHtml(ctx.description);
  if (cleanDesc && cleanDesc.length > 3) lines.push(`Details: ${cleanDesc}`);

  const validFeatures = ctx.features.map((f) => f.trim()).filter(Boolean);
  if (validFeatures.length > 0) {
    lines.push(`Features:\n- ${validFeatures.join('\n- ')}`);
  }

  for (const grp of ctx.specifications) {
    const validEntries = grp.entries.filter((e) => e.name.trim() && e.value.trim());
    if (validEntries.length > 0) {
      lines.push(
        `${grp.group || 'Specifications'}:\n${validEntries
          .map((e) => `${e.name.trim()}: ${e.value.trim()}`)
          .join('\n')}`
      );
    }
  }

  return lines.join('\n').slice(0, 4000);
};

const MAX_INPUT_CHARS = 4000;
const MIN_INPUT_CHARS = 400;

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
  isEditMode = false,
  initialProductContext,
}: AiAutofillModalProps) {
  const [rawText, setRawText] = useState(() =>
    isEditMode && initialProductContext ? buildRawTextFromExisting(initialProductContext) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportSent, setSupportSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof MerchantQuickInputs, string>>>({});
  const [preview, setPreview] = useState<AiAutofillData | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(() => Boolean(isEditMode));
  const [outputLanguage, setOutputLanguage] = useState<'auto' | 'en' | 'bn' | 'bilingual'>('auto');
  const [quickInputs, setQuickInputs] = useState<MerchantQuickInputs>(() =>
    isEditMode && initialProductContext
      ? {
          discountedPrice: initialProductContext.discountedPrice || '',
          originalPrice: initialProductContext.originalPrice || '',
          stock: initialProductContext.stock || '1',
          sku: initialProductContext.sku || '',
          categoryId: initialProductContext.categoryId || '',
          weight: initialProductContext.weight || '',
        }
      : {
          discountedPrice: '',
          originalPrice: '',
          stock: '1',
          sku: '',
          categoryId: '',
          weight: '',
        }
  );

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
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      setError(
        apiErr?.response?.data?.message ||
          apiErr?.message ||
          'Could not send support message. Please try from the Support page.'
      );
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

  const inputClass = (hasError?: string) =>
    `w-full px-3 py-2 text-sm text-gray-900 bg-white border rounded-lg transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 ${
      hasError ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : 'border-gray-300'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-autofill-title"
    >
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-3 bg-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 id="ai-autofill-title" className="text-base font-semibold text-gray-900 truncate">
                AI Product Autofill
              </h2>
              {usage && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-600 tabular-nums">
                  {usage.remaining}/{usage.limit} left
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              Paste product specs or supplier notes to populate form fields
            </p>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            disabled={loading}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 shrink-0"
            aria-label="Close AI Autofill"
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {usage && (
            <div className="sm:hidden flex items-center justify-between text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
              <span className="font-medium">AI Autofill Quota</span>
              <span className="font-semibold text-gray-900 tabular-nums">
                {usage.remaining} / {usage.limit} remaining
              </span>
            </div>
          )}

          {/* Product Input */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label htmlFor="ai-autofill-input" className="text-sm font-medium text-gray-800">
                Product Information <span className="text-gray-400 font-normal">(Bangla / English)</span>
              </label>
              <span
                className={`text-xs font-medium tabular-nums ${
                  trimmedLength > MAX_INPUT_CHARS || (trimmedLength > 0 && trimmedLength < MIN_INPUT_CHARS)
                    ? 'text-amber-600'
                    : trimmedLength >= MIN_INPUT_CHARS
                      ? 'text-emerald-600'
                      : 'text-gray-400'
                }`}
              >
                {trimmedLength.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} (min {MIN_INPUT_CHARS})
              </span>
            </div>
            <textarea
              id="ai-autofill-input"
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (error) setError('');
              }}
              disabled={loading}
              placeholder={`Paste product details here, e.g.:\nProduct Name: 1S Brushless Motor Controller & Fan Driver Board\nInput Voltage: 3V–5V\nOutput Current: Approx. 3A Max\nMaximum Power: 15W\nCharging Port: USB Type-C`}
              className="w-full px-3.5 py-2.5 text-sm text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 disabled:bg-gray-50 resize-y"
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Only extracts provided facts — never invents prices or stock.
            </p>
          </div>

          {/* Language Selection */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <div>
              <span className="block text-sm font-medium text-gray-800">Output Language</span>
              <span className="text-xs text-gray-500">Language for generated descriptions &amp; features</span>
            </div>
            <div
              className="inline-flex flex-wrap sm:flex-nowrap items-center bg-gray-100 p-1 rounded-lg border border-gray-200 self-start sm:self-auto"
              role="group"
              aria-label="Output Language"
            >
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
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-gray-900 shadow-xs border border-gray-200'
                        : 'text-gray-600 hover:text-gray-900 border border-transparent'
                    } disabled:opacity-50`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {hasExistingContent && (
            <label className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-200 cursor-pointer hover:bg-gray-100/70 transition-colors">
              <input
                type="checkbox"
                checked={overwriteExisting}
                onChange={(e) => setOverwriteExisting(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-600"
              />
              <span className="text-xs text-gray-700 leading-relaxed">
                <strong className="font-medium text-gray-900">Overwrite existing fields</strong> — Leave unchecked to preserve fields you already filled in manually.
              </span>
            </label>
          )}

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
              <HiOutlineExclamationCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-xs sm:text-sm">{error}</p>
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-red-200 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60"
                  >
                    <HiOutlineChatBubbleLeftRight className="w-3.5 h-3.5" />
                    {supportSending
                      ? 'Sending...'
                      : supportSent
                        ? 'Support Notified ✓'
                        : 'Send Support Message'}
                  </button>
                  {supportSent && (
                    <Link
                      href="/dashboard/support"
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      View Support Ticket →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {preview && (
            <div className="space-y-5 pt-2 border-t border-gray-200">
              {/* Generated Preview */}
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                    <HiOutlineCheckCircle className="w-4 h-4 text-emerald-600" />
                    Generated Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="text-xs font-medium text-gray-500 hover:text-red-600 transition-colors"
                  >
                    Clear Preview
                  </button>
                </div>

                <div className="text-xs text-gray-700 space-y-1">
                  <p className="text-sm font-medium text-gray-900">{preview.title}</p>
                  {preview.shortDescription && (
                    <p className="line-clamp-2 text-gray-600">{preview.shortDescription}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-gray-600">
                  {matchedCategoryName && (
                    <span className="px-2 py-0.5 rounded bg-white border border-gray-200">
                      Category: <strong className="font-medium text-gray-900">{matchedCategoryName}</strong>
                    </span>
                  )}
                  {preview.brand && (
                    <span className="px-2 py-0.5 rounded bg-white border border-gray-200">
                      Brand: <strong className="font-medium text-gray-900">{preview.brand}</strong>
                    </span>
                  )}
                  {preview.condition && (
                    <span className="px-2 py-0.5 rounded bg-white border border-gray-200">
                      Condition: <strong className="font-medium text-gray-900">{preview.condition}</strong>
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200">
                    {preview.features.length} Features
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200">
                    {totalSpecEntries} Specs ({preview.specifications.length} Groups)
                  </span>
                </div>
              </div>

              {/* Merchant Pricing, Inventory & Required Info */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Pricing, Inventory &amp; Required Info
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Price, stock (&gt; 0), SKU, and category are required before applying.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Sell / Current Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="e.g. 250"
                      value={quickInputs.discountedPrice}
                      onChange={(e) => updateQuickInput('discountedPrice', e.target.value)}
                      className={inputClass(fieldErrors.discountedPrice)}
                    />
                    {fieldErrors.discountedPrice && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.discountedPrice}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Regular / Old Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="e.g. 320"
                      value={quickInputs.originalPrice}
                      onChange={(e) => updateQuickInput('originalPrice', e.target.value)}
                      className={inputClass(fieldErrors.originalPrice)}
                    />
                    {fieldErrors.originalPrice && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.originalPrice}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Stock Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Minimum 1"
                      value={quickInputs.stock}
                      onChange={(e) => updateQuickInput('stock', e.target.value)}
                      className={inputClass(fieldErrors.stock)}
                    />
                    {fieldErrors.stock && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.stock}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Product Serial / SKU <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PROD-1001"
                      value={quickInputs.sku}
                      onChange={(e) => updateQuickInput('sku', e.target.value)}
                      className={inputClass(fieldErrors.sku)}
                    />
                    {fieldErrors.sku && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.sku}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={quickInputs.categoryId}
                      onChange={(e) => updateQuickInput('categoryId', e.target.value)}
                      className={inputClass(fieldErrors.categoryId)}
                    >
                      <option value="">Select category...</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categoryId && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.categoryId}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="e.g. 0.15"
                      value={quickInputs.weight}
                      onChange={(e) => updateQuickInput('weight', e.target.value)}
                      className={inputClass(fieldErrors.weight)}
                    />
                    {fieldErrors.weight && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.weight}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={loading || (!rawText && !preview && !error)}
            className="px-2.5 py-1.5 text-xs sm:text-sm font-medium text-gray-500 hover:text-gray-900 rounded-lg transition-colors disabled:opacity-40"
          >
            Clear
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={loading}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            {preview ? (
              <>
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={loading || !isInputValid}
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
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
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <HiOutlineCheck className="w-4 h-4" /> Apply to Form
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleGenerate()}
                disabled={loading || !isInputValid}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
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
