import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { BoardItem, DayLog, Goal, Habit, MonthPlan, PlannerData, PrayerId, Quarter, Settings, StepId, Task, Todo, Transaction, WeekPlan, HealthDay, HealthProfile, Meal, Workout } from '../lib/types';
import { REFLECTION_QUESTIONS, VISION_QUESTIONS } from '../lib/content';
import { uid } from '../lib/utils';

type GoalInput = Omit<Goal, 'id' | 'createdAt' | 'tasks' | 'quarter'> & { quarter?: Quarter | null };

interface Actions {
  setName: (name: string) => void;
  setAnswer: (section: 'reflection' | 'vision', id: string, value: string) => void;
  setLetter: (v: string) => void;
  markVisited: (s: StepId) => void;

  addGoal: (g: GoalInput) => string;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  removeGoal: (id: string) => { goal: Goal; index: number } | null;
  restoreGoal: (goal: Goal, index: number) => void;
  addTask: (goalId: string, text: string) => void;
  updateTask: (goalId: string, taskId: string, patch: Partial<Task>) => void;
  removeTask: (goalId: string, taskId: string) => void;

  addBoardItem: (item: Omit<BoardItem, 'id'>) => string;
  updateBoardItem: (id: string, patch: Partial<BoardItem>) => void;
  removeBoardItem: (id: string) => { item: BoardItem; index: number } | null;
  restoreBoardItem: (item: BoardItem, index: number) => void;
  reorderBoard: (ids: string[]) => void;

  addHabit: (h: Omit<Habit, 'id' | 'createdAt' | 'log'>) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  /** cycles a day: not recorded → ✓ → ✗ → not recorded */
  toggleHabitDay: (id: string, key: string) => void;
  setHabitDay: (id: string, key: string, value: boolean | null) => void;
  removeHabit: (id: string) => { habit: Habit; index: number } | null;
  restoreHabit: (habit: Habit, index: number) => void;

  addTodo: (t: Pick<Todo, 'title' | 'period' | 'date'>) => string;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  toggleTodo: (id: string) => boolean;
  /** ✓ done, ✗ missed, or null to clear */
  setTodoStatus: (id: string, status: 'done' | 'missed' | null) => void;
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  removeTransaction: (id: string) => { tx: Transaction; index: number } | null;
  restoreTransaction: (tx: Transaction, index: number) => void;
  setBudget: (monthKey: string, amount: number | null) => void;
  updateHealthDay: (key: string, patch: Partial<HealthDay>) => void;
  addMeal: (key: string, m: Omit<Meal, 'id' | 'createdAt'>) => void;
  updateMeal: (key: string, id: string, patch: Partial<Meal>) => void;
  removeMeal: (key: string, id: string) => Meal | null;
  addWorkout: (key: string, w: Omit<Workout, 'id' | 'createdAt'>) => void;
  updateWorkout: (key: string, id: string, patch: Partial<Workout>) => void;
  removeWorkout: (key: string, id: string) => void;
  updateHealthProfile: (patch: Partial<HealthProfile>) => void;
  removeTodo: (id: string) => { todo: Todo; index: number } | null;
  restoreTodo: (todo: Todo, index: number) => void;

  updateDay: (key: string, patch: Partial<DayLog>) => void;
  setPrayer: (key: string, id: PrayerId, value: boolean) => void;
  setDhikr: (key: string, set: 'morning' | 'evening', id: string, count: number) => void;
  updateWeek: (weekKey: string, patch: Partial<WeekPlan>) => void;
  updateMonth: (monthKey: string, patch: Partial<MonthPlan>) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  importData: (d: PlannerData) => void;
  reset: () => void;
}

const initial: PlannerData = {
  name: '',
  reflection: {},
  vision: {},
  goals: [],
  board: [],
  habits: [],
  letter: '',
  todos: [],
  days: {},
  weeks: {},
  months: {},
  settings: { cityId: 'riyadh' },
  transactions: [],
  budgets: {},
  health: {},
  healthProfile: {},
  visited: [],
  updatedAt: Date.now(),
};

const insertAt = <T,>(arr: T[], item: T, index: number) => {
  const next = [...arr];
  next.splice(Math.min(index, next.length), 0, item);
  return next;
};

