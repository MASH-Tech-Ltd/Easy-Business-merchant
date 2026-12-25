'use client';

import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { ShieldCheck, ShieldAlert, Shield, Search, RefreshCw } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getClientCache, setClientCache } from '@/utils/clientCache';

export default function FraudCheckHistory() {
  const cached = getClientCache<any[]>('merchant:fraud-checks');
  const [checks, setChecks] = useState(cached || []);
  const [loading, setLoading] = useState(!cached);

  const fetchChecks = async () => {
    if (!getClientCache('merchant:fraud-checks')) setLoading(true);
    try {
      const res = await api.get('/fraud/merchant');
      if (res.data?.success) {
        setChecks(res.data.data);
        setClientCache('merchant:fraud-checks', res.data.data);
      }
    } catch (error) {
      if (!getClientCache('merchant:fraud-checks')) toast.error('Failed to load fraud checks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChecks();
  }, []);

  const getStatusStyle = (status: string) => {
    switch(status) {
      case 'safe': return 'bg-green-100 text-green-700 border-green-200';
      case 'suspicious': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'fraud': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'safe': return <ShieldCheck className="w-4 h-4" />;
      case 'suspicious': return <ShieldAlert className="w-4 h-4" />;
      case 'fraud': return <Shield className="w-4 h-4" />;
      default: return <Shield className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 p-2.5 sm:p-4 border-b border-gray-200 bg-white shrink-0">
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Checks</p>
            <p className="text-base sm:text-xl font-semibold text-slate-900 tabular-nums mt-0.5">{checks.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Safe / Low Risk</p>
            <p className="text-base sm:text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
              {checks.filter((c: any) => ['safe', 'low'].includes(String(c.status).toLowerCase())).length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Medium Risk</p>
            <p className="text-base sm:text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
              {checks.filter((c: any) => String(c.status).toLowerCase() === 'medium').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">High Risk</p>
            <p className="text-base sm:text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
              {checks.filter((c: any) => ['high', 'fraud', 'risky'].includes(String(c.status).toLowerCase())).length}
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex items-center justify-between gap-3 bg-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600 font-medium">
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            <span>Fraud Check History</span>
          </div>
          <button
            onClick={fetchChecks}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden flex-1 p-3 space-y-2.5 bg-gray-50/50 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full"></div></div>
          ) : checks.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm bg-white rounded-lg border border-gray-200">No fraud checks performed yet.</div>
          ) : (
            checks.map((check: any) => (
              <div key={check._id} className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-gray-900">{check.customerName}</div>
                    <div className="text-xs text-gray-500">{check.customerPhone}</div>
                  </div>
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusStyle(check.status)}`}>
                    {getStatusIcon(check.status)} {check.status.toUpperCase()}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-600 pt-1.5 border-t border-gray-100">
                  <span>Order #{check.orderId?._id?.slice(-6) || 'Unknown'}</span>
                  <span className="font-bold text-gray-900">Score: {check.score}%</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block flex-1 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full"></div></div>
          ) : checks.length === 0 ? (
            <div className="text-center py-20 text-gray-500">No fraud checks performed yet.</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50/70 text-[11px] font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-6 py-3.5">Order ID</th>
                  <th className="px-6 py-3.5">Score</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Details</th>
                  <th className="px-6 py-3.5 text-right">Checked At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {checks.map((check: any) => (
                  <tr key={check._id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-sm text-gray-900">{check.customerName}</div>
                      <div className="text-xs text-gray-500">{check.customerPhone}</div>
                    </td>
                    <td className="px-6 py-3.5 text-sm font-medium text-gray-700">
                      #{check.orderId?._id?.slice(-6) || 'Unknown'}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-bold text-sm text-gray-900">{check.score}%</div>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusStyle(check.status)}`}>
                        {getStatusIcon(check.status)} {check.status.toUpperCase()}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-sm text-gray-600 max-w-xs truncate" title={check.details}>
                      {check.details || 'N/A'}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-gray-500">
                      {new Date(check.checkedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
