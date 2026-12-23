'use client';

import React from 'react';
import { UploadCloud, CheckCircle2, Image as ImageIcon } from 'lucide-react';

interface UploadProgressModalProps {
  isOpen: boolean;
  progress: number;
  title?: string;
  imageCount?: number;
}

export function UploadProgressModal({
  isOpen,
  progress,
  title = 'Saving Product',
  imageCount = 0,
}: UploadProgressModalProps) {
  if (!isOpen) return null;

  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)));
  const isUploaded = clampedProgress >= 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200/80 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                isUploaded
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                  : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              {isUploaded ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <UploadCloud className="w-5 h-5 animate-pulse" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-snug">{title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isUploaded
                  ? 'Finalizing product & background image sync...'
                  : imageCount > 0
                    ? `Uploading ${imageCount} compressed WebP ${imageCount === 1 ? 'image' : 'images'}...`
                    : 'Submitting product details...'}
              </p>
            </div>
          </div>
          <span className="text-sm font-bold tabular-nums text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80">
            {clampedProgress}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
            <div
              className={`h-full rounded-full transition-all duration-150 ease-out ${
                isUploaded ? 'bg-emerald-600' : 'bg-slate-900'
              }`}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ImageIcon className="w-3 h-3" />
              {imageCount > 0 ? `${imageCount} WebP ready` : 'No new images'}
            </span>
            <span>{isUploaded ? 'Almost done' : 'Transferring...'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
