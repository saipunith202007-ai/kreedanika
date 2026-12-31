import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Home, Loader2 } from 'lucide-react';
import GoogleLoginButton from '../components/GoogleLoginButton';

interface SignupPageProps {
  onSwitchToLogin: () => void;
  onBackToHome: () => void;
}

export default function SignupPage({ onSwitchToLogin, onBackToHome }: SignupPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    const { error, needsConfirmation } = await signUp(email, password);

    if (error) {
      setError(error.message);
    } else if (needsConfirmation) {
      setSuccess(true);
      setInfoMessage('Account created! Please check your email for a confirmation link to activate your account, then sign in.');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
    } else {
      setSuccess(true);
      setInfoMessage('Account created successfully! You can now sign in.');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
    }

    setLoading(false);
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
            <div className="bg-[#004E89] p-4 rounded-3xl shadow-xl">
              <UserPlus className="w-12 h-12 text-white" />
            </div>
          </div>
          <h2 className="text-4xl font-display font-bold text-[#001F3F] mb-2">Join Kreedanika</h2>
          <p className="text-gray-600 font-semibold">Create your account to get started</p>
        </div>

        <div className="bg-white border-2 border-[#FFD700] rounded-3xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border-2 border-red-400 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold">
                {error}
              </div>
            )}

            {success && infoMessage && (
              <div className="bg-green-50 border-2 border-green-400 text-green-700 px-4 py-3 rounded-xl text-sm font-semibold">
                {infoMessage}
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
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#004E89] font-semibold transition-colors"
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
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#004E89] font-semibold transition-colors"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-display font-bold text-[#001F3F] mb-2">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#004E89] font-semibold transition-colors"
                placeholder="Re-enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={isDisabled}
              className="w-full bg-[#004E89] hover:bg-[#003D6B] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? 'Creating Account...' : 'Sign Up'}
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
              Already have an account?{' '}
              <button
                onClick={onSwitchToLogin}
                className="text-[#FF6B35] hover:text-[#E85A2A] font-display font-bold transition-colors"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
