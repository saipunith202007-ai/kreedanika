import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Eye, EyeOff, Loader2, CheckCircle, AlertCircle, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ToastContainer } from '../components/Toast';
import { useToast } from '../hooks/useToast';

const REDIRECT_SECONDS = 3;

interface PasswordChecks {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  match: boolean;
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { toasts, showToast, closeToast } = useToast();
  const [verifying, setVerifying] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    let cancelled = false;
    let settled = false;

    const settle = (valid: boolean) => {
      if (settled || cancelled) return;
      settled = true;
      setValidSession(valid);
      setVerifying(false);
    };

    (async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (cancelled) return;
        if (error) {
          settle(false);
          return;
        }
        if (data.session) {
          settle(true);
          return;
        }
        // No session yet — the recovery token in the URL may still be processing.
        // onAuthStateChange will fire with PASSWORD_RECOVERY once the client
        // exchanges the token for a session.
      } catch {
        settle(false);
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        settle(!!session);
      }
    });

    // Fallback timeout in case neither event fires (e.g. invalid/expired link).
    // Give the AuthContext's PASSWORD_RECOVERY handler time to exchange the
    // recovery token into a session before declaring the link invalid.
    const timeout = setTimeout(() => settle(false), 10000);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    if (success) {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/login', { replace: true });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [success, navigate]);

  const checks: PasswordChecks = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      match: password.length > 0 && password === confirmPassword,
    }),
    [password, confirmPassword]
  );

  const strength = useMemo(() => {
    let score = 0;
    if (checks.minLength) score++;
    if (checks.hasUpper) score++;
    if (checks.hasLower) score++;
    if (checks.hasNumber) score++;
    if (password.length >= 12) score++;
    return Math.min(score, 5);
  }, [checks, password.length]);

  const strengthLabel = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength];
  const strengthColors = ['bg-red-500', 'bg-red-400', 'bg-amber-400', 'bg-yellow-400', 'bg-lime-500', 'bg-green-500'];

  const allValid = checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber && checks.match;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allValid) {
      showToast('error', 'Please meet all password requirements.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        showToast('error', error.message);
      } else {
        setSuccess(true);
        showToast('success', 'Password updated successfully.');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 animate-fade-in-up">
          <Loader2 className="w-10 h-10 text-[#FF6B35] animate-spin" />
          <p className="text-gray-600 font-semibold">Verifying your reset link...</p>
        </div>
      </div>
    );
  }

  if (!validSession) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <ToastContainer toasts={toasts} onClose={closeToast} />
        <div className="max-w-md w-full text-center animate-fade-in-up">
          <button
            onClick={() => navigate('/')}
            className="mb-6 inline-flex items-center space-x-2 text-[#001F3F] hover:text-[#FF6B35] transition-colors font-display font-bold"
          >
            <Home className="w-5 h-5" />
            <span>Back to Home</span>
          </button>
          <div className="bg-white border-2 border-red-300 rounded-3xl shadow-xl p-8">
            <div className="flex justify-center mb-4">
              <div className="bg-red-100 p-4 rounded-3xl">
                <AlertCircle className="w-12 h-12 text-red-500" />
              </div>
            </div>
            <h2 className="text-3xl font-display font-bold text-[#001F3F] mb-3">Link Invalid</h2>
            <p className="text-gray-600 font-semibold mb-6">
              This reset link is invalid or has expired.
            </p>
            <button
              onClick={() => navigate('/forgot-password')}
              className="w-full bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg"
            >
              Request a New Reset Link
            </button>
          </div>
        </div>
      </div>
    );
  }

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
            <div className="bg-[#004E89] p-4 rounded-3xl shadow-xl">
              <Lock className="w-12 h-12 text-white" />
            </div>
          </div>
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-2">Reset Password</h2>
          <p className="text-gray-600 font-semibold">Choose a new password for your account</p>
        </div>

        <div className="bg-white border-2 border-[#FFD700] rounded-3xl shadow-xl p-8">
          {success && (
            <div className="mb-6 bg-green-50 border-2 border-green-400 text-green-700 px-4 py-3 rounded-xl text-sm font-semibold animate-fade-in-up">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="w-5 h-5" />
                <span>Password updated successfully.</span>
              </div>
              <p className="text-xs">Redirecting to login in {countdown}s...</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="password" className="block text-sm font-display font-bold text-[#001F3F] mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading || success}
                  className="w-full px-4 py-3 pr-12 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#004E89] font-semibold transition-colors disabled:opacity-50"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#004E89] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-3 animate-fade-in-up">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-gray-500">Password strength</span>
                    <span className="text-xs font-bold text-[#001F3F]">{strengthLabel}</span>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          i <= strength ? strengthColors[strength] : 'bg-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <RequirementItem met={checks.minLength} label="At least 8 characters" />
                    <RequirementItem met={checks.hasUpper} label="One uppercase letter" />
                    <RequirementItem met={checks.hasLower} label="One lowercase letter" />
                    <RequirementItem met={checks.hasNumber} label="One number" />
                  </ul>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-display font-bold text-[#001F3F] mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading || success}
                  className={`w-full px-4 py-3 pr-12 border-2 rounded-xl focus:outline-none font-semibold transition-colors disabled:opacity-50 ${
                    confirmPassword.length > 0
                      ? checks.match
                        ? 'border-green-400 focus:border-green-500'
                        : 'border-red-400 focus:border-red-500'
                      : 'border-gray-300 focus:border-[#004E89]'
                  }`}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#004E89] transition-colors"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {confirmPassword.length > 0 && !checks.match && (
                <p className="mt-2 text-xs font-semibold text-red-500">Passwords do not match</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || success || !allValid}
              className="w-full bg-[#004E89] hover:bg-[#003D6B] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Updating Password...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function RequirementItem({ met, label }: { met: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-1.5 transition-colors ${met ? 'text-green-600' : 'text-gray-400'}`}>
      <CheckCircle className={`w-3.5 h-3.5 ${met ? 'text-green-500' : 'text-gray-300'}`} />
      <span className="font-semibold">{label}</span>
    </li>
  );
}