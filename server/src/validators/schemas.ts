import { z } from 'zod';

const currencyEnum = z.enum(['XAF', 'USD', 'EUR', 'GBP']);
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthRegex = /^\d{4}-\d{2}$/;
const safeHexColor = /^#[0-9a-fA-F]{6}$/;

// Strict data URL allowlist for raster images only (blocks SVG/XSS payloads)
const safeImageDataUrl = z
  .string()
  .max(2_800_000, 'Image file must be under 2 MB')
  .refine(
    (val) => /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
    'Only PNG, JPEG, or WebP images are permitted'
  );

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').toLowerCase().max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  currency: currencyEnum.optional().default('XAF'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase().max(160),
  password: z.string().min(1, 'Password is required').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase().max(160),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Reset token is invalid').max(256),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  avatarUrl: safeImageDataUrl.nullable().optional(),
  currency: currencyEnum.optional(),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']).optional(),
  language: z.enum(['en', 'fr']).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  notificationPreferences: z
    .object({
      budgetWarnings: z.boolean(),
      budgetExceeded: z.boolean(),
      savingsMilestones: z.boolean(),
      unusualSpending: z.boolean(),
      monthlySummary: z.boolean(),
    })
    .partial()
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(50),
  type: z.enum(['income', 'expense']),
  color: z.string().regex(safeHexColor, 'Invalid color hex').optional().default('#0f766e'),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z.string().regex(safeHexColor).optional(),
});

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().finite().positive('Amount must be greater than zero').max(1_000_000_000),
  currency: currencyEnum.optional(),
  categoryId: z.string().trim().min(1, 'Category is required').max(100),
  description: z.string().trim().min(1, 'Description is required').max(160),
  notes: z.string().trim().max(1000).optional().default(''),
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  paymentMethod: z
    .enum(['cash', 'card', 'bank_transfer', 'mobile_money', 'other'])
    .optional()
    .default('cash'),
  receiptDataUrl: safeImageDataUrl.nullable().optional().default(null),
});

export const updateTransactionSchema = transactionSchema.partial();

export const budgetSchema = z.object({
  month: z.string().regex(monthRegex, 'Month must be YYYY-MM'),
  categoryId: z.string().trim().min(1).max(100).nullable().optional().default(null),
  amount: z.number().finite().positive('Budget amount must be greater than zero').max(1_000_000_000),
  currency: currencyEnum.optional(),
  alertThreshold: z.number().finite().min(10).max(100).optional().default(80),
});

export const updateBudgetSchema = z.object({
  amount: z.number().finite().positive().max(1_000_000_000).optional(),
  alertThreshold: z.number().finite().min(10).max(100).optional(),
});

export const savingsGoalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(100),
  description: z.string().trim().max(500).optional().default(''),
  targetAmount: z.number().finite().positive('Target amount must be greater than zero').max(1_000_000_000),
  savedAmount: z.number().finite().min(0).max(1_000_000_000).optional().default(0),
  currency: currencyEnum.optional(),
  targetDate: z.string().regex(dateRegex, 'Target date must be YYYY-MM-DD'),
});

export const updateSavingsGoalSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  targetAmount: z.number().finite().positive().max(1_000_000_000).optional(),
  targetDate: z.string().regex(dateRegex).optional(),
  completed: z.boolean().optional(),
});

export const contributionSchema = z.object({
  type: z.enum(['deposit', 'withdrawal']),
  amount: z.number().finite().positive('Amount must be greater than zero').max(1_000_000_000),
  note: z.string().trim().max(200).optional().default(''),
  date: z.string().regex(dateRegex).optional(),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Enter a question').max(1200),
});
