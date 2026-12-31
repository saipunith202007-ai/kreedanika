import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, LogOut, User, CreditCard as Edit3, ShoppingCart, Package, CircleUser as UserCircle, ChevronDown, Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { supabase } from '../lib/supabase';
import { getCached, setCached } from '../lib/cache';
import { useEditMode } from '../contexts/EditModeContext';

interface CustomPageLink {
  slug: string;
  nav_label: string;
  display_order: number;
}

interface NavbarProps {
  onSearch?: (searchTerm: string) => void;
  searchValue?: string;
}

export default function Navbar({ onSearch, searchValue = '' }: NavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut, isAdmin } = useAuth();
  const { totalItems, setIsOpen } = useCart();
  const { totalItems: wishlistCount, setIsOpen: setWishlistOpen } = useWishlist();
  const { isEditMode, setIsEditMode } = useEditMode();
  const [customPages, setCustomPages] = useState<CustomPageLink[]>([]);
  const [localSearchValue, setLocalSearchValue] = useState(searchValue);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadCustomPages();
  }, []);

  useEffect(() => {
    setLocalSearchValue(searchValue);
  }, [searchValue]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      const insideDesktop = menuRef.current && menuRef.current.contains(target);
      const insideMobile = mobileMenuRef.current && mobileMenuRef.current.contains(target);
      if (!insideDesktop && !insideMobile) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setLocalSearchValue(value);
    if (onSearch) {
      onSearch(value);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onSearch) {
      onSearch(localSearchValue);
    }
  }

  async function loadCustomPages() {
    const cacheKey = 'kreedanika_cache_custom_pages_nav';
    const cached = getCached<CustomPageLink[]>(cacheKey);
    if (cached) {
      setCustomPages(cached);
      return;
    }
    const { data } = await supabase
      .from('custom_pages')
      .select('slug, nav_label, display_order')
      .eq('is_visible', true)
      .eq('show_in_nav', true)
      .order('display_order');

    if (data) {
      setCached(cacheKey, data, 10 * 60 * 1000);
      setCustomPages(data);
    }
  }

  function isActive(path: string) {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  }

  return (
    <nav className="relative">
      <div className="bg-white border-b-2 border-[#FFD700]">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-8">
            <div className="flex items-center justify-between gap-2 sm:gap-0 sm:flex-shrink-0">
              <Link to="/" className="flex-shrink-0">
                <img
                  src="/images/da71d72ae8d8487c9158bb1b521a7aa5.jpg.jpeg"
                  alt="Kreedanika Logo"
                  className="h-16 sm:h-24 lg:h-32 w-auto cursor-pointer hover:opacity-90 transition-opacity"
                />
              </Link>

              <div ref={mobileMenuRef} className="relative flex items-center gap-2 sm:hidden">
                <button
                  onClick={() => setWishlistOpen(true)}
                  className="relative p-2 bg-[#FFD700] hover:bg-kreedanika-red hover:text-white rounded-lg transition-all shadow-md"
                  title="Wishlist"
                >
                  <Heart className="w-5 h-5" />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-kreedanika-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {wishlistCount > 9 ? '9+' : wishlistCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setIsOpen(true)}
                  className="relative p-2 bg-[#FFD700] hover:bg-[#FF6B35] hover:text-white rounded-lg transition-all shadow-md"
                  title="Cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {totalItems > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#FF6B35] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {totalItems > 9 ? '9+' : totalItems}
                    </span>
                  )}
                </button>
                {user ? (
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="p-2 bg-gray-100 rounded-lg"
                  >
                    <UserCircle className="w-5 h-5 text-[#001F3F]" />
                  </button>
                ) : (
                  <Link to="/login" className="p-2 bg-[#FF6B35] rounded-lg">
                    <User className="w-5 h-5 text-white" />
                  </Link>
                )}
                {userMenuOpen && user && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl py-2 z-[100]">
                    <Link to="/account" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-sm font-semibold text-gray-700">
                      <User className="w-4 h-4" /> My Account
                    </Link>
                    <Link to="/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-sm font-semibold text-gray-700">
                      <Package className="w-4 h-4" /> My Orders
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-sm font-semibold text-[#FF6B35]">
                        <Edit3 className="w-4 h-4" /> Admin Panel
                      </Link>
                    )}
                    <hr className="my-1 border-gray-100" />
                    <button onClick={() => { signOut(); setUserMenuOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 text-sm font-semibold text-red-600">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 max-w-2xl order-3 sm:order-2">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  placeholder="Search for products"
                  value={localSearchValue}
                  onChange={handleSearchChange}
                  className="w-full px-2.5 sm:px-5 py-1.5 sm:py-3 pr-9 sm:pr-14 rounded-lg sm:rounded-xl border-2 border-[#001F3F] text-xs sm:text-base text-gray-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-[#FF6B35] transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 bg-[#FFD700] p-1.5 sm:p-2.5 rounded-md sm:rounded-lg hover:bg-[#FF6B35] hover:text-white transition-all shadow-md"
                >
                  <Search className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                </button>
              </form>
            </div>

            <div className="hidden sm:flex items-center gap-2 sm:gap-3 order-2 sm:order-3">
              <button
                onClick={() => setWishlistOpen(true)}
                className="relative p-2 sm:p-2.5 bg-[#FFD700] hover:bg-kreedanika-red hover:text-white rounded-lg transition-all shadow-md"
                title="Wishlist"
              >
                <Heart className="w-5 h-5 sm:w-6 sm:h-6" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-kreedanika-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setIsOpen(true)}
                className="relative p-2 sm:p-2.5 bg-[#FFD700] hover:bg-[#FF6B35] hover:text-white rounded-lg transition-all shadow-md"
                title="Cart"
              >
                <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#FF6B35] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </button>

              <div className="hidden md:flex items-center gap-3">
                {user && isAdmin && (
                  <button
                    onClick={() => setIsEditMode(!isEditMode)}
                    className={`flex items-center gap-2 px-3 py-2 text-sm font-bold rounded-lg transition-all ${
                      isEditMode
                        ? 'bg-[#00A676] text-white hover:bg-[#008C63]'
                        : 'bg-gray-100 text-[#001F3F] hover:bg-gray-200'
                    }`}
                    title="Toggle Edit Mode"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}

                {user ? (
                  <div className="relative" ref={menuRef}>
                    <button
                      onClick={() => setUserMenuOpen(!userMenuOpen)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-bold text-sm text-[#001F3F]"
                    >
                      <UserCircle className="w-5 h-5" />
                      <ChevronDown className={`w-4 h-4 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {userMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl py-2 z-[100]">
                        <Link
                          to="/account"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-sm font-semibold text-gray-700"
                        >
                          <User className="w-4 h-4" />
                          My Account
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-sm font-semibold text-gray-700"
                        >
                          <Package className="w-4 h-4" />
                          My Orders
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-sm font-semibold text-[#FF6B35]"
                          >
                            <Edit3 className="w-4 h-4" />
                            Admin Panel
                          </Link>
                        )}
                        <hr className="my-1 border-gray-100" />
                        <button
                          onClick={() => { signOut(); setUserMenuOpen(false); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 transition-colors text-sm font-semibold text-red-600"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center gap-2 bg-[#FF6B35] text-white px-4 py-2 rounded-lg hover:bg-[#FF5722] transition-colors font-bold text-sm"
                  >
                    <User className="w-5 h-5" />
                    <span className="hidden lg:inline">Login</span>
                  </Link>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#001F3F] shadow-lg">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-start sm:justify-center gap-0 sm:gap-2 overflow-x-auto scrollbar-hide">
            <Link
              to="/"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              Home
            </Link>
            <Link
              to="/shop"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/shop') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              All Toys
            </Link>
            <Link
              to="/categories"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/categories') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              Categories
            </Link>
            <Link
              to="/about"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/about') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              About Us
            </Link>
            <Link
              to="/contact"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/contact') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              Contact Us
            </Link>
            <Link
              to="/store"
              className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                isActive('/store') ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
              }`}
            >
              Store
            </Link>
            {customPages.map((page) => (
              <Link
                key={page.slug}
                to={`/page/${page.slug}`}
                className={`px-3 sm:px-6 py-3 sm:py-4 font-display font-bold text-xs sm:text-base transition-all whitespace-nowrap ${
                  isActive(`/page/${page.slug}`) ? 'bg-[#FF6B35] text-white' : 'text-white hover:bg-white/10'
                }`}
              >
                {page.nav_label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
