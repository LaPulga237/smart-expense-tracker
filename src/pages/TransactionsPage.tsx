import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FolderCog,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CategoryManagerModal } from '../components/CategoryManagerModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import type {
  Category,
  PaginatedTransactions,
  Transaction,
  TransactionType,
} from '../types/finance';
import {
  formatDisplayDate,
  formatMoney,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';

interface TransactionsPageProps {
  type: TransactionType;
  categories: Category[];
  refreshKey: number;
  onCategoriesChanged: () => void;
  onDataChanged: () => void;
  onAdd: (type: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
  onSelect: (tx: Transaction) => void;
}

export function TransactionsPage({
  type,
  categories,
  refreshKey,
  onCategoriesChanged,
  onDataChanged,
  onAdd,
  onEdit,
  onSelect,
}: TransactionsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedTransactions | null>(null);
  const [loading, setLoading] = useState(true);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const typeCategories = categories.filter((c) => c.type === type);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type,
        page: String(page),
        limit: '15',
        sortBy,
        sortOrder,
      });
      if (search.trim()) params.set('search', search.trim());
      if (categoryId) params.set('categoryId', categoryId);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const data = await api.get<PaginatedTransactions>(`/api/transactions?${params.toString()}`);
      setResult(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [type, page, sortBy, sortOrder, search, categoryId, startDate, endDate, showToast]);

  useEffect(() => {
    setPage(1);
  }, [type, search, categoryId, startDate, endDate, sortBy, sortOrder]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function confirmDelete() {
    if (!deletingTx) return;
    setDeleting(true);
    try {
      await api.delete(`/api/transactions/${deletingTx.id}`);
      showToast('Transaction deleted', 'success');
      setDeletingTx(null);
      onDataChanged();
      void load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete transaction.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  function toggleSort(column: 'date' | 'amount') {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  }

  const primaryCurrency = user?.currency || 'XAF';
  const allSameCurrency =
    result && result.items.every((i) => i.currency === (result.items[0]?.currency || primaryCurrency));

  return (
    <div className="space-y-5">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {result ? `${result.total} ${type === 'income' ? 'income' : 'expense'} record${result.total === 1 ? '' : 's'}` : 'Loading...'}
            {result && result.items.length > 0 && allSameCurrency && (
              <>
                {' · '}
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatMoney(result.totalAmount, result.items[0].currency)}
                </span>{' '}
                matching
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCatManagerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FolderCog className="h-4 w-4" />
            Categories
          </button>
          <button
            type="button"
            onClick={() => onAdd(type)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add {type === 'income' ? 'Income' : 'Expense'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, category, or notes..."
            aria-label="Search transactions"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="">All Categories</option>
          {typeCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="Filter from date"
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="Filter to date"
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Data Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loading && !result ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : result && result.items.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        Date
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('amount')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        Amount
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {result.items.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => onSelect(tx)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {tx.description}
                          </span>
                          {tx.receiptDataUrl && (
                            <Paperclip
                              className="h-3.5 w-3.5 text-slate-400 shrink-0"
                              aria-label="Receipt attached"
                            />
                          )}
                        </div>
                        {tx.notes && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                            {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {tx.categoryName}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(tx.date, user?.dateFormat)}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatMoney(tx.amount, tx.currency)}
                      </td>
                      <td
                        className="px-5 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            aria-label={`Edit ${tx.description}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTx(tx)}
                            aria-label={`Delete ${tx.description}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {result.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Page {result.page} of {result.totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={result.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={result.page >= result.totalPages}
                    onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                    aria-label="Next page"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={Wallet}
              title={`No ${type} records found`}
              description={
                search || categoryId || startDate || endDate
                  ? 'Try adjusting or clearing your filters to see matching records.'
                  : `Add your first ${type} entry to start tracking and analyzing your cash flow.`
              }
              actionLabel={
                search || categoryId || startDate || endDate
                  ? 'Clear Filters'
                  : `Add ${type === 'income' ? 'Income' : 'Expense'}`
              }
              onAction={
                search || categoryId || startDate || endDate
                  ? () => {
                      setSearch('');
                      setCategoryId('');
                      setStartDate('');
                      setEndDate('');
                    }
                  : () => onAdd(type)
              }
            />
          </div>
        )}
      </div>

      <CategoryManagerModal
        open={catManagerOpen}
        type={type}
        categories={categories}
        onClose={() => setCatManagerOpen(false)}
        onChanged={() => {
          onCategoriesChanged();
          void load();
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        description={`Are you sure you want to permanently delete "${deletingTx?.description}"? Dashboard totals and budget utilization will recalculate immediately.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingTx(null)}
      />
    </div>
  );
}
