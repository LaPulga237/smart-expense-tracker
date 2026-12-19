import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { evaluateSavingsMilestones } from '../services/notificationService';
import { badRequest, notFound } from '../utils/errors';
import { computeSavingsGoalMetrics, roundMoney } from '../utils/finance';
import {
  contributionSchema,
  savingsGoalSchema,
  updateSavingsGoalSchema,
} from '../validators/schemas';

export async function listSavingsGoals(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const goals = await store.listSavingsGoals(req.user!.id);
    res.json({
      goals: goals.map((g) => computeSavingsGoalMetrics(g)),
    });
  } catch (err) {
    next(err);
  }
}

export async function createSavingsGoal(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = savingsGoalSchema.parse(req.body);
    const currency = parsed.currency || req.user!.currency;
    const initialSaved = roundMoney(parsed.savedAmount ?? 0, currency);
    const today = new Date().toISOString().slice(0, 10);

    const contributions =
      initialSaved > 0
        ? [
            {
              id: crypto.randomUUID(),
              type: 'deposit' as const,
              amount: initialSaved,
              note: 'Initial deposit',
              date: today,
            },
          ]
        : [];

    const goal = await store.createSavingsGoal({
      userId: req.user!.id,
      title: parsed.title,
      description: parsed.description,
      targetAmount: roundMoney(parsed.targetAmount, currency),
      savedAmount: initialSaved,
      currency,
      targetDate: parsed.targetDate,
      completed: initialSaved >= parsed.targetAmount,
      contributions,
    });

    await evaluateSavingsMilestones(req.user!.id, goal);
    res.status(201).json({ goal: computeSavingsGoalMetrics(goal) });
  } catch (err) {
    next(err);
  }
}

export async function updateSavingsGoal(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await store.findSavingsGoalById(req.user!.id, id);
    if (!existing) throw notFound('Savings goal not found.');

    const parsed = updateSavingsGoalSchema.parse(req.body);
    const nextTarget = parsed.targetAmount ?? existing.targetAmount;
    const nextCompleted =
      parsed.completed !== undefined ? parsed.completed : existing.savedAmount >= nextTarget;

    const updated = await store.updateSavingsGoal(req.user!.id, id, {
      ...parsed,
      targetAmount: roundMoney(nextTarget, existing.currency),
      completed: nextCompleted,
    });

    res.json({ goal: computeSavingsGoalMetrics(updated!) });
  } catch (err) {
    next(err);
  }
}

export async function addSavingsContribution(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await store.findSavingsGoalById(req.user!.id, id);
    if (!existing) throw notFound('Savings goal not found.');

    const parsed = contributionSchema.parse(req.body);
    const amount = roundMoney(parsed.amount, existing.currency);
    if (parsed.type === 'withdrawal' && amount > existing.savedAmount) {
      throw badRequest('Withdrawal amount exceeds current saved balance.');
    }

    const nextSaved = roundMoney(
      parsed.type === 'deposit' ? existing.savedAmount + amount : existing.savedAmount - amount,
      existing.currency
    );

    const entry = {
      id: crypto.randomUUID(),
      type: parsed.type,
      amount,
      note: parsed.note,
      date: parsed.date || new Date().toISOString().slice(0, 10),
    };

    const updated = await store.updateSavingsGoal(req.user!.id, id, {
      savedAmount: nextSaved,
      completed: nextSaved >= existing.targetAmount,
      contributions: [entry, ...existing.contributions].slice(0, 100),
    });

    if (parsed.type === 'deposit' && updated) {
      await evaluateSavingsMilestones(req.user!.id, updated);
    }

    res.json({ goal: computeSavingsGoalMetrics(updated!) });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavingsGoal(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await store.deleteSavingsGoal(req.user!.id, String(req.params.id));
    if (!deleted) throw notFound('Savings goal not found.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
