export type Priority = 'high' | 'medium' | 'low';
export type Quarter = 'q1' | 'q2' | 'q3' | 'q4';

export interface Task {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  categoryId: string;
  title: string;
  why: string;
  outcome: string;
  /** month index 0-11 within 2027, or null */
  deadline: number | null;
  priority: Priority;
  quarter: Quarter | null;
  tasks: Task[];
  createdAt: number;
}

export type BoardKind = 'image' | 'quote' | 'word';
export type BoardSize = 'square' | 'tall' | 'wide';
export type BoardTone = 'paper' | 'sand' | 'cocoa';

export interface BoardItem {
  id: string;
  kind: BoardKind;
  imageId?: string;
  text?: string;
  size: BoardSize;
  tone: BoardTone;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  /** weekdays 0 (Sunday) – 6 (Saturday) */
  days: number[];
  /** yyyy-mm-dd -> true (done ✓) or false (missed ✗); absent = not recorded */
  log: Record<string, boolean>;
  createdAt: number;
}

export type TaskPeriod = 'daily' | 'weekly' | 'monthly';

/** A to-do in the daily / weekly / monthly lists. `date` is its due date (yyyy-mm-dd). */
export interface Todo {
  id: string;
  title: string;
  period: TaskPeriod;
  date: string;
  done: boolean;
  doneAt?: number;
  createdAt: number;
}

export type StepId =
  | 'welcome'
  | 'intro'
  | 'reflect'
  | 'vision'
  | 'goals'
  | 'board'
  | 'plan'
  | 'habits'
  | 'letter'
  | 'summary';

export interface PlannerData {
  name: string;
  reflection: Record<string, string>;
  vision: Record<string, string>;
  goals: Goal[];
  board: BoardItem[];
  habits: Habit[];
  letter: string;
  todos: Todo[];
  visited: StepId[];
  updatedAt: number;
}

/** App tabs, in addition to the journey steps. */
export type TabId = 'today' | 'tasks' | 'tracker' | 'journey' | 'summary';
export type Route = StepId | Exclude<TabId, 'summary'>;
