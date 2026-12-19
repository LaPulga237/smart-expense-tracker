import type { CurrencyCode, DateFormatOption, PaymentMethod } from '../types/finance';

export const CURRENCIES: Array<{ code: CurrencyCode; label: string; symbol: string; decimals: number }> = [
  { code: 'XAF', label: 'XAF — Central African CFA Franc', symbol: 'FCFA', decimals: 0 },
  { code: 'USD', label: 'USD — US Dollar', symbol: '$', decimals: 2 },
  { code: 'EUR', label: 'EUR — Euro', symbol: '€', decimals: 2 },
  { code: 'GBP', label: 'GBP — British Pound', symbol: '£', decimals: 2 },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
  mobile_money: 'Mobile Money',
  other: 'Other',
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  const numberPart = new Intl.NumberFormat(
    currency === 'XAF' ? 'en-US' : currency === 'EUR' ? 'fr-FR' : 'en-US',
    {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }
  ).format(safeAmount);

  if (currency === 'XAF') return `${numberPart} FCFA`;
  if (currency === 'EUR') return `${numberPart} €`;
  return `${meta.symbol}${numberPart}`;
}

export function formatCompactMoney(amount: number, currency: CurrencyCode): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  const suffix = currency === 'XAF' ? ' F' : currency === 'EUR' ? ' €' : '';
  const prefix = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '';
  if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(1)}M${suffix}`;
  if (abs >= 1_000) return `${sign}${prefix}${(abs / 1_000).toFixed(0)}k${suffix}`;
  return formatMoney(amount, currency);
}

export function formatDisplayDate(isoDate: string, format: DateFormatOption = 'DD/MM/YYYY'): string {
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  if (format === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'FT'
  );
}

export function readImageFileAsDataUrl(file: File, maxBytes = 2 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Please select a PNG, JPEG, or WebP image.'));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error('Image size must be 2 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
