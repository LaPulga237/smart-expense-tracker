import { getGeminiClient } from '../config/gemini';
import { store } from '../repositories/store';
import type { CurrencyCode, UserRecord } from '../models/types';
import { formatCurrencyValue } from '../utils/currency';
import {
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeMonthlySeries,
  computeSavingsGoalMetrics,
  computeSummaryMetrics,
  resolvePeriodRange,
} from '../utils/finance';

async function buildUserFinancialContext(user: UserRecord): Promise<string> {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currency: CurrencyCode = user.currency;

  const [transactions, budgets, goals, categories] = await Promise.all([
    store.listAllTransactions(user.id),
    store.listBudgets(user.id, currentMonth, currency),
    store.listSavingsGoals(user.id),
    store.listCategories(user.id),
  ]);

  const monthRange = resolvePeriodRange('month', undefined, undefined, now);
  const yearRange = resolvePeriodRange('year', undefined, undefined, now);
  const monthSummary = computeSummaryMetrics(transactions, currency, monthRange);
  const yearSummary = computeSummaryMetrics(transactions, currency, yearRange);

  const colorMap = new Map(categories.map((c) => [c.id, c.color]));
  const monthExpenseBreakdown = computeCategoryBreakdown(
    monthSummary.periodTxs,
    'expense',
    currency,
    colorMap
  );
  const monthIncomeBreakdown = computeCategoryBreakdown(
    monthSummary.periodTxs,
    'income',
    currency,
    colorMap
  );
  const monthlySeries = computeMonthlySeries(transactions, currency, currentYear).filter(
    (m) => m.income > 0 || m.expenses > 0
  );
  const budgetProgress = computeBudgetProgress(budgets, transactions, currentMonth, currency);
  const goalSummaries = goals
    .filter((g) => g.currency === currency)
    .map((g) => computeSavingsGoalMetrics(g));

  const recentTxs = transactions
    .filter((t) => t.currency === currency)
    .slice(0, 25)
    .map(
      (t) =>
        `${t.date} | ${t.type.toUpperCase()} | ${t.categoryName} | ${formatCurrencyValue(
          t.amount,
          t.currency
        )} | ${t.description}`
    );

  // Also note any other currencies present without mixing totals
  const otherCurrencies = Array.from(
    new Set(transactions.map((t) => t.currency).filter((c) => c !== currency))
  );

  return [
    `User profile: ${user.name}, primary currency: ${currency}, language preference: ${user.language}.`,
    `Current date: ${now.toISOString().slice(0, 10)}. Active month: ${currentMonth}.`,
    ``,
    `ALL-TIME AVAILABLE BALANCE (${currency}): ${formatCurrencyValue(monthSummary.availableBalance, currency)}`,
    `THIS MONTH (${monthRange.start} to ${monthRange.end}):`,
    `- Income: ${formatCurrencyValue(monthSummary.totalIncome, currency)}`,
    `- Expenses: ${formatCurrencyValue(monthSummary.totalExpenses, currency)}`,
    `- Net Savings: ${formatCurrencyValue(monthSummary.savingsAmount, currency)} (${monthSummary.savingsRate}% rate)`,
    `- Transaction count: ${monthSummary.transactionCount}`,
    ``,
    `YEAR TO DATE (${currentYear}):`,
    `- Income: ${formatCurrencyValue(yearSummary.totalIncome, currency)}`,
    `- Expenses: ${formatCurrencyValue(yearSummary.totalExpenses, currency)}`,
    `- Net Savings: ${formatCurrencyValue(yearSummary.savingsAmount, currency)} (${yearSummary.savingsRate}% rate)`,
    ``,
    `THIS MONTH EXPENSE BREAKDOWN BY CATEGORY:`,
    monthExpenseBreakdown.length
      ? monthExpenseBreakdown
          .map((c) => `- ${c.categoryName}: ${formatCurrencyValue(c.amount, currency)} (${c.percentage}%, ${c.count} txs)`)
          .join('\n')
      : '- No expenses recorded this month.',
    ``,
    `THIS MONTH INCOME BREAKDOWN BY CATEGORY:`,
    monthIncomeBreakdown.length
      ? monthIncomeBreakdown
          .map((c) => `- ${c.categoryName}: ${formatCurrencyValue(c.amount, currency)} (${c.percentage}%)`)
          .join('\n')
      : '- No income recorded this month.',
    ``,
    `ACTIVE MONTHLY BUDGETS (${currentMonth}):`,
    budgetProgress.length
      ? budgetProgress
          .map(
            (b) =>
              `- ${b.categoryName}: spent ${formatCurrencyValue(b.spent, currency)} of ${formatCurrencyValue(
                b.amount,
                currency
              )} (${b.utilization}% utilized, status: ${b.status}, remaining: ${formatCurrencyValue(b.remaining, currency)})`
          )
          .join('\n')
      : '- No budgets set for this month.',
    ``,
    `SAVINGS GOALS (${currency}):`,
    goalSummaries.length
      ? goalSummaries
          .map(
            (g) =>
              `- ${g.title}: saved ${formatCurrencyValue(g.savedAmount, currency)} / ${formatCurrencyValue(
                g.targetAmount,
                currency
              )} (${g.progress}%, target date ${g.targetDate}, completed: ${g.completed})`
          )
      : '- No savings goals recorded.',
    ``,
    `MONTHLY TREND (${currentYear}):`,
    monthlySeries.length
      ? monthlySeries
          .map(
            (m) =>
              `- ${m.label}: income ${formatCurrencyValue(m.income, currency)}, expenses ${formatCurrencyValue(
                m.expenses,
                currency
              )}, net ${formatCurrencyValue(m.savings, currency)}`
          )
          .join('\n')
      : '- No monthly history yet.',
    ``,
    `RECENT TRANSACTIONS (latest 25 in ${currency}):`,
    recentTxs.length ? recentTxs.join('\n') : '- None recorded yet.',
    otherCurrencies.length
      ? `\nNote: User also has transactions in ${otherCurrencies.join(', ')}, excluded above so currencies are never mixed.`
      : '',
  ].join('\n');
}

