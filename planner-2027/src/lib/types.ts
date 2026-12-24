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
  /** marked ✗: the day passed without doing it */
  missed?: boolean;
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

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type MoodId = 'happy' | 'calm' | 'grateful' | 'tired' | 'anxious' | 'sad';

/** Everything recorded for one calendar day. */
export interface DayLog {
  prayers?: Partial<Record<PrayerId, boolean>>;
  /** dhikr id -> times said, for the morning and evening sets */
  adhkar?: { morning?: Record<string, number>; evening?: Record<string, number> };
  mood?: MoodId;
  moodNote?: string;
  /** free writing: فضفضة */
  vent?: string;
  /** the day's top three */
  priorities?: string[];
}

export interface WeekPlan {
  focus?: string;
  reward?: string;
  /** % of the week's tasks to unlock the reward */
  target?: number;
  claimedAt?: number;
}

export interface MonthPlan {
  focus?: string;
  intentions?: string[];
}

export interface Settings {
  cityId: string;
  /** set when the city is taken from the device location */
  coords?: { lat: number; lng: number };
}

export type TxType = 'expense' | 'income';

/** A money entry in the finance section (amount in riyals). */
export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note?: string;
  /** yyyy-mm-dd */
  date: string;
  createdAt: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  type: MealType;
  name: string;
  calories: number;
  /** image id in the image store */
  photo?: string;
  healthy?: boolean;
  createdAt: number;
}

export interface Workout {
  id: string;
  kind: string;
  minutes: number;
  calories: number;
  note?: string;
  createdAt: number;
}

export interface HealthDay {
  meals?: Meal[];
  workouts?: Workout[];
  /** glasses of water */
  water?: number;
  steps?: number;
  weight?: number;
}

export interface HealthProfile {
  sex?: 'f' | 'm';
  age?: number;
  height?: number;
  weight?: number;
  activity?: 'low' | 'light' | 'moderate' | 'high';
  goal?: 'lose' | 'keep' | 'gain';
  calorieGoal?: number;
  waterGoal?: number;
}

export interface PlannerData {
  name: string;
  reflection: Record<string, string>;
  vision: Record<string, string>;
  goals: Goal[];
  board: BoardItem[];
  habits: Habit[];
  letter: string;
  todos: Todo[];
  /** yyyy-mm-dd -> day log */
  days: Record<string, DayLog>;
  /** week start (Sunday) yyyy-mm-dd -> plan */
  weeks: Record<string, WeekPlan>;
  /** yyyy-mm -> plan */
  months: Record<string, MonthPlan>;
  settings: Settings;
  transactions: Transaction[];
  /** yyyy-mm-dd -> food, workouts and water */
  health: Record<string, HealthDay>;
  healthProfile: HealthProfile;
  /** yyyy-mm -> monthly spending budget */
  budgets: Record<string, number>;
  visited: StepId[];
  updatedAt: number;
}

/** App tabs, in addition to the journey steps. */
export type TabId = 'today' | 'tasks' | 'calendar' | 'tracker' | 'journey' | 'summary' | 'finance' | 'health';
export type Route = StepId | Exclude<TabId, 'summary'>;
