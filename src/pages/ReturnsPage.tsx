import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function ReturnsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <div className="bg-white rounded-2xl shadow-lg p-8 sm:p-12">
          <h1 className="text-3xl font-bold text-[#001F3F] mb-8">Refund & Return Policy</h1>
          <div className="prose max-w-none text-gray-700 space-y-6">
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">1. Return Eligibility</h2>
              <p className="leading-relaxed">Products may be returned within 7 days of delivery. To be eligible for return, the item must be unused, in its original packaging, and in the same condition as when you received it.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">2. Non-Returnable Items</h2>
              <p className="leading-relaxed">The following items cannot be returned: items that have been opened and used, items with broken seals or damaged packaging caused by the customer, customized or personalized products, and items purchased during clearance sales (unless defective).</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">3. How to Initiate a Return</h2>
              <p className="leading-relaxed">Contact our support team at support@kreedanika.com with your order number and reason for return. We will provide you with return instructions and a return shipping address. Please package the item securely to prevent damage during transit.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">4. Refund Process</h2>
              <p className="leading-relaxed">Once we receive and inspect the returned item, we will notify you of the approval or rejection of your refund. If approved, a refund will be processed within 7-10 business days via bank transfer or the original payment method.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">5. Damaged or Defective Products</h2>
              <p className="leading-relaxed">If you receive a damaged or defective product, please contact us within 48 hours of delivery with photographs of the damage. We will arrange a free pickup and send a replacement or issue a full refund at your choice.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-[#001F3F] mb-3">6. Return Shipping Costs</h2>
              <p className="leading-relaxed">Return shipping costs are borne by the customer unless the return is due to a defective product or an error on our part. In such cases, we will cover the return shipping.</p>
            </section>
            <p className="text-sm text-gray-500 mt-8">Last updated: June 2025</p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
