import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { evaluateBudgetAlerts } from '../services/notificationService';
import { badRequest, conflict, notFound } from '../utils/errors';
import { computeBudgetProgress } from '../utils/finance';
import { budgetSchema, updateBudgetSchema } from '../validators/schemas';
import type { CurrencyCode } from '../models/types';

export async function listBudgets(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const month =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : defaultMonth;

    const rawCurrency = req.query.currency;
    const currency: CurrencyCode =
      rawCurrency === 'XAF' || rawCurrency === 'USD' || rawCurrency === 'EUR' || rawCurrency === 'GBP'
        ? rawCurrency
        : req.user!.currency;

    const [budgets, transactions] = await Promise.all([
      store.listBudgets(req.user!.id, month, currency),
      store.listAllTransactions(req.user!.id),
    ]);

    const items = computeBudgetProgress(budgets, transactions, month, currency);
    const totalBudgeted = items
      .filter((i) => i.categoryId !== null)
      .reduce((sum, i) => sum + i.amount, 0);
    const overallBudget = items.find((i) => i.categoryId === null) ?? null;
    const totalSpent = overallBudget
      ? overallBudget.spent
      : transactions
          .filter((t) => t.type === 'expense' && t.currency === currency && t.date.startsWith(`${month}-`))
          .reduce((sum, t) => sum + t.amount, 0);

    res.json({
      month,
      currency,
      budgets: items,
      summary: {
        totalBudgeted: overallBudget ? overallBudget.amount : totalBudgeted,
        totalSpent,
        warningCount: items.filter((i) => i.status === 'warning').length,
        exceededCount: items.filter((i) => i.status === 'exceeded').length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createBudget(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = budgetSchema.parse(req.body);
    const currency: CurrencyCode = parsed.currency || req.user!.currency;
    let categoryName = 'Overall Monthly Budget';

    if (parsed.categoryId) {
      const cat = await store.findCategoryById(req.user!.id, parsed.categoryId);
      if (!cat || cat.type !== 'expense') {
        throw badRequest('Choose a valid expense category.');
      }
      categoryName = cat.name;
    }

    const dup = await store.findDuplicateBudget(req.user!.id, parsed.month, parsed.categoryId ?? null, currency);
    if (dup) {
      throw conflict(`A ${categoryName} budget already exists for ${parsed.month} in ${currency}.`);
    }

    const budget = await store.createBudget({
      userId: req.user!.id,
      month: parsed.month,
      categoryId: parsed.categoryId ?? null,
      categoryName,
      amount: parsed.amount,
      currency,
      alertThreshold: parsed.alertThreshold,
    });

    await evaluateBudgetAlerts(req.user!.id, budget.month, budget.currency);
    res.status(201).json({ budget });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await store.findBudgetById(req.user!.id, id);
    if (!existing) throw notFound('Budget not found.');

    const parsed = updateBudgetSchema.parse(req.body);
    const updated = await store.updateBudget(req.user!.id, id, parsed);
    if (updated) {
      await evaluateBudgetAlerts(req.user!.id, updated.month, updated.currency);
    }
    res.json({ budget: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await store.deleteBudget(req.user!.id, String(req.params.id));
    if (!deleted) throw notFound('Budget not found.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
