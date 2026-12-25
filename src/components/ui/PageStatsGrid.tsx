'use client';

import React from 'react';

export interface StatItem {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBgClass?: string;
  iconTextClass?: string;
}

interface PageStatsGridProps {
  items: StatItem[];
}

export function PageStatsGrid({ items }: PageStatsGridProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 p-2.5 sm:p-4 border-b border-gray-200 bg-white shrink-0">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col justify-between gap-1.5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              {item.label}
            </p>
            <span className="text-slate-400 shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5 sm:[&>svg]:w-4 sm:[&>svg]:h-4">
              {item.icon}
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-slate-900 tabular-nums leading-tight truncate">
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
