"use client";

import { useState, useEffect } from "react";
import { api } from "@/utils/api";
import { toast } from "react-hot-toast";
import { FiGift, FiCopy, FiCheck, FiArrowRight, FiCheckCircle, FiClock, FiTrendingUp, FiCreditCard } from "react-icons/fi";
import {
  Gift,
  Copy,
  Check,
  Coins,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Building2,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

export default function ReferAndEarnPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Withdraw Modal State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawPoints, setWithdrawPoints] = useState("20");
  const [paymentMethod, setPaymentMethod] = useState<"bKash" | "Nagad" | "Rocket" | "Bank">("bKash");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountDetails, setAccountDetails] = useState("");
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const fetchReferralData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/referrals/merchant/my-referral");
      if (res.data?.status === "ok" || res.data?.success) {
        setData(res.data.data);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("referralPointsUpdate"));
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load referral details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReferralData();
  }, []);

  const fullReferralLink = typeof window !== "undefined" && data?.referralCode
    ? `${window.location.origin}/register?ref=${data.referralCode}`
    : `/register?ref=${data?.referralCode || ""}`;

  const handleCopyLink = () => {
    if (!fullReferralLink) return;
    navigator.clipboard.writeText(fullReferralLink);
    setCopied(true);
    toast.success("Referral link copied to clipboard!");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = Number(withdrawPoints);
    if (!pts || pts < 100) {
      toast.error("Minimum withdrawal is 100 points (৳100)");
      return;
    }
    if (!accountNumber.trim()) {
      toast.error("Please enter account / phone number");
      return;
    }

    setSubmittingWithdraw(true);
    try {
      const res = await api.post("/referrals/merchant/withdraw", {
        points: pts,
        paymentMethod,
        accountNumber: accountNumber.trim(),
        accountDetails: accountDetails.trim(),
      });

      if (res.data?.status === "ok" || res.data?.success) {
        toast.success(`Withdrawal request for ৳${pts} submitted! Pending Admin Approval.`);
        setIsWithdrawModalOpen(false);
        setAccountNumber("");
        setAccountDetails("");
        fetchReferralData();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to submit withdrawal request");
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0 p-3 sm:p-6 space-y-4 sm:space-y-5">
        {/* Clean Referral Summary Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-2">
              <FiGift className="w-4 h-4 text-slate-500" />
              <span>Merchant Referral Program</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
              Refer a Merchant, Earn Up to 100 Points (৳100)
            </h1>
            <p className="mt-1.5 text-slate-600 text-xs sm:text-sm leading-relaxed">
              Invite friends to create their store on MASH ECO. They get{" "}
              <strong className="text-slate-900 font-semibold">10 Days Extra Free Trial (15 days total)</strong>.
              You earn <strong className="text-slate-900 font-semibold">20 Points (৳20)</strong> on monthly plans
              and <strong className="text-slate-900 font-semibold">100 Points (৳100)</strong> on their first 1-Year plan.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 w-full lg:w-auto min-w-0 sm:min-w-[260px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  Usable Points
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums">
                    {data?.wallet?.usablePoints ?? 0}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    pts (= ৳{data?.wallet?.usableTaka ?? 0})
                  </span>
                </div>
              </div>
              <FiCreditCard className="w-5 h-5 text-slate-400 shrink-0" />
            </div>

            <button
              onClick={() => {
                setWithdrawPoints(String(Math.max(100, data?.wallet?.usablePoints || 100)));
                setIsWithdrawModalOpen(true);
              }}
              disabled={(data?.wallet?.usablePoints || 0) < 100}
              className="mt-3 w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Convert to Taka</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
            {(data?.wallet?.usablePoints || 0) < 100 && (
              <p className="text-[11px] text-slate-500 text-center mt-1.5">
                Min 100 points (৳100) needed to withdraw
              </p>
            )}
          </div>
        </div>

        {/* Share Referral Link Box */}
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
            <FiGift className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Your Unique Referral Link</span>
          </h2>
          <p className="text-xs text-slate-500 mb-3 leading-relaxed">
            Share this link with merchants. The referral code will be automatically applied on registration.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
            <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono text-xs sm:text-sm text-slate-800 break-all select-all">
              {loading ? "Loading referral code..." : fullReferralLink}
            </div>
            <button
              onClick={handleCopyLink}
              disabled={loading}
              className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0 text-xs sm:text-sm cursor-pointer"
            >
              {copied ? (
                <>
                  <FiCheck className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <FiCopy className="w-4 h-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <span>Referral Code:</span>
            <span className="font-mono font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-900 border border-slate-200 text-xs">
              {data?.referralCode || "..."}
            </span>
          </div>
        </div>

        {/* Wallet Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Usable Points */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Usable Points</p>
              <FiCheckCircle className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                {data?.wallet?.usablePoints ?? 0}
              </h3>
              <span className="text-[11px] text-slate-400">
                = ৳{data?.wallet?.usableTaka ?? 0} ready
              </span>
            </div>
          </div>

          {/* Pending Points */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Pending Points</p>
              <FiClock className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                {data?.wallet?.pendingPoints ?? 0}
              </h3>
              <span className="text-[11px] text-slate-400">
                Unlocks on subscribe
              </span>
            </div>
          </div>

          {/* Total Points Earned */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Lifetime Earned</p>
              <FiTrendingUp className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                {data?.wallet?.totalPoints ?? 0}
              </h3>
              <span className="text-[11px] text-slate-400">
                Total referral points
              </span>
            </div>
          </div>

          {/* Total Withdrawn */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Withdrawn</p>
              <FiCreditCard className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                ৳{data?.wallet?.totalTakaWithdrawn ?? 0}
              </h3>
              <span className="text-[11px] text-slate-400">
                Total paid out
              </span>
            </div>
          </div>
        </div>

      {/* Referred Friends Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Referred Merchants
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              People who registered using your referral link
            </p>
          </div>
          <button
            onClick={fetchReferralData}
            className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
          </button>
        </div>

        {/* Mobile View (Cards) */}
        <div className="sm:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
              <span>Loading your referrals...</span>
            </div>
          ) : !data?.referralsList || data.referralsList.length === 0 ? (
            <div className="text-center py-10 px-4 text-slate-400">
              <Gift className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-slate-700 text-sm">No merchants referred yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Share your referral link with merchant friends to earn 100 points for a 1-year plan or 20 points for a monthly plan!
              </p>
            </div>
          ) : (
            data.referralsList.map((item: any) => (
              <div key={item._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {item.referredUserId?.name || "Merchant"}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Store: <strong className="text-slate-700">{item.referredStoreName || item.referredTenantId?.name || "Store"}</strong>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono break-all">
                      {item.referredEmail}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-black text-slate-900 text-sm block">
                      +{item.pointsAwarded || 20} pts
                    </span>
                    <span className="text-[10px] text-slate-400">(= ৳{item.pointsAwarded || 20})</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-50 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                    +{item.extraDaysAwarded || 10}d Extra Trial
                  </span>

                  {item.pointsStatus === "usable" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Usable (Active)</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Pending Subscription</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop View (Table) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Merchant Name</th>
                <th className="py-3.5 px-6">Store Name</th>
                <th className="py-3.5 px-6">Trial Bonus</th>
                <th className="py-3.5 px-6">Your Reward</th>
                <th className="py-3.5 px-6">Reward Status</th>
                <th className="py-3.5 px-6 text-right">Registration Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                    <span>Loading your referrals...</span>
                  </td>
                </tr>
              ) : !data?.referralsList || data.referralsList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <Gift className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-700">No merchants referred yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Share your referral link with merchant friends to earn 100 points for a 1-year plan or 20 points for a monthly plan!
                    </p>
                  </td>
                </tr>
              ) : (
                data.referralsList.map((item: any) => (
                  <tr key={item._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-slate-900">
                        {item.referredUserId?.name || "Merchant"}
                      </p>
                      <p className="text-xs text-slate-400 font-mono">
                        {item.referredEmail}
                      </p>
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-medium text-slate-800">
                        {item.referredStoreName || item.referredTenantId?.name || "Store"}
                      </p>
                    </td>

                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                        +{item.extraDaysAwarded || 10} Days Extra
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span className="font-bold text-slate-900">
                        +{item.pointsAwarded || 20} Points
                      </span>
                      <span className="text-xs text-slate-400 block">(= ৳{item.pointsAwarded || 20})</span>
                    </td>

                    <td className="py-4 px-6">
                      {item.pointsStatus === "usable" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Usable (Active)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800" title="Waiting for merchant to buy a paid subscription">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Pending Subscription</span>
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right text-xs text-slate-500">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "N/A"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdrawal History */}
      {data?.withdrawals && data.withdrawals.length > 0 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Withdrawal Requests
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Your points to Taka conversion requests
            </p>
          </div>

          {/* Mobile View (Cards) */}
          <div className="sm:hidden divide-y divide-slate-100">
            {data.withdrawals.map((w: any) => (
              <div key={w._id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-slate-900 text-sm">
                    {w.points} pts (= ৳{w.takaAmount})
                  </span>
                  {w.status === "approved" ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      Approved / Paid
                    </span>
                  ) : w.status === "rejected" ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                      Rejected
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                      Pending Review
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Method: <strong className="text-slate-800">{w.paymentMethod}</strong></span>
                  <span className="font-mono text-slate-700">{w.accountNumber}</span>
                </div>

                <div className="text-[11px] text-slate-400 text-right pt-1">
                  {w.createdAt ? new Date(w.createdAt).toLocaleDateString() : "N/A"}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop View (Table) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[550px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Amount</th>
                  <th className="py-3 px-6">Method</th>
                  <th className="py-3 px-6">Account Number</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.withdrawals.map((w: any) => (
                  <tr key={w._id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-6 font-bold text-slate-900">
                      {w.points} pts (= ৳{w.takaAmount})
                    </td>
                    <td className="py-3 px-6 font-semibold text-slate-700">
                      {w.paymentMethod}
                    </td>
                    <td className="py-3 px-6 font-mono text-xs text-slate-600">
                      {w.accountNumber}
                    </td>
                    <td className="py-3 px-6">
                      {w.status === "approved" ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          Approved / Paid
                        </span>
                      ) : w.status === "rejected" ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          Rejected
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                          Pending Review
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-6 text-right text-xs text-slate-400">
                      {w.createdAt ? new Date(w.createdAt).toLocaleDateString() : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Convert to Taka / Withdraw Modal */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 xs:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl xs:rounded-3xl shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="p-4 xs:p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base xs:text-lg font-bold text-slate-900">
                  Convert Points to Taka
                </h3>
                <p className="text-[11px] xs:text-xs text-slate-500 mt-0.5">
                  1 Point = ৳1 BDT. Direct payout to your mobile wallet.
                </p>
              </div>
              <button
                onClick={() => setIsWithdrawModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="p-4 xs:p-6 space-y-3.5 xs:space-y-4 overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Points to Convert
                  </label>
                  <span className="text-xs text-slate-500 font-medium">
                    Available: <strong className="text-emerald-600">{data?.wallet?.usablePoints || 0} pts</strong>
                  </span>
                </div>
                <input
                  type="number"
                  min="100"
                  max={data?.wallet?.usablePoints || 100}
                  required
                  placeholder="Min. 100"
                  value={withdrawPoints}
                  onChange={(e) => setWithdrawPoints(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex items-center justify-between text-xs mt-1.5">
                  <span className="text-emerald-600 font-bold">
                    You will receive: ৳{Number(withdrawPoints) || 0} BDT
                  </span>
                  <span className="text-slate-400 font-medium">
                    (Min. 100 pts)
                  </span>
                </div>
              </div>

              {/* Notice */}
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-900 leading-relaxed flex items-start gap-2">
                <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Admin Approval Required:</strong> Your withdrawal request will be reviewed and approved by Platform Admin before the payout is sent to your account.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(["bKash", "Nagad", "Rocket", "Bank"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                        paymentMethod === method
                          ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Account Number / Mobile Wallet
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 01700000000"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Account Details / Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Personal Account / Bank Branch details"
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsWithdrawModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingWithdraw}
                  className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingWithdraw ? "Submitting..." : "Submit Withdrawal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
