import React, { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type {
  CurrencyCode,
  DateFormatOption,
  LanguageOption,
  NotificationPreferences,
  ThemeOption,
  User,
} from '../types/finance';
import { CURRENCIES, getInitials, readImageFileAsDataUrl } from '../utils/format';

export function SettingsPage() {
  const { user, updateLocalUser, logout } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [currency, setCurrency] = useState<CurrencyCode>(user?.currency || 'XAF');
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(user?.dateFormat || 'DD/MM/YYYY');
  const [language, setLanguage] = useState<LanguageOption>(user?.language || 'en');
  const [theme, setTheme] = useState<ThemeOption>(user?.theme || 'light');
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    user?.notificationPreferences || {
      budgetWarnings: true,
      budgetExceeded: true,
      savingsMilestones: true,
      unusualSpending: true,
      monthlySummary: true,
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load image.', 'error');
    }
    e.target.value = '';
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name cannot be empty.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.put<{ user: User }>('/api/auth/profile', {
        name: name.trim(),
        avatarUrl,
        currency,
        dateFormat,
        language,
        theme,
        notificationPreferences: prefs,
      });
      updateLocalUser(res.user);
      showToast('Preferences saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.put<{ message: string }>('/api/auth/password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    if (!deletePassword) {
      showToast('Enter your current password to confirm.', 'error');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.delete('/api/auth/account', { password: deletePassword });
      showToast('Account permanently deleted', 'info');
      await logout();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Profile & Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Profile & Display Preferences
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage your personal details, default currency, date format, theme, and alert rules.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Profile picture"
              className="h-16 w-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-lg font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              {getInitials(name || user?.name || 'FT')}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
              <Camera className="h-3.5 w-3.5" />
              Upload photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl(null)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="settings-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-500 dark:text-slate-400"
            />
          </div>

          <div>
            <label htmlFor="settings-currency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Default Currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Date Format
            </label>
            <select
              id="settings-date"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div>
            <label htmlFor="settings-lang" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Language Preference
            </label>
            <select
              id="settings-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </div>

          <div>
            <label htmlFor="settings-theme" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Theme
            </label>
            <select
              id="settings-theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeOption)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Notification Preferences
          </h3>
          {(
            [
              ['budgetWarnings', 'Budget warnings when approaching threshold'],
              ['budgetExceeded', 'Alerts when a monthly budget is exceeded'],
              ['savingsMilestones', 'Savings goal milestone notifications (50%, 75%, 100%)'],
              ['unusualSpending', 'Unusual spending alerts for unusually large expenses'],
              ['monthlySummary', 'Monthly financial summary reminders'],
            ] as Array<[keyof NotificationPreferences, string]>
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Password Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Update your account password securely.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pw-current" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Current Password
            </label>
            <input
              id="pw-current"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              New Password (min 8 chars)
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Account Deletion */}
      <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
            Delete Account
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Permanently remove your account, transactions, budgets, savings goals, and AI conversation history. This action cannot be undone.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Confirm with current password"
            aria-label="Current password to confirm account deletion"
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={!deletePassword}
            onClick={() => setDeleteDialogOpen(true)}
            className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 whitespace-nowrap"
          >
            Delete Account
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Permanently Delete Account"
        description="All of your recorded income, expenses, budgets, savings goals, and notifications will be erased permanently."
        confirmLabel="Yes, Delete Forever"
        loading={deletingAccount}
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
