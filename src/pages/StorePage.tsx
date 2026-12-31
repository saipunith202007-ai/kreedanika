import { useState, useEffect } from 'react';
import { MapPin, ExternalLink, Star, Navigation } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/supabase';

interface ContentRow {
  id: string;
  section: string;
  key: string;
  value: string;
}

interface StoreLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  map_url: string;
  badge: string;
  is_active: boolean;
  order_position: number;
}

export default function StorePage() {
  const [content, setContent] = useState<ContentRow[]>([]);
  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    try {
      const [contentRes, storesRes] = await Promise.all([
        supabase.from('site_content').select('id, section, key, value').eq('section', 'store'),
        supabase.from('store_locations').select('*').eq('is_active', true).order('order_position')
      ]);

      if (contentRes.data) setContent(contentRes.data);
      if (storesRes.data) setStores(storesRes.data);
    } catch {
      // fall back to hardcoded content
    } finally {
      setLoading(false);
    }
  }

  function val(key: string, fallback: string): string {
    return content.find(c => c.key === key)?.value || fallback;
  }

  const title = val('title', 'Store Locator');
  const subtitle = val('subtitle', 'Visit any of our retail stores for the best toy experience in person.');
  const comingSoonTitle = val('coming_soon_title', 'Coming Soon to More Cities!');
  const comingSoonText = val('coming_soon_text', "We're expanding — stay tuned for new store openings near you.");

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
          <div className="text-center text-gray-400">Loading...</div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Hero Banner */}
      <div className="bg-[#001F3F] text-white py-14 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #FFD700 0%, transparent 50%), radial-gradient(circle at 80% 50%, #FF6B35 0%, transparent 50%)' }}
        />
        <div className="relative max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-[#FFD700]/20 border border-[#FFD700]/40 text-[#FFD700] text-xs font-bold px-4 py-1.5 rounded-full mb-4 tracking-widest uppercase">
            <MapPin className="w-3.5 h-3.5" /> Find Us Near You
          </div>
          <h1 className="font-display font-black text-4xl sm:text-5xl mb-3 tracking-tight">
            {title}
          </h1>
          <p className="text-gray-300 text-base font-semibold">
            {subtitle}
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-14">

        <p className="text-gray-500 font-semibold text-sm mb-8 tracking-wide uppercase">
          Our Retail Stores
        </p>

        <div className="space-y-6">
          {stores.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-semibold">No store locations available yet.</p>
            </div>
          ) : (
            stores.map((store, idx) => (
              <div
                key={store.id}
                className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 overflow-hidden"
              >
                {/* Top accent bar */}
                <div className="h-1 w-full bg-[#FF6B35]" />

                <div className="p-6 sm:p-8">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span className="text-[#001F3F] font-black text-lg font-display">
                          {idx + 1}. {store.name} — {store.city}
                        </span>
                        {store.badge && (
                          <span className="bg-[#FF6B35] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full tracking-wide uppercase">
                            {store.badge}
                          </span>
                        )}
                      </div>

                      <div className="flex items-start gap-2 mt-3">
                        <MapPin className="w-4 h-4 text-[#FF6B35] flex-shrink-0 mt-0.5" />
                        <p className="text-gray-600 text-sm font-semibold leading-relaxed">
                          {store.address}
                        </p>
                      </div>
                    </div>

                    {store.map_url && (
                      <a
                        href={store.map_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-shrink-0 flex items-center gap-2 bg-[#001F3F] hover:bg-[#FF6B35] text-white text-sm font-bold px-5 py-3 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg group-hover:scale-105"
                      >
                        <Navigation className="w-4 h-4" />
                        Get Directions
                        <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Coming Soon */}
        <div className="mt-10 bg-[#FFD700]/10 border-2 border-dashed border-[#FFD700] rounded-2xl p-8 text-center">
          <Star className="w-8 h-8 text-[#FFD700] mx-auto mb-3" />
          <p className="text-[#001F3F] font-black text-lg font-display tracking-wide">
            {comingSoonTitle}
          </p>
          <p className="text-gray-500 text-sm font-semibold mt-1">
            {comingSoonText}
          </p>
        </div>

      </main>

      <Footer />
    </div>
  );
}