export const usePlanner = create<PlannerData & Actions>()(
  persist(
    (set, get) => {
      const touch = (patch: Partial<PlannerData>) => set({ ...patch, updatedAt: Date.now() });
      const mapGoal = (id: string, fn: (g: Goal) => Goal) =>
        touch({ goals: get().goals.map((g) => (g.id === id ? fn(g) : g)) });

      return {
        ...initial,
        setName: (name) => touch({ name }),
        setAnswer: (section, id, value) => touch({ [section]: { ...get()[section], [id]: value } }),
        setLetter: (letter) => touch({ letter }),
        markVisited: (s) => {
          if (!get().visited.includes(s)) set({ visited: [...get().visited, s] });
        },

        addGoal: (g) => {
          const id = uid();
          touch({ goals: [...get().goals, { quarter: null, ...g, id, tasks: [], createdAt: Date.now() }] });
          return id;
        },
        updateGoal: (id, patch) => mapGoal(id, (g) => ({ ...g, ...patch })),
        removeGoal: (id) => {
          const index = get().goals.findIndex((g) => g.id === id);
          if (index < 0) return null;
          const goal = get().goals[index];
          touch({ goals: get().goals.filter((g) => g.id !== id) });
          return { goal, index };
        },
        restoreGoal: (goal, index) => touch({ goals: insertAt(get().goals, goal, index) }),
        addTask: (goalId, text) =>
          mapGoal(goalId, (g) => ({ ...g, tasks: [...g.tasks, { id: uid(), text, done: false }] })),
        updateTask: (goalId, taskId, patch) =>
          mapGoal(goalId, (g) => ({ ...g, tasks: g.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)) })),
        removeTask: (goalId, taskId) =>
          mapGoal(goalId, (g) => ({ ...g, tasks: g.tasks.filter((t) => t.id !== taskId) })),

        addBoardItem: (item) => {
          const id = uid();
          touch({ board: [...get().board, { ...item, id }] });
          return id;
        },
        updateBoardItem: (id, patch) =>
          touch({ board: get().board.map((b) => (b.id === id ? { ...b, ...patch } : b)) }),
        removeBoardItem: (id) => {
          const index = get().board.findIndex((b) => b.id === id);
          if (index < 0) return null;
          const item = get().board[index];
          touch({ board: get().board.filter((b) => b.id !== id) });
          return { item, index };
        },
        restoreBoardItem: (item, index) => touch({ board: insertAt(get().board, item, index) }),
        reorderBoard: (ids) => {
          const byId = new Map(get().board.map((b) => [b.id, b]));
          touch({ board: ids.map((id) => byId.get(id)!).filter(Boolean) });
        },

        addHabit: (h) => touch({ habits: [...get().habits, { ...h, id: uid(), log: {}, createdAt: Date.now() }] }),
        updateHabit: (id, patch) =>
          touch({ habits: get().habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) }),
        toggleHabitDay: (id, key) =>
          touch({
            habits: get().habits.map((h) => {
              if (h.id !== id) return h;
              const log = { ...h.log };
              if (log[key] === true) log[key] = false;
              else if (log[key] === false) delete log[key];
              else log[key] = true;
              return { ...h, log };
            }),
          }),
        setHabitDay: (id, key, value) =>
          touch({
            habits: get().habits.map((h) => {
              if (h.id !== id) return h;
              const log = { ...h.log };
              if (value === null) delete log[key];
              else log[key] = value;
              return { ...h, log };
            }),
          }),
        removeHabit: (id) => {
          const index = get().habits.findIndex((h) => h.id === id);
          if (index < 0) return null;
          const habit = get().habits[index];
          touch({ habits: get().habits.filter((h) => h.id !== id) });
          return { habit, index };
        },
        restoreHabit: (habit, index) => touch({ habits: insertAt(get().habits, habit, index) }),

        addTodo: (t) => {
          const id = uid();
          touch({ todos: [...get().todos, { ...t, id, done: false, createdAt: Date.now() }] });
          return id;
        },
        updateTodo: (id, patch) => touch({ todos: get().todos.map((t) => (t.id === id ? { ...t, ...patch } : t)) }),
        toggleTodo: (id) => {
          let nowDone = false;
          touch({
            todos: get().todos.map((t) => {
              if (t.id !== id) return t;
              nowDone = !t.done;
              return { ...t, done: nowDone, missed: false, doneAt: nowDone ? Date.now() : undefined };
            }),
          });
          return nowDone;
        },
        setTodoStatus: (id, status) =>
          touch({
            todos: get().todos.map((t) =>
              t.id === id ? { ...t, done: status === 'done', missed: status === 'missed', doneAt: status === 'done' ? Date.now() : undefined } : t,
            ),
          }),
        addTransaction: (t) => touch({ transactions: [{ ...t, id: uid(), createdAt: Date.now() }, ...get().transactions] }),
        updateTransaction: (id, patch) => touch({ transactions: get().transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) }),
        removeTransaction: (id) => {
          const index = get().transactions.findIndex((t) => t.id === id);
          if (index < 0) return null;
          const tx = get().transactions[index];
          touch({ transactions: get().transactions.filter((t) => t.id !== id) });
          return { tx, index };
        },
        restoreTransaction: (tx, index) => touch({ transactions: insertAt(get().transactions, tx, index) }),
        setBudget: (k, amount) => {
          const budgets = { ...get().budgets };
          if (amount === null) delete budgets[k];
          else budgets[k] = amount;
          touch({ budgets });
        },
        updateHealthDay: (key, patch) => touch({ health: { ...get().health, [key]: { ...get().health[key], ...patch } } }),
        addMeal: (key, m) => {
          const day = get().health[key] ?? {};
          touch({ health: { ...get().health, [key]: { ...day, meals: [...(day.meals ?? []), { ...m, id: uid(), createdAt: Date.now() }] } } });
        },
        updateMeal: (key, id, patch) => {
          const day = get().health[key] ?? {};
          touch({ health: { ...get().health, [key]: { ...day, meals: (day.meals ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) } } });
        },
        removeMeal: (key, id) => {
          const day = get().health[key] ?? {};
          const meal = (day.meals ?? []).find((x) => x.id === id) ?? null;
          touch({ health: { ...get().health, [key]: { ...day, meals: (day.meals ?? []).filter((x) => x.id !== id) } } });
          return meal;
        },
        addWorkout: (key, w) => {
          const day = get().health[key] ?? {};
          touch({ health: { ...get().health, [key]: { ...day, workouts: [...(day.workouts ?? []), { ...w, id: uid(), createdAt: Date.now() }] } } });
        },
        updateWorkout: (key, id, patch) => {
          const day = get().health[key] ?? {};
          touch({ health: { ...get().health, [key]: { ...day, workouts: (day.workouts ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) } } });
        },
        removeWorkout: (key, id) => {
          const day = get().health[key] ?? {};
          touch({ health: { ...get().health, [key]: { ...day, workouts: (day.workouts ?? []).filter((x) => x.id !== id) } } });
        },
        updateHealthProfile: (patch) => touch({ healthProfile: { ...get().healthProfile, ...patch } }),
        removeTodo: (id) => {
          const index = get().todos.findIndex((t) => t.id === id);
          if (index < 0) return null;
          const todo = get().todos[index];
          touch({ todos: get().todos.filter((t) => t.id !== id) });
          return { todo, index };
        },
        restoreTodo: (todo, index) => touch({ todos: insertAt(get().todos, todo, index) }),

        updateDay: (key, patch) => touch({ days: { ...get().days, [key]: { ...get().days[key], ...patch } } }),
        setPrayer: (key, id, value) => {
          const day = get().days[key] ?? {};
          touch({ days: { ...get().days, [key]: { ...day, prayers: { ...day.prayers, [id]: value } } } });
        },
        setDhikr: (key, which, id, count) => {
          const day = get().days[key] ?? {};
          const adhkar = { ...day.adhkar, [which]: { ...day.adhkar?.[which], [id]: count } };
          touch({ days: { ...get().days, [key]: { ...day, adhkar } } });
        },
        updateWeek: (k, patch) => touch({ weeks: { ...get().weeks, [k]: { ...get().weeks[k], ...patch } } }),
        updateMonth: (k, patch) => touch({ months: { ...get().months, [k]: { ...get().months[k], ...patch } } }),
        updateSettings: (patch) => touch({ settings: { ...get().settings, ...patch } }),

        importData: (d) => set({ ...initial, ...d, updatedAt: d.updatedAt ?? Date.now() }),
        reset: () => set({ ...initial, updatedAt: Date.now() }),
      };
    },
    {
      name: 'planner-2027',
      version: 2,
      migrate: (state) => ({ ...initial, ...(state as Partial<PlannerData>) }),
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        name: s.name,
        reflection: s.reflection,
        vision: s.vision,
        goals: s.goals,
        board: s.board,
        habits: s.habits,
        letter: s.letter,
        todos: s.todos,
        days: s.days,
        weeks: s.weeks,
        months: s.months,
        settings: s.settings,
        transactions: s.transactions,
        budgets: s.budgets,
        health: s.health,
        healthProfile: s.healthProfile,
        visited: s.visited,
        updatedAt: s.updatedAt,
      }),
    },
  ),
);

