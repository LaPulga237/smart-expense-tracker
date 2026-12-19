import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFinancialHealthStatus,
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeMonthlySeries,
  computeSavingsGoalMetrics,
  computeSummaryMetrics,
  resolvePeriodRange,
} from './finance';
import type { BudgetRecord, SavingsGoalRecord, TransactionRecord } from '../models/types';

function makeTx(overrides: Partial<TransactionRecord>): TransactionRecord {
  return {
    id: overrides.id || 't1',
    userId: overrides.userId || 'u1',
    type: overrides.type || 'expense',
    amount: overrides.amount ?? 1000,
    currency: overrides.currency || 'XAF',
    categoryId: overrides.categoryId || 'cat-food',
    categoryName: overrides.categoryName || 'Food',
    description: overrides.description || 'Sample',
    notes: '',
    date: overrides.date || '2026-12-10',
    paymentMethod: 'cash',
    receiptDataUrl: null,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };
}

test('resolvePeriodRange handles today, month, last_month, and year', () => {
  const ref = new Date(2026, 11, 19); // 2026-12-19
  assert.deepEqual(resolvePeriodRange('today', undefined, undefined, ref), {
    start: '2026-12-19',
    end: '2026-12-19',
    label: 'Today',
  });
  assert.deepEqual(resolvePeriodRange('month', undefined, undefined, ref), {
    start: '2026-12-01',
    end: '2026-12-31',
    label: 'This Month',
  });
  assert.deepEqual(resolvePeriodRange('last_month', undefined, undefined, ref), {
    start: '2026-11-01',
    end: '2026-11-30',
    label: 'Last Month',
  });
  assert.deepEqual(resolvePeriodRange('year', undefined, undefined, ref), {
    start: '2026-01-01',
    end: '2026-12-31',
    label: '2026',
  });
});

test('computeSummaryMetrics isolates currency and computes savings rate accurately', () => {
  const txs: TransactionRecord[] = [
    makeTx({ id: '1', type: 'income', amount: 500000, currency: 'XAF', date: '2026-12-05' }),
    makeTx({ id: '2', type: 'expense', amount: 150000, currency: 'XAF', date: '2026-12-10' }),
    makeTx({ id: '3', type: 'income', amount: 2000, currency: 'USD', date: '2026-12-10' }),
    makeTx({ id: '4', type: 'income', amount: 100000, currency: 'XAF', date: '2026-11-10' }),
  ];
  const range = { start: '2026-12-01', end: '2026-12-31', label: 'This Month' };
  const summary = computeSummaryMetrics(txs, 'XAF', range);

  assert.equal(summary.totalIncome, 500000);
  assert.equal(summary.totalExpenses, 150000);
  assert.equal(summary.savingsAmount, 350000);
  assert.equal(summary.savingsRate, 70);
  assert.equal(summary.availableBalance, 450000); // includes Nov XAF, excludes USD
});

test('computeBudgetProgress calculates exact utilization, remaining, and warning/exceeded status', () => {
  const budgets: BudgetRecord[] = [
    {
      id: 'b1',
      userId: 'u1',
      month: '2026-12',
      categoryId: 'cat-food',
      categoryName: 'Food',
      amount: 100000,
      currency: 'XAF',
      alertThreshold: 80,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'b2',
      userId: 'u1',
      month: '2026-12',
      categoryId: 'cat-transport',
      categoryName: 'Transportation',
      amount: 50000,
      currency: 'XAF',
      alertThreshold: 80,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const txs: TransactionRecord[] = [
    makeTx({ id: '1', categoryId: 'cat-food', categoryName: 'Food', amount: 75000, date: '2026-12-03' }),
    makeTx({ id: '2', categoryId: 'cat-transport', categoryName: 'Transportation', amount: 55000, date: '2026-12-06' }),
    makeTx({ id: '3', categoryId: 'cat-food', categoryName: 'Food', amount: 50000, currency: 'USD', date: '2026-12-06' }),
  ];

  const progress = computeBudgetProgress(budgets, txs, '2026-12', 'XAF');
  assert.equal(progress[0].spent, 75000);
  assert.equal(progress[0].remaining, 25000);
  assert.equal(progress[0].utilization, 75);
  assert.equal(progress[0].status, 'on_track');

  assert.equal(progress[1].spent, 55000);
  assert.equal(progress[1].remaining, -5000);
  assert.equal(progress[1].utilization, 110);
  assert.equal(progress[1].status, 'exceeded');
});

test('computeCategoryBreakdown sorts descending and percentages sum accurately', () => {
  const txs: TransactionRecord[] = [
    makeTx({ id: '1', categoryId: 'c1', categoryName: 'Food', amount: 60000 }),
    makeTx({ id: '2', categoryId: 'c2', categoryName: 'Housing', amount: 140000 }),
  ];
  const breakdown = computeCategoryBreakdown(txs, 'expense', 'XAF');
  assert.equal(breakdown[0].categoryName, 'Housing');
  assert.equal(breakdown[0].percentage, 70);
  assert.equal(breakdown[1].categoryName, 'Food');
  assert.equal(breakdown[1].percentage, 30);
});

test('computeMonthlySeries and savings goal metrics work cleanly', () => {
  const txs: TransactionRecord[] = [
    makeTx({ id: '1', type: 'income', amount: 300000, date: '2026-01-10' }),
    makeTx({ id: '2', type: 'expense', amount: 100000, date: '2026-01-15' }),
  ];
  const series = computeMonthlySeries(txs, 'XAF', 2026);
  assert.equal(series.length, 12);
  assert.equal(series[0].savings, 200000);

  const goal: SavingsGoalRecord = {
    id: 'g1',
    userId: 'u1',
    title: 'Buy a laptop',
    description: '',
    targetAmount: 500000,
    savedAmount: 200000,
    currency: 'XAF',
    targetDate: '2027-06-01',
    completed: false,
    contributions: [],
    createdAt: '',
    updatedAt: '',
  };
  const metrics = computeSavingsGoalMetrics(goal);
  assert.equal(metrics.remaining, 300000);
  assert.equal(metrics.progress, 40);

  const health = buildFinancialHealthStatus({
    totalIncome: 500000,
    totalExpenses: 200000,
    savingsRate: 60,
    exceededBudgets: 0,
    warningBudgets: 0,
    currency: 'XAF',
  });
  assert.equal(health.status, 'strong');
});
