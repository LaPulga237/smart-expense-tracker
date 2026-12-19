import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth';
import * as authCtrl from '../controllers/authController';
import * as catCtrl from '../controllers/categoryController';
import * as txCtrl from '../controllers/transactionController';
import * as budgetCtrl from '../controllers/budgetController';
import * as savingsCtrl from '../controllers/savingsController';
import * as reportCtrl from '../controllers/reportController';
import * as notifCtrl from '../controllers/notificationController';
import * as aiCtrl from '../controllers/aiController';
import { getDbMode } from '../config/db';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI assistant request limit reached. Please pause briefly and retry.' },
});

// Public health endpoint (exposes no secrets)
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', database: getDbMode() });
});

// Authentication
router.post('/auth/register', authLimiter, authCtrl.register);
router.post('/auth/login', authLimiter, authCtrl.login);
router.post('/auth/logout', authCtrl.logout);
router.post('/auth/forgot-password', authLimiter, authCtrl.forgotPassword);
router.post('/auth/reset-password', authLimiter, authCtrl.resetPassword);

// Protected routes
router.get('/auth/me', requireAuth, authCtrl.me);
router.put('/auth/profile', requireAuth, authCtrl.updateProfile);
router.put('/auth/password', requireAuth, authCtrl.changePassword);
router.delete('/auth/account', requireAuth, authCtrl.deleteAccount);

// Categories
router.get('/categories', requireAuth, catCtrl.listCategories);
router.post('/categories', requireAuth, catCtrl.createCategory);
router.put('/categories/:id', requireAuth, catCtrl.updateCategory);
router.delete('/categories/:id', requireAuth, catCtrl.deleteCategory);

// Transactions
router.get('/transactions', requireAuth, txCtrl.listTransactions);
router.post('/transactions', requireAuth, txCtrl.createTransaction);
router.get('/transactions/:id', requireAuth, txCtrl.getTransaction);
router.put('/transactions/:id', requireAuth, txCtrl.updateTransaction);
router.delete('/transactions/:id', requireAuth, txCtrl.deleteTransaction);

// Budgets
router.get('/budgets', requireAuth, budgetCtrl.listBudgets);
router.post('/budgets', requireAuth, budgetCtrl.createBudget);
router.put('/budgets/:id', requireAuth, budgetCtrl.updateBudget);
router.delete('/budgets/:id', requireAuth, budgetCtrl.deleteBudget);

// Savings Goals
router.get('/savings', requireAuth, savingsCtrl.listSavingsGoals);
router.post('/savings', requireAuth, savingsCtrl.createSavingsGoal);
router.put('/savings/:id', requireAuth, savingsCtrl.updateSavingsGoal);
router.post('/savings/:id/contributions', requireAuth, savingsCtrl.addSavingsContribution);
router.delete('/savings/:id', requireAuth, savingsCtrl.deleteSavingsGoal);

// Reports & Analytics
router.get('/reports/summary', requireAuth, reportCtrl.getSummaryReport);
router.get('/reports/monthly', requireAuth, reportCtrl.getMonthlyReport);
router.get('/reports/categories', requireAuth, reportCtrl.getCategoriesReport);
router.get('/reports/export/csv', requireAuth, reportCtrl.exportReportCsv);

// Notifications
router.get('/notifications', requireAuth, notifCtrl.listNotifications);
router.put('/notifications/read-all', requireAuth, notifCtrl.markAllRead);
router.put('/notifications/:id/read', requireAuth, notifCtrl.markNotificationRead);
router.delete('/notifications/:id', requireAuth, notifCtrl.deleteNotification);

// AI Assistant
router.get('/ai/history', requireAuth, aiCtrl.listAiHistory);
router.post('/ai/chat', requireAuth, aiLimiter, aiCtrl.chatWithAi);
router.post('/ai/analyze', requireAuth, aiLimiter, aiCtrl.analyzeFinances);
router.delete('/ai/history', requireAuth, aiCtrl.clearAiHistory);

export default router;
