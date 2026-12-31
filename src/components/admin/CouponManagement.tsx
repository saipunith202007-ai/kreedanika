import { useState, useEffect } from 'react';
import { Plus, Trash2, ToggleLeft, ToggleRight, Wand2, Copy, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ToastContainer } from '../Toast';
import { useToast } from '../../hooks/useToast';

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  minimum_order_value: number;
  max_uses: number | null;
  current_uses: number;
  expires_at: string | null;
  is_active: boolean;
  description: string | null;
  created_at: string;
}

const CODE_PREFIXES = ['PLAY', 'KIDS', 'TOY', 'SAVE', 'KNK', 'FLAT', 'MEGA'];

function generateCode(type: 'random' | 'percentage' | 'flat' | 'seasonal', value?: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const randomSuffix = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  switch (type) {
    case 'percentage':
      return `SAVE${value || 10}PCT`;
    case 'flat':
      return `FLAT${value || 50}OFF`;
    case 'seasonal': {
      const prefix = CODE_PREFIXES[Math.floor(Math.random() * CODE_PREFIXES.length)];
      return `${prefix}-${randomSuffix}`;
    }
    default:
      return `KNK-${randomSuffix}`;
  }
}

const emptyForm = {
  code: '',
  discount_type: 'percentage' as 'percentage' | 'flat',
  discount_value: 10,
  minimum_order_value: 0,
  max_uses: '',
  expires_at: '',
  description: '',
};

