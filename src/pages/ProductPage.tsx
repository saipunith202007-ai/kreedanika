import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductModal from '../components/ProductModal';
import { supabase } from '../lib/supabase';
import { Toy } from '../types/toy';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [toy, setToy] = useState<Toy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchToy(id);
    }
  }, [id]);

  async function fetchToy(toyId: string) {
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('toys')
        .select(`
          *,
          images:toy_images(id, image_url, display_order)
        `)
        .eq('id', toyId)
        .single();

      if (error || !data) {
        setError('Product not found');
        return;
      }

      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('rating')
        .eq('toy_id', toyId)
        .eq('is_approved', true);

      let toyData = data as Toy;
      if (reviewsData && reviewsData.length > 0) {
        const sum = reviewsData.reduce((acc, r) => acc + r.rating, 0);
        toyData = {
          ...toyData,
          rating: Math.round((sum / reviewsData.length) * 10) / 10,
          review_count: reviewsData.length,
        };
      }

      setToy(toyData);
    } catch (err) {
      console.error('Error fetching product:', err);
      setError('Product not found');
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/shop');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      {loading ? (
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-gray-600 text-lg font-semibold">Loading product...</div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <p className="text-xl text-gray-600 font-semibold">{error}</p>
          <button
            onClick={() => navigate('/shop')}
            className="px-6 py-2.5 bg-[#001F3F] text-white rounded-lg hover:bg-[#004E89] transition-colors font-bold"
          >
            Browse Products
          </button>
        </div>
      ) : toy ? (
        <ProductModal toy={toy} onClose={handleClose} />
      ) : null}
      <Footer />
    </div>
  );
}
