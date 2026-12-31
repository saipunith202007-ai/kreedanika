import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function PrivacyPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <div className="bg-white rounded-2xl shadow-lg p-8 sm:p-12">
          <h1 className="text-3xl font-bold text-[#001F3F] mb-8">Privacy Policy</h1>
          <div className="prose max-w-none text-gray-700 space-y-6">
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">1. Information We Collect</h2>
              <p className="leading-relaxed">We collect information you provide directly to us, such as when you create an account, make a purchase, or contact us for support. This includes your name, email address, phone number, shipping address, and payment information.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">2. How We Use Your Information</h2>
              <p className="leading-relaxed">We use the information we collect to process orders, deliver products, send order confirmations, respond to your questions, and send promotional communications (with your consent). We may also use data to improve our services and personalize your shopping experience.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">3. Information Sharing</h2>
              <p className="leading-relaxed">We do not sell, trade, or rent your personal information to third parties. We may share your information with trusted service providers who help us operate our business (payment processors, shipping partners) who are bound by confidentiality agreements.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">4. Data Security</h2>
              <p className="leading-relaxed">We implement industry-standard security measures to protect your personal information from unauthorized access, disclosure, alteration, or destruction. All data is transmitted using SSL encryption.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">5. Cookies</h2>
              <p className="leading-relaxed">We use cookies and similar technologies to enhance your browsing experience, analyze site traffic, and personalize content. You can manage cookie preferences through your browser settings.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">6. Your Rights</h2>
              <p className="leading-relaxed">You may request access to, correction of, or deletion of your personal data at any time by contacting us. You can also opt out of marketing communications using the unsubscribe link in any promotional email or by updating your account preferences.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">7. Contact Us</h2>
              <p className="leading-relaxed">If you have any questions about this Privacy Policy, please contact us at support@kreedanika.com.</p>
            </section>
            <p className="text-sm text-gray-500 mt-8">Last updated: June 2025</p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
