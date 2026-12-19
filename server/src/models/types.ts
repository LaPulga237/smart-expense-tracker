export type CurrencyCode = 'XAF' | 'USD' | 'EUR' | 'GBP';
export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type LanguageOption = 'en' | 'fr';
export type ThemeOption = 'light' | 'dark';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'mobile_money' | 'other';
export type PeriodOption = 'today' | 'week' | 'month' | 'last_month' | 'year' | 'custom';
export type NotificationType =
  | 'budget_warning'
  | 'budget_exceeded'
  | 'savings_milestone'
  | 'unusual_spending'
  | 'monthly_summary';

export interface NotificationPreferences {
  budgetWarnings: boolean;
  budgetExceeded: boolean;
  savingsMilestones: boolean;
  unusualSpending: boolean;
  monthlySummary: boolean;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string | null;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  language: LanguageOption;
  theme: ThemeOption;
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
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

export interface CategoryRecord {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  categoryName: string;
  description: string;
  notes: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  receiptDataUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetRecord {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  categoryId: string | null; // null = overall monthly budget
  categoryName: string;
  amount: number;
  currency: CurrencyCode;
  alertThreshold: number; // e.g., 80
  createdAt: string;
  updatedAt: string;
}

export interface SavingsContribution {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  note: string;
  date: string;
}

export interface SavingsGoalRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  targetAmount: number;
  savedAmount: number;
  currency: CurrencyCode;
  targetDate: string; // YYYY-MM-DD
  completed: boolean;
  contributions: SavingsContribution[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  dedupeKey: string | null;
  createdAt: string;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
  createdAt: string;
}

export interface AiMessageRecord {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