/** The plain data (no actions), for saving to the cloud. */
export function snapshot(s: PlannerData): PlannerData {
  return {
    name: s.name, reflection: s.reflection, vision: s.vision, goals: s.goals, board: s.board, habits: s.habits,
    letter: s.letter, todos: s.todos, days: s.days, weeks: s.weeks, months: s.months, settings: s.settings, transactions: s.transactions, budgets: s.budgets, health: s.health, healthProfile: s.healthProfile,
    visited: s.visited, updatedAt: s.updatedAt,
  };
}
export const emptyPlanner = initial;

/* ---------- derived ---------- */

const answered = (rec: Record<string, string>, ids: string[]) =>
  ids.filter((id) => (rec[id] ?? '').trim().length > 0).length;

export function stepScores(d: PlannerData): Record<StepId, number> {
  const assigned = d.goals.filter((g) => g.quarter).length;
  return {
    welcome: 1,
    intro: d.name.trim() ? 1 : 0,
    reflect: answered(d.reflection, REFLECTION_QUESTIONS.map((q) => q.id)) / REFLECTION_QUESTIONS.length,
    vision: answered(d.vision, VISION_QUESTIONS.map((q) => q.id)) / VISION_QUESTIONS.length,
    goals: Math.min(1, d.goals.length / 3),
    board: Math.min(1, d.board.length / 4),
    plan: d.goals.length ? assigned / d.goals.length : 0,
    habits: Math.min(1, d.habits.length),
    letter: Math.min(1, d.letter.trim().length / 120),
    summary: 0,
  };
}

const SCORED: StepId[] = ['intro', 'reflect', 'vision', 'goals', 'board', 'plan', 'habits', 'letter'];

export function completion(d: PlannerData) {
  const s = stepScores(d);
  return Math.round((SCORED.reduce((a, k) => a + s[k], 0) / SCORED.length) * 100);
}
