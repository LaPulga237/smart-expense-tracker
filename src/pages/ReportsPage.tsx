import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, Printer } from 'lucide-react';
import { api, apiUrl } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ChartTooltip } from '../components/ChartTooltip';
import { EmptyState } from '../components/EmptyState';
import type { CategoryBreakdownItem, CurrencyCode, MonthlyReport } from '../types/finance';
import { CURRENCIES, formatCompactMoney, formatMoney } from '../utils/format';

interface ReportsPageProps {
  refreshKey: number;
}

export function ReportsPage({ refreshKey }: ReportsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [currency, setCurrency] = useState<CurrencyCode>(user?.currency || 'XAF');
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [expenseCats, setExpenseCats] = useState<CategoryBreakdownItem[]>([]);
  const [incomeCats, setIncomeCats] = useState<CategoryBreakdownItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.currency) setCurrency(user.currency);
  }, [user?.currency]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, cRes] = await Promise.all([
        api.get<MonthlyReport>(`/api/reports/monthly?year=${year}&currency=${currency}`),
        api.get<{ expenses: CategoryBreakdownItem[]; income: CategoryBreakdownItem[] }>(
          `/api/reports/categories?currency=${currency}&period=custom&startDate=${year}-01-01&endDate=${year}-12-31`
        ),
      ]);
      setMonthly(mRes);
      setExpenseCats(cRes.expenses);
      setIncomeCats(cRes.income);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [year, currency, showToast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function handleExportCsv() {
    try {
      const res = await fetch(apiUrl(`/api/reports/export/csv?year=${year}&currency=${currency}`), {
        credentials: 'include',
        headers: { 'X-Requested-With': 'FinTrack-Client' },
      });
      if (!res.ok) throw new Error('Unable to export CSV report.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fintrack-report-${year}-${currency}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('CSV report downloaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    }
  }

  function handleExportPdf() {
    window.print();
  }

  const hasData =
    monthly && (monthly.totals.income > 0 || monthly.totals.expenses > 0 || expenseCats.length > 0);
  const topExpenseCategory = expenseCats[0] || null;
  const highestSpendMonth = monthly
    ? [...monthly.series].sort((a, b) => b.expenses - a.expenses)[0]
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          <select
            aria-label="Report year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono font-medium text-slate-700 dark:text-slate-200"
          >
            {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            aria-label="Report currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Print-only header */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-2xl font-bold">FinTrack AI — Annual Financial Report ({year})</h1>
        <p className="text-sm text-slate-600">
          Account: {user?.name} ({user?.email}) · Currency: {currency}
        </p>
      </div>

      {loading && !monthly ? (
        <div className="h-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      ) : hasData && monthly ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Annual Income</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(monthly.totals.income, currency)}
              </p>
            </div>
            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Annual Expenses</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-red-600 dark:text-red-400">
                {formatMoney(monthly.totals.expenses, currency)}
              </p>
            </div>
            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Net Savings ({monthly.totals.savingsRate}%)</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatMoney(monthly.totals.savings, currency)}
              </p>
            </div>
            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Top Expense Category</p>
              <p className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                {topExpenseCategory ? topExpenseCategory.categoryName : '—'}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {topExpenseCategory
                  ? `${formatMoney(topExpenseCategory.amount, currency)} (${topExpenseCategory.percentage}%)`
                  : 'No expenses'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Monthly Income vs. Expenses ({year})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                {highestSpendMonth && highestSpendMonth.expenses > 0
                  ? `Highest expense month: ${highestSpendMonth.label} (${formatMoney(highestSpendMonth.expenses, currency)})`
                  : `Showing recorded cash flow in ${currency}`}
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => formatCompactMoney(Number(v), currency)}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                    <Bar dataKey="income" name="Income" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                    <Bar dataKey="expenses" name="Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Savings Trend ({year})
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthly.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => formatCompactMoney(Number(v), currency)}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                    <Line
                      type="monotone"
                      dataKey="savings"
                      name="Net Savings"
                      stroke="#0f766e"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Expense Analysis by Category
              </h2>
              {expenseCats.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseCats}
                          dataKey="amount"
                          nameKey="categoryName"
                          innerRadius={45}
                          outerRadius={78}
                          paddingAngle={2}
                          isAnimationActive={false}
                        >
                          {expenseCats.map((item) => (
                            <Cell key={item.categoryId} fill={item.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip currency={currency} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {expenseCats.map((c) => (
                      <li key={c.categoryId} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="truncate text-slate-700 dark:text-slate-300">{c.categoryName}</span>
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                          {formatMoney(c.amount, currency)} ({c.percentage}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">No expenses recorded in {year}.</p>
              )}
            </div>

            <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Income Sources Breakdown
              </h2>
              {incomeCats.length > 0 ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {incomeCats.map((c) => (
                    <li key={c.categoryId} className="flex items-center justify-between py-2.5 gap-3">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: c.color }} />
                        <span className="truncate text-slate-800 dark:text-slate-200">{c.categoryName}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">({c.count})</span>
                      </span>
                      <span className="font-mono tabular-nums text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                        {formatMoney(c.amount, currency)} · {c.percentage}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">No income recorded in {year}.</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          icon={BarChart3}
          title={`No report data for ${year} (${currency})`}
          description="Once you log income or expenses, your annual comparisons, category breakdowns, and exportable CSV/PDF reports will appear here."
        />
      )}
    </div>
  );
}
