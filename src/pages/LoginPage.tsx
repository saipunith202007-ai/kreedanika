import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogIn, Home, Loader2 } from 'lucide-react';
import GoogleLoginButton from '../components/GoogleLoginButton';

interface LoginPageProps {
  onSwitchToSignup: () => void;
  onBackToHome: () => void;
}

export default function LoginPage({ onSwitchToSignup, onBackToHome }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, user, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate(isAdmin ? '/admin' : '/', { replace: true });
  }, [user, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error: signInError } = await signIn(email, password);
      if (signInError) setError(signInError.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = loading;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <button
          onClick={onBackToHome}
          className="mb-6 flex items-center space-x-2 text-[#001F3F] hover:text-[#FF6B35] transition-colors font-display font-bold"
        >
          <Home className="w-5 h-5" />
          <span>Back to Home</span>
        </button>
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-[#FF6B35] p-4 rounded-3xl shadow-xl">
              <LogIn className="w-12 h-12 text-white" />
            </div>
          </div>
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-2">Welcome Back!</h2>
          <p className="text-gray-600 font-semibold">Sign in to continue to Kreedanika</p>
        </div>

        <div className="bg-white border-2 border-[#FFD700] rounded-3xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border-2 border-red-400 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold">
                {error}
              </div>
            )}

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
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-display font-bold text-[#001F3F] mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold transition-colors"
                placeholder="Enter your password"
              />
              <div className="mt-2 text-right">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-sm text-[#004E89] hover:text-[#003D6B] font-display font-bold transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isDisabled}
              className="w-full bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-4 text-sm text-gray-500 font-semibold">or</span>
            </div>
          </div>

          <GoogleLoginButton />

          <div className="mt-6 text-center">
            <p className="text-gray-600 font-semibold">
              Don't have an account?{' '}
              <button
                onClick={onSwitchToSignup}
                className="text-[#004E89] hover:text-[#003D6B] font-display font-bold transition-colors"
              >
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
