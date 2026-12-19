import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import {
  buildFinancialHealthStatus,
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeMonthlySeries,
  computeSummaryMetrics,
  resolvePeriodRange,
} from '../utils/finance';
import type { CurrencyCode, PeriodOption } from '../models/types';

function parseCurrency(raw: unknown, fallback: CurrencyCode): CurrencyCode {
  if (raw === 'XAF' || raw === 'USD' || raw === 'EUR' || raw === 'GBP') return raw;
  return fallback;
}

function parsePeriod(raw: unknown): PeriodOption {
  if (
    raw === 'today' ||
    raw === 'week' ||
    raw === 'month' ||
    raw === 'last_month' ||
    raw === 'year' ||
    raw === 'custom'
  ) {
    return raw;
  }
  return 'month';
}

export async function getSummaryReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const currency = parseCurrency(req.query.currency, user.currency);
    const period = parsePeriod(req.query.period);
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const range = resolvePeriodRange(period, startDate, endDate, now);

    const [transactions, categories, budgets, goals] = await Promise.all([
      store.listAllTransactions(user.id),
      store.listCategories(user.id),
      store.listBudgets(user.id, currentMonth, currency),
      store.listSavingsGoals(user.id),
    ]);

    const summary = computeSummaryMetrics(transactions, currency, range);
    const colorMap = new Map(categories.map((c) => [c.id, c.color]));
    const expenseBreakdown = computeCategoryBreakdown(summary.periodTxs, 'expense', currency, colorMap);
    const incomeBreakdown = computeCategoryBreakdown(summary.periodTxs, 'income', currency, colorMap);
    const monthlySeries = computeMonthlySeries(transactions, currency, now.getFullYear());
    const budgetProgress = computeBudgetProgress(budgets, transactions, currentMonth, currency);

    const health = buildFinancialHealthStatus({
      totalIncome: summary.totalIncome,
      totalExpenses: summary.totalExpenses,
      savingsRate: summary.savingsRate,
      exceededBudgets: budgetProgress.filter((b) => b.status === 'exceeded').length,
      warningBudgets: budgetProgress.filter((b) => b.status === 'warning').length,
      currency,
    });

    const recentTransactions = transactions
      .filter((t) => t.currency === currency)
      .slice(0, 8);

    const activeCurrencies = Array.from(
      new Set([user.currency, ...transactions.map((t) => t.currency)])
    );

    const totalSavedInGoals = goals
      .filter((g) => g.currency === currency)
      .reduce((sum, g) => sum + g.savedAmount, 0);

    res.json({
      currency,
      period,
      range: summary.range,
      availableBalance: summary.availableBalance,
      totalIncome: summary.totalIncome,
      totalExpenses: summary.totalExpenses,
      savingsAmount: summary.savingsAmount,
      savingsRate: summary.savingsRate,
      transactionCount: summary.transactionCount,
      totalSavedInGoals,
      expenseBreakdown,
      incomeBreakdown,
      monthlySeries,
      budgetProgress,
      health,
      recentTransactions,
      activeCurrencies,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const currency = parseCurrency(req.query.currency, user.currency);
    const year = Math.min(2100, Math.max(2000, Number(req.query.year) || new Date().getFullYear()));
    const transactions = await store.listAllTransactions(user.id);
    const series = computeMonthlySeries(transactions, currency, year);

    const totals = series.reduce(
      (acc, m) => ({
        income: acc.income + m.income,
        expenses: acc.expenses + m.expenses,
        savings: acc.savings + m.savings,
      }),
      { income: 0, expenses: 0, savings: 0 }
    );

    res.json({
      currency,
      year,
      series,
      totals: {
        ...totals,
        savingsRate: totals.income > 0 ? Math.round((totals.savings / totals.income) * 1000) / 10 : 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCategoriesReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const currency = parseCurrency(req.query.currency, user.currency);
    const period = parsePeriod(req.query.period || 'year');
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
    const range = resolvePeriodRange(period, startDate, endDate);

    const [transactions, categories] = await Promise.all([
      store.listAllTransactions(user.id),
      store.listCategories(user.id),
    ]);

    const colorMap = new Map(categories.map((c) => [c.id, c.color]));
    const scoped = transactions.filter(
      (t) => t.currency === currency && t.date >= range.start && t.date <= range.end
    );

    res.json({
      currency,
      range,
      expenses: computeCategoryBreakdown(scoped, 'expense', currency, colorMap),
      income: computeCategoryBreakdown(scoped, 'income', currency, colorMap),
    });
  } catch (err) {
    next(err);
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function exportReportCsv(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const currency = parseCurrency(req.query.currency, user.currency);
    const year = Math.min(2100, Math.max(2000, Number(req.query.year) || new Date().getFullYear()));
    const transactions = await store.listAllTransactions(user.id);
    const filtered = transactions.filter(
      (t) => t.currency === currency && t.date.startsWith(`${year}-`)
    );

    const header = ['Date', 'Type', 'Category', 'Description', 'Payment Method', 'Amount', 'Currency', 'Notes'];
    const rows = filtered.map((t) => [
      t.date,
      t.type,
      t.categoryName,
      t.description,
      t.paymentMethod,
      t.amount,
      t.currency,
      t.notes || '',
    ]);

    const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="fintrack-report-${year}-${currency}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
