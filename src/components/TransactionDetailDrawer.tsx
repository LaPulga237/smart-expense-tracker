import React from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import type { DateFormatOption, Transaction } from '../types/finance';
import { formatDisplayDate, formatMoney, PAYMENT_METHOD_LABELS } from '../utils/format';

interface TransactionDetailDrawerProps {
  transaction: Transaction | null;
  dateFormat: DateFormatOption;
  onClose: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function TransactionDetailDrawer({
  transaction,
  dateFormat,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailDrawerProps) {
  if (!transaction) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-detail-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="tx-detail-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Transaction Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {transaction.type === 'income' ? 'Income' : 'Expense'} · {transaction.categoryName}
            </p>
            <p
              className={`mt-1 text-3xl font-semibold font-mono tabular-nums ${
                transaction.type === 'income'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {transaction.type === 'income' ? '+' : '-'}
              {formatMoney(transaction.amount, transaction.currency)}
            </p>
            <p className="mt-2 text-base font-medium text-slate-800 dark:text-slate-200">
              {transaction.description}
            </p>
          </div>

          <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800 text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-slate-500 dark:text-slate-400">Date</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatDisplayDate(transaction.date, dateFormat)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500 dark:text-slate-400">Category</dt>
              <dd className="text-slate-900 dark:text-slate-100">{transaction.categoryName}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500 dark:text-slate-400">Payment Method</dt>
              <dd className="text-slate-900 dark:text-slate-100">
                {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500 dark:text-slate-400">Currency</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">{transaction.currency}</dd>
            </div>
          </dl>

          {transaction.notes && (
            <div>
              <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Notes</h3>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {transaction.notes}
              </p>
            </div>
          )}

          {transaction.receiptDataUrl && (
            <div>
              <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Attached Receipt</h3>
              <img
                src={transaction.receiptDataUrl}
                alt={`Receipt for ${transaction.description}`}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 object-contain max-h-80 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={() => onEdit(transaction)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(transaction)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
