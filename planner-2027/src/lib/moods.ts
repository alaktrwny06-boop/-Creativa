import type { MoodId } from './types';

export const MOODS: { id: MoodId; label: string; color: string; soft: string; reply: string }[] = [
  { id: 'happy', label: 'سعيد', color: '#FED728', soft: '#FFF7D9', reply: 'الحمد لله! احتفظ بهذا الشعور، واكتب سببه.' },
  { id: 'calm', label: 'مرتاح', color: '#8ED1B5', soft: '#E6F6EF', reply: 'هدوء جميل، استمتع به.' },
  { id: 'grateful', label: 'ممتن', color: '#A57CFF', soft: '#F1EDFF', reply: 'الامتنان يفتح أبواب الخير. بماذا تشعر بالامتنان؟' },
  { id: 'tired', label: 'متعب', color: '#9DB4E0', soft: '#ECF1FA', reply: 'خذ قسطًا من الراحة، فجسمك يستحق العناية.' },
  { id: 'anxious', label: 'قلق', color: '#F5A97F', soft: '#FDEEE5', reply: 'تنفّس بعمق، واكتب ما يقلقك لتخففه عن صدرك.' },
  { id: 'sad', label: 'حزين', color: '#E58FA6', soft: '#FBE9EE', reply: 'لا بأس أن تحزن. الفضفضة تخفف، والفرج قريب.' },
];

export const mood = (id?: MoodId) => MOODS.find((m) => m.id === id);

export const VENT_PROMPTS = [
  'ما أكثر شيء يشغل بالك الآن؟',
  'ما الشيء الذي تتمنى لو قلته لأحد؟',
  'ما الموقف الذي أسعدك اليوم؟',
  'ماذا تحتاج الآن أكثر من أي شيء؟',
  'ما الذي تريد أن تتركه خلفك اليوم؟',
  'اكتب ثلاثة أشياء تشعر بالامتنان لها.',
];
