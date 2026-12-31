import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Carousel from '../components/Carousel';
import VideoCarousel from '../components/VideoCarousel';
import AgeGuides from '../components/AgeGuides';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import { supabase } from '../lib/supabase';
import { Toy } from '../types/toy';
import { cachedFetch } from '../lib/cache';

const FEATURED_CACHE_KEY = 'kreedanika_cache_featured_products';
const FEATURED_TTL = 5 * 60 * 1000;

export default function HomePage() {
  const navigate = useNavigate();
  const [featuredProducts, setFeaturedProducts] = useState<Toy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  function handleSearch(searchTerm: string) {
    if (searchTerm.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchTerm)}`);
    }
  }

  async function fetchFeaturedProducts() {
    try {
      setLoading(true);
      const data = await cachedFetch<Toy[]>(FEATURED_CACHE_KEY, async () => {
        const { data, error } = await supabase
          .from('toys')
          .select(`
            id, name, brand, price, discount_price, image_url, category, age_group, age_range, description, features, dimensions, materials, amazon_link, flipkart_link, stock_status, stock_quantity, display_order,
            images:toy_images(id, image_url, display_order)
          `)
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: false })
          .limit(6);
        if (error) throw error;
        return data || [];
      }, FEATURED_TTL);
      setFeaturedProducts(data);
    } catch (error) {
      console.error('Error fetching featured products:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleAgeSelect(ageGroup: string) {
    navigate(`/shop/${ageGroup}`);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onSearch={handleSearch} />
      <Hero />
      <Carousel />
      <VideoCarousel />

      <AgeGuides onAgeSelect={handleAgeSelect} />

      {/* Featured Products Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Featured Products</h2>
          <p className="text-gray-600 text-lg">Discover our latest and most popular toys</p>
        </div>

        {loading ? (
          <div className="text-center text-gray-600 py-12">Loading products...</div>
        ) : featuredProducts.length === 0 ? (
          <div className="text-center text-gray-600 py-12">
            <p className="text-xl">No products available yet.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredProducts.map((toy) => (
                <ProductCard key={toy.id} toy={toy} />
              ))}
            </div>

            <div className="text-center mt-12">
              <button
                onClick={() => navigate('/shop')}
                className="inline-flex items-center px-8 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                View All Products
              </button>
            </div>
          </>
        )}
      </section>

      <Footer />
    </div>
  );
}
