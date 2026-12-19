import type {
  BudgetRecord,
  CurrencyCode,
  PeriodOption,
  SavingsGoalRecord,
  TransactionRecord,
} from '../models/types';

export interface DateRange {
  start: string; // YYYY-MM-DD inclusive
  end: string;   // YYYY-MM-DD inclusive
  label: string;
}

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function resolvePeriodRange(
  period: PeriodOption,
  customStart?: string,
  customEnd?: string,
  referenceDate: Date = new Date()
): DateRange {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const today = toIsoDate(ref);

  switch (period) {
    case 'today':
      return { start: today, end: today, label: 'Today' };
    case 'week': {
      const dayOfWeek = ref.getDay(); // 0=Sun
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const monday = new Date(ref);
      monday.setDate(ref.getDate() - diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      return { start: toIsoDate(monday), end: toIsoDate(sunday), label: 'This Week' };
    }
    case 'last_month': {
      const start = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
      const end = new Date(ref.getFullYear(), ref.getMonth(), 0);
      return { start: toIsoDate(start), end: toIsoDate(end), label: 'Last Month' };
    }
    case 'year': {
      const start = new Date(ref.getFullYear(), 0, 1);
      const end = new Date(ref.getFullYear(), 11, 31);
      return { start: toIsoDate(start), end: toIsoDate(end), label: `${ref.getFullYear()}` };
    }
    case 'custom': {
      if (customStart && customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customStart) && /^\d{4}-\d{2}-\d{2}$/.test(customEnd)) {
        const start = customStart <= customEnd ? customStart : customEnd;
        const end = customStart <= customEnd ? customEnd : customStart;
        return { start, end, label: `${start} – ${end}` };
      }
      // Fall back to current month if custom range incomplete
      const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
      return { start: toIsoDate(start), end: toIsoDate(end), label: 'This Month' };
    }
    case 'month':
    default: {
      const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
      return { start: toIsoDate(start), end: toIsoDate(end), label: 'This Month' };
    }
  }
}

export function roundMoney(amount: number, currency: CurrencyCode): number {
  const factor = currency === 'XAF' ? 1 : 100;
  return Math.round((amount + Number.EPSILON) * factor) / factor;
}

export function filterTransactionsByCurrencyAndRange(
  transactions: TransactionRecord[],
  currency: CurrencyCode,
  range: DateRange
): TransactionRecord[] {
  return transactions.filter(
    (tx) => tx.currency === currency && tx.date >= range.start && tx.date <= range.end
  );
}

export function computeSummaryMetrics(
  allTransactions: TransactionRecord[],
  currency: CurrencyCode,
  range: DateRange
) {
  const scopedAll = allTransactions.filter((tx) => tx.currency === currency);
  const allTimeIncome = scopedAll
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const allTimeExpenses = scopedAll
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const periodTxs = scopedAll.filter((tx) => tx.date >= range.start && tx.date <= range.end);
  const totalIncome = periodTxs
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalExpenses = periodTxs
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const savingsAmount = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round((savingsAmount / totalIncome) * 1000) / 10 : 0;
  const availableBalance = allTimeIncome - allTimeExpenses;

  return {
    currency,
    range,
    availableBalance: roundMoney(availableBalance, currency),
    totalIncome: roundMoney(totalIncome, currency),
    totalExpenses: roundMoney(totalExpenses, currency),
    savingsAmount: roundMoney(savingsAmount, currency),
    savingsRate,
    transactionCount: periodTxs.length,
    periodTxs,
  };
}

export function computeCategoryBreakdown(
  transactions: TransactionRecord[],
  type: 'expense' | 'income',
  currency: CurrencyCode,
  colorMap: Map<string, string> = new Map()
) {
  const filtered = transactions.filter((tx) => tx.type === type && tx.currency === currency);
  const totals = new Map<string, { categoryId: string; categoryName: string; amount: number; count: number }>();

  for (const tx of filtered) {
    const key = tx.categoryName.toLowerCase();
    const existing = totals.get(key);
    if (existing) {
      existing.amount += tx.amount;
      existing.count += 1;
    } else {
      totals.set(key, {
        categoryId: tx.categoryId,
        categoryName: tx.categoryName,
        amount: tx.amount,
        count: 1,
      });
    }
  }

  const grandTotal = filtered.reduce((sum, tx) => sum + tx.amount, 0);
  const palette = ['#0f766e', '#0369a1', '#475569', '#d97706', '#dc2626', '#059669', '#64748b', '#0d9488'];

  return Array.from(totals.values())
    .sort((a, b) => b.amount - a.amount)
    .map((entry, idx) => ({
      categoryId: entry.categoryId,
      categoryName: entry.categoryName,
      amount: roundMoney(entry.amount, currency),
      count: entry.count,
      percentage: grandTotal > 0 ? Math.round((entry.amount / grandTotal) * 1000) / 10 : 0,
      color: colorMap.get(entry.categoryId) || palette[idx % palette.length],
    }));
}

