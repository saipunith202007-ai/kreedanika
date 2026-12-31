import { useState, useEffect } from 'react';
import {
  Mail,
  MailOpen,
  Trash2,
  Loader2,
  MessageSquare,
  Phone,
  Clock,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function ContactMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

  useEffect(() => {
    fetchMessages();
  }, [filter]);

  async function fetchMessages() {
    setLoading(true);
    try {
      let query = supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (filter === 'unread') query = query.eq('is_read', false);
      if (filter === 'read') query = query.eq('is_read', true);

      const { data, error } = await query;
      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error fetching contact messages:', err);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }

  async function toggleRead(msg: ContactMessage) {
    setActioningId(msg.id);
    try {
      const { error } = await supabase
        .from('contact_messages')
        .update({ is_read: !msg.is_read })
        .eq('id', msg.id);

      if (error) throw error;

      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, is_read: !m.is_read } : m))
      );
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage({ ...selectedMessage, is_read: !selectedMessage.is_read });
      }
    } catch (err) {
      console.error('Error updating message:', err);
      alert('Failed to update message. Make sure you are signed in as admin.');
    } finally {
      setActioningId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this message? This cannot be undone.')) return;
    setActioningId(id);
    try {
      const { error } = await supabase.from('contact_messages').delete().eq('id', id);
      if (error) throw error;
      if (selectedMessage?.id === id) setSelectedMessage(null);
      await fetchMessages();
    } catch (err) {
      console.error('Error deleting message:', err);
      alert('Failed to delete message.');
    } finally {
      setActioningId(null);
    }
  }

  function openMessage(msg: ContactMessage) {
    setSelectedMessage(msg);
    if (!msg.is_read) {
      markRead(msg);
    }
  }

  async function markRead(msg: ContactMessage) {
    try {
      const { error } = await supabase
        .from('contact_messages')
        .update({ is_read: true })
        .eq('id', msg.id);
      if (error) throw error;
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, is_read: true } : m))
      );
    } catch (err) {
      console.error('Error marking message as read:', err);
    }
  }

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-3xl font-bold text-[#001F3F]">Contact Messages</h2>
          {filter === 'all' && unreadCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 bg-[#FF6B35] text-white text-xs font-bold rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'unread', 'read'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-colors ${
                filter === f
                  ? 'bg-[#007BFF] text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Loading messages...
        </div>
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">
            No {filter !== 'all' ? filter + ' ' : ''}messages found.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`bg-white rounded-lg shadow-md p-5 border-l-4 transition-all hover:shadow-lg ${
                msg.is_read ? 'border-gray-300' : 'border-[#FF6B35]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  {!msg.is_read && (
                    <span className="inline-block w-2.5 h-2.5 bg-[#FF6B35] rounded-full flex-shrink-0" />
                  )}
                  <span className={`font-bold text-[#001F3F] ${!msg.is_read ? '' : 'text-gray-600'}`}>
                    {msg.name}
                  </span>
                  {!msg.is_read && (
                    <span className="text-xs font-semibold text-[#FF6B35] bg-orange-50 px-2 py-0.5 rounded-full">
                      New
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(msg.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <p className={`text-sm text-gray-600 mb-3 line-clamp-2 ${!msg.is_read ? 'font-semibold' : ''}`}>
                {msg.message}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-3">
                <a href={`mailto:${msg.email}`} className="flex items-center gap-1 hover:text-[#FF6B35] transition-colors">
                  <Mail className="w-3 h-3" />
                  {msg.email}
                </a>
                {msg.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {msg.phone}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => openMessage(msg)}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-[#007BFF] text-white rounded-lg text-sm font-semibold hover:bg-[#0069d9] transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  Read
                </button>
                <button
                  onClick={() => toggleRead(msg)}
                  disabled={actioningId === msg.id}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  {actioningId === msg.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : msg.is_read ? (
                    <Mail className="w-4 h-4" />
                  ) : (
                    <MailOpen className="w-4 h-4" />
                  )}
                  {msg.is_read ? 'Mark Unread' : 'Mark Read'}
                </button>
                <button
                  onClick={() => handleDelete(msg.id)}
                  disabled={actioningId === msg.id}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100 transition-colors disabled:opacity-50 ml-auto"
                >
                  {actioningId === msg.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Message detail modal */}
      {selectedMessage && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedMessage(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-200 sticky top-0 bg-white rounded-t-2xl">
              <h3 className="text-lg font-bold text-[#001F3F]">Message from {selectedMessage.name}</h3>
              <button
                onClick={() => setSelectedMessage(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap gap-3 text-sm">
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="flex items-center gap-1.5 text-gray-700 hover:text-[#FF6B35] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#FF6B35]" />
                  {selectedMessage.email}
                </a>
                {selectedMessage.phone && (
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <Phone className="w-4 h-4 text-[#FF6B35]" />
                    {selectedMessage.phone}
                  </span>
                )}
              </div>

              <div className="text-xs text-gray-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(selectedMessage.created_at).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{selectedMessage.message}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 p-5 border-t border-gray-200 sticky bottom-0 bg-white rounded-b-2xl">
              <a
                href={`mailto:${selectedMessage.email}?subject=Re: Your inquiry to Kreedanika&body=Hi ${selectedMessage.name},%0D%0A%0D%0AThank you for reaching out to us.%0D%0A%0D%0A`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#007BFF] text-white rounded-lg text-sm font-semibold hover:bg-[#0069d9] transition-colors"
              >
                <Mail className="w-4 h-4" />
                Reply by Email
              </a>
              <button
                onClick={() => toggleRead(selectedMessage)}
                disabled={actioningId === selectedMessage.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                {actioningId === selectedMessage.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : selectedMessage.is_read ? (
                  <Mail className="w-4 h-4" />
                ) : (
                  <MailOpen className="w-4 h-4" />
                )}
                {selectedMessage.is_read ? 'Mark Unread' : 'Mark Read'}
              </button>
              <button
                onClick={() => handleDelete(selectedMessage.id)}
                disabled={actioningId === selectedMessage.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100 transition-colors disabled:opacity-50 ml-auto"
              >
                {actioningId === selectedMessage.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
