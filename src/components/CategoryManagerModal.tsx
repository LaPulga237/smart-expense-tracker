import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import type { Category, TransactionType } from '../types/finance';

interface CategoryManagerModalProps {
  open: boolean;
  type: TransactionType;
  categories: Category[];
  onClose: () => void;
  onChanged: () => void;
}

const COLOR_SWATCHES = ['#0f766e', '#0369a1', '#059669', '#d97706', '#dc2626', '#475569', '#334155', '#0284c7'];

export function CategoryManagerModal({
  open,
  type,
  categories,
  onClose,
  onChanged,
}: CategoryManagerModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#0f766e');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const list = categories.filter((c) => c.type === type);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    setBusy(true);
    try {
      await api.post('/api/categories', { name: name.trim(), type, color });
      setName('');
      showToast('Category added', 'success');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add category.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRename(id: string) {
    if (!editingName.trim()) return;
    setError('');
    setBusy(true);
    try {
      await api.put(`/api/categories/${id}`, { name: editingName.trim() });
      setEditingId(null);
      setEditingName('');
      showToast('Category renamed', 'success');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename category.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(cat: Category) {
    setError('');
    setBusy(true);
    try {
      const res = await api.delete<{ reassignedTo: string }>(`/api/categories/${cat.id}`);
      showToast(`Deleted "${cat.name}". Existing items moved to "${res.reassignedTo}".`, 'info');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-manager-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="cat-manager-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Manage {type === 'income' ? 'Income' : 'Expense'} Categories
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category manager"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New category name"
                maxLength={50}
                aria-label="New category name"
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Color:</span>
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    color === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 dark:ring-offset-slate-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </form>

          {error && (
            <p className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <ul className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {list.map((cat) => (
              <li key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                {editingId === cat.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      maxLength={50}
                      aria-label={`Rename ${cat.name}`}
                      className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleRename(cat.id)}
                      disabled={busy}
                      aria-label="Save category name"
                      className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate text-sm text-slate-900 dark:text-slate-100">{cat.name}</span>
                      {!cat.isDefault && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">Custom</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditingName(cat.name);
                        }}
                        aria-label={`Rename ${cat.name}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        disabled={busy || list.length <= 1}
                        aria-label={`Delete ${cat.name}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Deleting a category safely reassigns its existing transactions to Other so your history stays intact.
          </p>
        </div>
      </div>
    </div>
  );
}
