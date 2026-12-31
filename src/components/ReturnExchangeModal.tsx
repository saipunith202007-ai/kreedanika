import { useState } from 'react';
import { X, Loader2, RotateCcw, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ReturnExchangeModalProps {
  open: boolean;
  onClose: () => void;
  toyId: string;
  toyName: string;
  orderId: string;
  orderItemId: string;
  onSubmitted?: () => void;
}

const COMMON_REASONS = [
  'Product damaged or defective',
  'Wrong item received',
  'Item does not match description',
  'Quality not as expected',
  'Changed my mind',
  'Other',
];

export default function ReturnExchangeModal({
  open,
  onClose,
  toyId,
  toyName,
  orderId,
  orderItemId,
  onSubmitted,
}: ReturnExchangeModalProps) {
  const { user } = useAuth();
  const [type, setType] = useState<'return' | 'exchange'>('return');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setError('Please sign in to submit a request.');
      return;
    }

    if (!reason) {
      setError('Please select a reason.');
      return;
    }
    if (!details.trim()) {
      setError('Please describe what exactly was not good about the product.');
      return;
    }

    const finalReason = `${reason} — ${details.trim()}`;

    setSubmitting(true);
    setError(null);

    try {
      const { error } = await supabase.from('return_requests').insert({
        order_id: orderId,
        order_item_id: orderItemId,
        toy_id: toyId,
        user_id: user.id,
        user_email: user.email ?? null,
        user_name: (user.user_metadata?.full_name as string) || (user.email ?? 'Anonymous'),
        type,
        reason: finalReason,
        status: 'pending',
      });

      if (error) throw error;

      onSubmitted?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl">
          <h3 className="text-xl font-bold text-[#001F3F]">Return / Exchange</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-600">
              <span className="font-semibold">Product:</span> {toyName}
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Request Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('return')}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                  type === 'return'
                    ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35]'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                <RotateCcw className="w-5 h-5" />
                <span className="font-semibold text-sm">Return</span>
              </button>
              <button
                type="button"
                onClick={() => setType('exchange')}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                  type === 'exchange'
                    ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35]'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                <RefreshCw className="w-5 h-5" />
                <span className="font-semibold text-sm">Exchange</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Reason</label>
            <div className="space-y-2">
              {COMMON_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                    reason === r
                      ? 'border-[#007BFF] bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={(e) => setReason(e.target.value)}
                    className="accent-[#007BFF]"
                  />
                  <span className="text-sm text-gray-700">{r}</span>
                </label>
              ))}
            </div>
          </div>

          {reason && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Please describe what exactly was not good <span className="text-red-500">*</span>
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={4}
                placeholder="Tell us exactly what was wrong with the product..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#007BFF]"
                required
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting || !reason || !details.trim()}
              className="px-5 py-2.5 bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Request
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
          </div>
          <p className="text-xs text-gray-500">
            Your request will be reviewed by our team. You'll be notified once it's approved or rejected.
          </p>
        </form>
      </div>
    </div>
  );
}
