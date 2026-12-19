import type { CurrencyCode } from '../models/types';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; decimals: number; locale: string }
> = {
  XAF: { symbol: 'FCFA', label: 'Central African CFA Franc (XAF)', decimals: 0, locale: 'fr-CM' },
  USD: { symbol: '$', label: 'US Dollar (USD)', decimals: 2, locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro (EUR)', decimals: 2, locale: 'fr-FR' },
  GBP: { symbol: '£', label: 'British Pound (GBP)', decimals: 2, locale: 'en-GB' },
};

export function formatCurrencyValue(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.XAF;
  const formatted = new Intl.NumberFormat(currency === 'XAF' ? 'en-US' : meta.locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(Number.isFinite(amount) ? amount : 0);

  if (currency === 'XAF') return `${formatted} FCFA`;
  if (currency === 'EUR') return `${formatted} €`;
  return `${meta.symbol}${formatted}`;
}
