import { Briefcase, Car, Coffee, Ellipsis, Gift, GraduationCap, HandHeart, HeartPulse, Laptop, Popcorn, Receipt, ShoppingBag, Utensils, type LucideIcon } from 'lucide-react';
import type { Transaction, TxType } from './types';

export interface Category {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  soft: string;
}

export const EXPENSE_CATS: Category[] = [
  { id: 'food', label: 'طعام', icon: Utensils, color: '#F08C3B', soft: '#FFF1E4' },
  { id: 'coffee', label: 'قهوة', icon: Coffee, color: '#9A6B4F', soft: '#F6EDE7' },
  { id: 'transport', label: 'مواصلات', icon: Car, color: '#3B82F6', soft: '#E7F0FF' },
  { id: 'shopping', label: 'تسوق', icon: ShoppingBag, color: '#E0559B', soft: '#FDE8F3' },
  { id: 'bills', label: 'فواتير', icon: Receipt, color: '#8942FE', soft: '#F1EDFF' },
  { id: 'health', label: 'صحة', icon: HeartPulse, color: '#E5484D', soft: '#FDECEF' },
  { id: 'learning', label: 'تعليم', icon: GraduationCap, color: '#0E9F9A', soft: '#E2F6F5' },
  { id: 'fun', label: 'ترفيه', icon: Popcorn, color: '#D4A10A', soft: '#FFF6D6' },
  { id: 'gifts', label: 'هدايا', icon: Gift, color: '#B14BE0', soft: '#F6E9FD' },
  { id: 'charity', label: 'صدقة', icon: HandHeart, color: '#22A06B', soft: '#E8F6EF' },
  { id: 'other', label: 'أخرى', icon: Ellipsis, color: '#6B7280', soft: '#EEF0F3' },
];

export const INCOME_CATS: Category[] = [
  { id: 'salary', label: 'راتب', icon: Briefcase, color: '#22A06B', soft: '#E8F6EF' },
  { id: 'projects', label: 'مشاريع', icon: Laptop, color: '#8942FE', soft: '#F1EDFF' },
  { id: 'gift-in', label: 'هدية', icon: Gift, color: '#D4A10A', soft: '#FFF6D6' },
  { id: 'other-in', label: 'أخرى', icon: Ellipsis, color: '#6B7280', soft: '#EEF0F3' },
];

export const catsFor = (t: TxType) => (t === 'expense' ? EXPENSE_CATS : INCOME_CATS);
export const catOf = (id: string): Category => [...EXPENSE_CATS, ...INCOME_CATS].find((c) => c.id === id) ?? EXPENSE_CATS[EXPENSE_CATS.length - 1];

const money = new Intl.NumberFormat('ar-SA-u-nu-latn', { maximumFractionDigits: 2 });
export const sar = (n: number) => `${money.format(n)} ر.س`;

export const inMonth = (t: Transaction, key: string) => t.date.startsWith(key);

export function monthTotals(list: Transaction[], key: string) {
  const items = list.filter((t) => inMonth(t, key));
  const expense = items.filter((t) => t.type === 'expense').reduce((n, t) => n + t.amount, 0);
  const income = items.filter((t) => t.type === 'income').reduce((n, t) => n + t.amount, 0);
  const byCat = new Map<string, number>();
  for (const t of items) if (t.type === 'expense') byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  return { items, expense, income, cats };
}

/** "12.5" / "١٢٫٥" / "12,5" → 12.5 */
export function parseAmount(s: string) {
  const ascii = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/g, '.').replace(/[^\d.]/g, '');
  const n = Number(ascii);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
