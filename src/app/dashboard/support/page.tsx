'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LifeBuoy, Plus, CircleDot, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/utils/api';
import { useSocket } from '@/context/SocketContext';
import { PageStatsGrid } from '@/components/ui/PageStatsGrid';
import { FiLifeBuoy, FiAlertCircle, FiClock, FiCheckCircle, FiSearch, FiPlus, FiChevronRight } from 'react-icons/fi';

let globalTicketsCache: any[] = [];

const extractBackendErrorMessage = (error: any, fallbackMsg: string): string => {
  if (error.response?.data) {
    const data = error.response.data;
    if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
      return data.errors.map((e: any) => e.message).join(' • ');
    }
    if (data.message) {
      return data.message;
    }
  }
  return error.message || fallbackMsg;
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<any[]>(globalTicketsCache);
  const [loading, setLoading] = useState(globalTicketsCache.length === 0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTicket, setNewTicket] = useState({
    subject: '',
    category: 'General',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { socket } = useSocket();

  useEffect(() => {
    fetchTickets();

    if (!socket) return;

    const handleRefresh = () => {
      fetchTickets();
    };

    socket.on('refresh_tickets', handleRefresh);

    return () => {
      socket.off('refresh_tickets', handleRefresh);
    };
  }, [socket]);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/support/my-tickets');
      globalTicketsCache = res.data.data;
      setTickets(res.data.data);
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to load tickets'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicket.subject.trim() || !newTicket.message.trim() || !newTicket.category) {
      toast.error('Subject, Category, and Message are required');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/support/ticket', newTicket);
      setTickets([res.data.data, ...tickets]);
      setIsModalOpen(false);
      setNewTicket({ subject: '', category: 'General', message: '' });
      toast.success('Support ticket created successfully!');
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to create ticket'));
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'OPEN': return 'text-rose-700 bg-rose-50 border-rose-200';
      case 'IN_PROGRESS': return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'RESOLVED': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'CLOSED': return 'text-slate-600 bg-slate-100 border-slate-200';
      default: return 'text-blue-700 bg-blue-50 border-blue-200';
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch = !q ||
      String(t.subject || '').toLowerCase().includes(q) ||
      String(t.ticketId || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0">
        <PageStatsGrid
          items={[
            {
              label: 'Total Tickets',
              value: tickets.length,
              icon: <FiLifeBuoy />,
            },
            {
              label: 'Open',
              value: openCount,
              icon: <FiAlertCircle />,
            },
            {
              label: 'In Progress',
              value: inProgressCount,
              icon: <FiClock />,
            },
            {
              label: 'Resolved',
              value: resolvedCount,
              icon: <FiCheckCircle />,
            },
          ]}
        />

        {/* Toolbar */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2.5 sm:gap-3 bg-[#fcfcfc] shrink-0">
          <div className="relative w-full sm:w-80">
            <FiSearch className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by subject or ticket ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 w-full bg-white transition-all"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-lg text-xs sm:text-sm px-3 py-2 bg-white text-gray-700 font-medium focus:outline-none focus:border-blue-600 flex-1 sm:flex-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 sm:px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors font-semibold text-xs sm:text-sm whitespace-nowrap cursor-pointer flex-1 sm:flex-none"
            >
              <FiPlus className="w-4 h-4" />
              <span>New Ticket</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-gray-100 flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500 text-sm">Loading tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-10 sm:p-14 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                <FiLifeBuoy className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">No support tickets found</h3>
              <p className="text-xs sm:text-sm text-gray-500">
                {search || statusFilter !== 'ALL' ? 'Try adjusting your search or filter.' : "If you need help, open a new ticket."}
              </p>
            </div>
          ) : (
            filteredTickets.map((ticket) => (
              <div 
                key={ticket._id} 
                onClick={() => router.push(`/dashboard/support/${ticket._id}`)}
                className="p-3.5 sm:px-6 sm:py-4 hover:bg-gray-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold border ${getStatusColor(ticket.status)}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-gray-400 font-mono">
                      #{ticket.ticketId}
                    </span>
                    {ticket.category && (
                      <span className="text-[10px] sm:text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-medium">
                        {ticket.category}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-[15px] font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                    {ticket.subject}
                  </h3>
                  <div className="text-[11px] sm:text-xs text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
                    <span>Created {new Date(ticket.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{ticket.messages?.length || 0} messages</span>
                  </div>
                </div>
                <div className="flex items-center text-gray-400 group-hover:text-blue-600 transition-colors shrink-0">
                  <span className="text-xs font-medium mr-1 hidden sm:block">View</span>
                  <FiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-200">
            <div className="px-5 py-3.5 border-b border-gray-200 flex justify-between items-center bg-gray-50/70">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">Open Support Ticket</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <form onSubmit={handleCreateTicket} className="p-4 sm:p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">Subject *</label>
                  <input
                    type="text"
                    required
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket({...newTicket, subject: e.target.value})}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 text-sm"
                    placeholder="Brief description of the issue"
                  />
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">Category *</label>
                  <select
                    required
                    value={newTicket.category}
                    onChange={(e) => setNewTicket({...newTicket, category: e.target.value})}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 text-sm text-gray-900"
                  >
                    <option value="General">General</option>
                    <option value="Technical">Technical</option>
                    <option value="Billing">Billing</option>
                    <option value="Order Issues">Order Issues</option>
                    <option value="Account / Domain">Account / Domain</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700">Message *</label>
                    <span className={`text-xs ${newTicket.message.length >= 1000 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                      {newTicket.message.length} / 1000
                    </span>
                  </div>
                  <textarea
                    required
                    maxLength={1000}
                    rows={4}
                    value={newTicket.message}
                    onChange={(e) => setNewTicket({...newTicket, message: e.target.value})}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 text-sm resize-none"
                    placeholder="Describe your problem in detail (max 1000 characters)..."
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
