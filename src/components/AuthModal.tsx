import React, { useState } from 'react';
import { Lock, Key, Shield, User, Check, Eye, EyeOff, AlertCircle, Mail, ArrowLeft } from 'lucide-react';
import {
  setAccountPassword,
  loginWithAccount,
  createAccountWithPassword,
  sendAccountPasswordResetEmail,
  signInWithGoogleAccount,
  signInWithAppleGameCenterAccount,
  signInWithMicrosoftAccount,
} from '../services/authService';
import { sounds } from '../services/sound';
import { AvatarConfig } from '../types';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface AuthModalProps {
  initialMode?: 'secure' | 'login' | 'register';
  forcedSecure?: boolean;
  onClose?: () => void;
  onAuthenticated?: (avatar?: AvatarConfig) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'secure',
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'secure' | 'login' | 'register' | 'reset'>(initialMode);
  const [username, setUsername] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 4) {
      setErrorMessage('Password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    sounds.playClick();

    const res = await setAccountPassword(password);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Failed to set password.');
    } else {
      setSuccessMessage('Password saved to Firebase. Account secured.');
      setTimeout(() => {
        onAuthenticated?.();
        onClose?.();
      }, 1000);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim()) {
      setErrorMessage('Please enter your username.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    sounds.playClick();

    const res = await loginWithAccount(username, password);
    setIsSubmitting(false);

    if (!res.success) {
      if (res.requiresPasswordSetup) {
        setMode('secure');
        setErrorMessage('Secure your account! Add a password now.');
      } else {
        setErrorMessage(res.error || 'Login failed.');
      }
    } else {
      setSuccessMessage('Logged in successfully.');
      setTimeout(() => {
        onAuthenticated?.(res.profile?.avatar);
        onClose?.();
      }, 800);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (username.trim().length < 2) {
      setErrorMessage('Username must be at least 2 characters.');
      return;
    }
    if (password.length < 4) {
      setErrorMessage('Password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    sounds.playClick();

    const res = await createAccountWithPassword(username, password);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Failed to create account.');
    } else {
      setSuccessMessage('Account created and secured with password.');
      setTimeout(() => {
        onAuthenticated?.();
        onClose?.();
      }, 1000);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!resetEmail.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setIsSubmitting(true);
    sounds.playClick();

    const res = await sendAccountPasswordResetEmail(resetEmail);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Failed to send password reset email.');
    } else {
      setSuccessMessage(
        `If an account exists for ${resetEmail.trim()}, a password reset email has been sent. Check your inbox and spam folder.`
      );
    }
  };

  const handleFederatedSignIn = async (provider: 'google' | 'apple' | 'microsoft') => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    sounds.playClick();

    const res =
      provider === 'google'
        ? await signInWithGoogleAccount()
        : provider === 'apple'
          ? await signInWithAppleGameCenterAccount()
          : await signInWithMicrosoftAccount();

    setIsSubmitting(false);

    const providerLabel =
      provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple Game Center' : 'Microsoft';

    if (!res.success) {
      setErrorMessage(res.error || `${providerLabel} sign-in failed.`);
    } else {
      setSuccessMessage(`Signed in with ${providerLabel}.`);
      setTimeout(() => {
        onAuthenticated?.(res.profile?.avatar);
        onClose?.();
      }, 700);
    }
  };

  const googleButtonBlock = (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center gap-3 pb-0.5">
        <div className="h-px flex-1 bg-slate-400/30 dark:bg-white/15" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          or
        </span>
        <div className="h-px flex-1 bg-slate-400/30 dark:bg-white/15" />
      </div>

      <button
        type="button"
        onClick={() => handleFederatedSignIn('google')}
        disabled={isSubmitting}
        className="w-full py-2.5 px-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-800 dark:text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2.5"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.22 1.15-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.05 21.18 7.21 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.03 14c-.25-.72-.39-1.49-.39-2.3s.14-1.58.39-2.3V6.26H1.02A11.98 11.98 0 0 0 0 11.7c0 1.93.46 3.76 1.02 5.44L5.03 14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.02 6.86L5.03 10c.98-2.95 3.73-5.25 6.97-5.25Z"
          />
        </svg>
        <span>Sign in with Google</span>
      </button>

      <button
        type="button"
        onClick={() => handleFederatedSignIn('apple')}
        disabled={isSubmitting}
        className="w-full py-2.5 px-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-800 dark:text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2.5"
      >
        <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
        </svg>
        <span>Sign in with Apple Game Center</span>
      </button>

      <button
        type="button"
        onClick={() => handleFederatedSignIn('microsoft')}
        disabled={isSubmitting}
        className="w-full py-2.5 px-4 rounded-2xl backdrop-blur-xl bg-white/75 hover:bg-white/95 dark:bg-white/10 dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-800 dark:text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2.5"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
          <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
          <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
          <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
        </svg>
        <span>Sign in with Microsoft</span>
      </button>
    </div>
  );

  return (
    <FullScreenGlassShell
      title="Account & Security"
      subtitle="Type in the username and password or create a new account to use LevelCraft!"
      icon={<Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />}
      onBack={onClose}
      backLabel="Back"
      zIndexClass="z-70"
      maxWidthClass="max-w-lg"
    >
      <div className="p-6 sm:p-8 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-5">
        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl bg-white/55 dark:bg-white/10 border border-white/80 dark:border-white/15">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setMode('login');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'login' || mode === 'reset'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setMode('register');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'register'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            New Account
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setMode('secure');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'secure'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            Set Password
          </button>
        </div>

        {/* Status Notices */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Mode: Secure Account / Add Password */}
        {mode === 'secure' && (
          <form onSubmit={handleSetPassword} className="space-y-4">
            <div className="p-4 rounded-2xl backdrop-blur-xl bg-indigo-500/10 dark:bg-indigo-500/20 border border-indigo-400/35 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Secure your account! Add a password now.
              </span>
              To protect your maps and created items across devices, add a password to your account.
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Create Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter a secure password"
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving to Firebase...' : 'Save Password & Secure Account'}</span>
            </button>

            {onClose && (
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onClose();
                }}
                className="w-full py-2.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/90 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-bold text-xs transition cursor-pointer"
              >
                Skip for now
              </button>
            )}

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMode('login');
                }}
                className="text-xs text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer font-semibold"
              >
                Already have an account? Log in with password
              </button>
            </div>
          </form>
        )}

        {/* Mode: Login */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Your account username"
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pl-9"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setErrorMessage(null);
                      setSuccessMessage(null);
                      if (username.includes('@')) {
                        setResetEmail(username.trim());
                      }
                      setMode('reset');
                    }}
                    className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-200 transition cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Account password"
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pl-9 pr-10"
                  />
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Authenticating...' : 'Log In'}</span>
            </button>

            {googleButtonBlock}

            <div className="flex items-center justify-between text-xs pt-2">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setMode('register');
                }}
                className="text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer font-semibold"
              >
                Create new account
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setMode('secure');
                }}
                className="text-indigo-700 dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-200 transition cursor-pointer font-bold"
              >
                Add a password
              </button>
            </div>
          </form>
        )}

        {/* Mode: Forgot Password / Reset Email */}
        {mode === 'reset' && (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div className="p-4 rounded-2xl backdrop-blur-xl bg-indigo-500/10 dark:bg-indigo-500/20 border border-indigo-400/35 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Reset Password via Email
              </span>
              Enter the email address linked to your Firebase account and we will send you a password reset link.
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pl-9"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Sending Reset Email...' : 'Send Reset Email'}</span>
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setMode('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Log In</span>
              </button>
            </div>
          </form>
        )}

        {/* Mode: Register */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Choose Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username (2-32 characters)"
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pl-9"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set password (min 4 characters)"
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition pl-9 pr-10"
                  />
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 focus:border-indigo-500 text-slate-900 dark:text-white placeholder-slate-400 text-xs outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Creating account...' : 'Create Account & Password'}</span>
            </button>

            {googleButtonBlock}

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMode('login');
                }}
                className="text-xs text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer font-semibold"
              >
                Already have an account? Log in
              </button>
            </div>
          </form>
        )}
      </div>
    </FullScreenGlassShell>
  );
};
