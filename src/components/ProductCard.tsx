import { useState, useEffect } from 'react';
import { Images, Star, Bolt, ShoppingCart, Check, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Toy } from '../types/toy';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import ProductModal from './ProductModal';

interface ProductCardProps {
  toy: Toy;
}

export default function ProductCard({ toy }: ProductCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { buyNow, addToCart, getQuantity } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const navigate = useNavigate();
  const inWishlist = isInWishlist(toy.id);
  const hasMultipleImages = toy.images && toy.images.length > 0;
  const cartQty = getQuantity(toy.id);
  const inCart = cartQty > 0;

  useEffect(() => {
    if (!justAdded) return;
    const t = setTimeout(() => setJustAdded(false), 400);
    return () => clearTimeout(t);
  }, [justAdded]);

  const formatPrice = (price: number) => {
    return Math.round(price).toString();
  };

  const isOutOfStock = toy.stock_status === 'Out of Stock' || (typeof toy.stock_quantity === 'number' && toy.stock_quantity <= 0);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inCart || isOutOfStock) return;
    await addToCart(toy, 1, false);
    setJustAdded(true);
  };

  return (
    <>
      <div className="bg-white p-2 sm:p-6 rounded-xl sm:rounded-2xl hover:shadow-2xl transition-all hover:scale-105 animate-fade-in cursor-pointer shadow-lg flex flex-col h-full" onClick={() => setIsModalOpen(true)}>
        <div className="relative mb-2 sm:mb-4">
          <img
            src={toy.image_url}
            alt={toy.name}
            className="w-full h-36 sm:h-64 object-contain rounded-lg sm:rounded-xl"
            loading="lazy"
          />
          <div className="absolute top-1.5 sm:top-3 left-1.5 sm:left-3 bg-gradient-to-r from-kreedanika-darkred to-kreedanika-red text-white px-1.5 sm:px-3 py-0.5 sm:py-2 text-[10px] sm:text-sm font-display font-bold rounded-lg sm:rounded-xl shadow-lg">
            {toy.age_range}
          </div>
          {toy.discount_price && toy.discount_price < toy.price && (
            <div className="absolute top-1.5 sm:top-3 right-1.5 sm:right-3 bg-green-500 text-white px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold rounded-lg sm:rounded-xl shadow-lg">
              {Math.round((1 - toy.discount_price / toy.price) * 100)}% OFF
            </div>
          )}
          {hasMultipleImages && (
            <div className="absolute top-1.5 sm:top-3 right-1.5 sm:right-3 bg-black bg-opacity-60 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg flex items-center gap-1 text-[10px] sm:text-xs">
              <Images className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              <span>{(toy.images?.length || 0) + 1}</span>
            </div>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(toy);
            }}
            aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute bottom-1.5 left-1.5 sm:bottom-3 sm:left-3 p-1 sm:p-2 rounded-full shadow-lg transition-all hover:scale-110 active:scale-95 ${
              inWishlist
                ? 'bg-white text-kreedanika-red'
                : 'bg-white/90 text-gray-500 hover:text-kreedanika-red'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 sm:w-5 sm:h-5 ${inWishlist ? 'fill-kreedanika-red' : ''}`}
            />
          </button>
          {inCart && (
            <div className="absolute bottom-1.5 right-1.5 sm:bottom-3 sm:right-3 bg-green-500 text-white px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg flex items-center gap-1 text-[10px] sm:text-xs font-bold shadow-lg">
              <Check className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
              <span>In Cart{cartQty > 1 ? ` (${cartQty})` : ''}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1 sm:gap-2 flex-1">
          <h3 className="text-xs sm:text-lg font-display font-semibold text-kreedanika-navy hover:text-kreedanika-blue line-clamp-2 transition-colors leading-snug">
            {toy.name}
          </h3>

          <div className="min-h-[1.5rem] sm:min-h-[2rem]">
            {toy.discount_price ? (
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline gap-0.5 sm:gap-2">
                <span className="text-sm sm:text-2xl font-sans font-bold tnum text-kreedanika-darkred leading-none">
                  ₹{formatPrice(toy.discount_price)}
                </span>
                <span className="text-[10px] sm:text-sm text-gray-500 line-through font-semibold tnum leading-none">
                  ₹{formatPrice(toy.price)}
                </span>
              </div>
            ) : (
              <span className="text-sm sm:text-2xl font-sans font-bold tnum text-kreedanika-darkred leading-none block">
                ₹{formatPrice(toy.price)}
              </span>
            )}
          </div>

          <p className="text-[10px] sm:text-sm text-gray-600 font-semibold truncate">{toy.brand}</p>

          {typeof toy.rating === 'number' && toy.rating > 0 && (
            <div className="flex items-center gap-1">
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3 h-3 sm:w-4 sm:h-4 ${
                      star <= Math.round(toy.rating!)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[10px] sm:text-sm font-semibold text-gray-700">
                {toy.rating!.toFixed(1)}
              </span>
              {toy.review_count > 0 && (
                <span className="text-[10px] sm:text-xs text-gray-500">
                  ({toy.review_count})
                </span>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5 sm:gap-2 mt-auto">
            {isOutOfStock ? (
              <div className="w-full flex items-center justify-center gap-2 bg-gray-200 text-gray-500 font-display font-bold py-2 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-base cursor-not-allowed">
                <span>Out of Stock</span>
              </div>
            ) : (
              <>
                <button
                  onClick={handleAddToCart}
                  className={`w-full flex items-center justify-center gap-1 sm:gap-2 font-display font-bold py-2 sm:py-3 rounded-xl sm:rounded-2xl transition-all shadow-md text-xs sm:text-base ${
                    justAdded
                      ? 'bg-green-500 hover:bg-green-600 text-white'
                      : inCart
                        ? 'bg-green-50 border-2 border-green-500 text-green-700 hover:bg-green-100'
                        : 'bg-gradient-to-r from-[#001F3F] to-[#004E89] hover:scale-105 text-white'
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span>Added!</span>
                    </>
                  ) : inCart ? (
                    <>
                      <Check className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span>In Cart{cartQty > 1 ? ` (${cartQty})` : ''}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span className="hidden sm:inline">Add to Cart</span>
                      <span className="sm:hidden">Cart</span>
                    </>
                  )}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    buyNow(toy, 1).then(() => navigate('/checkout'));
                  }}
                  className="w-full flex items-center justify-center gap-1 sm:gap-2 bg-gradient-to-r from-kreedanika-orange to-kreedanika-yellow hover:scale-105 text-white font-display font-bold py-2 sm:py-3 rounded-xl sm:rounded-2xl transition-all shadow-md text-xs sm:text-base"
                >
                  <Bolt className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>Buy Now</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <ProductModal toy={toy} onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
}
