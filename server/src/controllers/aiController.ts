import type { NextFunction, Response } from 'express';
import { store } from '../repositories/store';
import type { AuthRequest } from '../middleware/auth';
import { generateFinancialAnalysis, generateFinancialChatReply } from '../services/aiService';
import { AppError } from '../utils/errors';
import { aiChatSchema } from '../validators/schemas';

function mapGeminiError(err: unknown): AppError {
  const msg = err instanceof Error ? err.message : String(err);
  if (/GEMINI_API_KEY/i.test(msg)) {
    return new AppError(
      503,
      'Gemini AI is not configured yet. Please check your API key in Settings > Secrets.',
      'AI_NOT_CONFIGURED'
    );
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
    return new AppError(
      502,
      'The Gemini API key could not be authenticated. Check Settings > Secrets and try again.',
      'AI_AUTH_ERROR'
    );
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return new AppError(
      429,
      'The AI assistant has temporarily reached its usage limit. Please wait a moment and try again.',
      'AI_RATE_LIMIT'
    );
  }
  return new AppError(502, 'Unable to reach the AI assistant right now. Please try again shortly.', 'AI_ERROR');
}

export async function listAiHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const messages = await store.listAiMessages(req.user!.id);
    res.json({ messages });
  } catch (err) {
    next(err);
  }
}

export async function chatWithAi(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = aiChatSchema.parse(req.body);
    const userMsg = await store.appendAiMessage(req.user!.id, 'user', parsed.message);

    try {
      const reply = await generateFinancialChatReply(req.user!, parsed.message);
      const assistantMsg = await store.appendAiMessage(req.user!.id, 'assistant', reply);
      res.json({ userMessage: userMsg, assistantMessage: assistantMsg });
    } catch (aiErr) {
      throw mapGeminiError(aiErr);
    }
  } catch (err) {
    next(err);
  }
}

export async function analyzeFinances(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const promptLabel = 'Analyze my current month finances and suggest improvements.';
    const userMsg = await store.appendAiMessage(req.user!.id, 'user', promptLabel);

    try {
      const reply = await generateFinancialAnalysis(req.user!);
      const assistantMsg = await store.appendAiMessage(req.user!.id, 'assistant', reply);
      res.json({ userMessage: userMsg, assistantMessage: assistantMsg });
    } catch (aiErr) {
      throw mapGeminiError(aiErr);
    }
  } catch (err) {
    next(err);
  }
}

export async function clearAiHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await store.clearAiMessages(req.user!.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
