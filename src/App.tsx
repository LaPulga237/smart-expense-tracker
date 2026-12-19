/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { AppShell } from './layouts/AppShell';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { SavingsPage } from './pages/SavingsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionModal } from './components/TransactionModal';
import { TransactionDetailDrawer } from './components/TransactionDetailDrawer';
import { ConfirmDialog } from './components/ConfirmDialog';
import { api } from './services/api';
import type { Category, NavSection, Transaction, TransactionType } from './types/finance';

function Workspace() {
  const { user, loading, refreshNotificationsCount } = useAuth();
  const { showToast } = useToast();

  const [active, setActive] = useState<NavSection>('dashboard');
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const loadCategories = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get<{ categories: Category[] }>('/api/categories');
      setCategories(res.categories);
    } catch {
      // handled silently
    }
  }, [user]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const bumpRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
    void refreshNotificationsCount();
  }, [refreshNotificationsCount]);

  function openNewTransaction(type: TransactionType = 'expense') {
    setEditingTx(null);
    setTxModalType(type);
    setTxModalOpen(true);
  }

  function openEditTransaction(tx: Transaction) {
    setSelectedTx(null);
    setEditingTx(tx);
    setTxModalType(tx.type);
    setTxModalOpen(true);
  }

  async function confirmDeleteSelected() {
    if (!deletingTx) return;
    setBusyDelete(true);
    try {
      await api.delete(`/api/transactions/${deletingTx.id}`);
      showToast('Transaction deleted', 'success');
      setDeletingTx(null);
      setSelectedTx(null);
      bumpRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete transaction.', 'error');
    } finally {
      setBusyDelete(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            FinTrack <span className="text-teal-700 dark:text-teal-400">AI</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <AppShell
      active={active}
      onNavigate={setActive}
      onNewTransaction={openNewTransaction}
    >
      {active === 'dashboard' && (
        <DashboardPage
          refreshKey={refreshKey}
          onNavigate={setActive}
          onNewTransaction={openNewTransaction}
          onSelectTransaction={setSelectedTx}
        />
      )}
      {active === 'income' && (
        <TransactionsPage
          type="income"
          categories={categories}
          refreshKey={refreshKey}
          onCategoriesChanged={() => void loadCategories()}
          onDataChanged={bumpRefresh}
          onAdd={openNewTransaction}
          onEdit={openEditTransaction}
          onSelect={setSelectedTx}
        />
      )}
      {active === 'expenses' && (
        <TransactionsPage
          type="expense"
          categories={categories}
          refreshKey={refreshKey}
          onCategoriesChanged={() => void loadCategories()}
          onDataChanged={bumpRefresh}
          onAdd={openNewTransaction}
          onEdit={openEditTransaction}
          onSelect={setSelectedTx}
        />
      )}
      {active === 'budgets' && (
        <BudgetsPage
          categories={categories}
          refreshKey={refreshKey}
          onDataChanged={bumpRefresh}
        />
      )}
      {active === 'savings' && (
        <SavingsPage refreshKey={refreshKey} onDataChanged={bumpRefresh} />
      )}
      {active === 'reports' && <ReportsPage refreshKey={refreshKey} />}
      {active === 'ai' && <AiAssistantPage />}
      {active === 'notifications' && <NotificationsPage />}
      {active === 'settings' && <SettingsPage />}

      <TransactionModal
        open={txModalOpen}
        initialType={txModalType}
        editingTransaction={editingTx}
        categories={categories}
        onClose={() => setTxModalOpen(false)}
        onSaved={bumpRefresh}
      />

      <TransactionDetailDrawer
        transaction={selectedTx}
        dateFormat={user.dateFormat}
        onClose={() => setSelectedTx(null)}
        onEdit={openEditTransaction}
        onDelete={(tx) => setDeletingTx(tx)}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        description={`Are you sure you want to permanently delete "${deletingTx?.description}"?`}
        confirmLabel="Delete"
        loading={busyDelete}
        onConfirm={() => void confirmDeleteSelected()}
        onCancel={() => setDeletingTx(null)}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ToastProvider>
  );
}
