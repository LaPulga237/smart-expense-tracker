import { store } from '../repositories/store';

const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', color: '#059669' },
  { name: 'Freelance', color: '#0d9488' },
  { name: 'Business', color: '#0369a1' },
  { name: 'Investments', color: '#0f766e' },
  { name: 'Gifts', color: '#16a34a' },
  { name: 'Other income', color: '#64748b' },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food', color: '#0f766e' },
  { name: 'Transportation', color: '#0369a1' },
  { name: 'Housing', color: '#334155' },
  { name: 'Education', color: '#0d9488' },
  { name: 'Healthcare', color: '#dc2626' },
  { name: 'Entertainment', color: '#d97706' },
  { name: 'Shopping', color: '#475569' },
  { name: 'Utilities', color: '#0284c7' },
  { name: 'Communication', color: '#059669' },
  { name: 'Business', color: '#1e293b' },
  { name: 'Travel', color: '#b45309' },
  { name: 'Other', color: '#64748b' },
];

export async function seedDefaultCategoriesForUser(userId: string): Promise<void> {
  const existing = await store.listCategories(userId);
  if (existing.length > 0) return;

  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    await store.createCategory({
      userId,
      name: cat.name,
      type: 'income',
      color: cat.color,
      isDefault: true,
    });
  }

  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    await store.createCategory({
      userId,
      name: cat.name,
      type: 'expense',
      color: cat.color,
      isDefault: true,
    });
  }
}
