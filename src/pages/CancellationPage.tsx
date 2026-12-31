import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function CancellationPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <div className="bg-white rounded-2xl shadow-lg p-8 sm:p-12">
          <h1 className="text-3xl font-bold text-[#001F3F] mb-8">Cancellation Policy</h1>
          <div className="prose max-w-none text-gray-700 space-y-6">
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">1. Order Cancellation</h2>
              <p className="leading-relaxed">You may cancel your order at any time before it has been shipped. Once the order status changes to "Shipped," cancellations are no longer possible, but you may initiate a return after delivery.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">2. How to Cancel</h2>
              <p className="leading-relaxed">To cancel an order, go to "My Orders" in your account and locate the order you wish to cancel. If the order is still in "Pending" or "Confirmed" status, you may request cancellation. Alternatively, you can contact our support team at support@kreedanika.com.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">3. Refund on Cancellation</h2>
              <p className="leading-relaxed">Since all orders are Cash on Delivery, no payment is collected upfront. If your order is cancelled before shipment, no charges will apply. If a partial payment was made for any reason, a full refund will be processed within 5-7 business days.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">4. Seller-Initiated Cancellation</h2>
              <p className="leading-relaxed">In rare cases, we may cancel an order due to product unavailability, pricing errors, or suspected fraudulent activity. You will be notified via email immediately if this occurs.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">5. Coupon Codes</h2>
              <p className="leading-relaxed">If a coupon code was applied to a cancelled order, the coupon will be restored and can be used on a future purchase, provided it has not expired.</p>
            </section>
            <p className="text-sm text-gray-500 mt-8">Last updated: June 2025</p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
