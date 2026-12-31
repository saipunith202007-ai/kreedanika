import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/supabase';

interface Category {
  id: string;
  name: string;
  description: string | null;
}

const categoryIcons: { [key: string]: string } = {
  'GAMING TOYS': '🎮',
  'INDOOR GAMES': '🎲',
  'MUSICAL TOYS': '🎵',
  'PLAYTIME TOYS': '🧸',
  'RC CARS': '🚗',
  'STEM TOYS': '🔬'
};

const categoryColors = ['#FF6B35', '#004E89', '#FFD700', '#00A676', '#FF6B35', '#9B59B6'];

export default function CategoriesPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <p className="text-gray-600 text-lg">Loading categories...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-4">Browse by Category</h2>
          <p className="text-gray-600 text-lg">Find the perfect toy for every interest</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {categories.map((cat, index) => {
            const icon = categoryIcons[cat.name] || '🎁';
            const color = categoryColors[index % categoryColors.length];

            return (
              <button
                key={cat.id}
                onClick={() => navigate(`/shop/${encodeURIComponent(cat.name)}`)}
                className="bg-white border-2 p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all hover:scale-105 text-left"
                style={{ borderColor: color }}
              >
                <div className="text-4xl mb-3">{icon}</div>
                <h3 className="text-2xl font-display font-bold text-[#001F3F] mb-2">{cat.name}</h3>
                <p className="text-gray-600 font-semibold">
                  {cat.description || `Explore our ${cat.name.toLowerCase()} collection`}
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <Footer />
    </div>
  );
}
