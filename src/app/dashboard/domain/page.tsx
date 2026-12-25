'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Globe,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Clock,
  LifeBuoy,
  AlertTriangle,
  Loader2,
  Unlink,
  Wifi,
  X,
  BookOpen,
  Copy,
  Check,
  Send,
} from 'lucide-react';
import { api } from '@/utils/api';
import toast from 'react-hot-toast';

let globalStoreCache: any = null;

// ─────────────────────────────────────────────────────────────────────────────
// Hold-to-Disconnect Button — press & hold 3 s to confirm
// ─────────────────────────────────────────────────────────────────────────────
const SIZE = 96;          // px — outer box
const STROKE = 5;         // ring stroke width
const R = (SIZE / 2) - STROKE - 2; // radius leaving room for stroke
const CIRC = 2 * Math.PI * R;

function HoldToDisconnect({
  onConfirm,
  disabled,
}: {
  onConfirm: () => void;
  disabled: boolean;
}) {
  const HOLD_MS = 3000;
  const [pct, setPct]       = useState(0);   // 0–100
  const [holding, setHolding] = useState(false);
  const startRef = useRef<number | null>(null);
  const rafRef   = useRef<number | null>(null);

  const tick = useCallback(() => {
    if (startRef.current === null) return;
    const elapsed = Date.now() - startRef.current;
    const next = Math.min((elapsed / HOLD_MS) * 100, 100);
    setPct(next);
    if (next < 100) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      // completed
      startRef.current = null;
      setHolding(false);
      setPct(0);
      onConfirm();
    }
  }, [onConfirm]);

  const startHold = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (disabled) return;
    startRef.current = Date.now();
    setHolding(true);
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, tick]);

  const cancelHold = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = null;
    setHolding(false);
    setPct(0);
  }, []);

  // cleanup on unmount
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const dashOffset = CIRC - (pct / 100) * CIRC;
  const secsLeft   = Math.ceil(((100 - pct) / 100) * (HOLD_MS / 1000));

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      {/* ── Button wrapper — fixed size so SVG + icon layer correctly ── */}
      <div
        className="relative cursor-pointer"
        style={{ width: SIZE, height: SIZE }}
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
      >
        {/* Ping glow while holding */}
        {holding && (
          <span
            className="absolute rounded-full animate-ping bg-red-300 opacity-40 pointer-events-none"
            style={{ inset: STROKE + 2 }}
          />
        )}

        {/* SVG ring — fills the wrapper */}
        <svg
          width={SIZE}
          height={SIZE}
          className="absolute inset-0 rotate-[-90deg]"
          style={{ pointerEvents: 'none' }}
        >
          {/* Track */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke="#fee2e2"
            strokeWidth={STROKE}
          />
          {/* Progress arc */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke="#ef4444"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
          />
        </svg>

        {/* Center icon circle */}
        <div
          className={`absolute flex items-center justify-center rounded-full transition-colors duration-150 ${
            disabled
              ? 'bg-gray-100 cursor-not-allowed'
              : holding
              ? 'bg-red-600'
              : 'bg-red-100 hover:bg-red-200'
          }`}
          style={{ inset: STROKE + 4 }}
        >
          <Unlink
            className={`transition-colors ${
              holding ? 'text-white' : disabled ? 'text-gray-300' : 'text-red-600'
            }`}
            style={{ width: 28, height: 28 }}
          />
        </div>
      </div>

      {/* Label */}
      <p className="text-xs font-medium text-gray-500 text-center">
        {disabled
          ? 'Processing…'
          : holding
          ? `Keep holding · ${secsLeft}s left`
          : 'Hold 3 seconds to disconnect'}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Disconnect Confirmation Modal
// ─────────────────────────────────────────────────────────────────────────────
function DisconnectModal({
  domain,
  onClose,
  onDisconnected,
}: {
  domain: string;
  onClose: () => void;
  onDisconnected: () => void;
}) {
  const [disconnecting, setDisconnecting] = useState(false);

  const handleConfirm = async () => {
    setDisconnecting(true);
    try {
      await api.delete('/tenants/custom-domain');
      toast.success('Custom domain disconnected successfully');
      onDisconnected();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to disconnect domain');
      setDisconnecting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Red header */}
        <div className="bg-red-600 px-6 pt-8 pb-6 flex flex-col items-center gap-3">
          <div className="w-16 h-16 bg-white/25 rounded-full flex items-center justify-center ring-4 ring-white/30">
            <Unlink className="w-7 h-7 text-white" strokeWidth={2} />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold text-white">Disconnect Domain</h3>
            <p className="text-red-100 text-xs mt-0.5">This action removes SSL &amp; DNS records</p>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 pt-6 pb-4">
          {/* Domain pill */}
          <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 rounded-xl mb-5 w-fit mx-auto max-w-full">
            <Globe className="w-4 h-4 text-gray-500 flex-shrink-0" />
            <span className="text-sm font-semibold text-gray-800 break-all">{domain}</span>
          </div>

          <p className="text-sm text-gray-600 text-center leading-relaxed mb-1">
            Your store will revert to its default system domain immediately.
          </p>
          <p className="text-xs text-gray-400 text-center mb-5">
            You can reconnect a new domain at any time.
          </p>

          {/* Warning */}
          <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl mb-6">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 leading-relaxed">
              Visitors using <strong className="break-all">{domain}</strong> may see errors
              for <strong>5–30 minutes</strong> while DNS propagates globally.
            </p>
          </div>

          {/* Hold-to-disconnect OR spinner */}
          <div className="flex justify-center mb-2">
            {disconnecting ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-10 h-10 text-red-500 animate-spin" />
                <p className="text-sm text-gray-400">Removing domain &amp; SSL…</p>
              </div>
            ) : (
              <HoldToDisconnect onConfirm={handleConfirm} disabled={disconnecting} />
            )}
          </div>
        </div>

        {/* Footer cancel */}
        <div className="border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={disconnecting}
            className="w-full py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed rounded-xl hover:bg-gray-50"
          >
            Cancel — Keep Domain Connected
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Connect Initiated Modal (Auto-closes after 3 seconds)
// ─────────────────────────────────────────────────────────────────────────────
function ConnectNoticeModal({
  domain,
  onClose,
}: {
  domain: string;
  onClose: () => void;
}) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const duration = 3000;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (elapsed >= duration) {
        clearInterval(timer);
        onClose();
      }
    }, 30);
    return () => clearInterval(timer);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-slate-900 px-6 pt-8 pb-6 flex flex-col items-center gap-3">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center ring-4 ring-white/25">
            <Clock className="w-8 h-8 text-white animate-pulse" />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold text-white">Domain Connection Initiated!</h3>
            <p className="text-slate-100 text-xs mt-0.5">DNS &amp; Free SSL Provisioning Started</p>
          </div>
        </div>

        <div className="px-6 py-6 text-center">
          <div className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg mb-4 w-fit mx-auto max-w-full">
            <Globe className="w-4 h-4 text-slate-600 flex-shrink-0" />
            <span className="text-sm font-bold text-slate-900 break-all">{domain}</span>
          </div>

          <p className="text-sm text-gray-700 leading-relaxed mb-3">
            Please wait while our system verifies your DNS records and issues a free SSL certificate.
          </p>

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium leading-relaxed">
            ⏱️ It typically takes <strong>5 to 30 minutes</strong> for your custom domain to become fully active worldwide.
          </div>
        </div>

        {/* 3-second countdown bar */}
        <div className="h-1.5 w-full bg-gray-100 overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Detailed DNS Guide Modal
// ─────────────────────────────────────────────────────────────────────────────
function DnsGuideModal({
  onClose,
  onOpenHelp,
}: {
  onClose: () => void;
  onOpenHelp: () => void;
}) {
  const [copiedValue, setCopiedValue] = useState(false);

  const handleCopyTarget = async () => {
    try {
      await navigator.clipboard.writeText('merchant.masheco.com');
      setCopiedValue(true);
      toast.success('Copied: merchant.masheco.com');
      setTimeout(() => setCopiedValue(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Custom Domain &amp; DNS Setup Guide</h3>
              <p className="text-xs text-slate-500">Step-by-step instructions to connect your domain</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm text-slate-700">
          {/* Step 1 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
            <p className="font-bold text-slate-900">1. Open your Domain Registrar&apos;s DNS Settings</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Log in to your domain provider (such as <strong>Cloudflare</strong>, <strong>Namecheap</strong>, <strong>GoDaddy</strong>, or <strong>Hostinger</strong>) and go to the <strong>DNS Management</strong> / <strong>DNS Records</strong> page for your domain.
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-slate-900">2. Add the Required DNS Records</p>
              <button
                type="button"
                onClick={handleCopyTarget}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
              >
                {copiedValue ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedValue ? 'Copied!' : 'Copy merchant.masheco.com'}
              </button>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Record Type</th>
                    <th className="px-3 py-2 font-semibold">Host / Name</th>
                    <th className="px-3 py-2 font-semibold">Value / Target</th>
                    <th className="px-3 py-2 font-semibold">TTL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="px-3 py-2.5 font-medium text-slate-900">CNAME / ALIAS</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">@</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">merchant.masheco.com</td>
                    <td className="px-3 py-2.5 text-slate-500">Auto</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-medium text-slate-900">CNAME</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">www</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">merchant.masheco.com</td>
                    <td className="px-3 py-2.5 text-slate-500">Auto</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              <strong>Important:</strong> Remove any old conflicting <code className="px-1 py-0.5 bg-slate-100 rounded">A</code>, <code className="px-1 py-0.5 bg-slate-100 rounded">AAAA</code>, or <code className="px-1 py-0.5 bg-slate-100 rounded">CNAME</code> records for <code className="px-1 py-0.5 bg-slate-100 rounded">@</code> and <code className="px-1 py-0.5 bg-slate-100 rounded">www</code>.
            </p>
          </div>

          {/* Step 3 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
            <p className="font-bold text-slate-900">3. Cloudflare Users (Recommended Settings)</p>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>Set Proxy status to <strong>DNS Only (Grey Cloud)</strong> while connecting so our system can verify and issue your SSL certificate cleanly.</li>
              <li>If your registrar does not support CNAME on <code className="px-1 py-0.5 bg-white border border-slate-200 rounded">@</code>, point your domain&apos;s nameservers to Cloudflare (free) which supports root CNAME flattening automatically.</li>
            </ul>
          </div>

          {/* Step 4 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
            <p className="font-bold text-slate-900">4. Connect &amp; Wait for SSL Provisioning</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              After saving the DNS records, enter your domain in the <strong>Primary Domain</strong> field and click <strong>Connect Domain</strong>. DNS propagation and automatic SSL issuance usually complete within <strong>5–30 minutes</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHelp();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <LifeBuoy className="w-3.5 h-3.5" /> Still need help? Message Support
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Domain Help / Support Message Modal
// ─────────────────────────────────────────────────────────────────────────────
function DomainHelpModal({
  domain,
  storeSlug,
  onClose,
  onSuccess,
}: {
  domain: string;
  storeSlug: string;
  onClose: () => void;
  onSuccess: (ticketId?: string) => void;
}) {
  const defaultDomainText = domain ? ` (${domain})` : '';
  const [subject, setSubject] = useState(`Custom Domain Setup Help${defaultDomainText}`);
  const [message, setMessage] = useState(
    `Hello Support Team,\n\nI need assistance configuring my custom domain${domain ? `: ${domain}` : ''} for my store (${storeSlug || 'merchant store'}).\n\nIssue details: `
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error('Subject and message are required');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/support/ticket', {
        subject: subject.trim(),
        category: 'Account / Domain',
        message: message.trim().slice(0, 1000),
      });
      toast.success('Support message sent!');
      onSuccess(res.data?.data?._id);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to send support message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Get Domain Support</h3>
              <p className="text-xs text-slate-500">Send a direct message to our support team</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500 font-medium">Category</span>
            <span className="font-semibold text-slate-800">Account / Domain</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 text-sm"
              placeholder="Brief summary of your domain issue"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Message *</label>
              <span className={`text-xs ${message.length >= 1000 ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>
                {message.length} / 1000
              </span>
            </div>
            <textarea
              required
              maxLength={1000}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 text-sm resize-none"
              placeholder="Tell us your domain registrar (Cloudflare, Namecheap, GoDaddy) and what issue you are facing..."
            />
          </div>

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {submitting ? 'Sending...' : 'Send to Support'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function isValidDomain(v: string) {
  return /^(www\.)?[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+$/.test(v);
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────
function DomainContent() {
  useSearchParams();
  const router = useRouter();
  const [store, setStore]               = useState<any>(globalStoreCache);
  const [pageLoading, setPageLoading]   = useState(!globalStoreCache);
  const [saving, setSaving]             = useState(false);
  const [customDomain, setCustomDomain] = useState(globalStoreCache?.customDomain || '');
  const [showRetry, setShowRetry]       = useState(false);
  const [isEditingSlug, setIsEditingSlug] = useState(false);
  const [newSlug, setNewSlug]           = useState('');
  const [savingSlug, setSavingSlug]     = useState(false);
  const [errorSlug, setErrorSlug]       = useState('');
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [connectedNoticeDomain, setConnectedNoticeDomain] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const inputHasError = customDomain.length > 0 && !isValidDomain(customDomain);
  const canSubmit     = customDomain.length > 0 && isValidDomain(customDomain) && !saving;

  // Retry timer
  useEffect(() => {
    if (store?.domainStatus === 'pending' && store?.updatedAt) {
      const delay = 2 * 60 * 1000 - (Date.now() - new Date(store.updatedAt).getTime());
      if (delay <= 0) { setShowRetry(true); return; }
      const t = setTimeout(() => setShowRetry(true), delay);
      return () => clearTimeout(t);
    }
    setShowRetry(false);
  }, [store]);

  useEffect(() => { fetchStoreInfo(); }, []);

  useEffect(() => {
    if (store?.domainStatus !== 'pending') return;
    const id = setInterval(fetchStoreInfo, 50_000);
    return () => clearInterval(id);
  }, [store?.domainStatus]);

  const fetchStoreInfo = async () => {
    try {
      const res = await api.get('/tenants/my-store');
      if (res.data?.data) {
        globalStoreCache = res.data.data;
        setStore(res.data.data);
        setCustomDomain(res.data.data.customDomain || '');
      }
    } catch {
      // silent
    } finally {
      setPageLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;
    let domain = customDomain.trim().toLowerCase();
    if (!domain.startsWith('www.')) domain = `www.${domain}`;
    setSaving(true);
    try {
      const res = await api.post('/tenants/custom-domain', { customDomain: domain });
      toast.success(res.data?.message || 'Domain connection initiated!');
      setConnectedNoticeDomain(domain);
      fetchStoreInfo();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to connect domain');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSlug = async () => {
    setErrorSlug('');
    if (!newSlug || newSlug === store?.slug) { setIsEditingSlug(false); return; }
    setSavingSlug(true);
    try {
      const res = await api.patch('/tenants/update-slug', { slug: newSlug });
      toast.success(res.data?.message || 'Subdomain updated!');
      setStore({ ...store, slug: res.data?.data?.slug || newSlug });
      setIsEditingSlug(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update subdomain';
      setErrorSlug(msg);
      toast.error(msg);
    } finally {
      setSavingSlug(false);
    }
  };

  if (pageLoading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  const isActive  = store?.domainStatus === 'active';
  const isFailed  = store?.domainStatus === 'failed';
  const isPending = store?.domainStatus === 'pending';

  return (
    <>
      {connectedNoticeDomain && (
        <ConnectNoticeModal
          domain={connectedNoticeDomain}
          onClose={() => setConnectedNoticeDomain(null)}
        />
      )}
      {showDisconnectModal && (
        <DisconnectModal
          domain={store?.customDomain || ''}
          onClose={() => setShowDisconnectModal(false)}
          onDisconnected={() => { setCustomDomain(''); fetchStoreInfo(); }}
        />
      )}
      {showGuideModal && (
        <DnsGuideModal
          onClose={() => setShowGuideModal(false)}
          onOpenHelp={() => setShowHelpModal(true)}
        />
      )}
      {showHelpModal && (
        <DomainHelpModal
          domain={customDomain.trim() || store?.customDomain || ''}
          storeSlug={store?.slug || ''}
          onClose={() => setShowHelpModal(false)}
          onSuccess={(ticketId) => {
            setShowHelpModal(false);
            router.push(ticketId ? `/dashboard/support/${ticketId}` : '/dashboard/support');
          }}
        />
      )}

      <div className="p-3 sm:p-6 w-full max-w-[1800px] mx-auto min-h-[calc(100vh-64px)]">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 pt-2 sm:pt-4">

          {/* ── Left ── */}
          <div className="lg:col-span-2 space-y-6">
            <div id="custom-domain-section" className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Custom Domain Settings</h2>
              <p className="text-sm text-gray-500 mb-6">Point your own domain to your store.</p>

              {/* 5–30 min banner */}
              {store?.customDomain && !isActive && (
                <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl mb-6">
                  <Wifi className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-800">DNS &amp; SSL verification in progress</p>
                    <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                      It typically takes <strong>5 to 30 minutes</strong> for DNS changes to propagate globally and for your SSL certificate to be issued. This page auto-refreshes — please wait patiently.
                    </p>
                  </div>
                </div>
              )}

              {/* Input */}
              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Primary Domain</label>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Globe className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        placeholder="mystore.com  or  www.mystore.com"
                        value={customDomain}
                        onChange={(e) => setCustomDomain(e.target.value)}
                        className={`w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all ${
                          inputHasError ? 'border-red-400' : 'border-gray-200'
                        }`}
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="submit"
                        disabled={!canSubmit}
                        className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap w-full sm:w-auto ${
                          canSubmit
                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-purple-500/20 cursor-pointer'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Connecting…</> : 'Connect Domain'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowHelpModal(true)}
                        className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap w-full sm:w-auto cursor-pointer"
                      >
                        <LifeBuoy className="w-5 h-5 text-gray-500" /> Get Help
                      </button>
                    </div>
                  </div>
                  <p className={`text-xs mt-3 flex items-center gap-1.5 ${inputHasError ? 'text-red-500' : 'text-gray-500'}`}>
                    <AlertCircle className={`w-4 h-4 flex-shrink-0 ${inputHasError ? 'text-red-500' : 'text-amber-500'}`} />
                    {inputHasError
                      ? 'Please enter a valid domain — e.g. mystore.com or www.mystore.com'
                      : "Enter with or without 'www' — we'll normalize it automatically."}
                  </p>
                </div>
              </form>

              {/* Domain list */}
              <div className="mt-8 pt-8 border-t border-gray-100">
                <h3 className="text-md font-bold text-gray-900 mb-4">Current Active Domains</h3>
                <div className="space-y-3">

                  {/* System domain */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl gap-4">
                    <div className="flex items-center gap-3 w-full">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 flex-shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        {isEditingSlug ? (
                          <div className="flex items-center gap-2 max-w-sm">
                            <input
                              type="text"
                              value={newSlug}
                              onChange={(e) => { setNewSlug(e.target.value); setErrorSlug(''); }}
                              className={`w-full px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${errorSlug ? 'border-red-500' : 'border-gray-300'}`}
                              placeholder="my-store-name"
                            />
                            <span className="text-gray-500 font-medium text-sm">.{process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000'}</span>
                          </div>
                        ) : (
                          <p className="font-bold text-gray-900">{store?.slug}.{process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000'}</p>
                        )}
                        <p className="text-xs text-gray-500 mt-0.5">System Domain (Default)</p>
                        {isEditingSlug && errorSlug && (
                          <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5" />{errorSlug}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:ml-auto whitespace-nowrap">
                      {isEditingSlug ? (
                        <>
                          <button onClick={() => setIsEditingSlug(false)} disabled={savingSlug} className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 cursor-pointer disabled:opacity-50">Cancel</button>
                          <button onClick={handleSaveSlug} disabled={savingSlug || !newSlug} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-70">{savingSlug ? 'Saving…' : 'Save'}</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => { setNewSlug(store?.slug || ''); setErrorSlug(''); setIsEditingSlug(true); }} className="px-4 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-sm font-medium rounded-lg transition-colors cursor-pointer">Edit</button>
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Connected</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Custom domain row */}
                  {store?.customDomain && (
                    <div className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-xl shadow-sm gap-4 ${isActive ? 'bg-green-50 border-green-200' : isFailed ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isActive ? 'bg-green-100 text-green-600' : isFailed ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                          {isActive ? <CheckCircle2 className="w-5 h-5" /> : isFailed ? <AlertCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className={`font-bold ${isActive ? 'text-green-900' : isFailed ? 'text-red-900' : 'text-amber-900'}`}>{store.customDomain}</p>
                          <p className={`text-xs ${isActive ? 'text-green-700/70' : isFailed ? 'text-red-700/70' : 'text-amber-700/70'}`}>
                            {isActive
                              ? 'SSL Active — Fully Connected'
                              : isFailed
                              ? 'Verification Failed · Check DNS records'
                              : 'Verifying DNS & Provisioning SSL · 5–30 min'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isPending && showRetry && (
                          <button
                            onClick={() => handleSave()}
                            disabled={saving}
                            className="px-3 py-1 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-full border border-gray-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {saving ? 'Retrying…' : 'Retry'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowDisconnectModal(true)}
                          className="px-3 py-1 bg-white hover:bg-red-50 text-red-600 hover:text-red-700 text-xs font-bold rounded-full border border-red-200 transition-colors cursor-pointer"
                        >
                          Disconnect
                        </button>
                        <span className={`px-3 py-1 text-xs font-bold rounded-full border ${isActive ? 'bg-green-100 text-green-800 border-green-200' : isFailed ? 'bg-red-100 text-red-800 border-red-200' : 'bg-amber-100 text-amber-800 border-amber-200'}`}>
                          {isActive ? 'Connected' : isFailed ? 'Failed' : 'Connecting'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Right ── */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
              <div className="relative z-10">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" /> Free SSL Included
                </h3>
                <p className="text-slate-200 text-sm leading-relaxed">
                  Every custom domain automatically gets a free, auto-renewing SSL certificate. Fully secure from day one.
                </p>
              </div>
            </div>

            {!isActive && (
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-md font-bold text-gray-900 mb-4">DNS Configuration</h3>
                <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                  Log in to your registrar (GoDaddy, Namecheap, etc.) and add these records:
                </p>
                <div className="space-y-4">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 flex gap-2">
                    <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    Use CNAME flattening or ALIAS to keep your origin IP hidden.
                  </div>
                  {[
                    { step: 1, title: 'Root / Apex', name: '@', type: 'CNAME or ALIAS/ANAME' },
                    { step: 2, title: 'WWW subdomain', name: 'www', type: 'CNAME' },
                  ].map(({ step, title, name, type }) => (
                    <div key={step} className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm">
                      <p className="font-bold text-gray-800 mb-2">Step {step}: {title}</p>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between"><span className="font-semibold text-gray-600">Type</span><span>{type}</span></div>
                        <div className="flex justify-between"><span className="font-semibold text-gray-600">Name</span><span>{name}</span></div>
                        <div className="flex justify-between"><span className="font-semibold text-gray-600">Value</span><span className="font-mono bg-white px-2 py-0.5 border rounded">merchant.masheco.com</span></div>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="w-full mt-6 flex items-center justify-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Read Detailed Guide <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function DomainManagementPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600" />
      </div>
    }>
      <DomainContent />
    </Suspense>
  );
}
