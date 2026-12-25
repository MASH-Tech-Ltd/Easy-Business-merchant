'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send, Clock, CircleDot, CheckCircle, Clock3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/utils/api';
import { useSocket } from '@/context/SocketContext';
import { FiArrowLeft, FiSend, FiClock, FiCheckCircle } from 'react-icons/fi';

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

export default function SupportDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { socket } = useSocket();
  
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState('');
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchTicketDetails();
  }, [id]);

  useEffect(() => {
    if (socket && ticket?.ticketId) {
      socket.emit('join_ticket', ticket.ticketId);

      const handleNewMessage = (message: any) => {
        setTicket((prev: any) => {
          if (!prev) return prev;
          if (prev.messages.some((m: any) => m._id === message._id)) return prev;
          return {
            ...prev,
            messages: [...prev.messages, message]
          };
        });
      };

      const handleStatusChanged = (status: any) => {
        setTicket((prev: any) => ({
          ...prev,
          status
        }));
      };

      const handleTicketDeleted = () => {
        toast.error('This ticket was deleted');
        router.push('/dashboard/support');
      };

      const handleTypingStart = (data: any) => {
        if (data.ticketId === ticket.ticketId) {
          setIsTyping(true);
          setTypingUser(data.senderName);
        }
      };

      const handleTypingEnd = (data: any) => {
        if (data.ticketId === ticket.ticketId) {
          setIsTyping(false);
          setTypingUser('');
        }
      };

      socket.on('new_message', handleNewMessage);
      socket.on('status_changed', handleStatusChanged);
      socket.on('ticket_deleted', handleTicketDeleted);
      socket.on('typing_start', handleTypingStart);
      socket.on('typing_end', handleTypingEnd);

      return () => {
        socket.emit('leave_ticket', ticket.ticketId);
        socket.off('new_message', handleNewMessage);
        socket.off('status_changed', handleStatusChanged);
        socket.off('ticket_deleted', handleTicketDeleted);
        socket.off('typing_start', handleTypingStart);
        socket.off('typing_end', handleTypingEnd);
      };
    }
  }, [socket, ticket?.ticketId]);

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchTicketDetails = async () => {
    try {
      const res = await api.get(`/support/ticket/${id}`);
      setTicket(res.data.data);
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to load ticket details'));
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setSending(true);
    try {
      const res = await api.post(`/support/ticket/${id}/reply`, {
        message: replyMessage
      });
      setTicket(res.data.data);
      setReplyMessage('');
      toast.success('Reply sent');
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to send reply'));
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (status: string) => {
    try {
      await api.patch(`/support/ticket/${id}/status`, { status });
      // The socket will receive the update and change the UI automatically
      toast.success(`Ticket marked as ${status}`);
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to update status'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    try {
      const response = await api.delete(`/support/ticket/${id}`);
      toast.success(response.data?.message || 'Ticket deleted');
      router.push('/dashboard/support');
    } catch (error: any) {
      toast.error(extractBackendErrorMessage(error, 'Failed to delete ticket'));
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'OPEN': return 'text-red-600 bg-red-50 border-red-200';
      case 'IN_PROGRESS': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'RESOLVED': return 'text-green-600 bg-green-50 border-green-200';
      case 'CLOSED': return 'text-slate-600 bg-slate-50 border-slate-200';
      default: return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading ticket details...</div>;
  }

  if (!ticket) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Ticket Not Found</h2>
        <button onClick={() => router.push('/dashboard/support')} className="text-blue-600 hover:underline">
          Return to Support
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100vh-64px)] font-sans flex flex-col bg-white border-t border-gray-200">
      {/* Sticky Header */}
      <div className="px-3 sm:px-6 py-3 sm:py-3.5 border-b border-gray-200 bg-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0">
          <button
            onClick={() => router.push('/dashboard/support')}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600 shrink-0 cursor-pointer"
            title="Back to Support"
          >
            <FiArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-base font-semibold text-gray-900 truncate">{ticket.subject}</h1>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold border shrink-0 ${getStatusColor(ticket.status)}`}>
                {ticket.status.replace('_', ' ')}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs text-gray-500 flex items-center gap-1.5 mt-0.5 truncate">
              <span className="font-mono">#{ticket.ticketId}</span>
              <span>•</span>
              <span className="truncate">{new Date(ticket.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 bg-slate-50/70 space-y-3 sm:space-y-4">
        {ticket.messages.map((msg: any, idx: number) => {
          const isMerchant = msg.senderType === 'MERCHANT';
          return (
            <div key={idx} className={`flex ${isMerchant ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[88%] sm:max-w-[72%] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 ${
                isMerchant
                  ? 'bg-blue-600 text-white rounded-bl-xs'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-br-xs'
              }`}>
                <div className={`text-[10px] sm:text-[11px] font-medium mb-1 flex items-center gap-1.5 ${isMerchant ? 'text-blue-100' : 'text-slate-400'}`}>
                  <span className={`font-semibold ${isMerchant ? 'text-white' : 'text-slate-700'}`}>
                    {isMerchant ? (msg.senderId?.name || 'You') : 'Support Team'}
                  </span>
                  <span>•</span>
                  <FiClock className="w-3 h-3 shrink-0" />
                  <span>{new Date(msg.createdAt || msg._id.getTimestamp?.() || Date.now()).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">{msg.message}</p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {isTyping && (
        <div className="px-4 sm:px-6 py-2 bg-slate-50 text-xs text-slate-500 italic border-t border-gray-200 flex items-center gap-2 shrink-0">
          <span className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
          </span>
          Support Team is typing...
        </div>
      )}

      {ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? (
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-gray-200 text-center text-slate-500 text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0">
          <FiCheckCircle className="w-4 h-4 text-slate-400 shrink-0" />
          <span>This ticket is {ticket.status.toLowerCase()}. You cannot reply to this conversation.</span>
        </div>
      ) : (
        <div className="p-2.5 sm:p-4 bg-white border-t border-gray-200 shrink-0">
          <form onSubmit={handleReply} className="flex items-end gap-2 sm:gap-3">
            <div className="flex-1 relative">
              <textarea
                value={replyMessage}
                onChange={(e) => {
                  setReplyMessage(e.target.value);
                  if (socket) {
                    const userStr = localStorage.getItem('merchantUser') || sessionStorage.getItem('merchantUser') || localStorage.getItem('user') || sessionStorage.getItem('user');
                    let name = 'Merchant';
                    if (userStr) {
                      try {
                        const user = JSON.parse(userStr);
                        if (user.name) name = user.name;
                      } catch(err) {}
                    }
                    socket.emit('typing_start', { ticketId: ticket.ticketId, senderName: name });
                    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                    typingTimeoutRef.current = setTimeout(() => {
                      socket.emit('typing_end', { ticketId: ticket.ticketId });
                    }, 2000);
                  }
                }}
                maxLength={1000}
                placeholder="Type your message here (max 1000 characters)..."
                className="w-full bg-white border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 resize-none max-h-32 min-h-[44px] sm:min-h-[52px]"
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (socket) socket.emit('typing_end', { ticketId: ticket.ticketId });
                    handleReply(e);
                  }
                }}
              />
            </div>
            <button
              type="submit"
              disabled={sending || !replyMessage.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center shrink-0 h-[44px] w-[44px] sm:h-[52px] sm:w-[52px] cursor-pointer"
              title="Send reply"
            >
              <FiSend className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
