import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { CurrencyCode, SavingsGoal } from '../types/finance';
import { CURRENCIES, formatMoney, getTodayIso } from '../utils/format';

interface SavingsGoalModalProps {
  open: boolean;
  editingGoal?: SavingsGoal | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SavingsGoalModal({ open, editingGoal, onClose, onSaved }: SavingsGoalModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>(user?.currency || 'XAF');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setTargetAmount(String(editingGoal.targetAmount));
      setSavedAmount(String(editingGoal.savedAmount));
      setCurrency(editingGoal.currency);
      setTargetDate(editingGoal.targetDate);
    } else {
      const next = new Date();
      next.setMonth(next.getMonth() + 6);
      setTitle('');
      setDescription('');
      setTargetAmount('');
      setSavedAmount('0');
      setCurrency(user?.currency || 'XAF');
      setTargetDate(next.toISOString().slice(0, 10));
    }
  }, [open, editingGoal, user?.currency]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const numTarget = Number(targetAmount);
    const numSaved = Number(savedAmount || 0);
    if (!title.trim()) {
      setError('Enter a goal title.');
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget <= 0) {
      setError('Target amount must be greater than zero.');
      return;
    }
    if (!editingGoal && (!Number.isFinite(numSaved) || numSaved < 0)) {
      setError('Starting amount cannot be negative.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingGoal) {
        await api.put(`/api/savings/${editingGoal.id}`, {
          title: title.trim(),
          description: description.trim(),
          targetAmount: numTarget,
          targetDate,
        });
        showToast('Savings goal updated', 'success');
      } else {
        await api.post('/api/savings', {
          title: title.trim(),
          description: description.trim(),
          targetAmount: numTarget,
          savedAmount: numSaved,
          currency,
          targetDate,
        });
        showToast('Savings goal created', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="goal-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close savings goal dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="goal-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Goal Title
            </label>
            <input
              id="goal-title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Buy a laptop"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="goal-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Amount
              </label>
              <input
                id="goal-target"
                type="number"
                step="any"
                min="0.01"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder={currency === 'XAF' ? '500000' : '1500.00'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="goal-currency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Currency
              </label>
              <select
                id="goal-currency"
                value={currency}
                disabled={Boolean(editingGoal)}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {!editingGoal && (
              <div>
                <label htmlFor="goal-initial" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Initial Saved
                </label>
                <input
                  id="goal-initial"
                  type="number"
                  step="any"
                  min="0"
                  value={savedAmount}
                  onChange={(e) => setSavedAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
            <div className={editingGoal ? 'col-span-2' : ''}>
              <label htmlFor="goal-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Date
              </label>
              <input
                id="goal-date"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="goal-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description (optional)
            </label>
            <input
              id="goal-desc"
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this goal matters"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ContributionModalProps {
  goal: SavingsGoal | null;
  initialType?: 'deposit' | 'withdrawal';
  onClose: () => void;
  onSaved: () => void;
}

export function ContributionModal({
  goal,
  initialType = 'deposit',
  onClose,
  onSaved,
}: ContributionModalProps) {
  const { showToast } = useToast();
  const [type, setType] = useState<'deposit' | 'withdrawal'>(initialType);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!goal) return;
    setType(initialType);
    setAmount('');
    setNote('');
    setDate(getTodayIso());
    setError('');
  }, [goal, initialType]);

  if (!goal) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!goal) return;
    setError('');
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (type === 'withdrawal' && num > goal.savedAmount) {
      setError(`Cannot withdraw more than ${formatMoney(goal.savedAmount, goal.currency)}.`);
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/api/savings/${goal.id}/contributions`, {
        type,
        amount: num,
        note: note.trim(),
        date,
      });
      showToast(type === 'deposit' ? 'Contribution added' : 'Withdrawal recorded', 'success');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update goal balance.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contrib-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="contrib-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            Adjust: {goal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close adjustment dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current saved: <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{formatMoney(goal.savedAmount, goal.currency)}</span> · Target: <span className="font-mono">{formatMoney(goal.targetAmount, goal.currency)}</span>
          </p>

          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setType('deposit')}
              className={`rounded-md py-2 text-sm font-medium ${
                type === 'deposit'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Add Contribution
            </button>
            <button
              type="button"
              onClick={() => setType('withdrawal')}
              className={`rounded-md py-2 text-sm font-medium ${
                type === 'withdrawal'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Withdraw
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="contrib-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Amount ({goal.currency})
              </label>
              <input
                id="contrib-amount"
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="contrib-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                id="contrib-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contrib-note" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Note (optional)
            </label>
            <input
              id="contrib-note"
              type="text"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'deposit' ? 'e.g. Monthly transfer' : 'e.g. Adjusted balance'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? 'Saving...' : type === 'deposit' ? 'Add Funds' : 'Withdraw Funds'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
