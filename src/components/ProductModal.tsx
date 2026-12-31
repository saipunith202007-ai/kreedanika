import { useState, useMemo, useEffect, useRef } from 'react';
import { X, Star, ChevronLeft, ChevronRight, Bolt, Heart, ArrowRight, Share2, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Toy } from '../types/toy';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { supabase } from '../lib/supabase';
import Reviews from './Reviews';
import CartQuantityControl from './CartQuantityControl';

interface ProductModalProps {
  toy: Toy;
  onClose: () => void;
}

export default function ProductModal({ toy, onClose }: ProductModalProps) {
  const [currentToy, setCurrentToy] = useState<Toy>(toy);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [relatedToys, setRelatedToys] = useState<Toy[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { buyNow, setIsOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const navigate = useNavigate();
  const inWishlist = isInWishlist(currentToy.id);
  const [copied, setCopied] = useState(false);
  const previousUrlRef = useRef(window.location.pathname + window.location.search);

  useEffect(() => {
    window.history.replaceState(null, '', `/product/${toy.id}`);
    return () => {
      window.history.replaceState(null, '', previousUrlRef.current);
    };
  }, [toy.id]);

  useEffect(() => {
    window.history.replaceState(null, '', `/product/${currentToy.id}`);
  }, [currentToy.id]);

  const isOutOfStock = currentToy.stock_status === 'Out of Stock' || (typeof currentToy.stock_quantity === 'number' && currentToy.stock_quantity <= 0);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/product/${currentToy.id}`;
    const shareData = {
      title: currentToy.name,
      text: `Check out ${currentToy.name} at Kreedanika!`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        window.prompt('Copy this link to share:', shareUrl);
      }
    }
  };

  const handleBuyNow = async () => {
    if (isOutOfStock) return;
    await buyNow(currentToy, 1);
    setIsOpen(false);
    navigate('/checkout');
  };

  const allImages = useMemo(() => {
    const images = [currentToy.image_url];
    if (currentToy.images && currentToy.images.length > 0) {
      const sortedImages = [...currentToy.images].sort((a, b) => a.display_order - b.display_order);
      images.push(...sortedImages.map(img => img.image_url));
    }
    return images;
  }, [currentToy.image_url, currentToy.images]);

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    let cancelled = false;
    async function fetchRelated() {
      if (!currentToy.category) return;
      const { data, error } = await supabase
        .from('toys')
        .select(`
          *,
          images:toy_images(id, image_url, display_order)
        `)
        .eq('category', currentToy.category)
        .neq('id', currentToy.id)
        .order('created_at', { ascending: false })
        .limit(4);
      if (!error && data && !cancelled) {
        setRelatedToys(data as Toy[]);
      }
    }
    fetchRelated();
    return () => { cancelled = true; };
  }, [currentToy.id, currentToy.category]);

  const handleSelectRelated = (related: Toy) => {
    setCurrentToy(related);
    setCurrentImageIndex(0);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewMore = () => {
    onClose();
    navigate(`/shop/${encodeURIComponent(currentToy.category)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div ref={scrollRef} className="bg-white max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-300 px-3 sm:px-6 py-3 flex justify-between items-center">
          <h2 className="text-base sm:text-xl font-normal text-[#0f1111] pr-2">{currentToy.name}</h2>
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <button
              onClick={handleShare}
              className="p-2 hover:bg-gray-100 transition-colors rounded-lg flex items-center gap-1.5"
              title="Share product"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                  <span className="text-xs font-semibold text-green-600 hidden sm:inline">Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                  <span className="text-xs font-semibold text-gray-600 hidden sm:inline">Share</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-6">
          <div className="grid md:grid-cols-2 gap-4 sm:gap-8">
            <div>
              <div className="relative group">
                <img
                  src={allImages[currentImageIndex]}
                  alt={`${currentToy.name} - Image ${currentImageIndex + 1}`}
                  className="w-full object-contain"
                />
                {allImages.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 bg-white bg-opacity-90 hover:bg-opacity-100 p-1.5 sm:p-2 rounded-full shadow-lg md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 bg-white bg-opacity-90 hover:bg-opacity-100 p-1.5 sm:p-2 rounded-full shadow-lg md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                  </>
                )}
                {allImages.length > 1 && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                    {currentImageIndex + 1} / {allImages.length}
                  </div>
                )}
              </div>

              {allImages.length > 1 && (
                <div className="flex gap-2 mt-3 sm:mt-4 overflow-x-auto pb-2">
                  {allImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 border-2 ${
                        currentImageIndex === index ? 'border-[#007BFF]' : 'border-gray-300'
                      } hover:border-[#007BFF] transition-colors`}
                    >
                      <img
                        src={image}
                        alt={`Thumbnail ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-3 sm:mt-4">
                <div className="mb-2">
                  {currentToy.discount_price ? (
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-normal text-[#b12704]">₹{currentToy.discount_price.toFixed(2)}</span>
                      <span className="text-xs sm:text-sm text-gray-600 line-through">₹{currentToy.price.toFixed(2)}</span>
                      <span className="text-xs font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-md">
                        {Math.round((1 - currentToy.discount_price / currentToy.price) * 100)}% off
                      </span>
                    </div>
                  ) : (
                    <span className="text-2xl sm:text-3xl font-normal text-[#b12704]">₹{currentToy.price.toFixed(2)}</span>
                  )}
                </div>

                {currentToy.rating && (
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center">
                      <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-[#ffa41c] text-[#ffa41c]" />
                      <span className="text-xs sm:text-sm font-normal text-[#0f1111] ml-1">{currentToy.rating}</span>
                    </div>
                    <span className="text-xs sm:text-sm text-[#007185]">({currentToy.review_count} ratings)</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="mb-4">
                <span className="inline-block bg-[#cc0c39] text-white px-2 py-1 text-xs font-bold mb-2">
                  {currentToy.age_range}
                </span>
                <p className="text-xs sm:text-sm text-gray-600 mb-1">Brand: {currentToy.brand}</p>
                <span className={`inline-block text-xs font-normal ${
                  currentToy.stock_status === 'In Stock' ? 'text-[#007600]' :
                  currentToy.stock_status === 'Low Stock' ? 'text-[#b12704]' :
                  'text-[#b12704]'
                }`}>
                  {currentToy.stock_status}
                </span>
              </div>

              <div className="mb-4 sm:mb-5">
                <h3 className="text-sm sm:text-base font-bold text-[#0f1111] mb-2">About this item</h3>
                <p className="text-xs sm:text-sm text-[#0f1111] leading-relaxed">{currentToy.description}</p>
              </div>

              {currentToy.features && currentToy.features.length > 0 && (
                <div className="mb-4 sm:mb-5">
                  <ul className="space-y-1.5 sm:space-y-2">
                    {currentToy.features.map((feature, index) => (
                      <li key={index} className="flex items-start text-xs sm:text-sm text-[#0f1111]">
                        <span className="mr-2">•</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(currentToy.dimensions || currentToy.materials) && (
                <div className="mb-4 sm:mb-5 p-3 sm:p-4 bg-[#f7f7f7]">
                  <h3 className="text-xs sm:text-sm font-bold text-[#0f1111] mb-2">Product Details</h3>
                  {currentToy.dimensions && (
                    <p className="text-xs sm:text-sm text-[#0f1111] mb-1">
                      <span className="font-bold">Dimensions:</span> {currentToy.dimensions}
                    </p>
                  )}
                  {currentToy.materials && (
                    <p className="text-xs sm:text-sm text-[#0f1111]">
                      <span className="font-bold">Materials:</span> {currentToy.materials}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <CartQuantityControl toy={currentToy} variant="modal" />
                <button
                  onClick={() => toggleWishlist(currentToy)}
                  className={`w-full font-bold py-3 text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2 border-2 ${
                    inWishlist
                      ? 'bg-kreedanika-red text-white border-kreedanika-red'
                      : 'bg-white text-kreedanika-red border-kreedanika-red hover:bg-kreedanika-red hover:text-white'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${inWishlist ? 'fill-white' : ''}`} />
                  {inWishlist ? 'Saved to Wishlist' : 'Add to Wishlist'}
                </button>
                <button
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className={`w-full ${isOutOfStock ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-gradient-to-r from-[#001F3F] to-[#004E89] hover:scale-105 text-white'} font-bold py-3 sm:py-3 text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2`}
                >
                  <Bolt className="w-5 h-5" />
                  {isOutOfStock ? 'Out of Stock' : 'Buy Now'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {relatedToys.length > 0 && (
          <div className="px-3 sm:px-6 pb-6 border-t border-gray-200 pt-6">
            <h3 className="text-lg sm:text-2xl font-bold text-[#0f1111] mb-4 sm:mb-6">Related Products</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {relatedToys.map((related) => (
                <div
                  key={related.id}
                  className="bg-white rounded-lg sm:rounded-xl shadow hover:shadow-lg transition-shadow cursor-pointer overflow-hidden border border-gray-100"
                  onClick={() => handleSelectRelated(related)}
                >
                  <div className="aspect-square bg-gray-50 p-2">
                    <img
                      src={related.image_url}
                      alt={related.name}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2 sm:p-3">
                    <h4 className="text-xs sm:text-sm font-semibold text-[#0f1111] line-clamp-2 mb-1">{related.name}</h4>
                    <p className="text-[10px] sm:text-xs text-gray-500 mb-1">{related.brand}</p>
                    <span className="text-xs sm:text-base font-bold text-[#b12704]">
                      ₹{Math.round(related.discount_price || related.price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-4 sm:mt-6">
              <button
                onClick={handleViewMore}
                className="inline-flex items-center gap-2 bg-[#0f1111] hover:bg-[#232f3e] text-white text-sm sm:text-base font-semibold px-6 py-2.5 sm:px-8 sm:py-3 rounded-lg transition-colors"
              >
                View More Products
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="px-3 sm:px-6 pb-6">
          <Reviews toyId={currentToy.id} />
        </div>
      </div>
    </div>
  );
}
