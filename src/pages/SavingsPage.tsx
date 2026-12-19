import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  MinusCircle,
  Pencil,
  PiggyBank,
  Plus,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ContributionModal, SavingsGoalModal } from '../components/SavingsModal';
import type { SavingsGoal } from '../types/finance';
import { formatDisplayDate, formatMoney } from '../utils/format';

interface SavingsPageProps {
  refreshKey: number;
  onDataChanged: () => void;
}

export function SavingsPage({ refreshKey, onDataChanged }: SavingsPageProps) {
  const { user, refreshNotificationsCount } = useAuth();
  const { showToast } = useToast();

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [adjustGoal, setAdjustGoal] = useState<{ goal: SavingsGoal; type: 'deposit' | 'withdrawal' } | null>(null);
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ goals: SavingsGoal[] }>('/api/savings');
      setGoals(res.goals);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load savings goals.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function toggleCompleted(goal: SavingsGoal) {
    try {
      await api.put(`/api/savings/${goal.id}`, { completed: !goal.completed });
      showToast(goal.completed ? 'Goal reopened' : 'Goal marked as completed', 'success');
      onDataChanged();
      void load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update goal.', 'error');
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await api.delete(`/api/savings/${deleting.id}`);
      showToast('Savings goal deleted', 'success');
      setDeleting(null);
      onDataChanged();
      void load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete goal.', 'error');
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {goals.length} savings goal{goals.length === 1 ? '' : 's'} ·{' '}
          {goals.filter((g) => g.completed).length} completed
        </p>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap w-fit"
        >
          <Plus className="h-4 w-4" />
          New Savings Goal
        </button>
      </div>

      {loading && goals.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : goals.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goals.map((goal) => (
            <div
              key={goal.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h2>
                      {goal.completed && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Target date: <span className="font-mono">{formatDisplayDate(goal.targetDate, user?.dateFormat)}</span>
                      {goal.completed ? ' · Completed' : ''}
                    </p>
                    {goal.description && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{goal.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(goal);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${goal.title}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(goal)}
                      aria-label={`Delete ${goal.title}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoney(goal.savedAmount, goal.currency)}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-medium text-teal-700 dark:text-teal-400">
                      {goal.progress}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        goal.completed ? 'bg-emerald-600' : 'bg-teal-700 dark:bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(100, goal.progress)}%` }}
                    />
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      Target: {formatMoney(goal.targetAmount, goal.currency)}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(goal.remaining, goal.currency)} remaining
                    </span>
                  </div>
                </div>

                {goal.contributions.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                      Recent Activity
                    </p>
                    <ul className="space-y-1 text-xs">
                      {goal.contributions.slice(0, 3).map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                          <span className="truncate">
                            {formatDisplayDate(c.date, user?.dateFormat)} · {c.note || (c.type === 'deposit' ? 'Contribution' : 'Withdrawal')}
                          </span>
                          <span
                            className={`font-mono tabular-nums shrink-0 ${
                              c.type === 'deposit'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {c.type === 'deposit' ? '+' : '-'}
                            {formatMoney(c.amount, goal.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAdjustGoal({ goal, type: 'deposit' })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Contribute
                </button>
                <button
                  type="button"
                  disabled={goal.savedAmount <= 0}
                  onClick={() => setAdjustGoal({ goal, type: 'withdrawal' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <MinusCircle className="h-3.5 w-3.5" />
                  Withdraw
                </button>
                <button
                  type="button"
                  onClick={() => void toggleCompleted(goal)}
                  className="ml-auto text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  {goal.completed ? 'Reopen' : 'Mark Completed'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={PiggyBank}
          title="No savings goals yet"
          description="Create a target such as an emergency fund, laptop, or tuition and log contributions as you save."
          actionLabel="Create Savings Goal"
          onAction={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      )}

      <SavingsGoalModal
        open={modalOpen}
        editingGoal={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          onDataChanged();
          void refreshNotificationsCount();
          void load();
        }}
      />

      <ContributionModal
        goal={adjustGoal?.goal || null}
        initialType={adjustGoal?.type || 'deposit'}
        onClose={() => setAdjustGoal(null)}
        onSaved={() => {
          onDataChanged();
          void refreshNotificationsCount();
          void load();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Savings Goal"
        description={`Are you sure you want to delete "${deleting?.title}" and its contribution log?`}
        confirmLabel="Delete"
        loading={busyDelete}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
