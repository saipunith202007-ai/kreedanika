import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { EditModeProvider } from './contexts/EditModeContext';
import { ConsentProvider } from './contexts/ConsentContext';
import { LocationProvider } from './contexts/LocationContext';
import CookieBanner from './components/CookieBanner';
import AuthRedirectHandler from './components/AuthRedirectHandler';
import ScrollToTop from './components/ScrollToTop';
import TrackOrderPage from './pages/TrackOrderPage';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import CategoriesPage from './pages/CategoriesPage';
import AboutPage from './pages/AboutPage';
import CustomPageRoute from './pages/CustomPageRoute';
import ProductPage from './pages/ProductPage';
import AdminDashboard from './pages/AdminDashboard';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import AccountPage from './pages/AccountPage';
import PrivacyPage from './pages/PrivacyPage';
import CancellationPage from './pages/CancellationPage';
import TermsPage from './pages/TermsPage';
import ReturnsPage from './pages/ReturnsPage';
import ContactPage from './pages/ContactPage';
import StorePage from './pages/StorePage';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
        <EditModeProvider>
          <ConsentProvider>
          <LocationProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AuthRedirectHandler>
            <CartDrawer />
            <WishlistDrawer />
            <CookieBanner />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/shop/:category" element={<ShopPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/login" element={<LoginPageWrapper />} />
              <Route path="/signup" element={<SignupPageWrapper />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/cancellation" element={<CancellationPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/returns" element={<ReturnsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/store" element={<StorePage />} />
              <Route path="/page/:slug" element={<CustomPageRoute />} />
              <Route path="/product/:id" element={<ProductPage />} />
            </Routes>
            </AuthRedirectHandler>
          </BrowserRouter>
          </LocationProvider>
          </ConsentProvider>
        </EditModeProvider>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}

function LoginPageWrapper() {
  const navigate = useNavigate();
  return <LoginPage onSwitchToSignup={() => navigate('/signup')} onBackToHome={() => navigate('/')} />;
}

function SignupPageWrapper() {
  const navigate = useNavigate();
  return <SignupPage onSwitchToLogin={() => navigate('/login')} onBackToHome={() => navigate('/')} />;
}

export default App;
