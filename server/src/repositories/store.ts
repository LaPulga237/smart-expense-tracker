import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { getDbMode } from '../config/db';
import {
  AiMessageModel,
  BudgetModel,
  CategoryModel,
  NotificationModel,
  PasswordResetTokenModel,
  SavingsGoalModel,
  TransactionModel,
  UserModel,
} from '../models/schemas';
import type {
  AiMessageRecord,
  BudgetRecord,
  CategoryRecord,
  CurrencyCode,
  NotificationRecord,
  PasswordResetTokenRecord,
  SafeUser,
  SavingsGoalRecord,
  TransactionRecord,
  TransactionType,
  UserRecord,
} from '../models/types';

interface LocalDatabase {
  users: UserRecord[];
  categories: CategoryRecord[];
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  savingsGoals: SavingsGoalRecord[];
  notifications: NotificationRecord[];
  passwordResetTokens: PasswordResetTokenRecord[];
  aiMessages: AiMessageRecord[];
}

const LOCAL_DB_DIR = path.resolve(process.env.VERCEL ? os.tmpdir() : process.cwd(), '.data');
const LOCAL_DB_PATH = path.resolve(LOCAL_DB_DIR, 'fintrack-store.json');

function emptyDb(): LocalDatabase {
  return {
    users: [],
    categories: [],
    transactions: [],
    budgets: [],
    savingsGoals: [],
    notifications: [],
    passwordResetTokens: [],
    aiMessages: [],
  };
}

let memoryDb: LocalDatabase | null = null;

function loadLocalDb(): LocalDatabase {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
      memoryDb = { ...emptyDb(), ...parsed };
      return memoryDb;
    }
  } catch (err) {
    console.error('[LocalStore] Error reading store file, starting fresh:', err);
  }
  memoryDb = emptyDb();
  return memoryDb;
}

