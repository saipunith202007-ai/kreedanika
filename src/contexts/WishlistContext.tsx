import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { Toy } from '../types/toy';

interface WishlistItem {
  id: string;
  toy_id: string;
  toy?: Toy;
}

interface WishlistContextType {
  items: WishlistItem[];
  loading: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleWishlist: (toy: Toy) => Promise<void>;
  removeFromWishlist: (toyId: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  isInWishlist: (toyId: string) => boolean;
  totalItems: number;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const LOCAL_KEY = 'kreedanika_wishlist';

function getLocal(): WishlistItem[] {
  try {
    const stored = localStorage.getItem(LOCAL_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setLocal(items: WishlistItem[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (!user) {
      setItems(getLocal());
      return;
    }

    setLoading(true);
    const { data } = await supabase
      .from('wishlists')
      .select('id, toy_id')
      .eq('user_id', user.id);

    if (data && data.length > 0) {
      const toyIds = data.map((item) => item.toy_id);
      const { data: toys } = await supabase
        .from('toys')
        .select('*')
        .in('id', toyIds);

      setItems(
        data.map((item) => ({
          ...item,
          toy: toys?.find((t) => t.id === item.toy_id),
        }))
      );
    } else {
      setItems([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  useEffect(() => {
    if (user) mergeLocalToDb();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function mergeLocalToDb() {
    if (!user) return;
    const localItems = getLocal();
    if (localItems.length === 0) return;

    for (const item of localItems) {
      await supabase.from('wishlists').insert({
        user_id: user.id,
        toy_id: item.toy_id,
      });
    }

    localStorage.removeItem(LOCAL_KEY);
    loadWishlist();
  }

  async function toggleWishlist(toy: Toy) {
    if (!user) {
      const local = getLocal();
      const existing = local.find((i) => i.toy_id === toy.id);
      if (existing) {
        setLocal(local.filter((i) => i.toy_id !== toy.id));
        setItems(local.filter((i) => i.toy_id !== toy.id));
      } else {
        const updated = [...local, { id: crypto.randomUUID(), toy_id: toy.id, toy }];
        setLocal(updated);
        setItems(updated);
      }
      return;
    }

    const { data: existing } = await supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('toy_id', toy.id)
      .maybeSingle();

    if (existing) {
      await supabase.from('wishlists').delete().eq('id', existing.id);
    } else {
      await supabase.from('wishlists').insert({
        user_id: user.id,
        toy_id: toy.id,
      });
    }

    await loadWishlist();
  }

  async function removeFromWishlist(toyId: string) {
    if (!user) {
      const local = getLocal().filter((i) => i.toy_id !== toyId);
      setLocal(local);
      setItems(local);
      return;
    }

    await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', user.id)
      .eq('toy_id', toyId);
    await loadWishlist();
  }

  async function clearWishlist() {
    if (!user) {
      localStorage.removeItem(LOCAL_KEY);
      setItems([]);
      return;
    }

    await supabase.from('wishlists').delete().eq('user_id', user.id);
    setItems([]);
  }

  function isInWishlist(toyId: string): boolean {
    return items.some((i) => i.toy_id === toyId);
  }

  const totalItems = items.length;

  return (
    <WishlistContext.Provider
      value={{
        items,
        loading,
        isOpen,
        setIsOpen,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        isInWishlist,
        totalItems,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider');
  return context;
}
