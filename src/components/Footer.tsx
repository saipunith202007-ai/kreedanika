import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="bg-[#001F3F] border-t-4 border-[#FFD700] text-white mt-16">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-14">

        {/* Main grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">

          {/* Reach Us */}
          <div>
            <h3 className="font-display font-bold text-[#FFD700] mb-5 text-base tracking-wide">
              Reach Us
            </h3>
            <ul className="space-y-3">
              <li>
                <Link to="/about" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/store" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Store Locator
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/cancellation" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Cancellation Policy
                </Link>
              </li>
              <li>
                <Link to="/returns" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Store Policies */}
          <div>
            <h3 className="font-display font-bold text-[#FFD700] mb-5 text-base tracking-wide">
              Store Policies
            </h3>
            <ul className="space-y-3">
              <li>
                <Link to="/returns" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Refund &amp; Returns Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-300 text-sm font-semibold hover:text-[#FFD700] transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Subscribe */}
          <div>
            <h3 className="font-display font-bold text-[#FFD700] mb-5 text-base tracking-wide">
              Subscribe
            </h3>
            <p className="text-gray-300 text-sm font-semibold mb-4">
              Get Exclusive Deals &amp; More!
            </p>
            {subscribed ? (
              <p className="text-[#FFD700] text-sm font-bold">Thanks for subscribing!</p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 text-sm font-semibold focus:outline-none focus:border-[#FFD700] transition-colors"
                />
                <button
                  type="submit"
                  className="w-full bg-[#FFD700] hover:bg-[#FF6B35] text-[#001F3F] hover:text-white font-display font-bold py-2.5 rounded-lg transition-all text-sm shadow-md"
                >
                  Sign up
                </button>
              </form>
            )}
          </div>

          {/* Follow Us */}
          <div>
            <h3 className="font-display font-bold text-[#FFD700] mb-5 text-base tracking-wide">
              Follow Us
            </h3>
            <div className="flex items-center gap-3">
              <a
                href="https://www.facebook.com/profile.php?id=61587083206225"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FFD700] hover:text-[#001F3F] text-white flex items-center justify-center transition-all"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://www.instagram.com/kreedanika/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FFD700] hover:text-[#001F3F] text-white flex items-center justify-center transition-all"
              >
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 mt-12 pt-6 text-center">
          <p className="text-sm text-gray-400 font-semibold">
            &copy; {new Date().getFullYear()} Kreedanika. All rights reserved.
          </p>
        </div>

      </div>
    </footer>
  );
}
