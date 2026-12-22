import type { Priority, Quarter, StepId } from './types';

export interface StepMeta {
  id: StepId;
  label: string;
  title: string;
  description: string;
}

export const STEPS: StepMeta[] = [
  { id: 'intro', label: 'البداية', title: 'قبل أن نبدأ، ما اسمك؟', description: 'سنكتب اسمك على خطتك، ونناديك به طوال الرحلة.' },
  { id: 'reflect', label: 'وداع 2026', title: 'قبل أن نبدأ عامًا جديدًا…', description: 'ستة أسئلة هادئة تراجع فيها عامك. اكتب ما يحضرك، وتخطَّ ما لا تريد الإجابة عنه.' },
  { id: 'vision', label: 'رؤيتي', title: 'لنبدأ بمعرفة ما نريده حقًا', description: 'قبل الأهداف تأتي الصورة. صف الحياة التي تريد أن تعيشها في نهاية العام.' },
  { id: 'goals', label: 'أهدافي', title: 'أهدافي لعام 2027', description: 'اختر الجوانب التي تهمك، وأضف لكل جانب ما تريد تحقيقه ولماذا.' },
  { id: 'board', label: 'لوحة الأحلام', title: 'لوحة أحلامي', description: 'صور وكلمات تذكّرك كل يوم بما تسعى إليه. أضف ما يلهمك ورتّبه كما تحب.' },
  { id: 'plan', label: 'خطة السنة', title: 'خطة سنتي', description: 'وزّع أهدافك على أرباع السنة، وقسّم كل هدف إلى خطوات صغيرة تستطيع أن تبدأ بها.' },
  { id: 'habits', label: 'عاداتي', title: 'عاداتي اليومية', description: 'الأهداف الكبيرة تُبنى بعادات صغيرة. أضف عاداتك، واختر أيامها، وسجّل التزامك.' },
  { id: 'letter', label: 'رسالتي', title: 'رسالة مني إلى نفسي في نهاية 2027', description: 'تخيّل أنك الآن في آخر يوم من عام 2027، وقد عشت سنة مليئة بالتجارب والإنجازات. ماذا تريد أن تقول لنفسك؟' },
  { id: 'summary', label: 'خطتي', title: 'خطتي لعام 2027', description: '' },
];

export interface Question {
  id: string;
  text: string;
  hint: string;
}

export const REFLECTION_QUESTIONS: Question[] = [
  { id: 'best', text: 'ما أجمل شيء حدث لك في 2026؟', hint: 'لحظة، شخص، خبر، أو يوم عادي بقي في ذاكرتك.' },
  { id: 'achievement', text: 'ما أكبر إنجاز حققته؟', hint: 'كبيرًا كان أو صغيرًا، ما دمت فخورًا به.' },
  { id: 'lesson', text: 'ما الدرس الذي تعلمته؟', hint: 'شيء فهمته عن نفسك أو عن الحياة.' },
  { id: 'differently', text: 'ما الشيء الذي تتمنى لو فعلته بشكل مختلف؟', hint: 'بلا لوم، فقط لتعرف ما الذي ستغيّره.' },
  { id: 'leave', text: 'ما العادات التي تريد تركها خلفك؟', hint: 'ما الذي أخذ من وقتك وطاقتك أكثر مما أعطاك؟' },
  { id: 'grateful', text: 'ما أكثر شيء تشعر بالامتنان له؟', hint: 'اختم سنتك بما يستحق الشكر.' },
];

export const VISION_QUESTIONS: Question[] = [
  { id: 'life', text: 'كيف أريد أن تكون حياتي في نهاية 2027؟', hint: 'صف يومًا عاديًا في نهاية السنة: أين أنت، ومع من، وماذا تفعل؟' },
  { id: 'feel', text: 'كيف أريد أن أشعر؟', hint: 'مطمئن، متحمس، متوازن… اختر مشاعرك واكتب السبب.' },
  { id: 'top3', text: 'ما أهم ثلاثة أشياء أريد تحقيقها؟', hint: 'اكتب كل واحد في سطر.' },
  { id: 'time', text: 'ما الشيء الذي سأمنح نفسي وقتًا أكبر له؟', hint: 'شيء تؤجّله دائمًا، ويستحق أن تمنحه مكانه.' },
  { id: 'self', text: 'ما النسخة التي أريد أن أصبح عليها؟', hint: 'صفاتها، طريقة تفكيرها، وكيف تتعامل مع يومها.' },
];

