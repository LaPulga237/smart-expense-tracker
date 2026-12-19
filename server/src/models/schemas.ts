import mongoose, { Schema } from 'mongoose';

const notificationPrefsSchema = new Schema(
  {
    budgetWarnings: { type: Boolean, default: true },
    budgetExceeded: { type: Boolean, default: true },
    savingsMilestones: { type: Boolean, default: true },
    unusualSpending: { type: Boolean, default: true },
    monthlySummary: { type: Boolean, default: true },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    avatarUrl: { type: String, default: null },
    currency: { type: String, enum: ['XAF', 'USD', 'EUR', 'GBP'], default: 'XAF' },
    dateFormat: { type: String, enum: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'], default: 'DD/MM/YYYY' },
    language: { type: String, enum: ['en', 'fr'], default: 'en' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    notificationPreferences: { type: notificationPrefsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

const categorySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    type: { type: String, enum: ['income', 'expense'], required: true },
    color: { type: String, default: '#0f766e' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
categorySchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });

const transactionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, enum: ['XAF', 'USD', 'EUR', 'GBP'], default: 'XAF', required: true },
    categoryId: { type: String, required: true, index: true },
    categoryName: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 160 },
    notes: { type: String, default: '', maxlength: 1000 },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'bank_transfer', 'mobile_money', 'other'],
      default: 'cash',
    },
    receiptDataUrl: { type: String, default: null },
  },
  { timestamps: true }
);
transactionSchema.index({ userId: 1, date: -1, createdAt: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });

const budgetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    month: { type: String, required: true, index: true }, // YYYY-MM
    categoryId: { type: String, default: null },
    categoryName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, enum: ['XAF', 'USD', 'EUR', 'GBP'], default: 'XAF', required: true },
    alertThreshold: { type: Number, default: 80, min: 10, max: 100 },
  },
  { timestamps: true }
);
budgetSchema.index({ userId: 1, month: 1, categoryId: 1, currency: 1 }, { unique: true });

const savingsContributionSchema = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['deposit', 'withdrawal'], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    note: { type: String, default: '' },
    date: { type: String, required: true },
  },
  { _id: false }
);

const savingsGoalSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 500 },
    targetAmount: { type: Number, required: true, min: 0.01 },
    savedAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, enum: ['XAF', 'USD', 'EUR', 'GBP'], default: 'XAF', required: true },
    targetDate: { type: String, required: true },
    completed: { type: Boolean, default: false },
    contributions: { type: [savingsContributionSchema], default: [] },
  },
  { timestamps: true }
);
savingsGoalSchema.index({ userId: 1, completed: 1, targetDate: 1 });

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'budget_warning',
        'budget_exceeded',
        'savings_milestone',
        'unusual_spending',
        'monthly_summary',
      ],
      required: true,
    },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    read: { type: Boolean, default: false, index: true },
    dedupeKey: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { sparse: true });

const passwordResetTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    used: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const aiMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
aiMessageSchema.index({ userId: 1, createdAt: 1 });

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const CategoryModel = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const TransactionModel =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
export const BudgetModel = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);
export const SavingsGoalModel =
  mongoose.models.SavingsGoal || mongoose.model('SavingsGoal', savingsGoalSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const PasswordResetTokenModel =
  mongoose.models.PasswordResetToken ||
  mongoose.model('PasswordResetToken', passwordResetTokenSchema);
export const AiMessageModel =
  mongoose.models.AiMessage || mongoose.model('AiMessage', aiMessageSchema);