export default function CouponManagement() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [copied, setCopied] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { toasts, showToast, closeToast } = useToast();

  const [form, setForm] = useState({ ...emptyForm });

  useEffect(() => {
    loadCoupons();
  }, []);

  async function loadCoupons() {
    const { data, error } = await supabase
      .from('coupon_codes')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      showToast('error', 'Failed to load coupons: ' + error.message);
    } else {
      setCoupons(data || []);
    }
    setLoading(false);
  }

  function handleGenerate(type: 'random' | 'percentage' | 'flat' | 'seasonal') {
    setForm({ ...form, code: generateCode(type, form.discount_value) });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.code.trim()) return;

    setSubmitting(true);
    const { error } = await supabase.from('coupon_codes').insert({
      code: form.code.trim().toUpperCase(),
      discount_type: form.discount_type,
      discount_value: form.discount_value,
      minimum_order_value: form.minimum_order_value || 0,
      max_uses: form.max_uses ? parseInt(form.max_uses) : null,
      expires_at: form.expires_at || null,
      description: form.description || null,
    });

    if (error) {
      if (error.code === '23505') {
        showToast('error', `Coupon code "${form.code.trim().toUpperCase()}" already exists. Use a different code.`);
      } else {
        showToast('error', 'Failed to create coupon: ' + error.message);
      }
      setSubmitting(false);
      return;
    }

    showToast('success', 'Coupon created successfully.');
    setForm({ ...emptyForm });
    setShowForm(false);
    setSubmitting(false);
    loadCoupons();
  }

  async function toggleActive(coupon: Coupon) {
    setTogglingId(coupon.id);
    const { error } = await supabase
      .from('coupon_codes')
      .update({ is_active: !coupon.is_active })
      .eq('id', coupon.id);

    if (error) {
      showToast('error', 'Failed to update coupon status: ' + error.message);
    } else {
      showToast('success', `Coupon ${coupon.code} is now ${!coupon.is_active ? 'active' : 'inactive'}.`);
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, is_active: !c.is_active } : c))
      );
    }
    setTogglingId(null);
  }

  async function deleteCoupon(id: string, code: string) {
    if (!confirm(`Delete coupon "${code}"? This cannot be undone.`)) return;

    setDeletingId(id);
    const { error } = await supabase.from('coupon_codes').delete().eq('id', id);

    if (error) {
      showToast('error', 'Failed to delete coupon: ' + error.message);
    } else {
      showToast('success', `Coupon "${code}" deleted.`);
      setCoupons((prev) => prev.filter((c) => c.id !== id));
    }
    setDeletingId(null);
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  }

  return (
    <div>
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#001F3F]">Coupon Codes</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-[#FF6B35] text-white rounded-lg font-bold hover:bg-[#E85A2A] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border-2 border-[#FFD700] rounded-xl p-6 mb-6">
          <h3 className="text-lg font-bold text-[#001F3F] mb-4">New Coupon</h3>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="flex-1 px-3 py-2 border-2 border-gray-200 rounded-lg font-mono font-bold uppercase focus:outline-none focus:border-[#FF6B35]"
                  placeholder="COUPON_CODE"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button type="button" onClick={() => handleGenerate('random')} className="px-2 py-1 bg-gray-100 text-xs font-bold rounded hover:bg-gray-200 flex items-center gap-1">
                  <Wand2 className="w-3 h-3" /> Random
                </button>
                <button type="button" onClick={() => handleGenerate('percentage')} className="px-2 py-1 bg-gray-100 text-xs font-bold rounded hover:bg-gray-200">% Code</button>
                <button type="button" onClick={() => handleGenerate('flat')} className="px-2 py-1 bg-gray-100 text-xs font-bold rounded hover:bg-gray-200">Flat Code</button>
                <button type="button" onClick={() => handleGenerate('seasonal')} className="px-2 py-1 bg-gray-100 text-xs font-bold rounded hover:bg-gray-200">Seasonal</button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
                placeholder="e.g., Summer Sale 2025"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Discount Type</label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as 'percentage' | 'flat' })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">
                Discount Value {form.discount_type === 'percentage' ? '(%)' : '(₹)'}
              </label>
              <input
                type="number"
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
                min={1}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Min Order Value (₹)</label>
              <input
                type="number"
                value={form.minimum_order_value}
                onChange={(e) => setForm({ ...form, minimum_order_value: Number(e.target.value) })}
                min={0}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Max Uses (leave blank for unlimited)</label>
              <input
                type="number"
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                min={1}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
                placeholder="Unlimited"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Expiry Date</label>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={submitting} className="px-6 py-2 bg-[#FF6B35] text-white rounded-lg font-bold hover:bg-[#E85A2A] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Coupon
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-6 py-2 bg-gray-200 rounded-lg font-bold hover:bg-gray-300">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-gray-500">Loading coupons...</p>
      ) : coupons.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-8 text-center">
          <p className="text-gray-500 font-semibold">No coupons created yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Discount</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Min Order</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Uses</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Expires</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map((coupon) => (
                  <tr key={coupon.id} className={!coupon.is_active ? 'opacity-50' : ''}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm">{coupon.code}</span>
                        <button onClick={() => copyCode(coupon.code)} className="text-gray-400 hover:text-gray-600" title="Copy">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {copied === coupon.code && <span className="text-xs text-green-600">Copied!</span>}
                      </div>
                      {coupon.description && <p className="text-xs text-gray-500 mt-0.5">{coupon.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold">
                      {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
                    </td>
                    <td className="px-4 py-3 text-sm">₹{coupon.minimum_order_value}</td>
                    <td className="px-4 py-3 text-sm">{coupon.current_uses}{coupon.max_uses ? `/${coupon.max_uses}` : '/∞'}</td>
                    <td className="px-4 py-3 text-sm">
                      {coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive(coupon)}
                        disabled={togglingId === coupon.id}
                        className="flex items-center gap-1.5 disabled:opacity-50"
                        title={coupon.is_active ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {togglingId === coupon.id ? (
                          <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                        ) : coupon.is_active ? (
                          <>
                            <ToggleRight className="w-6 h-6 text-green-600" />
                            <span className="text-xs font-bold text-green-600">Active</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-6 h-6 text-gray-400" />
                            <span className="text-xs font-bold text-gray-400">Inactive</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => deleteCoupon(coupon.id, coupon.code)}
                        disabled={deletingId === coupon.id}
                        className="text-red-500 hover:text-red-700 disabled:opacity-50"
                        title="Delete coupon"
                      >
                        {deletingId === coupon.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
