import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import type { BudgetProgressItem, Category, CurrencyCode } from '../types/finance';
import { CURRENCIES } from '../utils/format';

interface BudgetModalProps {
  open: boolean;
  month: string;
  currency: CurrencyCode;
  categories: Category[];
  editingBudget?: BudgetProgressItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function BudgetModal({
  open,
  month,
  currency: initialCurrency,
  categories,
  editingBudget,
  onClose,
  onSaved,
}: BudgetModalProps) {
  const { showToast } = useToast();
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const [categoryId, setCategoryId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingBudget) {
      setCategoryId(editingBudget.categoryId || '__overall__');
      setAmount(String(editingBudget.amount));
      setCurrency(editingBudget.currency);
      setAlertThreshold(String(editingBudget.alertThreshold));
    } else {
      setCategoryId(expenseCategories[0]?.id || '__overall__');
      setAmount('');
      setCurrency(initialCurrency);
      setAlertThreshold('80');
    }
  }, [open, editingBudget, initialCurrency]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    const numThreshold = Number(alertThreshold);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Enter a budget limit greater than zero.');
      return;
    }
    if (!Number.isFinite(numThreshold) || numThreshold < 10 || numThreshold > 100) {
      setError('Alert threshold must be between 10% and 100%.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingBudget) {
        await api.put(`/api/budgets/${editingBudget.id}`, {
          amount: numAmount,
          alertThreshold: numThreshold,
        });
        showToast('Budget updated', 'success');
      } else {
        await api.post('/api/budgets', {
          month,
          categoryId: categoryId === '__overall__' ? null : categoryId,
          amount: numAmount,
          currency,
          alertThreshold: numThreshold,
        });
        showToast('Budget created', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save budget.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="budget-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingBudget ? 'Edit Budget' : `New Budget (${month})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close budget dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="budget-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Category
            </label>
            <select
              id="budget-category"
              value={categoryId}
              disabled={Boolean(editingBudget)}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              <option value="__overall__">Overall Monthly Budget (All Expenses)</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="budget-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Monthly Limit
              </label>
              <input
                id="budget-amount"
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === 'XAF' ? '100000' : '500.00'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="budget-currency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Currency
              </label>
              <select
                id="budget-currency"
                value={currency}
                disabled={Boolean(editingBudget)}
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

          <div>
            <label htmlFor="budget-threshold" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Warning Alert Threshold ({alertThreshold}%)
            </label>
            <input
              id="budget-threshold"
              type="range"
              min="50"
              max="95"
              step="5"
              value={alertThreshold}
              onChange={(e) => setAlertThreshold(e.target.value)}
              className="w-full accent-teal-700"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Receive an in-app warning when spending reaches {alertThreshold}% of this budget.
            </p>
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
              {submitting ? 'Saving...' : editingBudget ? 'Save Changes' : 'Create Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
