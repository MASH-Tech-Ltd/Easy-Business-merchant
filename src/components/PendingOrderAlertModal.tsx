"use client";

import React from "react";
import {
  HiOutlineBellAlert,
  HiOutlineShoppingBag,
  HiOutlineClock,
  HiOutlineArrowRight,
  HiOutlineXMark,
  HiOutlinePhone,
} from "react-icons/hi2";

export interface PendingOrderPreview {
  _id: string;
  orderId?: string;
  customerName?: string;
  customerPhone?: string;
  totalPrice?: number;
  createdAt?: string;
}

interface PendingOrderAlertModalProps {
  isOpen: boolean;
  pendingCount: number;
  recentOrders: PendingOrderPreview[];
  onClose: () => void;
  onViewOrders: () => void;
}

export function PendingOrderAlertModal({
  isOpen,
  pendingCount,
  recentOrders,
  onClose,
  onViewOrders,
}: PendingOrderAlertModalProps) {
  if (!isOpen || pendingCount <= 0) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pending-orders-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
              <HiOutlineBellAlert className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="pending-orders-modal-title"
                className="text-sm min-[380px]:text-base sm:text-lg font-bold text-slate-900 leading-snug truncate"
              >
                Pending Orders Waiting
              </h3>
              <p className="text-[11px] min-[380px]:text-xs text-slate-500 mt-0.5 leading-snug">
                Action required to confirm &amp; dispatch
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close alert"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <HiOutlineXMark className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          {/* Summary Banner */}
          <div className="flex items-center justify-between gap-3 p-3 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                <HiOutlineShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                  {pendingCount} {pendingCount === 1 ? "order is" : "orders are"} pending confirmation
                </p>
                <p className="text-[10px] min-[380px]:text-[11px] text-slate-500 leading-snug">
                  Review customer details and confirm stock before shipping.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-slate-900 text-white tabular-nums shrink-0">
              <HiOutlineClock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              {pendingCount}
            </span>
          </div>

          {/* Recent Pending Orders List */}
          {recentOrders.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] min-[380px]:text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Latest Pending Orders
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white overflow-hidden">
                {recentOrders.slice(0, 3).map((order) => (
                  <div
                    key={order._id}
                    className="px-3 py-2.5 sm:px-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] sm:text-xs font-bold text-slate-900 tabular-nums">
                          #{order.orderId || order._id.slice(-6)}
                        </span>
                        <span className="text-[11px] sm:text-xs font-medium text-slate-700 truncate max-w-[140px] sm:max-w-[180px]">
                          {order.customerName || "Customer"}
                        </span>
                      </div>
                      {order.customerPhone && (
                        <div className="flex items-center gap-1 text-[10px] min-[380px]:text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          <HiOutlinePhone className="w-3 h-3 shrink-0 text-slate-400" />
                          <span>{order.customerPhone}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
                        ৳{Number(order.totalPrice || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer text-center"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={onViewOrders}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-xs"
            >
              <span>Review Pending Orders</span>
              <HiOutlineArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
