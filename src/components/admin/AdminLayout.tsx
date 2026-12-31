import { useState } from 'react';
import { LayoutDashboard, Package, Tag, LogOut, FileText, FilePlus, Image as ImageIcon, Home, ShoppingBag, Ticket, Mail, Star, RotateCcw, MessageSquare, Menu, X, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { AdminTab } from '../../pages/AdminDashboard';

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onLogout: () => void;
  onBackToHome: () => void;
}

const navItems: { tab: AdminTab; label: string; icon: React.ReactNode }[] = [
  { tab: 'orders', label: 'Orders', icon: <ShoppingBag className="w-5 h-5" /> },
  { tab: 'products', label: 'Products', icon: <Package className="w-5 h-5" /> },
  { tab: 'categories', label: 'Categories', icon: <Tag className="w-5 h-5" /> },
  { tab: 'carousel', label: 'Carousel', icon: <ImageIcon className="w-5 h-5" /> },
  { tab: 'video-carousel', label: 'Video Carousel', icon: <Film className="w-5 h-5" /> },
  { tab: 'coupons', label: 'Coupons', icon: <Ticket className="w-5 h-5" /> },
  { tab: 'emails', label: 'Email Campaigns', icon: <Mail className="w-5 h-5" /> },
  { tab: 'reviews', label: 'Reviews', icon: <Star className="w-5 h-5" /> },
  { tab: 'returns', label: 'Returns', icon: <RotateCcw className="w-5 h-5" /> },
  { tab: 'messages', label: 'Messages', icon: <MessageSquare className="w-5 h-5" /> },
  { tab: 'content', label: 'Site Content', icon: <FileText className="w-5 h-5" /> },
  { tab: 'pages', label: 'Pages', icon: <FilePlus className="w-5 h-5" /> },
];

export default function AdminLayout({ children, activeTab, onTabChange, onLogout, onBackToHome }: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    onLogout();
  }

  function handleTabChange(tab: AdminTab) {
    onTabChange(tab);
    setMobileOpen(false);
  }

  const sidebarWidth = desktopCollapsed ? 'w-20' : 'w-56 lg:w-64';

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <nav className="bg-[#001F3F] text-white shadow-lg sticky top-0 z-30">
        <div className="px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" />
              </button>
              <LayoutDashboard className="w-6 h-6 sm:w-8 sm:h-8 text-[#FFD700] flex-shrink-0" />
              <h1 className="text-lg sm:text-2xl font-bold truncate">Kreedanika Admin</h1>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-3">
              <button
                onClick={onBackToHome}
                className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-[#28a745] hover:bg-[#218838] rounded-lg transition-colors"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Return to Home</span>
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-[#003366] hover:bg-[#004080] rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside
          className={`hidden lg:flex flex-col ${sidebarWidth} bg-white shadow-md min-h-[calc(100vh-3.5rem)] flex-shrink-0 transition-all duration-200 sticky top-14`}
        >
          <div className="flex justify-end p-2">
            <button
              onClick={() => setDesktopCollapsed((c) => !c)}
              className="p-1.5 rounded-md text-gray-500 hover:bg-gray-100 transition-colors"
              aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {desktopCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
          </div>
          <nav className="px-2 space-y-1 flex-1 overflow-y-auto">
            {navItems.map(({ tab, label, icon }) => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                title={desktopCollapsed ? label : undefined}
                className={`w-full flex items-center ${desktopCollapsed ? 'justify-center' : 'space-x-3'} px-3 py-3 rounded-lg transition-colors ${
                  activeTab === tab
                    ? 'bg-[#007BFF] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {icon}
                {!desktopCollapsed && <span className="font-semibold text-sm truncate">{label}</span>}
              </button>
            ))}
          </nav>
        </aside>

        {/* Mobile overlay */}
        {mobileOpen && (
          <div
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Mobile sidebar */}
        <aside
          className={`lg:hidden fixed top-0 left-0 bottom-0 w-64 bg-white shadow-xl z-50 transition-transform duration-300 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <LayoutDashboard className="w-6 h-6 text-[#001F3F]" />
              <span className="font-bold text-gray-800">Menu</span>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-4rem)]">
            {navItems.map(({ tab, label, icon }) => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === tab
                    ? 'bg-[#007BFF] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {icon}
                <span className="font-semibold text-sm">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 overflow-x-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
