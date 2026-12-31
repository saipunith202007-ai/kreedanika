import { useState } from 'react';
import { Cookie, X, Check, Settings, ChevronDown } from 'lucide-react';
import { useConsent } from '../contexts/ConsentContext';

export default function CookieBanner() {
  const { consent, acceptAll, rejectAll, acceptSelected } = useConsent();
  const [showPrefs, setShowPrefs] = useState(false);
  const [perf, setPerf] = useState(true);
  const [func, setFunc] = useState(true);

  if (consent.decided) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] px-4 pb-4 pointer-events-none">
      <div className="max-w-3xl mx-auto pointer-events-auto animate-fade-in-up">
        <div className="bg-white rounded-2xl shadow-2xl border-2 border-[#001F3F] overflow-hidden">
          <div className="flex items-start gap-3 p-5">
            <div className="bg-[#FF6B35] p-2.5 rounded-xl flex-shrink-0">
              <Cookie className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-display font-bold text-[#001F3F] text-lg leading-tight">
                We value your privacy
              </h3>
              <p className="text-sm text-gray-600 font-semibold mt-1 leading-relaxed">
                We use cookies to improve performance, remember your location, and enhance your shopping experience. Essential cookies are always on. You can choose which optional cookies to allow.
              </p>

              {showPrefs && (
                <div className="mt-4 space-y-2.5 animate-fade-in-up">
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <input type="checkbox" checked disabled readOnly className="mt-0.5 accent-[#001F3F]" />
                    <div>
                      <div className="font-bold text-sm text-[#001F3F]">Essential <span className="text-gray-500 font-semibold">(always on)</span></div>
                      <div className="text-xs text-gray-600 font-semibold">Required for the site to function. No consent needed.</div>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={perf}
                      onChange={(e) => setPerf(e.target.checked)}
                      className="mt-0.5 accent-[#FF6B35]"
                    />
                    <div>
                      <div className="font-bold text-sm text-[#001F3F]">Performance</div>
                      <div className="text-xs text-gray-600 font-semibold">Caches pages and products locally for faster repeat visits.</div>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={func}
                      onChange={(e) => setFunc(e.target.checked)}
                      className="mt-0.5 accent-[#FF6B35]"
                    />
                    <div>
                      <div className="font-bold text-sm text-[#001F3F]">Functional</div>
                      <div className="text-xs text-gray-600 font-semibold">Detects and remembers your location for delivery estimates.</div>
                    </div>
                  </label>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={acceptAll}
                  className="flex items-center gap-1.5 bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-display font-bold text-sm px-4 py-2.5 rounded-xl transition-all hover:scale-105 shadow-md"
                >
                  <Check className="w-4 h-4" />
                  Accept all
                </button>
                <button
                  onClick={rejectAll}
                  className="text-sm font-display font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-2.5 rounded-xl transition-colors"
                >
                  Reject all
                </button>
                <button
                  onClick={() => setShowPrefs((v) => !v)}
                  className="flex items-center gap-1.5 text-sm font-display font-bold text-[#004E89] hover:text-[#003D6B] px-3 py-2.5 rounded-xl transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Preferences
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPrefs ? 'rotate-180' : ''}`} />
                </button>
                {showPrefs && (
                  <button
                    onClick={() => acceptSelected(perf, func)}
                    className="flex items-center gap-1.5 bg-[#001F3F] hover:bg-[#003366] text-white font-display font-bold text-sm px-4 py-2.5 rounded-xl transition-colors ml-auto"
                  >
                    Save selection
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
