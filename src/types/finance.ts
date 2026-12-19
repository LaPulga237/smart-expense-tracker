export type CurrencyCode = 'XAF' | 'USD' | 'EUR' | 'GBP';
export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type LanguageOption = 'en' | 'fr';
export type ThemeOption = 'light' | 'dark';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'mobile_money' | 'other';
export type PeriodOption = 'today' | 'week' | 'month' | 'last_month' | 'year' | 'custom';
export type NavSection =
  | 'dashboard'
  | 'income'
  | 'expenses'
  | 'budgets'
  | 'savings'
  | 'reports'
  | 'ai'
  | 'notifications'
  | 'settings';

export interface NotificationPreferences {
  budgetWarnings: boolean;
  budgetExceeded: boolean;
  savingsMilestones: boolean;
  unusualSpending: boolean;
  monthlySummary: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  language: LanguageOption;
  theme: ThemeOption;
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  categoryName: string;
  description: string;
  notes: string;
  date: string;
  paymentMethod: PaymentMethod;
  receiptDataUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedTransactions {
  items: Transaction[];
  total: number;
  totalAmount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BudgetProgressItem {
  id: string;
  userId: string;
  month: string;
  categoryId: string | null;
  categoryName: string;
  amount: number;
  currency: CurrencyCode;
  alertThreshold: number;
  spent: number;
  remaining: number;
  utilization: number;
  status: 'on_track' | 'warning' | 'exceeded';
  createdAt: string;
  updatedAt: string;
}

export interface BudgetsResponse {
  month: string;
  currency: CurrencyCode;
  budgets: BudgetProgressItem[];
  summary: {
    totalBudgeted: number;
    totalSpent: number;
    warningCount: number;
    exceededCount: number;
  };
}

export interface SavingsContribution {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  note: string;
  date: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  description: string;
  targetAmount: number;
  savedAmount: number;
  remaining: number;
  progress: number;
  currency: CurrencyCode;
  targetDate: string;
  completed: boolean;
  contributions: SavingsContribution[];
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

export interface MonthlyPoint {
  month: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
}

export interface SummaryReport {
  currency: CurrencyCode;
  period: PeriodOption;
  range: { start: string; end: string; label: string };
  availableBalance: number;
  totalIncome: number;
  totalExpenses: number;
  savingsAmount: number;
  savingsRate: number;
  transactionCount: number;
  totalSavedInGoals: number;
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  monthlySeries: MonthlyPoint[];
  budgetProgress: BudgetProgressItem[];
  health: {
    status: 'strong' | 'steady' | 'caution' | 'attention' | 'empty';
    headline: string;
    guidance: string;
  };
  recentTransactions: Transaction[];
  activeCurrencies: CurrencyCode[];
}

export interface MonthlyReport {
  currency: CurrencyCode;
  year: number;
  series: MonthlyPoint[];
  totals: {
    income: number;
    expenses: number;
    savings: number;
    savingsRate: number;
  };
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'budget_warning' | 'budget_exceeded' | 'savings_milestone' | 'unusual_spending' | 'monthly_summary';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
