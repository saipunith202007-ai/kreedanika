import { useState, useEffect } from 'react';
import {
  Check,
  X,
  Trash2,
  Loader2,
  RotateCcw,
  RefreshCw,
  Hourglass,
  CheckCircle,
  XCircle,
  Package,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ReturnRequest {
  id: string;
  order_id: string;
  order_item_id: string;
  toy_id: string;
  user_id: string;
  user_email: string | null;
  user_name: string | null;
  type: string;
  reason: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

const statusConfig: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; label: string }> = {
  pending: { color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-500', icon: <Hourglass className="w-4 h-4" />, label: 'Pending' },
  approved: { color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-500', icon: <CheckCircle className="w-4 h-4" />, label: 'Approved' },
  rejected: { color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-500', icon: <XCircle className="w-4 h-4" />, label: 'Rejected' },
};

export default function ReturnManagement() {
  const [requests, setRequests] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  async function fetchRequests() {
    setLoading(true);
    try {
      let query = supabase
        .from('return_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (filter !== 'all') query = query.eq('status', filter);

      const { data, error } = await query;
      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error('Error fetching return requests:', err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    setActioningId(id);
    try {
      const { error } = await supabase
        .from('return_requests')
        .update({
          status,
          admin_notes: notesMap[id] || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
      await fetchRequests();
    } catch (err) {
      console.error('Error updating request:', err);
      alert('Failed to update request. Make sure you are signed in as admin.');
    } finally {
      setActioningId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this return/exchange request?')) return;
    setActioningId(id);
    try {
      const { error } = await supabase.from('return_requests').delete().eq('id', id);
      if (error) throw error;
      await fetchRequests();
    } catch (err) {
      console.error('Error deleting request:', err);
      alert('Failed to delete request.');
    } finally {
      setActioningId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-3xl font-bold text-[#001F3F]">Return & Exchange Requests</h2>
        <div className="flex flex-wrap gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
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
          Loading requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">
            No {filter !== 'all' ? filter + ' ' : ''}return/exchange requests found.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const config = statusConfig[req.status] || statusConfig.pending;
            const TypeIcon = req.type === 'exchange' ? RefreshCw : RotateCcw;
            return (
              <div
                key={req.id}
                className={`bg-white rounded-lg shadow-md p-5 border-l-4 ${config.border}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <TypeIcon className="w-5 h-5 text-[#FF6B35]" />
                    <span className="font-bold text-[#001F3F] capitalize">{req.type}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${config.bg} ${config.color}`}
                    >
                      {config.icon}
                      {config.label}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(req.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div className="space-y-1 mb-3">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">Reason:</span> {req.reason}
                  </p>
                  <p className="text-xs text-gray-500">
                    <span className="font-medium">{req.user_name || 'Anonymous'}</span>
                    {' · '}
                    {req.user_email || 'No email'}
                    {' · '}
                    Order #{req.order_id.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                {req.status === 'pending' && (
                  <div className="mb-3">
                    <input
                      type="text"
                      value={notesMap[req.id] || ''}
                      onChange={(e) => setNotesMap({ ...notesMap, [req.id]: e.target.value })}
                      placeholder="Admin notes (optional)..."
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                    />
                  </div>
                )}

                {req.admin_notes && (
                  <div className="mb-3 p-2 bg-gray-50 rounded text-sm text-gray-600">
                    <span className="font-semibold">Admin notes:</span> {req.admin_notes}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {req.status === 'pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(req.id, 'approved')}
                        disabled={actioningId === req.id}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors disabled:opacity-50"
                      >
                        {actioningId === req.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => updateStatus(req.id, 'rejected')}
                        disabled={actioningId === req.id}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
                      >
                        {actioningId === req.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <X className="w-4 h-4" />
                        )}
                        Reject
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleDelete(req.id)}
                    disabled={actioningId === req.id}
                    className="inline-flex items-center px-3 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50 ml-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
