import { useEffect, useState, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import { isInAppBrowser, openInExternalBrowser } from '../lib/inAppBrowser';

const AUTH_PATHS = ['/reset-password', '/login'];

export default function AuthRedirectHandler({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [blocked, setBlocked] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const hasAuthParams =
    window.location.hash.includes('access_token') ||
    window.location.hash.includes('error') ||
    window.location.hash.includes('type=recovery') ||
    window.location.search.includes('code=');

  useEffect(() => {
    const isAuthPath = AUTH_PATHS.some((p) => location.pathname.startsWith(p));
    if (isInAppBrowser() && (isAuthPath || hasAuthParams)) {
      setBlocked(true);
    }
  }, [location.pathname, hasAuthParams]);

  const handleOpenBrowser = () => {
    setRedirecting(true);
    openInExternalBrowser(window.location.href);
  };

  if (blocked) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
        <div className="max-w-md w-full text-center animate-fade-in-up">
          <div className="bg-white border-2 border-[#FFD700] rounded-3xl shadow-xl p-8">
            <div className="flex justify-center mb-5">
              <div className="bg-orange-100 p-4 rounded-3xl">
                <AlertCircle className="w-12 h-12 text-[#FF6B35]" />
              </div>
            </div>
            <h2 className="text-2xl font-display font-bold text-[#001F3F] mb-3">
              Open in your browser
            </h2>
            <p className="text-gray-600 font-semibold mb-6 leading-relaxed">
              For your security, please open this link in your phone's main browser
              (Chrome or Safari) to complete the process. Email apps block the secure
              login connection.
            </p>
            <button
              onClick={handleOpenBrowser}
              disabled={redirecting}
              className="w-full bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold py-4 rounded-xl transition-all hover:scale-105 shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {redirecting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  <ExternalLink className="w-5 h-5" />
                  Open in Browser
                </>
              )}
            </button>
            <p className="mt-5 text-xs text-gray-400 font-semibold">
              If the button doesn't work, long-press this link and choose "Open in browser":
            </p>
            <p className="mt-1 text-xs text-[#004E89] font-semibold break-all">
              {window.location.href}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
