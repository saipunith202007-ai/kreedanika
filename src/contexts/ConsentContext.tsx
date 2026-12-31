import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';

const CONSENT_COOKIE = 'kreedanika_cookie_consent';
const CONSENT_TTL_DAYS = 365;

export type ConsentChoice = 'accepted' | 'rejected';
export interface ConsentState {
  essential: true; // always on
  performance: boolean;
  functional: boolean;
  decided: boolean;
}

const DEFAULT_STATE: ConsentState = {
  essential: true,
  performance: false,
  functional: false,
  decided: false,
};

function setCookie(name: string, value: string, days: number): void {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function readConsent(): ConsentState {
  const raw = getCookie(CONSENT_COOKIE);
  if (!raw) return { ...DEFAULT_STATE };
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    return {
      essential: true,
      performance: !!parsed.performance,
      functional: !!parsed.functional,
      decided: true,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeConsent(state: Omit<ConsentState, 'essential' | 'decided'>): ConsentState {
  const final: ConsentState = { ...state, essential: true, decided: true };
  setCookie(CONSENT_COOKIE, JSON.stringify(final), CONSENT_TTL_DAYS);
  return final;
}

interface ConsentContextType {
  consent: ConsentState;
  acceptAll: () => void;
  rejectAll: () => void;
  acceptSelected: (performance: boolean, functional: boolean) => void;
  resetConsent: () => void;
}

const ConsentContext = createContext<ConsentContextType | undefined>(undefined);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<ConsentState>(() => readConsent());

  const acceptAll = useCallback(() => {
    setConsent(writeConsent({ performance: true, functional: true }));
  }, []);

  const rejectAll = useCallback(() => {
    setConsent(writeConsent({ performance: false, functional: false }));
  }, []);

  const acceptSelected = useCallback((performance: boolean, functional: boolean) => {
    setConsent(writeConsent({ performance, functional }));
  }, []);

  const resetConsent = useCallback(() => {
    document.cookie = `${CONSENT_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    setConsent({ ...DEFAULT_STATE });
  }, []);

  return (
    <ConsentContext.Provider value={{ consent, acceptAll, rejectAll, acceptSelected, resetConsent }}>
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within a ConsentProvider');
  return ctx;
}

// Hook for components that want to run an effect only after performance consent is granted
export function useGranted(effect: () => void | (() => void), deps: unknown[], kind: 'performance' | 'functional') {
  const { consent } = useConsent();
  useEffect(() => {
    if (!consent.decided) return;
    if (kind === 'performance' && !consent.performance) return;
    if (kind === 'functional' && !consent.functional) return;
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consent.decided, consent.performance, consent.functional, ...deps]);
}
