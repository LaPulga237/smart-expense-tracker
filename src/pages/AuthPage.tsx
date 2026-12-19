import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { CurrencyCode } from '../types/finance';
import { CURRENCIES } from '../utils/format';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const HERO_IMAGE = '/src/assets/images/auth_finance_panel_1797679926382.jpg';

export function AuthPage() {
  const { login, register, theme, toggleTheme } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('XAF');
  const [resetToken, setResetToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError('');
    setInfoMessage('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        showToast('Signed in successfully', 'success');
      } else if (mode === 'register') {
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters.');
        }
        await register({ name: name.trim(), email: email.trim(), password, currency });
        showToast('Account created. Welcome to FinTrack AI.', 'success');
      } else if (mode === 'forgot') {
        const res = await api.post<{ message: string }>('/api/auth/forgot-password', {
          email: email.trim(),
        });
        setInfoMessage(res.message);
      } else if (mode === 'reset') {
        if (password.length < 8) {
          throw new Error('New password must be at least 8 characters.');
        }
        const res = await api.post<{ message: string }>('/api/auth/reset-password', {
          token: resetToken.trim(),
          newPassword: password,
        });
        setInfoMessage(res.message);
        setPassword('');
        setResetToken('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      {/* Editorial Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-slate-900">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Minimalist architectural atrium"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/65" />

        <div className="relative z-10 flex flex-col justify-between p-10 text-white w-full">
          <div>
            <span className="text-xl font-bold tracking-tight">
              FinTrack <span className="text-teal-300">AI</span>
            </span>
          </div>

          <div className="max-w-md space-y-4">
            <h2 className="text-3xl font-semibold tracking-tight leading-tight text-balance">
              Calm, accurate clarity over every franc and dollar you earn.
            </h2>
            <p className="text-sm leading-relaxed text-slate-200/90">
              Track income, expenses, receipts, monthly budgets, and savings goals in one private ledger—supported by analysis grounded solely in your real records.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-300 pt-2">
              <span>XAF · USD · EUR · GBP</span>
              <span aria-hidden="true">/</span>
              <span>Private by account</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <div className="flex items-center justify-between">
          <span className="lg:hidden text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            FinTrack <span className="text-teal-700 dark:text-teal-400">AI</span>
          </span>
          <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400">
            Personal Finance Management
          </span>
          <button
            type="button"
            onClick={() => void toggleTheme()}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mx-auto w-full max-w-md my-auto py-8">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {mode === 'login' && 'Sign in to FinTrack AI'}
            {mode === 'register' && 'Create your account'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'reset' && 'Set a new password'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'login' && 'Access your dashboard, budgets, and savings goals.'}
            {mode === 'register' && 'Start tracking income, expenses, and budgets in your preferred currency.'}
            {mode === 'forgot' && 'Enter your account email to request a password reset token.'}
            {mode === 'reset' && 'Enter the reset token and choose a new password.'}
          </p>

          {(mode === 'login' || mode === 'register') && (
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-md py-2 text-sm font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-md py-2 text-sm font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Register
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amina Ndiaye"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <label htmlFor="auth-token" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Reset Token
                </label>
                <input
                  id="auth-token"
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste your reset token"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {mode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={mode === 'login' ? 1 : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 8 characters'}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-currency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Default Currency
                </label>
                <select
                  id="auth-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs text-teal-800 dark:text-teal-300 leading-relaxed">
                {infoMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'forgot'
                ? 'Request Reset Link'
                : 'Update Password'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {(mode === 'forgot' || mode === 'reset') && (
            <div className="mt-5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <button type="button" onClick={() => switchMode('login')} className="hover:underline">
                Back to sign in
              </button>
              {mode === 'forgot' ? (
                <button type="button" onClick={() => switchMode('reset')} className="text-teal-700 dark:text-teal-400 hover:underline">
                  Have a reset token?
                </button>
              ) : null}
            </div>
          )}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-500 text-center lg:text-left">
          All financial records are scoped strictly to your authenticated account.
        </p>
      </div>
    </div>
  );
}
