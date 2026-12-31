import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleUser as UserCircle, Save, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function AccountPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [profile, setProfile] = useState({
    full_name: '',
    phone: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    marketing_opt_in: true,
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, [user]);

  async function loadProfile() {
    if (!user) return;
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setProfile({
        full_name: data.full_name || '',
        phone: data.phone || '',
        email: data.email || user.email || '',
        address_line1: data.address_line1 || '',
        address_line2: data.address_line2 || '',
        city: data.city || '',
        state: data.state || '',
        pincode: data.pincode || '',
        marketing_opt_in: data.marketing_opt_in ?? true,
      });
    } else {
      setProfile((p) => ({ ...p, email: user.email || '' }));
    }
    setLoading(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    const { data: existing } = await supabase
      .from('customers')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    const payload = {
      full_name: profile.full_name,
      phone: profile.phone,
      email: profile.email || user.email || '',
      address_line1: profile.address_line1,
      address_line2: profile.address_line2,
      city: profile.city,
      state: profile.state,
      pincode: profile.pincode,
      marketing_opt_in: profile.marketing_opt_in,
    };

    if (existing) {
      await supabase.from('customers').update(payload).eq('id', user.id);
    } else {
      await supabase.from('customers').insert({ id: user.id, ...payload });
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-16 text-gray-500">Loading...</div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <h1 className="text-3xl font-bold text-[#001F3F] mb-8 flex items-center gap-3">
          <UserCircle className="w-8 h-8 text-[#FF6B35]" />
          My Account
        </h1>

        <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="10-digit phone"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">House/Flat No., Building</label>
              <input
                type="text"
                value={profile.address_line1}
                onChange={(e) => setProfile({ ...profile, address_line1: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="House/Flat No., Building name"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">Street, Locality</label>
              <input
                type="text"
                value={profile.address_line2}
                onChange={(e) => setProfile({ ...profile, address_line2: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="Street, Area"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">City</label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="City"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">State</label>
              <input
                type="text"
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="State"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Pincode</label>
              <input
                type="text"
                value={profile.pincode}
                onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="6-digit pincode"
              />
            </div>
            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.marketing_opt_in}
                  onChange={(e) => setProfile({ ...profile, marketing_opt_in: e.target.checked })}
                  className="w-4 h-4 text-[#FF6B35] rounded"
                />
                <span className="text-sm font-semibold text-gray-600">Receive promotional emails</span>
              </label>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-bold rounded-xl transition-colors disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-green-600 font-semibold text-sm">
                <CheckCircle className="w-4 h-4" /> Saved successfully
              </span>
            )}
          </div>
        </form>
      </div>
      <Footer />
    </div>
  );
}
