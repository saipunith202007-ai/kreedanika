import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { Toy } from '../types/toy';

interface CartItem {
  id: string;
  toy_id: string;
  quantity: number;
  toy?: Toy;
}

interface BuyNowItem {
  toy: Toy;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  loading: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addToCart: (toy: Toy, quantity?: number, openDrawer?: boolean) => Promise<void>;
  removeFromCart: (toyId: string) => Promise<void>;
  updateQuantity: (toyId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  totalItems: number;
  subtotal: number;
  buyNowItem: BuyNowItem | null;
  buyNow: (toy: Toy, quantity?: number) => Promise<void>;
  clearBuyNow: () => void;
  getQuantity: (toyId: string) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const LOCAL_CART_KEY = 'kreedanika_cart';

function getLocalCart(): CartItem[] {
  try {
    const stored = localStorage.getItem(LOCAL_CART_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setLocalCart(items: CartItem[]) {
  localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<BuyNowItem | null>(null);

  const loadCart = useCallback(async () => {
    if (!user) {
      setItems(getLocalCart());
      return;
    }

    setLoading(true);
    const { data } = await supabase
      .from('cart_items')
      .select('id, toy_id, quantity')
      .eq('user_id', user.id);

    if (data && data.length > 0) {
      const toyIds = data.map((item) => item.toy_id);
      const { data: toys } = await supabase
        .from('toys')
        .select('*')
        .in('id', toyIds);

      const cartWithToys = data.map((item) => ({
        ...item,
        toy: toys?.find((t) => t.id === item.toy_id),
      }));
      setItems(cartWithToys);
    } else {
      setItems([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  useEffect(() => {
    if (user) {
      mergeLocalCartToDb();
    }
  }, [user]);

  async function mergeLocalCartToDb() {
    if (!user) return;
    const localItems = getLocalCart();
    if (localItems.length === 0) return;

    for (const item of localItems) {
      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', user.id)
        .eq('toy_id', item.toy_id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + item.quantity })
          .eq('id', existing.id);
      } else {
        await supabase.from('cart_items').insert({
          user_id: user.id,
          toy_id: item.toy_id,
          quantity: item.quantity,
        });
      }
    }

    localStorage.removeItem(LOCAL_CART_KEY);
    loadCart();
  }

  async function addToCart(toy: Toy, quantity = 1, openDrawer = true) {
    if (!user) {
      const local = getLocalCart();
      const existing = local.find((i) => i.toy_id === toy.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        local.push({ id: crypto.randomUUID(), toy_id: toy.id, quantity, toy });
      }
      setLocalCart(local);
      setItems([...local]);
      if (openDrawer) setIsOpen(true);
      return;
    }

    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', user.id)
      .eq('toy_id', toy.id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id);
    } else {
      await supabase.from('cart_items').insert({
        user_id: user.id,
        toy_id: toy.id,
        quantity,
      });
    }

    await loadCart();
    if (openDrawer) setIsOpen(true);
  }

  async function removeFromCart(toyId: string) {
    if (!user) {
      const local = getLocalCart().filter((i) => i.toy_id !== toyId);
      setLocalCart(local);
      setItems(local);
      return;
    }

    await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)
      .eq('toy_id', toyId);
    await loadCart();
  }

  async function updateQuantity(toyId: string, quantity: number) {
    if (quantity <= 0) {
      await removeFromCart(toyId);
      return;
    }

    if (!user) {
      const local = getLocalCart();
      const item = local.find((i) => i.toy_id === toyId);
      if (item) item.quantity = quantity;
      setLocalCart(local);
      setItems([...local]);
      return;
    }

    await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('user_id', user.id)
      .eq('toy_id', toyId);
    await loadCart();
  }

  async function clearCart() {
    if (!user) {
      localStorage.removeItem(LOCAL_CART_KEY);
      setItems([]);
      return;
    }

    await supabase.from('cart_items').delete().eq('user_id', user.id);
    setItems([]);
  }

  async function buyNow(toy: Toy, quantity = 1) {
    setBuyNowItem({ toy, quantity });
  }

  function clearBuyNow() {
    setBuyNowItem(null);
  }

  function getQuantity(toyId: string): number {
    return items.find((i) => i.toy_id === toyId)?.quantity ?? 0;
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const price = item.toy?.discount_price || item.toy?.price || 0;
    return sum + price * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        isOpen,
        setIsOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        buyNowItem,
        buyNow,
        clearBuyNow,
        getQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
