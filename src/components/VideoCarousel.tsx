import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCached, setCached } from '../lib/cache';

interface VideoSlide {
  id: string;
  title: string;
  subtitle: string;
  video_url: string;
  poster_url: string | null;
  display_order: number;
}

export default function VideoCarousel() {
  const [slides, setSlides] = useState<VideoSlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    loadSlides();
  }, []);

  async function loadSlides() {
    const cacheKey = 'kreedanika_cache_video_carousel_slides';
    const cached = getCached<VideoSlide[]>(cacheKey);
    if (cached) {
      setSlides(cached);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('video_carousel_slides')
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
    }, 6000);

    return () => clearInterval(interval);
  }, [slides.length]);

  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (index === currentSlide) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [currentSlide, slides.length]);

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
        <div className="h-64 sm:h-80 lg:h-[28rem] flex items-center justify-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (slides.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Discover Amazing Toys</h2>
          <p className="text-gray-600 text-lg">Watch our toys in action</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl shadow-xl">
          <div className="relative h-64 sm:h-80 lg:h-[28rem] bg-black">
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  index === currentSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[index] = el;
                  }}
                  src={slide.video_url}
                  poster={slide.poster_url || undefined}
                  className="w-full h-full object-cover"
                  muted
                  loop
                  playsInline
                  preload="auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 lg:p-12">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 drop-shadow-lg">
                    {slide.title}
                  </h3>
                  {slide.subtitle && (
                    <p className="text-base sm:text-lg text-white/90 font-semibold drop-shadow-md">
                      {slide.subtitle}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={goToPrevious}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 hover:scale-110 p-2 sm:p-3 rounded-full transition-all z-10"
            aria-label="Previous video"
          >
            <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
          </button>

          <button
            onClick={goToNext}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 hover:scale-110 p-2 sm:p-3 rounded-full transition-all z-10"
            aria-label="Next video"
          >
            <ChevronRight className="w-6 h-7 sm:w-7 sm:h-7 text-white" />
          </button>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  index === currentSlide
                    ? 'bg-white w-6'
                    : 'bg-white/50 hover:bg-white/75 w-2'
                }`}
                aria-label={`Go to video ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
