import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import { store } from '../repositories/store';
import { seedDefaultCategoriesForUser } from '../services/seedDefaults';
import { clearAuthCookie, setAuthCookie, signAuthToken, type AuthRequest } from '../middleware/auth';
import { badRequest, conflict, unauthorized } from '../utils/errors';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/schemas';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await store.findUserByEmail(parsed.email);
    if (existing) {
      throw conflict('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await store.createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      avatarUrl: null,
      currency: parsed.currency,
      dateFormat: 'DD/MM/YYYY',
      language: 'en',
      theme: 'light',
      notificationPreferences: {
        budgetWarnings: true,
        budgetExceeded: true,
        savingsMilestones: true,
        unusualSpending: true,
        monthlySummary: true,
      },
    });

    await seedDefaultCategoriesForUser(user.id);

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ user: store.toSafeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await store.findUserByEmail(parsed.email);
    if (!user) {
      throw unauthorized('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!isMatch) {
      throw unauthorized('Invalid email or password.');
    }

    await seedDefaultCategoriesForUser(user.id);
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ user: store.toSafeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: store.toSafeUser(req.user!) });
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = forgotPasswordSchema.parse(req.body);
    const user = await store.findUserByEmail(parsed.email);
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await store.createResetToken(user.id, tokenHash, expiresAt);
      // Do not expose rawToken in HTTP response or logs in production; outbound email requires SMTP setup.
    }
    res.json({
      message:
        'If an account matches that email, a password reset link has been prepared. Outbound email delivery requires SMTP configuration on your deployment.',
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = resetPasswordSchema.parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(parsed.token).digest('hex');
    const tokenDoc = await store.findValidResetToken(tokenHash);
    if (!tokenDoc) {
      throw badRequest('This reset token is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(parsed.newPassword, 12);
    await store.updateUser(tokenDoc.userId, { passwordHash });
    await store.markResetTokenUsed(tokenDoc.id);

    res.json({ message: 'Your password has been updated. You can now sign in.' });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const user = req.user!;
    const updated = await store.updateUser(user.id, {
      ...(parsed.name !== undefined ? { name: parsed.name } : {}),
      ...(parsed.avatarUrl !== undefined ? { avatarUrl: parsed.avatarUrl } : {}),
      ...(parsed.currency !== undefined ? { currency: parsed.currency } : {}),
      ...(parsed.dateFormat !== undefined ? { dateFormat: parsed.dateFormat } : {}),
      ...(parsed.language !== undefined ? { language: parsed.language } : {}),
      ...(parsed.theme !== undefined ? { theme: parsed.theme } : {}),
      ...(parsed.notificationPreferences
        ? {
            notificationPreferences: {
              ...user.notificationPreferences,
              ...parsed.notificationPreferences,
            },
          }
        : {}),
    });

    res.json({ user: store.toSafeUser(updated!) });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const user = req.user!;

    const matches = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
    if (!matches) {
      throw badRequest('Your current password is incorrect.');
    }
    if (parsed.currentPassword === parsed.newPassword) {
      throw badRequest('Choose a new password different from your current password.');
    }

    const passwordHash = await bcrypt.hash(parsed.newPassword, 12);
    await store.updateUser(user.id, { passwordHash });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      throw badRequest('Enter your current password to confirm account deletion.');
    }
    const user = req.user!;
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw unauthorized('Password does not match.');
    }
    await store.deleteUserAndData(user.id);
    clearAuthCookie(res);
    res.json({ message: 'Your account and financial records have been permanently deleted.' });
  } catch (err) {
    next(err);
  }
}
