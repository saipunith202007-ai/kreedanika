import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCached, setCached } from '../lib/cache';

interface CarouselSlide {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  bg_color_from: string;
  bg_color_to: string;
  button_text: string;
  button_link: string | null;
  display_order: number;
}

export default function Carousel() {
  const navigate = useNavigate();
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSlides();
  }, []);

  async function loadSlides() {
    const cacheKey = 'kreedanika_cache_carousel_slides';
    const cached = getCached<CarouselSlide[]>(cacheKey);
    if (cached) {
      setSlides(cached);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('carousel_slides')
      .select('*')
      .eq('is_active', true)
      .order('display_order');

    if (data && data.length > 0) {
      setCached(cacheKey, data, 10 * 60 * 1000);
      setSlides(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (slides.length === 0) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [slides.length]);

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  if (loading) {
    return (
      <div className="relative w-full bg-gray-50 py-4 px-4">
        <div className="h-64 sm:h-80 lg:h-96 flex items-center justify-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (slides.length === 0) {
    return null;
  }

  return (
    <div className="relative w-full bg-gray-50 py-4 px-4">
      <div className="relative max-w-7xl mx-auto overflow-hidden">
        <div className="relative h-64 sm:h-80 lg:h-96">
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-500 ${
                index === currentSlide ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div
                className="w-full h-full flex items-center justify-between px-8 rounded-2xl"
                style={{
                  background: `linear-gradient(to right, ${slide.bg_color_from}, ${slide.bg_color_to})`
                }}
              >
                <div className="max-w-2xl text-white">
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold mb-6">
                    {slide.title}
                  </h2>
                  <p className="text-lg sm:text-xl mb-8 font-semibold text-white/90">
                    {slide.subtitle}
                  </p>
                  <button
                    onClick={() => navigate('/shop')}
                    className="bg-white hover:scale-105 text-kreedanika-navy font-display font-bold px-8 py-3 rounded-2xl transition-all shadow-lg"
                  >
                    {slide.button_text}
                  </button>
                </div>
                <div className="hidden lg:block">
                  <img
                    src={slide.image_url}
                    alt={slide.title}
                    className="h-64 object-contain drop-shadow-2xl"
                    loading={index === currentSlide || index === currentSlide + 1 ? 'eager' : 'lazy'}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={goToPrevious}
          className="absolute -left-4 top-1/2 -translate-y-1/2 hover:bg-white/10 hover:scale-110 p-3 rounded-full transition-all z-10"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-7 h-7 text-white drop-shadow-lg" />
        </button>

        <button
          onClick={goToNext}
          className="absolute -right-4 top-1/2 -translate-y-1/2 hover:bg-white/10 hover:scale-110 p-3 rounded-full transition-all z-10"
          aria-label="Next slide"
        >
          <ChevronRight className="w-7 h-7 text-white drop-shadow-lg" />
        </button>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentSlide
                  ? 'bg-white w-6'
                  : 'bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
