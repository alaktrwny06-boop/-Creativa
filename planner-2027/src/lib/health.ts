import { Activity, Apple, Bike, Dumbbell, Flame, Footprints, Moon, PersonStanding, StretchHorizontal, Sun, Sunrise, Waves, type LucideIcon } from 'lucide-react';
import type { HealthDay, HealthProfile, MealType } from './types';

export const MEAL_TYPES: { id: MealType; label: string; icon: LucideIcon; color: string; soft: string }[] = [
  { id: 'breakfast', label: 'الفطور', icon: Sunrise, color: '#F08C3B', soft: '#FFF1E4' },
  { id: 'lunch', label: 'الغداء', icon: Sun, color: '#D4A10A', soft: '#FFF6D6' },
  { id: 'dinner', label: 'العشاء', icon: Moon, color: '#8942FE', soft: '#F1EDFF' },
  { id: 'snack', label: 'سناك', icon: Apple, color: '#22A06B', soft: '#E8F6EF' },
];
export const mealType = (id: MealType) => MEAL_TYPES.find((m) => m.id === id) ?? MEAL_TYPES[0];

/** Common foods with approximate calories per usual serving. */
export interface FoodPreset {
  name: string;
  calories: number;
  type: MealType;
  healthy: boolean;
}

export const FOODS: FoodPreset[] = [
  { name: 'شوفان بالحليب والموز', calories: 350, type: 'breakfast', healthy: true },
  { name: 'بيضتان مسلوقتان', calories: 155, type: 'breakfast', healthy: true },
  { name: 'فول بزيت الزيتون', calories: 250, type: 'breakfast', healthy: true },
  { name: 'زبادي يوناني بالتوت', calories: 180, type: 'breakfast', healthy: true },
  { name: 'توست بر بالأفوكادو', calories: 300, type: 'breakfast', healthy: true },
  { name: 'لبنة وخبز بر', calories: 280, type: 'breakfast', healthy: true },
  { name: 'فطيرة جبن', calories: 420, type: 'breakfast', healthy: false },
  { name: 'سلطة دجاج مشوي', calories: 350, type: 'lunch', healthy: true },
  { name: 'صدر دجاج مع أرز بني', calories: 500, type: 'lunch', healthy: true },
  { name: 'سمك مشوي مع خضار', calories: 400, type: 'lunch', healthy: true },
  { name: 'كبسة دجاج (صحن)', calories: 650, type: 'lunch', healthy: false },
  { name: 'جريش (صحن)', calories: 400, type: 'lunch', healthy: true },
  { name: 'برجر مع بطاطس', calories: 900, type: 'lunch', healthy: false },
  { name: 'شوربة عدس', calories: 230, type: 'dinner', healthy: true },
  { name: 'ساندويتش تونة بخبز بر', calories: 380, type: 'dinner', healthy: true },
  { name: 'سلطة يونانية', calories: 250, type: 'dinner', healthy: true },
  { name: 'بيتزا (شريحتان)', calories: 560, type: 'dinner', healthy: false },
  { name: 'ثلاث تمرات', calories: 70, type: 'snack', healthy: true },
  { name: 'حفنة مكسرات', calories: 170, type: 'snack', healthy: true },
  { name: 'تفاحة', calories: 95, type: 'snack', healthy: true },
  { name: 'موزة', calories: 105, type: 'snack', healthy: true },
  { name: 'قهوة عربية', calories: 5, type: 'snack', healthy: true },
  { name: 'لاتيه بالحليب', calories: 190, type: 'snack', healthy: false },
  { name: 'قطعة شوكولاتة', calories: 230, type: 'snack', healthy: false },
];

/** Workout kinds with MET values (energy cost relative to rest). */
export const WORKOUTS: { id: string; label: string; icon: LucideIcon; met: number; color: string; soft: string }[] = [
  { id: 'walk', label: 'مشي', icon: Footprints, met: 3.5, color: '#22A06B', soft: '#E8F6EF' },
  { id: 'run', label: 'جري', icon: Flame, met: 9.8, color: '#E5484D', soft: '#FDECEF' },
  { id: 'gym', label: 'حديد', icon: Dumbbell, met: 5, color: '#8942FE', soft: '#F1EDFF' },
  { id: 'home', label: 'تمارين منزلية', icon: Activity, met: 6, color: '#F08C3B', soft: '#FFF1E4' },
  { id: 'yoga', label: 'يوغا', icon: PersonStanding, met: 2.5, color: '#0E9F9A', soft: '#E2F6F5' },
  { id: 'pilates', label: 'بيلاتس', icon: StretchHorizontal, met: 3, color: '#E0559B', soft: '#FDE8F3' },
  { id: 'swim', label: 'سباحة', icon: Waves, met: 7, color: '#3B82F6', soft: '#E7F0FF' },
  { id: 'bike', label: 'دراجة', icon: Bike, met: 7.5, color: '#D4A10A', soft: '#FFF6D6' },
];
export const workoutKind = (id: string) => WORKOUTS.find((w) => w.id === id) ?? WORKOUTS[0];

export const DEFAULT_WEIGHT = 65;
export const estimateBurn = (kind: string, minutes: number, weight = DEFAULT_WEIGHT) => Math.round(workoutKind(kind).met * weight * (minutes / 60));

const ACTIVITY = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 };

/** Mifflin–St Jeor estimate of daily calories, adjusted for the goal. */
export function suggestCalories(p: HealthProfile): number | null {
  if (!p.age || !p.height || !p.weight || !p.sex) return null;
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const tdee = bmr * ACTIVITY[p.activity ?? 'light'];
  const adj = p.goal === 'lose' ? -500 : p.goal === 'gain' ? 300 : 0;
  const min = p.sex === 'm' ? 1500 : 1200;
  return Math.max(min, Math.round((tdee + adj) / 10) * 10);
}

export function bmi(p: HealthProfile) {
  if (!p.height || !p.weight) return null;
  const v = p.weight / (p.height / 100) ** 2;
  const label = v < 18.5 ? 'أقل من الطبيعي' : v < 25 ? 'وزن صحي' : v < 30 ? 'زيادة وزن' : 'سمنة';
  return { value: Math.round(v * 10) / 10, label };
}

export function dayTotals(d?: HealthDay) {
  const eaten = (d?.meals ?? []).reduce((n, m) => n + m.calories, 0);
  const burned = (d?.workouts ?? []).reduce((n, w) => n + w.calories, 0);
  const minutes = (d?.workouts ?? []).reduce((n, w) => n + w.minutes, 0);
  return { eaten, burned, minutes };
}

export const HEALTHY_TIPS = [
  'نص صحنك خضار، وربعه بروتين، وربعه نشويات.',
  'اشرب كوب ماء قبل كل وجبة.',
  'امشِ ١٠ دقائق بعد الأكل، تفرق مع السكر.',
  'خلّ التمر والمكسرات سناكك بدل الحلا.',
  'نم بدري: قلة النوم تزيد الجوع.',
  'اختر الخبز البر بدل الأبيض.',
];
