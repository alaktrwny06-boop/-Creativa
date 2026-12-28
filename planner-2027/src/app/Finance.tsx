import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, PiggyBank, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import type { Transaction, TxType } from '../lib/types';
import { monthKey, monthLabel, parseKey, relativeDay, startOfMonth, today, toKey } from '../lib/dates';
import { catOf, catsFor, monthTotals, parseAmount, sar } from '../lib/finance';
import { haptic } from '../lib/native';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { Sheet, useToast } from '../components/Overlay';
import { Button, Field, Segmented, TextInput } from '../components/ui';
import { AppHeader } from './AppHeader';

export function Finance() {
  const txs = usePlanner((s) => s.transactions);
  const budgets = usePlanner((s) => s.budgets);
  const [month, setMonth] = useState(() => startOfMonth(today()));
  const [sheet, setSheet] = useState<{ tx?: Transaction } | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  const key = monthKey(month);
  const { items, expense, income, cats } = monthTotals(txs, key);
  const budget = budgets[key];
  const used = budget ? expense / budget : 0;
  const isCurrent = key === monthKey(today());
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  const groups = new Map<string, Transaction[]>();
  for (const t of [...items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)) {
    groups.set(t.date, [...(groups.get(t.date) ?? []), t]);
  }

  return (
    <div className="app-page">
      <AppHeader title="المالية" subtitle="مصاريفك ودخلك وميزانيتك في مكان واحد." />

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <div>
      <div className="mb-4 flex items-center justify-between rounded-full bg-white p-1 shadow-[0_10px_30px_-24px_rgba(137,66,254,0.6)]">
        <button type="button" aria-label="الشهر السابق" onClick={() => shift(-1)} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
          <ChevronRight size={20} />
        </button>
        <p className="text-[15px] font-semibold text-cocoa" aria-live="polite">
          {monthLabel(month)}
        </p>
        <button type="button" aria-label="الشهر التالي" onClick={() => shift(1)} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* summary */}
      <section className="rounded-[32px] p-5 text-white shadow-[0_24px_50px_-28px_rgba(137,66,254,0.9)]" style={{ background: 'linear-gradient(140deg, #9B5CFF 0%, #8942FE 45%, #6A2BDB 100%)' }}>
        <p className="text-[13px] text-white/75">مصاريف الشهر</p>
        <p className="mt-1 text-[34px] font-semibold leading-tight tabular-nums">{sar(expense)}</p>

        {budget ? (
          <button type="button" onClick={() => setBudgetOpen(true)} className="mt-4 block w-full text-start">
            <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
              <motion.div
                className={cx('h-full rounded-full', used >= 1 ? 'bg-[#FF8A8E]' : used >= 0.8 ? 'bg-sun' : 'bg-white')}
                initial={false}
                animate={{ width: `${Math.min(100, used * 100)}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </div>
            <p className="mt-2 text-[13px] text-white/85">
              {used >= 1 ? `تجاوزت الميزانية بـ ${sar(expense - budget)}` : `باقي ${sar(budget - expense)} من ميزانية ${sar(budget)}`}
            </p>
          </button>
        ) : (
          <button type="button" onClick={() => setBudgetOpen(true)} className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-medium hover:bg-white/25">
            <PiggyBank size={15} />
            حدّد ميزانية الشهر
          </button>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-[20px] bg-white/12 p-3" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <p className="flex items-center gap-1 text-[12px] text-white/75">
              <TrendingUp size={13} />
              الدخل
            </p>
            <p className="mt-0.5 text-[16px] font-semibold tabular-nums">{sar(income)}</p>
          </div>
          <div className="rounded-[20px] p-3" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <p className="flex items-center gap-1 text-[12px] text-white/75">
              <TrendingDown size={13} />
              الصافي
            </p>
            <p className={cx('mt-0.5 text-[16px] font-semibold tabular-nums', income - expense < 0 && 'text-[#FFD0D2]')}>{sar(income - expense)}</p>
          </div>
        </div>
      </section>

      {/* by category */}
      {cats.length > 0 && (
        <section className="mt-6 rounded-[28px] bg-white p-4 shadow-[0_18px_40px_-30px_rgba(137,66,254,0.6)]">
          <h2 className="mb-3 text-[16px] font-semibold text-cocoa">وين راحت فلوسك؟</h2>
          <ul className="space-y-3">
            {cats.map(([id, amount]) => {
              const c = catOf(id);
              const I = c.icon;
              const share = expense ? amount / expense : 0;
              return (
                <li key={id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: c.soft, color: c.color }}>
                    <I size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-[14px]">
                      <span className="font-medium text-cocoa">{c.label}</span>
                      <span className="tabular-nums text-ink-muted">
                        {sar(amount)} <span className="text-[12px] text-ink-faint">· {fmt(Math.round(share * 100))}٪</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand-soft">
                      <motion.div className="h-full rounded-full" style={{ background: c.color }} initial={false} animate={{ width: `${share * 100}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      </div>

      {/* transactions */}
      <section className="mt-6 lg:mt-0">
        <h2 className="mb-3 text-[17px] font-semibold text-cocoa">العمليات</h2>
        {items.length === 0 ? (
          <div className="rounded-[28px] bg-white px-6 py-10 text-center shadow-[0_18px_40px_-30px_rgba(137,66,254,0.6)]">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint text-brand">
              <PiggyBank size={30} />
            </span>
            <h3 className="mt-4 text-[16px] font-semibold text-cocoa">ما سجّلت أي عملية {isCurrent ? 'هذا الشهر' : 'في هذا الشهر'}</h3>
            <p className="mt-1 text-[14px] leading-7 text-ink-muted">سجّل مصاريفك أول بأول، وتعرف آخر الشهر وين راحت فلوسك.</p>
            <Button className="mt-5" onClick={() => setSheet({})}>
              <Plus size={18} />
              أضف أول عملية
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            {[...groups.entries()].map(([date, list]) => (
              <div key={date}>
                <p className="mb-2 text-[13px] font-medium text-ink-faint">{relativeDay(parseKey(date))}</p>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {list.map((t) => (
                      <TxRow key={t.id} tx={t} onEdit={() => setSheet({ tx: t })} />
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      </div>

      <motion.button
        type="button"
        aria-label="إضافة عملية"
        onClick={() => {
          haptic('light');
          setSheet({});
        }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-[calc(6.25rem+max(0.75rem,env(safe-area-inset-bottom)))] left-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_14px_30px_-10px_rgba(137,66,254,0.85)] md:bottom-32 md:left-10 lg:bottom-8"
      >
        <Plus size={26} strokeWidth={2.4} />
      </motion.button>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet?.tx ? 'تعديل العملية' : 'عملية جديدة'}>
        {sheet && <TxForm key={sheet.tx?.id ?? 'new'} tx={sheet.tx} defaultDate={isCurrent ? today() : month} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={budgetOpen} onClose={() => setBudgetOpen(false)} title="ميزانية الشهر" subtitle={`كم تبغى تصرف كحد أقصى في ${monthLabel(month)}؟`}>
        {budgetOpen && <BudgetForm monthKey={key} current={budget} onDone={() => setBudgetOpen(false)} />}
      </Sheet>
    </div>
  );
}

function TxRow({ tx, onEdit }: { tx: Transaction; onEdit: () => void }) {
  const c = catOf(tx.category);
  const I = c.icon;
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
      <button type="button" onClick={onEdit} className="flex w-full items-center gap-3 rounded-[22px] bg-white p-3 pe-4 text-start shadow-[0_8px_24px_-20px_rgba(33,37,41,0.5)]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: c.soft, color: c.color }}>
          <I size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-cocoa">{c.label}</span>
          {tx.note && <span className="block truncate text-[12px] text-ink-faint">{tx.note}</span>}
        </span>
        <span className={cx('shrink-0 text-[15px] font-semibold tabular-nums', tx.type === 'income' ? 'text-[#1E8A5C]' : 'text-cocoa')} dir="ltr">
          {tx.type === 'income' ? '+' : '−'}
          {sar(tx.amount)}
        </span>
      </button>
    </motion.li>
  );
}

function TxForm({ tx, defaultDate, onDone }: { tx?: Transaction; defaultDate: Date; onDone: () => void }) {
  const add = usePlanner((s) => s.addTransaction);
  const update = usePlanner((s) => s.updateTransaction);
  const remove = usePlanner((s) => s.removeTransaction);
  const restore = usePlanner((s) => s.restoreTransaction);
  const toast = useToast();
  const [type, setType] = useState<TxType>(tx?.type ?? 'expense');
  const [amount, setAmount] = useState(tx ? String(tx.amount) : '');
  const [category, setCategory] = useState(tx?.category ?? 'food');
  const [note, setNote] = useState(tx?.note ?? '');
  const [date, setDate] = useState(tx?.date ?? toKey(defaultDate));
  const [error, setError] = useState('');
  const cats = catsFor(type);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!n || n <= 0) {
      setError('اكتب المبلغ بالأرقام.');
      return;
    }
    const payload = { type, amount: n, category: cats.some((c) => c.id === category) ? category : cats[0].id, note: note.trim() || undefined, date: date || toKey(today()) };
    if (tx) update(tx.id, payload);
    else add(payload);
    haptic('light');
    toast({ message: tx ? 'تم حفظ التعديلات' : type === 'expense' ? 'سُجّل المصروف' : 'سُجّل الدخل' });
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Segmented
        name="نوع العملية"
        value={type}
        onChange={(t) => {
          setType(t);
          setCategory(catsFor(t)[0].id);
        }}
        options={[
          { id: 'expense', label: 'مصروف' },
          { id: 'income', label: 'دخل' },
        ]}
      />
      <Field label="المبلغ (ر.س)" htmlFor="tx-amount" error={error}>
        <TextInput
          id="tx-amount"
          data-autofocus
          inputMode="decimal"
          dir="ltr"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError('');
          }}
          placeholder="0"
          aria-invalid={!!error}
          className="!text-[22px] font-semibold text-start"
        />
      </Field>
      <Field label="التصنيف">
        <div className="grid grid-cols-4 gap-2">
          {cats.map((c) => {
            const I = c.icon;
            const on = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(c.id)}
                className={cx('flex flex-col items-center gap-1 rounded-[18px] py-2.5 text-[12px] transition-all', on ? 'bg-brand-tint font-semibold text-brand ring-2 ring-brand' : 'bg-sand-soft/70 text-ink-muted')}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: c.soft, color: c.color }}>
                  <I size={17} />
                </span>
                {c.label}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="ملاحظة" htmlFor="tx-note" optional>
        <TextInput id="tx-note" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder={type === 'expense' ? 'مثلًا: غداء مع صديقاتي' : 'مثلًا: دفعة مشروع'} />
      </Field>
      <Field label="التاريخ" htmlFor="tx-date">
        <TextInput id="tx-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="text-start" />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" className="flex-1">
          {tx ? 'حفظ التعديلات' : 'حفظ'}
        </Button>
        {tx && (
          <Button
            variant="secondary"
            aria-label="حذف العملية"
            className="!px-4 hover:!border-[#C2334D] hover:!bg-[#FDECEF] hover:!text-[#C2334D]"
            onClick={() => {
              const r = remove(tx.id);
              onDone();
              if (r) toast({ message: 'حُذفت العملية', action: { label: 'تراجع', run: () => restore(r.tx, r.index) } });
            }}
          >
            <Trash2 size={17} />
          </Button>
        )}
      </div>
    </form>
  );
}

function BudgetForm({ monthKey: key, current, onDone }: { monthKey: string; current?: number; onDone: () => void }) {
  const setBudget = usePlanner((s) => s.setBudget);
  const [value, setValue] = useState(current ? String(current) : '');
  const [error, setError] = useState('');
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseAmount(value);
        if (!n || n <= 0) {
          setError('اكتب المبلغ بالأرقام.');
          return;
        }
        setBudget(key, n);
        onDone();
      }}
    >
      <Field label="الميزانية (ر.س)" htmlFor="budget" error={error}>
        <TextInput id="budget" data-autofocus inputMode="decimal" dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} placeholder="مثلًا 3000" className="!text-[22px] font-semibold text-start" />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" className="flex-1">
          حفظ الميزانية
        </Button>
        {current && (
          <Button
            variant="secondary"
            onClick={() => {
              setBudget(key, null);
              onDone();
            }}
          >
            إزالة
          </Button>
        )}
      </div>
    </form>
  );
}
