import { useState } from 'react';
import { MONTHS, PRIORITIES, quarterForMonth } from '../lib/content';
import type { Goal, Priority } from '../lib/types';
import { usePlanner } from '../store/planner';
import { burst, firstTime } from '../lib/celebrate';
import { AutoTextarea, Button, Field, Segmented, TextInput } from './ui';

export function GoalForm({ categoryId, goal, example, onDone }: { categoryId: string; goal?: Goal; example: string; onDone: (savedTitle: string) => void }) {
  const addGoal = usePlanner((s) => s.addGoal);
  const updateGoal = usePlanner((s) => s.updateGoal);
  const [title, setTitle] = useState(goal?.title ?? '');
  const [why, setWhy] = useState(goal?.why ?? '');
  const [outcome, setOutcome] = useState(goal?.outcome ?? '');
  const [deadline, setDeadline] = useState<number | null>(goal?.deadline ?? null);
  const [priority, setPriority] = useState<Priority>(goal?.priority ?? 'medium');
  const [error, setError] = useState('');
  const idp = goal?.id ?? 'new';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('اكتب الهدف في جملة قصيرة لنحفظه.');
      document.getElementById(`g-title-${idp}`)?.focus();
      return;
    }
    const payload = { categoryId, title: title.trim(), why: why.trim(), outcome: outcome.trim(), deadline, priority };
    if (goal) {
      updateGoal(goal.id, { ...payload, quarter: goal.quarter ?? (deadline !== null ? quarterForMonth(deadline) : null) });
    } else {
      addGoal({ ...payload, quarter: deadline !== null ? quarterForMonth(deadline) : null });
      if (firstTime('first-goal')) burst(null, true);
    }
    onDone(payload.title);
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <Field label="ما هدفك؟" htmlFor={`g-title-${idp}`} error={error}>
        <TextInput
          id={`g-title-${idp}`}
          data-autofocus
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder={`مثلًا: ${example}`}
          aria-invalid={!!error}
          maxLength={140}
        />
      </Field>
      <Field label="لماذا يهمك هذا الهدف؟" htmlFor={`g-why-${idp}`} optional hint="السبب هو ما يعيدك إلى الهدف حين يضعف الحماس.">
        <AutoTextarea id={`g-why-${idp}`} minRows={2} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="لأن…" />
      </Field>
      <Field label="كيف ستعرف أنك حققته؟" htmlFor={`g-out-${idp}`} optional hint="نتيجة واضحة يمكنك قياسها.">
        <AutoTextarea id={`g-out-${idp}`} minRows={2} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="في نهاية السنة سأكون…" />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="الموعد المستهدف" htmlFor={`g-dl-${idp}`} optional>
          <select
            id={`g-dl-${idp}`}
            value={deadline ?? ''}
            onChange={(e) => setDeadline(e.target.value === '' ? null : Number(e.target.value))}
            className="field h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%23A58A72%22 stroke-width=%221.5%22><path d=%22M4 6l4 4 4-4%22/></svg>')] bg-[length:16px] bg-[left_1rem_center] bg-no-repeat py-0"
          >
            <option value="">بدون موعد محدد</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i}>
                نهاية {m} 2027
              </option>
            ))}
          </select>
        </Field>
        <Field label="الأولوية">
          <Segmented name="الأولوية" value={priority} onChange={setPriority} options={PRIORITIES} />
        </Field>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="submit" className="flex-1 sm:flex-none">
          {goal ? 'حفظ التعديلات' : 'حفظ الهدف'}
        </Button>
        <Button variant="ghost" onClick={() => onDone('')}>
          إلغاء
        </Button>
      </div>
    </form>
  );
}
