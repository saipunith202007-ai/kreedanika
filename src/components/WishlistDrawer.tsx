import { useState } from 'react';
import { X, Heart, Trash2, ShoppingCart, AlertTriangle } from 'lucide-react';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { Toy } from '../types/toy';

function ConfirmDialog({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl p-6 w-full max-w-xs text-center">
        <div className="flex items-center justify-center w-12 h-12 bg-red-50 rounded-full mx-auto mb-4">
          <AlertTriangle className="w-6 h-6 text-red-500" />
        </div>
        <p className="text-[#001F3F] font-semibold text-base mb-5">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition-colors"
          >
            Remove All
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WishlistDrawer() {
  const { items, isOpen, setIsOpen, removeFromWishlist, totalItems, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [showConfirm, setShowConfirm] = useState(false);

  if (!isOpen) return null;

  const handleMoveToCart = async (toy: Toy) => {
    await addToCart(toy, 1, false);
    await removeFromWishlist(toy.id);
  };

  const handleMoveAllToCart = async () => {
    if (!user) return;
    for (const item of items) {
      if (item.toy) {
        await addToCart(item.toy, 1, false);
        await removeFromWishlist(item.toy_id);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[9999]">
      {showConfirm && (
        <ConfirmDialog
          message="Remove all items from your wishlist?"
          onConfirm={() => { clearWishlist(); setShowConfirm(false); }}
          onCancel={() => setShowConfirm(false)}
        />
      )}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between p-5 border-b border-gray-200 bg-[#001F3F]">
          <div className="flex items-center gap-3">
            <Heart className="w-6 h-6 text-kreedanika-red fill-kreedanika-red" />
            <h2 className="text-xl font-bold text-white">Wishlist ({totalItems})</h2>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Heart className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 font-semibold text-lg">Your wishlist is empty</p>
              <p className="text-gray-400 text-sm mt-1">Save toys you love for later!</p>
              <button
                onClick={() => setIsOpen(false)}
                className="mt-6 px-6 py-3 bg-kreedanika-red text-white rounded-xl font-bold hover:bg-kreedanika-darkred transition-colors"
              >
                Browse Toys
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 mb-3">
                <button
                  onClick={handleMoveAllToCart}
                  disabled={!user}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 bg-[#FF6B35] text-white rounded-lg hover:bg-[#E85A2A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={user ? 'Move all items to cart' : 'Login to move items to cart'}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Move All to Cart
                </button>
                <button
                  onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Wishlist
                </button>
              </div>
              <div className="space-y-4">
                {items.map((item) => (
                <div key={item.id} className="flex gap-3 bg-gray-50 p-3 rounded-xl">
                  <img
                    src={item.toy?.image_url || ''}
                    alt={item.toy?.name || ''}
                    className="w-20 h-20 object-contain rounded-lg bg-white"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-[#001F3F] line-clamp-2">{item.toy?.name}</h4>
                    <p className="text-[#FF6B35] font-bold mt-1">
                      ₹{Math.round(item.toy?.discount_price || item.toy?.price || 0)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => item.toy && handleMoveToCart(item.toy)}
                        disabled={!user}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-[#FF6B35] text-white text-xs font-bold rounded-md hover:bg-[#E85A2A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title={user ? 'Move to cart' : 'Login to move to cart'}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Move to Cart
                      </button>
                      <button
                        onClick={() => removeFromWishlist(item.toy_id)}
                        className="ml-auto p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-200 p-5 bg-gray-50">
            <Link
              to="/shop"
              onClick={() => setIsOpen(false)}
              className="block w-full bg-[#001F3F] hover:bg-[#003366] text-white font-bold py-4 rounded-xl text-center transition-colors shadow-lg"
            >
              Continue Shopping
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
