import { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithGoogle: () => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  checkAdminStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkAdminStatus = async (): Promise<boolean> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return false;

    const { data } = await supabase
      .from('admin_users')
      .select('id')
      .eq('id', session.user.id)
      .maybeSingle();

    const adminStatus = !!data;
    setIsAdmin(adminStatus);
    return adminStatus;
  };

  useEffect(() => {
    // Register the auth state listener BEFORE calling getSession(). On a cold
    // load from a password-reset email, Supabase exchanges the recovery token
    // during getSession() and fires PASSWORD_RECOVERY to active listeners. If
    // we await getSession() first, the listener is registered too late and the
    // event is missed — so the user never gets redirected to /reset-password.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setUser(session?.user ?? null);
        // Redirect to the reset page FIRST, before any async work. If the
        // recovery link landed us somewhere other than /reset-password (e.g.
        // Supabase fell back to the site URL), redirect there now. The session
        // is already persisted to storage by this point, so ResetPasswordPage
        // will pick it up via getSession() after the navigation.
        if (window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password');
          return;
        }
        if (session?.user) {
          checkAdminStatus().catch(() => {});
        }
        return;
      }

      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          try {
            await checkAdminStatus();
          } catch {
            setIsAdmin(false);
          }
        } else {
          setIsAdmin(false);
        }
      })();
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkAdminStatus().catch(() => {});
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) return { error };
    // If email confirmation is disabled, signUp returns a session immediately.
    // If enabled, data.session is null and data.user needs confirmation.
    if (data.session && data.user) {
      setUser(data.user);
      await checkAdminStatus();
    }
    return { error: null, needsConfirmation: !data.session };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    return { error };
  };

  const value = {
    user,
    loading,
    isAdmin,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    checkAdminStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