export interface Category {
  id: string;
  title: string;
  description: string;
  icon: string;
  example: string;
}

export const CATEGORIES: Category[] = [
  { id: 'faith', title: 'الجانب الديني والروحاني', description: 'علاقتك بالله، وسكينتك الداخلية.', icon: 'moon', example: 'ختم القرآن مرتين خلال السنة' },
  { id: 'health', title: 'الصحة واللياقة البدنية', description: 'جسمك، نومك، طاقتك وتغذيتك.', icon: 'heart', example: 'المشي 8 آلاف خطوة يوميًا' },
  { id: 'growth', title: 'التطور الشخصي والتعلم', description: 'مهارات جديدة، قراءة، ودورات.', icon: 'book', example: 'قراءة 24 كتابًا' },
  { id: 'career', title: 'العمل والمسيرة المهنية', description: 'دورك، مشاريعك، وخطوتك القادمة.', icon: 'briefcase', example: 'إطلاق مشروعي الخاص' },
  { id: 'money', title: 'المال والاستثمار والادخار', description: 'دخلك، مصاريفك، ومستقبلك المالي.', icon: 'wallet', example: 'ادخار 20% من الدخل الشهري' },
  { id: 'family', title: 'العائلة والعلاقات الاجتماعية', description: 'من تحب، ووقتك معهم.', icon: 'users', example: 'عشاء عائلي أسبوعي بلا جوالات' },
  { id: 'travel', title: 'السفر والتجارب الجديدة', description: 'أماكن تزورها، وأشياء تجربها لأول مرة.', icon: 'plane', example: 'زيارة العُلا في الشتاء' },
  { id: 'hobbies', title: 'الهوايات والإبداع', description: 'ما تصنعه بيدك لأنك تحبه.', icon: 'palette', example: 'تعلّم الخط العربي' },
  { id: 'home', title: 'المنزل ونمط الحياة', description: 'مساحتك، روتينك، وتفاصيل يومك.', icon: 'home', example: 'تنظيم البيت وتخفيف الأغراض' },
];

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'high', label: 'عالية' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'low', label: 'منخفضة' },
];

export const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const WEEKDAYS_SHORT = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

export const QUARTERS: { id: Quarter; label: string; months: string; range: [number, number] }[] = [
  { id: 'q1', label: 'الربع الأول', months: 'يناير – مارس', range: [0, 2] },
  { id: 'q2', label: 'الربع الثاني', months: 'أبريل – يونيو', range: [3, 5] },
  { id: 'q3', label: 'الربع الثالث', months: 'يوليو – سبتمبر', range: [6, 8] },
  { id: 'q4', label: 'الربع الرابع', months: 'أكتوبر – ديسمبر', range: [9, 11] },
];

export const HABIT_ICONS = ['sun', 'droplet', 'book', 'footprints', 'moon', 'dumbbell', 'pen', 'leaf', 'coffee', 'heart'];

export const HABIT_SUGGESTIONS = ['شرب 8 أكواب ماء', 'قراءة 10 صفحات', 'المشي 30 دقيقة', 'أذكار الصباح', 'النوم قبل الساعة 11', 'كتابة يومياتي'];

export const CLOSING_LINE = '2027 ليست سنة أنتظر فيها التغيير، بل سنة أصنع فيها التغيير.';

export function quarterForMonth(m: number): Quarter {
  return (['q1', 'q2', 'q3', 'q4'] as Quarter[])[Math.floor(m / 3)];
}
