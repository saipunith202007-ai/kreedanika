import { useState } from 'react';
import { X, Minus, Plus, ShoppingBag, Trash2, AlertTriangle } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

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

export default function CartDrawer() {
  const { items, isOpen, setIsOpen, removeFromCart, updateQuantity, totalItems, subtotal, clearBuyNow, clearCart } = useCart();
  const { user } = useAuth();
  const [showConfirm, setShowConfirm] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999]">
      {showConfirm && (
        <ConfirmDialog
          message="Remove all items from your cart?"
          onConfirm={() => { clearCart(); setShowConfirm(false); }}
          onCancel={() => setShowConfirm(false)}
        />
      )}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between p-5 border-b border-gray-200 bg-[#001F3F]">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-6 h-6 text-[#FFD700]" />
            <h2 className="text-xl font-bold text-white">Your Cart ({totalItems})</h2>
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
              <ShoppingBag className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 font-semibold text-lg">Your cart is empty</p>
              <p className="text-gray-400 text-sm mt-1">Browse our toys and add some!</p>
              <button
                onClick={() => setIsOpen(false)}
                className="mt-6 px-6 py-3 bg-[#FF6B35] text-white rounded-xl font-bold hover:bg-[#E85A2A] transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="flex justify-end mb-2">
                <button
                  onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-1.5 text-sm font-semibold text-red-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Cart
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
                        onClick={() => updateQuantity(item.toy_id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-sm w-6 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.toy_id, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.toy_id)}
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
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-600 font-semibold">Subtotal</span>
              <span className="text-2xl font-bold text-[#001F3F]">₹{Math.round(subtotal)}</span>
            </div>
            {user ? (
              <Link
                to="/checkout"
                onClick={() => {
                  clearBuyNow();
                  setIsOpen(false);
                }}
                className="block w-full bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-bold py-4 rounded-xl text-center transition-colors shadow-lg"
              >
                Proceed to Checkout
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="block w-full bg-[#001F3F] hover:bg-[#003366] text-white font-bold py-4 rounded-xl text-center transition-colors shadow-lg"
              >
                Login to Checkout
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
