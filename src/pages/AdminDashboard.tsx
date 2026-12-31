import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLogin from '../components/admin/AdminLogin';
import AdminLayout from '../components/admin/AdminLayout';
import ProductManagement from '../components/admin/ProductManagement';
import CategoryManagement from '../components/admin/CategoryManagement';
import ContentManagement from '../components/admin/ContentManagement';
import PageManagement from '../components/admin/PageManagement';
import CarouselManagement from '../components/admin/CarouselManagement';
import VideoCarouselManagement from '../components/admin/VideoCarouselManagement';
import OrderManagement from '../components/admin/OrderManagement';
import CouponManagement from '../components/admin/CouponManagement';
import EmailCampaignManagement from '../components/admin/EmailCampaignManagement';
import ReviewManagement from '../components/admin/ReviewManagement';
import ReturnManagement from '../components/admin/ReturnManagement';
import ContactMessages from '../components/admin/ContactMessages';

export type AdminTab = 'products' | 'categories' | 'content' | 'pages' | 'carousel' | 'video-carousel' | 'orders' | 'coupons' | 'emails' | 'reviews' | 'returns' | 'messages';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  useEffect(() => {
    checkAuth();
  }, []);

  function checkAuth() {
    const isAuth = sessionStorage.getItem('isAdminAuthenticated') === 'true';
    setIsAuthenticated(isAuth);
    setLoading(false);
  }

  function handleLoginSuccess() {
    setIsAuthenticated(true);
  }

  function handleLogout() {
    sessionStorage.removeItem('isAdminAuthenticated');
    setIsAuthenticated(false);
  }

  function handleBackToHome() {
    navigate('/');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} onBackToHome={handleBackToHome} />;
  }

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout} onBackToHome={handleBackToHome}>
      {activeTab === 'orders' && <OrderManagement />}
      {activeTab === 'products' && <ProductManagement />}
      {activeTab === 'categories' && <CategoryManagement />}
      {activeTab === 'carousel' && <CarouselManagement />}
      {activeTab === 'video-carousel' && <VideoCarouselManagement />}
      {activeTab === 'coupons' && <CouponManagement />}
      {activeTab === 'emails' && <EmailCampaignManagement />}
      {activeTab === 'reviews' && <ReviewManagement />}
      {activeTab === 'returns' && <ReturnManagement />}
      {activeTab === 'messages' && <ContactMessages />}
      {activeTab === 'content' && <ContentManagement />}
      {activeTab === 'pages' && <PageManagement onNavigate={setActiveTab} />}
    </AdminLayout>
  );
}
