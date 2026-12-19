import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { notFound } from '../utils/errors';

export async function listNotifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const items = await store.listNotifications(req.user!.id);
    res.json({
      notifications: items,
      unreadCount: items.filter((n) => !n.read).length,
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const updated = await store.markNotificationRead(req.user!.id, String(req.params.id));
    if (!updated) throw notFound('Notification not found.');
    res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await store.markAllNotificationsRead(req.user!.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function deleteNotification(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await store.deleteNotification(req.user!.id, String(req.params.id));
    if (!deleted) throw notFound('Notification not found.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