export function computeMonthlySeries(
  transactions: TransactionRecord[],
  currency: CurrencyCode,
  year: number
) {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const series = labels.map((label, idx) => ({
    month: `${year}-${String(idx + 1).padStart(2, '0')}`,
    label,
    income: 0,
    expenses: 0,
    savings: 0,
  }));

  for (const tx of transactions) {
    if (tx.currency !== currency) continue;
    if (!tx.date.startsWith(`${year}-`)) continue;
    const monthIdx = Number(tx.date.slice(5, 7)) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    if (tx.type === 'income') {
      series[monthIdx].income += tx.amount;
    } else {
      series[monthIdx].expenses += tx.amount;
    }
  }

  return series.map((row) => {
    const income = roundMoney(row.income, currency);
    const expenses = roundMoney(row.expenses, currency);
    return {
      ...row,
      income,
      expenses,
      savings: roundMoney(income - expenses, currency),
    };
  });
}

export function computeBudgetProgress(
  budgets: BudgetRecord[],
  transactions: TransactionRecord[],
  month: string,
  currency: CurrencyCode
) {
  const monthExpenses = transactions.filter(
    (tx) => tx.type === 'expense' && tx.currency === currency && tx.date.startsWith(`${month}-`)
  );

  return budgets
    .filter((b) => b.month === month && b.currency === currency)
    .map((budget) => {
      const spent = budget.categoryId
        ? monthExpenses
            .filter(
              (tx) =>
                tx.categoryId === budget.categoryId ||
                tx.categoryName.toLowerCase() === budget.categoryName.toLowerCase()
            )
            .reduce((sum, tx) => sum + tx.amount, 0)
        : monthExpenses.reduce((sum, tx) => sum + tx.amount, 0);

      const roundedSpent = roundMoney(spent, currency);
      const remaining = roundMoney(budget.amount - roundedSpent, currency);
      const utilization = budget.amount > 0 ? Math.round((roundedSpent / budget.amount) * 1000) / 10 : 0;
      const status: 'on_track' | 'warning' | 'exceeded' =
        utilization >= 100 ? 'exceeded' : utilization >= budget.alertThreshold ? 'warning' : 'on_track';

      return {
        ...budget,
        spent: roundedSpent,
        remaining,
        utilization,
        status,
      };
    });
}

export function computeSavingsGoalMetrics(goal: SavingsGoalRecord) {
  const remaining = roundMoney(Math.max(0, goal.targetAmount - goal.savedAmount), goal.currency);
  const progress = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 1000) / 10) : 0;
  return {
    ...goal,
    remaining,
    progress,
  };
}

export function buildFinancialHealthStatus(params: {
  totalIncome: number;
  totalExpenses: number;
  savingsRate: number;
  exceededBudgets: number;
  warningBudgets: number;
  currency: CurrencyCode;
}): {
  status: 'strong' | 'steady' | 'caution' | 'attention' | 'empty';
  headline: string;
  guidance: string;
} {
  const { totalIncome, totalExpenses, savingsRate, exceededBudgets, warningBudgets } = params;
  if (totalIncome === 0 && totalExpenses === 0) {
    return {
      status: 'empty',
      headline: 'No activity recorded in this period',
      guidance: 'Log your first income or expense to generate real-time cash flow and budget guidance.',
    };
  }
  if (exceededBudgets > 0 || (totalIncome > 0 && totalExpenses > totalIncome)) {
    return {
      status: 'attention',
      headline: 'Spending exceeds plan',
      guidance:
        exceededBudgets > 0
          ? `${exceededBudgets} budget${exceededBudgets > 1 ? 's' : ''} exceeded this month. Review discretionary categories to restore balance.`
          : 'Expenses are higher than income in this period. Consider pausing non-essential purchases.',
    };
  }
  if (warningBudgets > 0 || (totalIncome > 0 && savingsRate < 10)) {
    return {
      status: 'caution',
      headline: 'Approaching budget limits',
      guidance:
        warningBudgets > 0
          ? `${warningBudgets} budget${warningBudgets > 1 ? 's' : ''} near limit. Monitor upcoming spending closely.`
          : 'Your savings rate is below 10%. Small cuts to recurring expenses can lift monthly reserves.',
    };
  }
  if (savingsRate >= 20) {
    return {
      status: 'strong',
      headline: 'Healthy cash flow surplus',
      guidance: `You are retaining ${savingsRate.toFixed(1)}% of income with all active budgets within limits.`,
    };
  }
  return {
    status: 'steady',
    headline: 'Balanced finances',
    guidance: `Cash flow is positive with a ${savingsRate.toFixed(1)}% savings rate. Consider assigning surplus funds to a savings goal.`,
  };
}
