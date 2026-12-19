import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ChartTooltip } from '../components/ChartTooltip';
import { EmptyState } from '../components/EmptyState';
import type { CurrencyCode, NavSection, PeriodOption, SummaryReport, Transaction } from '../types/finance';
import {
  CURRENCIES,
  formatCompactMoney,
  formatDisplayDate,
  formatMoney,
} from '../utils/format';

interface DashboardPageProps {
  refreshKey: number;
  onNavigate: (section: NavSection) => void;
  onNewTransaction: (type?: 'income' | 'expense') => void;
  onSelectTransaction: (tx: Transaction) => void;
}

const PERIOD_OPTIONS: Array<{ value: PeriodOption; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
];

export function DashboardPage({
  refreshKey,
  onNavigate,
  onNewTransaction,
  onSelectTransaction,
}: DashboardPageProps) {
  const { user } = useAuth();
  const [period, setPeriod] = useState<PeriodOption>('month');
  const [currency, setCurrency] = useState<CurrencyCode>(user?.currency || 'XAF');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState<SummaryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.currency) setCurrency(user.currency);
  }, [user?.currency]);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ period, currency });
      if (period === 'custom' && customStart && customEnd) {
        params.set('startDate', customStart);
        params.set('endDate', customEnd);
      }
      const res = await api.get<SummaryReport>(`/api/reports/summary?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [period, currency, customStart, customEnd]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary, refreshKey]);

  const activeCurrency = data?.currency || currency;

  return (
    <div className="space-y-6">
      {/* Toolbar: period selector & currency filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1 w-full sm:w-fit">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPeriod(opt.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium text-center transition-colors whitespace-nowrap shrink-0 ${
                period === opt.value
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          {period === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                aria-label="End date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          )}
          <select
            aria-label="Display currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {[
          {
            label: 'Available Balance',
            value: data ? formatMoney(data.availableBalance, activeCurrency) : '—',
            meta: 'All-time net balance',
            tone: 'neutral',
          },
          {
            label: 'Total Income',
            value: data ? formatMoney(data.totalIncome, activeCurrency) : '—',
            meta: data?.range.label || 'Selected period',
            tone: 'positive',
          },
          {
            label: 'Total Expenses',
            value: data ? formatMoney(data.totalExpenses, activeCurrency) : '—',
            meta: data ? `${data.transactionCount} transactions` : 'Selected period',
            tone: 'negative',
          },
          {
            label: 'Net Savings',
            value: data ? formatMoney(data.savingsAmount, activeCurrency) : '—',
            meta: 'Income minus expenses',
            tone: data && data.savingsAmount < 0 ? 'negative' : 'neutral',
          },
          {
            label: 'Savings Rate',
            value: data ? `${data.savingsRate.toFixed(1)}%` : '—',
            meta: data ? `Goals saved: ${formatCompactMoney(data.totalSavedInGoals, activeCurrency)}` : 'Target: 20%+',
            tone: data && data.savingsRate >= 20 ? 'positive' : 'neutral',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            {loading && !data ? (
              <div className="mt-2 h-7 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            ) : (
              <p
                className={`mt-2 text-xl font-semibold font-mono tabular-nums tracking-tight ${
                  kpi.tone === 'positive'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : kpi.tone === 'negative'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {kpi.value}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{kpi.meta}</p>
          </div>
        ))}
      </div>

      {/* Financial Health Summary */}
      {data && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4">
          <div className="flex items-start gap-3">
            {data.health.status === 'attention' || data.health.status === 'caution' ? (
              <AlertTriangle
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  data.health.status === 'attention'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
            ) : data.health.status === 'strong' || data.health.status === 'steady' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <TrendingUp className="h-5 w-5 shrink-0 mt-0.5 text-slate-400" />
            )}
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {data.health.headline}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {data.health.guidance}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
          >
            Ask AI Assistant
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Income vs. Expenses
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly comparison ({new Date().getFullYear()}) in {activeCurrency}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              View reports
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlySeries || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactMoney(Number(v), activeCurrency)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip content={<ChartTooltip currency={activeCurrency} />} />
                <Bar dataKey="income" name="Income" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
                <Bar dataKey="expenses" name="Expenses" fill="#94a3b8" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Expense Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {data?.range.label || 'Selected period'}
            </p>
          </div>
          {data && data.expenseBreakdown.length > 0 ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseBreakdown}
                      dataKey="amount"
                      nameKey="categoryName"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {data.expenseBreakdown.map((item) => (
                        <Cell key={item.categoryId} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip currency={activeCurrency} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {data.expenseBreakdown.slice(0, 5).map((cat) => (
                  <li key={cat.categoryId} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 min-w-0 text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2 w-2 rounded-sm shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.categoryName}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                      {cat.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center px-4 py-8">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No expenses recorded for this period yet.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Spending Trends + Budget Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Monthly Spending Trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Net savings and expense pace across {new Date().getFullYear()}
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySeries || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactMoney(Number(v), activeCurrency)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip content={<ChartTooltip currency={activeCurrency} />} />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#dc2626"
                  fill="#dc2626"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#0f766e"
                  fill="#0f766e"
                  fillOpacity={0.12}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Budget Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current month utilization</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Manage budgets
            </button>
          </div>

          {data && data.budgetProgress.length > 0 ? (
            <div className="space-y-4">
              {data.budgetProgress.slice(0, 4).map((b) => (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {b.categoryName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                      {b.utilization}% ·{' '}
                      <span
                        className={
                          b.status === 'exceeded'
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : b.status === 'warning'
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {b.status === 'exceeded'
                          ? 'Exceeded'
                          : b.status === 'warning'
                          ? 'Near limit'
                          : 'On track'}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        b.status === 'exceeded'
                          ? 'bg-red-600'
                          : b.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-teal-700 dark:bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, b.utilization))}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatMoney(b.spent, b.currency)} spent of {formatMoney(b.amount, b.currency)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                No monthly budgets configured yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Create First Budget
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent Transactions
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
          >
            View all
          </button>
        </div>

        {data && data.recentTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {data.recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => onSelectTransaction(tx)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {tx.description}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {tx.categoryName} · {tx.type === 'income' ? 'Income' : 'Expense'}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={Wallet}
              title="Start tracking your finances"
              description="Record your first income or expense transaction and FinTrack AI will calculate your balance, cash flow charts, and savings rate automatically."
              actionLabel="Add First Transaction"
              onAction={() => onNewTransaction('income')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
