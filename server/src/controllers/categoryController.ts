import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { badRequest, conflict, notFound } from '../utils/errors';
import { categorySchema, updateCategorySchema } from '../validators/schemas';
import type { TransactionType } from '../models/types';

export async function listCategories(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawType = req.query.type;
    const type: TransactionType | undefined =
      rawType === 'income' || rawType === 'expense' ? rawType : undefined;
    const categories = await store.listCategories(req.user!.id, type);
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = categorySchema.parse(req.body);
    const duplicate = await store.findCategoryByName(req.user!.id, parsed.type, parsed.name);
    if (duplicate) {
      throw conflict(`A ${parsed.type} category named "${parsed.name}" already exists.`);
    }
    const category = await store.createCategory({
      userId: req.user!.id,
      name: parsed.name,
      type: parsed.type,
      color: parsed.color,
      isDefault: false,
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const parsed = updateCategorySchema.parse(req.body);
    const existing = await store.findCategoryById(req.user!.id, id);
    if (!existing) {
      throw notFound('Category not found.');
    }
    if (parsed.name && parsed.name.toLowerCase() !== existing.name.toLowerCase()) {
      const dup = await store.findCategoryByName(req.user!.id, existing.type, parsed.name);
      if (dup) {
        throw conflict(`A ${existing.type} category named "${parsed.name}" already exists.`);
      }
    }
    const updated = await store.updateCategory(req.user!.id, id, parsed);
    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await store.findCategoryById(req.user!.id, id);
    if (!existing) {
      throw notFound('Category not found.');
    }

    const sameType = await store.listCategories(req.user!.id, existing.type);
    const fallbackName = existing.type === 'income' ? 'Other income' : 'Other';
    let fallback = sameType.find((c) => c.id !== id && c.name.toLowerCase() === fallbackName.toLowerCase());
    if (!fallback) {
      fallback = sameType.find((c) => c.id !== id);
    }
    if (!fallback) {
      throw badRequest('You must keep at least one category for this type.');
    }

    await store.deleteCategory(req.user!.id, id, fallback);
    res.json({ ok: true, reassignedTo: fallback.name });
  } catch (err) {
    next(err);
  }
}
