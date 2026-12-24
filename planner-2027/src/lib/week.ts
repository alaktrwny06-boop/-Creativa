import type { Todo } from './types';
import { endOfWeek, inPeriod, parseKey, startOfWeek } from './dates';

/** Everything due in a week: that week's daily tasks plus its weekly tasks. */
export function weekTodos(todos: Todo[], anchor: Date) {
  const a = startOfWeek(anchor);
  const b = endOfWeek(anchor);
  return todos.filter((t) => {
    if (t.period === 'weekly') return inPeriod(t, 'weekly', anchor);
    if (t.period === 'daily') {
      const d = parseKey(t.date);
      return d >= a && d <= b;
    }
    return false;
  });
}

export function weekProgress(todos: Todo[], anchor: Date) {
  const list = weekTodos(todos, anchor);
  const done = list.filter((t) => t.done).length;
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}

export const DEFAULT_TARGET = 80;

export const REWARD_IDEAS = ['قهوة من مكاني المفضل', 'نزهة مع العائلة', 'كتاب جديد', 'ساعتان لهوايتي', 'وجبة أحبها', 'يوم راحة بلا شاشات'];
