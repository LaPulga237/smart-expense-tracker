import { store } from '../repositories/store';
import type { CurrencyCode, SavingsGoalRecord } from '../models/types';
import { formatCurrencyValue } from '../utils/currency';
import { computeBudgetProgress, getMonthKey } from '../utils/finance';

export async function evaluateBudgetAlerts(
  userId: string,
  month: string,
  currency: CurrencyCode
): Promise<void> {
  const user = await store.findUserById(userId);
  if (!user) return;
  const prefs = user.notificationPreferences;

  const [budgets, transactions] = await Promise.all([
    store.listBudgets(userId, month, currency),
    store.listAllTransactions(userId),
  ]);

  if (budgets.length === 0) return;
  const progressList = computeBudgetProgress(budgets, transactions, month, currency);

  for (const item of progressList) {
    if (item.status === 'exceeded' && prefs.budgetExceeded) {
      await store.createNotification({
        userId,
        type: 'budget_exceeded',
        title: `Budget exceeded: ${item.categoryName}`,
        message: `You spent ${formatCurrencyValue(item.spent, currency)} of your ${formatCurrencyValue(
          item.amount,
          currency
        )} ${month} budget (${item.utilization}%).`,
        read: false,
        dedupeKey: `budget_exceeded:${item.id}:${month}:${currency}`,
      });
    } else if (item.status === 'warning' && prefs.budgetWarnings) {
      await store.createNotification({
        userId,
        type: 'budget_warning',
        title: `Approaching budget limit: ${item.categoryName}`,
        message: `You reached ${item.utilization}% of your ${formatCurrencyValue(
          item.amount,
          currency
        )} ${month} budget. ${formatCurrencyValue(Math.max(0, item.remaining), currency)} left.`,
        read: false,
        dedupeKey: `budget_warning:${item.id}:${month}:${currency}`,
      });
    }
  }
}

export async function evaluateUnusualSpending(
  userId: string,
  amount: number,
  categoryName: string,
  currency: CurrencyCode,
  date: string,
  transactionId: string
): Promise<void> {
  const user = await store.findUserById(userId);
  if (!user || !user.notificationPreferences.unusualSpending) return;

  const allTxs = await store.listAllTransactions(userId);
  const peerExpenses = allTxs.filter(
    (t) =>
      t.id !== transactionId &&
      t.type === 'expense' &&
      t.currency === currency &&
      t.categoryName.toLowerCase() === categoryName.toLowerCase()
  );

  if (peerExpenses.length < 3) return;
  const avg = peerExpenses.reduce((s, t) => s + t.amount, 0) / peerExpenses.length;
  if (amount > avg * 2.5 && amount > 0) {
    await store.createNotification({
      userId,
      type: 'unusual_spending',
      title: `Unusual expense in ${categoryName}`,
      message: `${formatCurrencyValue(amount, currency)} on ${date} is over 2.5× your usual ${formatCurrencyValue(
        avg,
        currency
      )} average for ${categoryName}.`,
      read: false,
      dedupeKey: `unusual:${transactionId}`,
    });
  }
}

export async function evaluateSavingsMilestones(
  userId: string,
  goal: SavingsGoalRecord
): Promise<void> {
  const user = await store.findUserById(userId);
  if (!user || !user.notificationPreferences.savingsMilestones) return;

  const pct = goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;
  const milestones = [100, 75, 50];
  for (const m of milestones) {
    if (pct >= m) {
      await store.createNotification({
        userId,
        type: 'savings_milestone',
        title: m === 100 ? `Goal reached: ${goal.title}` : `${m}% milestone: ${goal.title}`,
        message: `You have saved ${formatCurrencyValue(goal.savedAmount, goal.currency)} toward your ${formatCurrencyValue(
          goal.targetAmount,
          goal.currency
        )} target.`,
        read: false,
        dedupeKey: `savings:${goal.id}:${m}`,
      });
      break;
    }
  }
}

export async function evaluateAlertsForTransaction(
  userId: string,
  type: 'income' | 'expense',
  amount: number,
  categoryName: string,
  currency: CurrencyCode,
  date: string,
  transactionId: string
): Promise<void> {
  if (type !== 'expense') return;
  const month = getMonthKey(date);
  await Promise.all([
    evaluateBudgetAlerts(userId, month, currency),
    evaluateUnusualSpending(userId, amount, categoryName, currency, date, transactionId),
  ]);
}
