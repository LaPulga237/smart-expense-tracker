import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BudgetModal } from '../components/BudgetModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import type { BudgetProgressItem, BudgetsResponse, Category, CurrencyCode } from '../types/finance';
import {
  CURRENCIES,
  formatMoney,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonth,
} from '../utils/format';

interface BudgetsPageProps {
  categories: Category[];
  refreshKey: number;
  onDataChanged: () => void;
}

export function BudgetsPage({ categories, refreshKey, onDataChanged }: BudgetsPageProps) {
  const { user, refreshNotificationsCount } = useAuth();
  const { showToast } = useToast();

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [currency, setCurrency] = useState<CurrencyCode>(user?.currency || 'XAF');
  const [data, setData] = useState<BudgetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetProgressItem | null>(null);
  const [deleting, setDeleting] = useState<BudgetProgressItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  useEffect(() => {
    if (user?.currency) setCurrency(user.currency);
  }, [user?.currency]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<BudgetsResponse>(`/api/budgets?month=${month}&currency=${currency}`);
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load budgets.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, currency, showToast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function handleDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await api.delete(`/api/budgets/${deleting.id}`);
      showToast('Budget deleted', 'success');
      setDeleting(null);
      onDataChanged();
      void load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete budget.', 'error');
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            aria-label="Previous month"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[150px] text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatMonthLabel(month)}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            aria-label="Next month"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Budget currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Budget
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      {data && data.budgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Budgeted</p>
            <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatMoney(data.summary.totalBudgeted, currency)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Spent ({formatMonthLabel(month)})</p>
            <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatMoney(data.summary.totalSpent, currency)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Alerts</p>
            <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {data.summary.exceededCount} exceeded · {data.summary.warningCount} warning
            </p>
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : data && data.budgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.budgets.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {b.categoryName}
                  </h2>
                  <p className="mt-0.5 text-xs flex items-center gap-1.5">
                    {b.status === 'exceeded' ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                        <span className="font-medium text-red-600 dark:text-red-400">Budget exceeded</span>
                      </>
                    ) : b.status === 'warning' ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span className="font-medium text-amber-600 dark:text-amber-400">
                          Approaching limit ({b.alertThreshold}% alert)
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-700 dark:text-emerald-400">On track</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(b);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${b.categoryName} budget`}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(b)}
                    aria-label={`Delete ${b.categoryName} budget`}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {formatMoney(b.spent, b.currency)} spent
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {b.utilization}% utilized
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      b.status === 'exceeded'
                        ? 'bg-red-600'
                        : b.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-teal-700 dark:bg-teal-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, b.utilization))}%` }}
                  />
                </div>
                <div className="flex items-baseline justify-between text-xs pt-1">
                  <span className="text-slate-500 dark:text-slate-400">
                    Budget: <span className="font-mono tabular-nums">{formatMoney(b.amount, b.currency)}</span>
                  </span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      b.remaining < 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {b.remaining < 0
                      ? `Over by ${formatMoney(Math.abs(b.remaining), b.currency)}`
                      : `${formatMoney(b.remaining, b.currency)} remaining`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Wallet}
          title={`No budgets for ${formatMonthLabel(month)}`}
          description={`Set monthly spending limits per category in ${currency} to track progress and receive timely alerts before overspending.`}
          actionLabel="Create Budget"
          onAction={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      )}

      <BudgetModal
        open={modalOpen}
        month={month}
        currency={currency}
        categories={categories}
        editingBudget={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          onDataChanged();
          void refreshNotificationsCount();
          void load();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Budget"
        description={`Remove the ${deleting?.categoryName} budget for ${formatMonthLabel(month)}? Your existing transactions will not be affected.`}
        confirmLabel="Delete"
        loading={busyDelete}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
