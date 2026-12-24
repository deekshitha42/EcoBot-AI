import React, { useEffect, useState } from 'react';
import { X, AlertCircle, ShieldCheck, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, signInWithGoogle } from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreStore';

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, authModalTab, loginWithToken, t, language, setView } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setLoading(false);
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const isAdminIntent = authModalTab === 'admin';

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithGoogle();
      const profile = await ensureUserProfile(cred.user, language);
      loginWithToken('', profile);
      if (profile.role === 'admin' && isAdminIntent) {
        setView('admin');
      } else if (isAdminIntent && profile.role !== 'admin') {
        setView('dashboard');
      }
      closeAuthModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setError('Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('This domain is not yet authorized in Firebase Authentication settings.');
      } else {
        setError('Unable to sign in with Google right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const title = isAdminIntent ? t.auth.adminTitle : t.auth.signInTitle;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132217]/40 backdrop-blur-sm animate-settle">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCE4D9] shadow-xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#132217]">{title}</h2>
            <p className="mt-1 text-sm text-[#4B5D50]">
              {isAdminIntent
                ? 'Sign in with your authorized administrator Google account.'
                : 'Save your waste scans, dumping reports, and chat history securely.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-2 -mr-2 -mt-1 text-[#4B5D50] hover:text-[#132217] hover:bg-[#F6F8F5] rounded-lg transition-colors cursor-pointer"
            aria-label={t.auth.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isAdminIntent && (
          <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E8F2EC] border border-[#C6DFCF] text-[#132217] text-xs leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#1B6B46]" />
            <span>
              Admin Console access is granted automatically when you sign in with{' '}
              <span className="font-semibold">{BOOTSTRAPPED_ADMIN_EMAIL}</span>.
            </span>
          </div>
        )}

        <div className="mt-6 space-y-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 px-4 inline-flex items-center justify-center gap-3 text-sm font-semibold text-[#132217] bg-white border border-[#DCE4D9] rounded-xl hover:bg-[#F6F8F5] hover:border-[#1B6B46] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#1B6B46]" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-[#4B5D50] text-center leading-relaxed">
            No extra password needed. Your waste history and reports sync automatically across devices.
          </p>
        </div>
      </div>
    </div>
  );
};
