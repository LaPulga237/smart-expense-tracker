import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { evaluateAlertsForTransaction, evaluateBudgetAlerts } from '../services/notificationService';
import { badRequest, notFound } from '../utils/errors';
import { getMonthKey } from '../utils/finance';
import { transactionSchema, updateTransactionSchema } from '../validators/schemas';
import type { CurrencyCode, TransactionType } from '../models/types';

export async function listTransactions(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawType = req.query.type;
    const type: TransactionType | undefined =
      rawType === 'income' || rawType === 'expense' ? rawType : undefined;

    const rawCurrency = req.query.currency;
    const currency: CurrencyCode | undefined =
      rawCurrency === 'XAF' || rawCurrency === 'USD' || rawCurrency === 'EUR' || rawCurrency === 'GBP'
        ? rawCurrency
        : undefined;

    const result = await store.queryTransactions(req.user!.id, {
      type,
      currency,
      categoryId: typeof req.query.categoryId === 'string' && req.query.categoryId ? req.query.categoryId : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      startDate:
        typeof req.query.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.startDate)
          ? req.query.startDate
          : undefined,
      endDate:
        typeof req.query.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.endDate)
          ? req.query.endDate
          : undefined,
      sortBy: req.query.sortBy === 'amount' ? 'amount' : 'date',
      sortOrder: req.query.sortOrder === 'asc' ? 'asc' : 'desc',
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTransaction(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const tx = await store.findTransactionById(req.user!.id, String(req.params.id));
    if (!tx) throw notFound('Transaction not found.');
    res.json({ transaction: tx });
  } catch (err) {
    next(err);
  }
}

export async function createTransaction(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = transactionSchema.parse(req.body);
    const category = await store.findCategoryById(req.user!.id, parsed.categoryId);
    if (!category) {
      throw badRequest('Selected category was not found.');
    }
    if (category.type !== parsed.type) {
      throw badRequest(`Category "${category.name}" does not match transaction type "${parsed.type}".`);
    }

    const currency: CurrencyCode = parsed.currency || req.user!.currency;
    const transaction = await store.createTransaction({
      userId: req.user!.id,
      type: parsed.type,
      amount: parsed.amount,
      currency,
      categoryId: category.id,
      categoryName: category.name,
      description: parsed.description,
      notes: parsed.notes,
      date: parsed.date,
      paymentMethod: parsed.paymentMethod,
      receiptDataUrl: parsed.receiptDataUrl ?? null,
    });

    await evaluateAlertsForTransaction(
      req.user!.id,
      transaction.type,
      transaction.amount,
      transaction.categoryName,
      transaction.currency,
      transaction.date,
      transaction.id
    );

    res.status(201).json({ transaction });
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await store.findTransactionById(req.user!.id, id);
    if (!existing) throw notFound('Transaction not found.');

    const parsed = updateTransactionSchema.parse(req.body);
    const nextType = parsed.type ?? existing.type;
    let nextCategoryId = existing.categoryId;
    let nextCategoryName = existing.categoryName;

    if (parsed.categoryId !== undefined) {
      const cat = await store.findCategoryById(req.user!.id, parsed.categoryId);
      if (!cat) throw badRequest('Selected category was not found.');
      if (cat.type !== nextType) {
        throw badRequest(`Category "${cat.name}" does not match transaction type "${nextType}".`);
      }
      nextCategoryId = cat.id;
      nextCategoryName = cat.name;
    }

    const updated = await store.updateTransaction(req.user!.id, id, {
      ...parsed,
      type: nextType,
      categoryId: nextCategoryId,
      categoryName: nextCategoryName,
    });

    if (updated && updated.type === 'expense') {
      await evaluateBudgetAlerts(req.user!.id, getMonthKey(updated.date), updated.currency);
    }

    res.json({ transaction: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const deleted = await store.deleteTransaction(req.user!.id, id);
    if (!deleted) throw notFound('Transaction not found.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
