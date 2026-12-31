import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Home, ArrowLeft, Loader2, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ToastContainer } from '../components/Toast';
import { useToast } from '../hooks/useToast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_SECONDS = 30;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { toasts, showToast, closeToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCooldown = () => {
    setCooldown(COOLDOWN_SECONDS);
    if (cooldownTimer.current) clearInterval(cooldownTimer.current);
    cooldownTimer.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownTimer.current) clearInterval(cooldownTimer.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const validateEmail = (value: string): string | null => {
    if (!value.trim()) return 'Please enter your email address.';
    if (!EMAIL_REGEX.test(value.trim())) return 'Please enter a valid email address.';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      showToast('error', validationError);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        showToast('error', error.message);
      } else {
        setSent(true);
        showToast('success', 'If an account exists with this email, a password reset link has been sent.');
        startCooldown();
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const buttonDisabled = loading || cooldown > 0;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <div className="max-w-md w-full animate-fade-in-up">
        <button
          onClick={() => navigate('/')}
          className="mb-6 flex items-center space-x-2 text-[#001F3F] hover:text-[#FF6B35] transition-colors font-display font-bold"
        >
          <Home className="w-5 h-5" />
          <span>Back to Home</span>
        </button>

        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-[#FF6B35] p-4 rounded-3xl shadow-xl">
              <Mail className="w-12 h-12 text-white" />
            </div>
          </div>
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-2">Forgot your password?</h2>
          <p className="text-gray-600 font-semibold">
            Enter your email address and we'll send you a password reset link.
          </p>
        </div>

        <div className="bg-white border-2 border-[#FFD700] rounded-3xl shadow-xl p-8">
          {sent && (
            <div className="mb-6 bg-green-50 border-2 border-green-400 text-green-700 px-4 py-3 rounded-xl text-sm font-semibold animate-fade-in-up">
              If an account exists with this email, a password reset link has been sent.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-display font-bold text-[#001F3F] mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            <button
              type="submit"
              disabled={buttonDisabled}
              className="w-full bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending Reset Link...
                </>
              ) : cooldown > 0 ? (
                `Resend in ${cooldown}s`
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Send Reset Link
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-[#004E89] hover:text-[#003D6B] font-display font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