const SYSTEM_INSTRUCTION = `You are FinTrack AI, a thoughtful personal finance analysis assistant inside the user's FinTrack AI account.
Rules:
1. Base every number, category, budget, and insight strictly on the authenticated user's provided financial snapshot. Never fabricate figures, transactions, or categories.
2. If the user has no recorded data for what they ask about, state that clearly and suggest recording their relevant income, expenses, or budgets.
3. Never mix different currencies in totals. Use the user's primary currency formatting clearly.
4. Provide practical, realistic, educational suggestions and clear breakdowns. Use concise headings and bullet points when helpful.
5. Never claim to be a licensed financial advisor, tax professional, or fiduciary. Include a brief natural reminder when giving forward-looking recommendations.
6. Keep responses focused, clear, well-structured, and easy to scan. Match the user's message language (English or French).`;

export async function generateFinancialChatReply(user: UserRecord, question: string): Promise<string> {
  const ai = getGeminiClient();
  const context = await buildUserFinancialContext(user);
  const history = await store.listAiMessages(user.id);
  const recentHistory = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = [
    `FINANCIAL SNAPSHOT (real records for this user only):`,
    context,
    recentHistory ? `\nRECENT CONVERSATION:\n${recentHistory}` : '',
    `\nUSER QUESTION:\n${question}`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: SYSTEM_INSTRUCTION,
    input: prompt,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI assistant returned an empty response. Please try again.');
  }
  return text;
}

export async function generateFinancialAnalysis(user: UserRecord): Promise<string> {
  const prompt =
    'Provide a structured summary of my current month financial activity, highlight my highest spending categories, flag any unusual or over-budget items, and give 3 concrete, realistic budgeting and savings improvements based strictly on my records.';
  return generateFinancialChatReply(user, prompt);
}
