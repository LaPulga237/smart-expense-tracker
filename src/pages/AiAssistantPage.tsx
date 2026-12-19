import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart2, MessageSquareText, Send, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { AiMessage } from '../types/finance';

const SUGGESTED_PROMPTS = [
  'How much did I spend on food this month?',
  'Which category consumes most of my money?',
  'How can I reduce my monthly expenses?',
  'Summarize my financial activities this month.',
];

export function AiAssistantPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ messages: AiMessage[] }>('/api/ai/history');
      setMessages(res.messages);
    } catch {
      // ignore initial history load error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError('');
    setInput('');
    setSending(true);
    try {
      const res = await api.post<{ userMessage: AiMessage; assistantMessage: AiMessage }>(
        '/api/ai/chat',
        { message: trimmed }
      );
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setSending(false);
    }
  }

  async function runMonthlyAnalysis() {
    if (sending) return;
    setError('');
    setSending(true);
    try {
      const res = await api.post<{ userMessage: AiMessage; assistantMessage: AiMessage }>(
        '/api/ai/analyze'
      );
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate analysis.');
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    try {
      await api.delete('/api/ai/history');
      setMessages([]);
      setConfirmClear(false);
      showToast('Conversation cleared', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to clear conversation.', 'error');
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[520px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            FinTrack AI Assistant
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Answers strictly from your recorded {user?.currency} transactions, budgets, and goals. Not a licensed financial advisor.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={sending}
            onClick={() => void runMonthlyAnalysis()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          >
            <BarChart2 className="h-3.5 w-3.5" />
            Analyze Month
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-label="Clear chat history"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
        {loading ? (
          <div className="space-y-3">
            <div className="h-12 w-2/3 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            <div className="h-16 w-1/2 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse ml-auto" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
              Ask about your real spending and budgets
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Your private account records are summarized securely on the server when generating each answer. Suggestions are educational and not licensed financial advice.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuestion(prompt)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700/70'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  Analyzing your financial records...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mb-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 px-4 py-3 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          maxLength={1200}
          placeholder="Ask about your spending, budgets, or savings..."
          aria-label="Message FinTrack AI Assistant"
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white disabled:opacity-50 shrink-0"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      <ConfirmDialog
        open={confirmClear}
        title="Clear Conversation"
        description="Delete your saved AI assistant conversation history? Your financial transactions and budgets remain untouched."
        confirmLabel="Clear History"
        onConfirm={() => void handleClear()}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