function saveLocalDb(db: LocalDatabase): void {
  try {
    if (!fs.existsSync(LOCAL_DB_DIR)) {
      fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    }
    const tmpPath = `${LOCAL_DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, LOCAL_DB_PATH);
  } catch (err) {
    console.error('[LocalStore] Failed to persist store file:', err);
  }
}

function newId(): string {
  return crypto.randomUUID();
}

function toSafeUser(user: UserRecord): SafeUser {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapUserDoc(doc: any): UserRecord {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    avatarUrl: doc.avatarUrl ?? null,
    currency: doc.currency,
    dateFormat: doc.dateFormat,
    language: doc.language,
    theme: doc.theme,
    notificationPreferences: {
      budgetWarnings: doc.notificationPreferences?.budgetWarnings ?? true,
      budgetExceeded: doc.notificationPreferences?.budgetExceeded ?? true,
      savingsMilestones: doc.notificationPreferences?.savingsMilestones ?? true,
      unusualSpending: doc.notificationPreferences?.unusualSpending ?? true,
      monthlySummary: doc.notificationPreferences?.monthlySummary ?? true,
    },
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCategoryDoc(doc: any): CategoryRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    name: doc.name,
    type: doc.type,
    color: doc.color,
    isDefault: Boolean(doc.isDefault),
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapTransactionDoc(doc: any): TransactionRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    type: doc.type,
    amount: doc.amount,
    currency: doc.currency,
    categoryId: String(doc.categoryId),
    categoryName: doc.categoryName,
    description: doc.description,
    notes: doc.notes ?? '',
    date: doc.date,
    paymentMethod: doc.paymentMethod,
    receiptDataUrl: doc.receiptDataUrl ?? null,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapBudgetDoc(doc: any): BudgetRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    month: doc.month,
    categoryId: doc.categoryId ? String(doc.categoryId) : null,
    categoryName: doc.categoryName,
    amount: doc.amount,
    currency: doc.currency,
    alertThreshold: doc.alertThreshold,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSavingsDoc(doc: any): SavingsGoalRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    title: doc.title,
    description: doc.description ?? '',
    targetAmount: doc.targetAmount,
    savedAmount: doc.savedAmount,
    currency: doc.currency,
    targetDate: doc.targetDate,
    completed: Boolean(doc.completed),
    contributions: Array.isArray(doc.contributions) ? doc.contributions : [],
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNotificationDoc(doc: any): NotificationRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    read: Boolean(doc.read),
    dedupeKey: doc.dedupeKey ?? null,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAiMessageDoc(doc: any): AiMessageRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    role: doc.role,
    content: doc.content,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export interface TransactionQuery {
  type?: TransactionType;
  categoryId?: string;
  currency?: CurrencyCode;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'date' | 'amount';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const store = {
  toSafeUser,

  // ---- USERS ----
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (getDbMode() === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? mapUserDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await UserModel.findById(id).lean();
      return doc ? mapUserDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.users.find((u) => u.id === id) ?? null;
  },

  async createUser(data: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await UserModel.create({
        ...data,
        email: data.email.toLowerCase(),
      });
      return mapUserDoc(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const record: UserRecord = { ...data, id: newId(), email: data.email.toLowerCase(), createdAt: now, updatedAt: now };
    db.users.push(record);
    saveLocalDb(db);
    return record;
  },

  async updateUser(
    id: string,
    patch: Partial<Omit<UserRecord, 'id' | 'email' | 'createdAt'>>
  ): Promise<UserRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return doc ? mapUserDoc(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const current = db.users[idx];
    const updated: UserRecord = {
      ...current,
      ...patch,
      notificationPreferences: patch.notificationPreferences
        ? { ...current.notificationPreferences, ...patch.notificationPreferences }
        : current.notificationPreferences,
      updatedAt: new Date().toISOString(),
    };
    db.users[idx] = updated;
    saveLocalDb(db);
    return updated;
  },

  async deleteUserAndData(userId: string): Promise<void> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(userId)) return;
      await Promise.all([
        TransactionModel.deleteMany({ userId }),
        CategoryModel.deleteMany({ userId }),
        BudgetModel.deleteMany({ userId }),
        SavingsGoalModel.deleteMany({ userId }),
        NotificationModel.deleteMany({ userId }),
        PasswordResetTokenModel.deleteMany({ userId }),
        AiMessageModel.deleteMany({ userId }),
        UserModel.findByIdAndDelete(userId),
      ]);
      return;
    }
    const db = loadLocalDb();
    db.transactions = db.transactions.filter((r) => r.userId !== userId);
    db.categories = db.categories.filter((r) => r.userId !== userId);
    db.budgets = db.budgets.filter((r) => r.userId !== userId);
    db.savingsGoals = db.savingsGoals.filter((r) => r.userId !== userId);
    db.notifications = db.notifications.filter((r) => r.userId !== userId);
    db.passwordResetTokens = db.passwordResetTokens.filter((r) => r.userId !== userId);
    db.aiMessages = db.aiMessages.filter((r) => r.userId !== userId);
    db.users = db.users.filter((u) => u.id !== userId);
    saveLocalDb(db);
  },

  // ---- PASSWORD RESET TOKENS ----
  async createResetToken(userId: string, tokenHash: string, expiresAt: string): Promise<void> {
    if (getDbMode() === 'mongodb') {
      await PasswordResetTokenModel.create({ userId, tokenHash, expiresAt: new Date(expiresAt), used: false });
      return;
    }
    const db = loadLocalDb();
    db.passwordResetTokens.push({
      id: newId(),
      userId,
      tokenHash,
      expiresAt,
      used: false,
      createdAt: new Date().toISOString(),
    });
    saveLocalDb(db);
  },

  async findValidResetToken(tokenHash: string): Promise<PasswordResetTokenRecord | null> {
    const now = new Date();
    if (getDbMode() === 'mongodb') {
      const doc = await PasswordResetTokenModel.findOne({
        tokenHash,
        used: false,
        expiresAt: { $gt: now },
      }).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        userId: String(doc.userId),
        tokenHash: doc.tokenHash,
        expiresAt: new Date(doc.expiresAt).toISOString(),
        used: Boolean(doc.used),
        createdAt: new Date(doc.createdAt).toISOString(),
      };
    }
    const db = loadLocalDb();
    return (
      db.passwordResetTokens.find(
        (t) => t.tokenHash === tokenHash && !t.used && new Date(t.expiresAt) > now
      ) ?? null
    );
  },

  async markResetTokenUsed(id: string): Promise<void> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return;
      await PasswordResetTokenModel.findByIdAndUpdate(id, { $set: { used: true } });
      return;
    }
    const db = loadLocalDb();
    const token = db.passwordResetTokens.find((t) => t.id === id);
    if (token) {
      token.used = true;
      saveLocalDb(db);
    }
  },

  // ---- CATEGORIES ----
  async listCategories(userId: string, type?: TransactionType): Promise<CategoryRecord[]> {
    if (getDbMode() === 'mongodb') {
      const query: Record<string, unknown> = { userId };
      if (type) query.type = type;
      const docs = await CategoryModel.find(query).sort({ isDefault: -1, name: 1 }).lean();
      return docs.map(mapCategoryDoc);
    }
    const db = loadLocalDb();
    return db.categories
      .filter((c) => c.userId === userId && (!type || c.type === type))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name));
  },

  async findCategoryById(userId: string, id: string): Promise<CategoryRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await CategoryModel.findOne({ _id: id, userId }).lean();
      return doc ? mapCategoryDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.categories.find((c) => c.id === id && c.userId === userId) ?? null;
  },

  async findCategoryByName(userId: string, type: TransactionType, name: string): Promise<CategoryRecord | null> {
    const lower = name.trim().toLowerCase();
    if (getDbMode() === 'mongodb') {
      const docs = await CategoryModel.find({ userId, type }).lean();
      const match = docs.find((d) => String(d.name).toLowerCase() === lower);
      return match ? mapCategoryDoc(match) : null;
    }
    const db = loadLocalDb();
    return (
      db.categories.find((c) => c.userId === userId && c.type === type && c.name.toLowerCase() === lower) ??
      null
    );
  },

  async createCategory(data: Omit<CategoryRecord, 'id' | 'createdAt'>): Promise<CategoryRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await CategoryModel.create(data);
      return mapCategoryDoc(doc);
    }
    const db = loadLocalDb();
    const record: CategoryRecord = { ...data, id: newId(), createdAt: new Date().toISOString() };
    db.categories.push(record);
    saveLocalDb(db);
    return record;
  },

  async updateCategory(
    userId: string,
    id: string,
    patch: Partial<Pick<CategoryRecord, 'name' | 'color'>>
  ): Promise<CategoryRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await CategoryModel.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true }).lean();
      if (!doc) return null;
      if (patch.name) {
        await TransactionModel.updateMany({ userId, categoryId: id }, { $set: { categoryName: patch.name } });
        await BudgetModel.updateMany({ userId, categoryId: id }, { $set: { categoryName: patch.name } });
      }
      return mapCategoryDoc(doc);
    }
    const db = loadLocalDb();
    const cat = db.categories.find((c) => c.id === id && c.userId === userId);
    if (!cat) return null;
    if (patch.name) {
      cat.name = patch.name;
      for (const tx of db.transactions) {
        if (tx.userId === userId && tx.categoryId === id) tx.categoryName = patch.name;
      }
      for (const b of db.budgets) {
        if (b.userId === userId && b.categoryId === id) b.categoryName = patch.name;
      }
    }
    if (patch.color) cat.color = patch.color;
    saveLocalDb(db);
    return cat;
  },

  async deleteCategory(userId: string, id: string, fallbackCategory: CategoryRecord): Promise<boolean> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const removed = await CategoryModel.findOneAndDelete({ _id: id, userId });
      if (!removed) return false;
      await TransactionModel.updateMany(
        { userId, categoryId: id },
        { $set: { categoryId: fallbackCategory.id, categoryName: fallbackCategory.name } }
      );
      await BudgetModel.deleteMany({ userId, categoryId: id });
      return true;
    }
    const db = loadLocalDb();
    const before = db.categories.length;
    db.categories = db.categories.filter((c) => !(c.id === id && c.userId === userId));
    if (db.categories.length === before) return false;
    for (const tx of db.transactions) {
      if (tx.userId === userId && tx.categoryId === id) {
        tx.categoryId = fallbackCategory.id;
        tx.categoryName = fallbackCategory.name;
      }
    }
    db.budgets = db.budgets.filter((b) => !(b.userId === userId && b.categoryId === id));
    saveLocalDb(db);
    return true;
  },

  // ---- TRANSACTIONS ----
  async listAllTransactions(userId: string): Promise<TransactionRecord[]> {
    if (getDbMode() === 'mongodb') {
      const docs = await TransactionModel.find({ userId }).sort({ date: -1, createdAt: -1 }).lean();
      return docs.map(mapTransactionDoc);
    }
    const db = loadLocalDb();
    return db.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  async queryTransactions(userId: string, query: TransactionQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const sortBy = query.sortBy === 'amount' ? 'amount' : 'date';
    const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

    if (getDbMode() === 'mongodb') {
      const filter: Record<string, unknown> = { userId };
      if (query.type) filter.type = query.type;
      if (query.categoryId) filter.categoryId = query.categoryId;
      if (query.currency) filter.currency = query.currency;
      if (query.startDate || query.endDate) {
        const dateFilter: Record<string, string> = {};
        if (query.startDate) dateFilter.$gte = query.startDate;
        if (query.endDate) dateFilter.$lte = query.endDate;
        filter.date = dateFilter;
      }
      if (query.search && query.search.trim()) {
        const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [
          { description: { $regex: escaped, $options: 'i' } },
          { notes: { $regex: escaped, $options: 'i' } },
          { categoryName: { $regex: escaped, $options: 'i' } },
        ];
      }
      const sortObj: Record<string, 1 | -1> =
        sortBy === 'amount' ? { amount: sortOrder, date: -1 } : { date: sortOrder, createdAt: -1 };
      const [docs, total] = await Promise.all([
        TransactionModel.find(filter)
          .sort(sortObj)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        TransactionModel.countDocuments(filter),
      ]);
      const totalAmountDocs = await TransactionModel.find(filter).select('amount').lean();
      const totalAmount = totalAmountDocs.reduce((sum, d) => sum + Number(d.amount || 0), 0);
      return {
        items: docs.map(mapTransactionDoc),
        total,
        totalAmount,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    const db = loadLocalDb();
    let list = db.transactions.filter((t) => t.userId === userId);
    if (query.type) list = list.filter((t) => t.type === query.type);
    if (query.categoryId) list = list.filter((t) => t.categoryId === query.categoryId);
    if (query.currency) list = list.filter((t) => t.currency === query.currency);
    if (query.startDate) list = list.filter((t) => t.date >= query.startDate!);
    if (query.endDate) list = list.filter((t) => t.date <= query.endDate!);
    if (query.search && query.search.trim()) {
      const s = query.search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.description.toLowerCase().includes(s) ||
          t.notes.toLowerCase().includes(s) ||
          t.categoryName.toLowerCase().includes(s)
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'amount') {
        const diff = (a.amount - b.amount) * sortOrder;
        return diff !== 0 ? diff : b.date.localeCompare(a.date);
      }
      const dateDiff = a.date.localeCompare(b.date) * sortOrder;
      return dateDiff !== 0 ? dateDiff : b.createdAt.localeCompare(a.createdAt);
    });

    const total = list.length;
    const totalAmount = list.reduce((sum, t) => sum + t.amount, 0);
    const items = list.slice((page - 1) * limit, page * limit);
    return {
      items,
      total,
      totalAmount,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async findTransactionById(userId: string, id: string): Promise<TransactionRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await TransactionModel.findOne({ _id: id, userId }).lean();
      return doc ? mapTransactionDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.transactions.find((t) => t.id === id && t.userId === userId) ?? null;
  },

  async createTransaction(
    data: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<TransactionRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await TransactionModel.create(data);
      return mapTransactionDoc(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const record: TransactionRecord = { ...data, id: newId(), createdAt: now, updatedAt: now };
    db.transactions.push(record);
    saveLocalDb(db);
    return record;
  },

  async updateTransaction(
    userId: string,
    id: string,
    patch: Partial<Omit<TransactionRecord, 'id' | 'userId' | 'createdAt'>>
  ): Promise<TransactionRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await TransactionModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: patch },
        { new: true }
      ).lean();
      return doc ? mapTransactionDoc(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.transactions.findIndex((t) => t.id === id && t.userId === userId);
    if (idx === -1) return null;
    db.transactions[idx] = { ...db.transactions[idx], ...patch, updatedAt: new Date().toISOString() };
    saveLocalDb(db);
    return db.transactions[idx];
  },

  async deleteTransaction(userId: string, id: string): Promise<boolean> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const doc = await TransactionModel.findOneAndDelete({ _id: id, userId });
      return Boolean(doc);
    }
    const db = loadLocalDb();
    const before = db.transactions.length;
    db.transactions = db.transactions.filter((t) => !(t.id === id && t.userId === userId));
    if (db.transactions.length === before) return false;
    saveLocalDb(db);
    return true;
  },

  // ---- BUDGETS ----
  async listBudgets(userId: string, month?: string, currency?: CurrencyCode): Promise<BudgetRecord[]> {
    if (getDbMode() === 'mongodb') {
      const query: Record<string, unknown> = { userId };
      if (month) query.month = month;
      if (currency) query.currency = currency;
      const docs = await BudgetModel.find(query).sort({ categoryName: 1 }).lean();
      return docs.map(mapBudgetDoc);
    }
    const db = loadLocalDb();
    return db.budgets
      .filter((b) => b.userId === userId && (!month || b.month === month) && (!currency || b.currency === currency))
      .sort((a, b) => (a.categoryId === null ? -1 : b.categoryId === null ? 1 : a.categoryName.localeCompare(b.categoryName)));
  },

  async findBudgetById(userId: string, id: string): Promise<BudgetRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await BudgetModel.findOne({ _id: id, userId }).lean();
      return doc ? mapBudgetDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.budgets.find((b) => b.id === id && b.userId === userId) ?? null;
  },

  async findDuplicateBudget(
    userId: string,
    month: string,
    categoryId: string | null,
    currency: CurrencyCode
  ): Promise<BudgetRecord | null> {
    if (getDbMode() === 'mongodb') {
      const doc = await BudgetModel.findOne({ userId, month, categoryId, currency }).lean();
      return doc ? mapBudgetDoc(doc) : null;
    }
    const db = loadLocalDb();
    return (
      db.budgets.find(
        (b) => b.userId === userId && b.month === month && b.categoryId === categoryId && b.currency === currency
      ) ?? null
    );
  },

  async createBudget(data: Omit<BudgetRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<BudgetRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await BudgetModel.create(data);
      return mapBudgetDoc(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const record: BudgetRecord = { ...data, id: newId(), createdAt: now, updatedAt: now };
    db.budgets.push(record);
    saveLocalDb(db);
    return record;
  },

  async updateBudget(
    userId: string,
    id: string,
    patch: Partial<Pick<BudgetRecord, 'amount' | 'alertThreshold'>>
  ): Promise<BudgetRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await BudgetModel.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true }).lean();
      return doc ? mapBudgetDoc(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.budgets.findIndex((b) => b.id === id && b.userId === userId);
    if (idx === -1) return null;
    db.budgets[idx] = { ...db.budgets[idx], ...patch, updatedAt: new Date().toISOString() };
    saveLocalDb(db);
    return db.budgets[idx];
  },

  async deleteBudget(userId: string, id: string): Promise<boolean> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const doc = await BudgetModel.findOneAndDelete({ _id: id, userId });
      return Boolean(doc);
    }
    const db = loadLocalDb();
    const before = db.budgets.length;
    db.budgets = db.budgets.filter((b) => !(b.id === id && b.userId === userId));
    if (db.budgets.length === before) return false;
    saveLocalDb(db);
    return true;
  },

  // ---- SAVINGS GOALS ----
  async listSavingsGoals(userId: string): Promise<SavingsGoalRecord[]> {
    if (getDbMode() === 'mongodb') {
      const docs = await SavingsGoalModel.find({ userId }).sort({ completed: 1, targetDate: 1 }).lean();
      return docs.map(mapSavingsDoc);
    }
    const db = loadLocalDb();
    return db.savingsGoals
      .filter((g) => g.userId === userId)
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.targetDate.localeCompare(b.targetDate));
  },

  async findSavingsGoalById(userId: string, id: string): Promise<SavingsGoalRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await SavingsGoalModel.findOne({ _id: id, userId }).lean();
      return doc ? mapSavingsDoc(doc) : null;
    }
    const db = loadLocalDb();
    return db.savingsGoals.find((g) => g.id === id && g.userId === userId) ?? null;
  },

  async createSavingsGoal(
    data: Omit<SavingsGoalRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SavingsGoalRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await SavingsGoalModel.create(data);
      return mapSavingsDoc(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const record: SavingsGoalRecord = { ...data, id: newId(), createdAt: now, updatedAt: now };
    db.savingsGoals.push(record);
    saveLocalDb(db);
    return record;
  },

  async updateSavingsGoal(
    userId: string,
    id: string,
    patch: Partial<Omit<SavingsGoalRecord, 'id' | 'userId' | 'createdAt'>>
  ): Promise<SavingsGoalRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await SavingsGoalModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: patch },
        { new: true }
      ).lean();
      return doc ? mapSavingsDoc(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.savingsGoals.findIndex((g) => g.id === id && g.userId === userId);
    if (idx === -1) return null;
    db.savingsGoals[idx] = { ...db.savingsGoals[idx], ...patch, updatedAt: new Date().toISOString() };
    saveLocalDb(db);
    return db.savingsGoals[idx];
  },

  async deleteSavingsGoal(userId: string, id: string): Promise<boolean> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const doc = await SavingsGoalModel.findOneAndDelete({ _id: id, userId });
      return Boolean(doc);
    }
    const db = loadLocalDb();
    const before = db.savingsGoals.length;
    db.savingsGoals = db.savingsGoals.filter((g) => !(g.id === id && g.userId === userId));
    if (db.savingsGoals.length === before) return false;
    saveLocalDb(db);
    return true;
  },

  // ---- NOTIFICATIONS ----
  async listNotifications(userId: string): Promise<NotificationRecord[]> {
    if (getDbMode() === 'mongodb') {
      const docs = await NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      return docs.map(mapNotificationDoc);
    }
    const db = loadLocalDb();
    return db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 100);
  },

  async createNotification(
    data: Omit<NotificationRecord, 'id' | 'createdAt'>
  ): Promise<NotificationRecord | null> {
    if (data.dedupeKey) {
      if (getDbMode() === 'mongodb') {
        const exists = await NotificationModel.findOne({ userId: data.userId, dedupeKey: data.dedupeKey }).lean();
        if (exists) return null;
      } else {
        const db = loadLocalDb();
        if (db.notifications.some((n) => n.userId === data.userId && n.dedupeKey === data.dedupeKey)) {
          return null;
        }
      }
    }
    if (getDbMode() === 'mongodb') {
      const doc = await NotificationModel.create(data);
      return mapNotificationDoc(doc);
    }
    const db = loadLocalDb();
    const record: NotificationRecord = { ...data, id: newId(), createdAt: new Date().toISOString() };
    db.notifications.push(record);
    saveLocalDb(db);
    return record;
  },

  async markNotificationRead(userId: string, id: string): Promise<NotificationRecord | null> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await NotificationModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: { read: true } },
        { new: true }
      ).lean();
      return doc ? mapNotificationDoc(doc) : null;
    }
    const db = loadLocalDb();
    const item = db.notifications.find((n) => n.id === id && n.userId === userId);
    if (!item) return null;
    item.read = true;
    saveLocalDb(db);
    return item;
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (getDbMode() === 'mongodb') {
      await NotificationModel.updateMany({ userId, read: false }, { $set: { read: true } });
      return;
    }
    const db = loadLocalDb();
    let changed = false;
    for (const n of db.notifications) {
      if (n.userId === userId && !n.read) {
        n.read = true;
        changed = true;
      }
    }
    if (changed) saveLocalDb(db);
  },

  async deleteNotification(userId: string, id: string): Promise<boolean> {
    if (getDbMode() === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const doc = await NotificationModel.findOneAndDelete({ _id: id, userId });
      return Boolean(doc);
    }
    const db = loadLocalDb();
    const before = db.notifications.length;
    db.notifications = db.notifications.filter((n) => !(n.id === id && n.userId === userId));
    if (db.notifications.length === before) return false;
    saveLocalDb(db);
    return true;
  },

  // ---- AI CHAT HISTORY ----
  async listAiMessages(userId: string): Promise<AiMessageRecord[]> {
    if (getDbMode() === 'mongodb') {
      const docs = await AiMessageModel.find({ userId }).sort({ createdAt: 1 }).limit(60).lean();
      return docs.map(mapAiMessageDoc);
    }
    const db = loadLocalDb();
    return db.aiMessages
      .filter((m) => m.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(-60);
  },

  async appendAiMessage(userId: string, role: 'user' | 'assistant', content: string): Promise<AiMessageRecord> {
    if (getDbMode() === 'mongodb') {
      const doc = await AiMessageModel.create({ userId, role, content });
      return mapAiMessageDoc(doc);
    }
    const db = loadLocalDb();
    const record: AiMessageRecord = {
      id: newId(),
      userId,
      role,
      content,
      createdAt: new Date().toISOString(),
    };
    db.aiMessages.push(record);
    saveLocalDb(db);
    return record;
  },

  async clearAiMessages(userId: string): Promise<void> {
    if (getDbMode() === 'mongodb') {
      await AiMessageModel.deleteMany({ userId });
      return;
    }
    const db = loadLocalDb();
    db.aiMessages = db.aiMessages.filter((m) => m.userId !== userId);
    saveLocalDb(db);
  },
};
