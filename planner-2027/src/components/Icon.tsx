import {
  Moon, HeartPulse, BookOpen, Briefcase, Wallet, Users, Plane, Palette, House,
  Sun, Droplet, Footprints, Dumbbell, PenLine, Leaf, Coffee, Heart, type LucideProps,
} from 'lucide-react';

const MAP = {
  moon: Moon,
  heart: HeartPulse,
  book: BookOpen,
  briefcase: Briefcase,
  wallet: Wallet,
  users: Users,
  plane: Plane,
  palette: Palette,
  home: House,
  sun: Sun,
  droplet: Droplet,
  footprints: Footprints,
  dumbbell: Dumbbell,
  pen: PenLine,
  leaf: Leaf,
  coffee: Coffee,
  love: Heart,
} as const;

export function Icon({ name, ...p }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? Sun;
  return <C strokeWidth={1.5} {...p} />;
}
