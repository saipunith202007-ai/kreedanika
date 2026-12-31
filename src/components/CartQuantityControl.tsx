import { useState } from 'react';
import { Minus, Plus, ShoppingCart, Loader2 } from 'lucide-react';
import { Toy } from '../types/toy';
import { useCart } from '../contexts/CartContext';

interface CartQuantityControlProps {
  toy: Toy;
  variant?: 'card' | 'modal';
}

export default function CartQuantityControl({ toy, variant = 'card' }: CartQuantityControlProps) {
  const { addToCart, updateQuantity, getQuantity } = useCart();
  const quantity = getQuantity(toy.id);
  const [pending, setPending] = useState(false);

  const isInCart = quantity > 0;
  const isOutOfStock = toy.stock_status === 'Out of Stock' || (typeof toy.stock_quantity === 'number' && toy.stock_quantity <= 0);

  const handleAdd = async () => {
    if (pending) return;
    setPending(true);
    try {
      await addToCart(toy, 1, false);
    } finally {
      setPending(false);
    }
  };

  const handleDecrement = async () => {
    if (pending) return;
    setPending(true);
    try {
      await updateQuantity(toy.id, quantity - 1);
    } finally {
      setPending(false);
    }
  };

  const handleIncrement = async () => {
    if (pending) return;
    setPending(true);
    try {
      await updateQuantity(toy.id, quantity + 1);
    } finally {
      setPending(false);
    }
  };

  const sizing =
    variant === 'modal'
      ? 'py-3 text-sm sm:text-base'
      : 'py-2 sm:py-3 text-xs sm:text-base';

  if (isOutOfStock && !isInCart) {
    return (
      <div className={`w-full flex items-center justify-center gap-2 bg-gray-200 text-gray-500 font-display font-bold ${sizing} rounded-xl sm:rounded-2xl cursor-not-allowed`}>
        <span>Out of Stock</span>
      </div>
    );
  }

  if (!isInCart) {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); handleAdd(); }}
        disabled={pending}
        className={`w-full flex items-center justify-center gap-1 sm:gap-2 bg-gradient-to-r from-[#001F3F] to-[#004E89] hover:scale-105 text-white font-display font-bold ${sizing} rounded-xl sm:rounded-2xl transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed animate-fade-in-up`}
      >
        {pending ? (
          <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
        ) : (
          <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4" />
        )}
        <span className="hidden sm:inline">Add to Cart</span>
        <span className="sm:hidden">Cart</span>
      </button>
    );
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`w-full flex items-stretch justify-between bg-white border-2 border-[#001F3F] rounded-xl sm:rounded-2xl overflow-hidden shadow-md animate-fade-in-up ${sizing}`}
    >
      <button
        onClick={handleDecrement}
        disabled={pending}
        aria-label="Decrease quantity"
        className="flex items-center justify-center px-3 sm:px-4 text-[#001F3F] hover:bg-[#001F3F] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {pending ? <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> : <Minus className="w-3 h-3 sm:w-4 sm:h-4" />}
      </button>
      <span className="flex items-center justify-center font-display font-bold text-[#001F3F] min-w-[2rem] sm:min-w-[3rem] text-center select-none">
        {quantity}
      </span>
      <button
        onClick={handleIncrement}
        disabled={pending}
        aria-label="Increase quantity"
        className="flex items-center justify-center px-3 sm:px-4 text-[#001F3F] hover:bg-[#001F3F] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {pending ? <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> : <Plus className="w-3 h-3 sm:w-4 sm:h-4" />}
      </button>
    </div>
  );
}