import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import type { PrayerId, Settings } from './types';

export const CITIES = [
  { id: 'riyadh', name: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { id: 'jeddah', name: 'جدة', lat: 21.5433, lng: 39.1728 },
  { id: 'makkah', name: 'مكة المكرمة', lat: 21.4225, lng: 39.8262 },
  { id: 'madinah', name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111 },
  { id: 'dammam', name: 'الدمام', lat: 26.4207, lng: 50.0888 },
  { id: 'khobar', name: 'الخبر', lat: 26.2172, lng: 50.1971 },
  { id: 'taif', name: 'الطائف', lat: 21.2703, lng: 40.4158 },
  { id: 'abha', name: 'أبها', lat: 18.2164, lng: 42.5053 },
  { id: 'khamis', name: 'خميس مشيط', lat: 18.3, lng: 42.7333 },
  { id: 'tabuk', name: 'تبوك', lat: 28.3835, lng: 36.5662 },
  { id: 'buraydah', name: 'بريدة', lat: 26.326, lng: 43.975 },
  { id: 'hail', name: 'حائل', lat: 27.5114, lng: 41.7208 },
  { id: 'jazan', name: 'جازان', lat: 16.8892, lng: 42.5511 },
  { id: 'najran', name: 'نجران', lat: 17.4917, lng: 44.1322 },
  { id: 'albaha', name: 'الباحة', lat: 20.0129, lng: 41.4677 },
  { id: 'jubail', name: 'الجبيل', lat: 27.0046, lng: 49.646 },
  { id: 'ahsa', name: 'الأحساء', lat: 25.3831, lng: 49.5866 },
  { id: 'yanbu', name: 'ينبع', lat: 24.0895, lng: 38.0618 },
  { id: 'arar', name: 'عرعر', lat: 30.9753, lng: 41.0381 },
  { id: 'sakaka', name: 'سكاكا', lat: 29.9697, lng: 40.2064 },
] as const;

export const PRAYERS: { id: PrayerId; name: string }[] = [
  { id: 'fajr', name: 'الفجر' },
  { id: 'dhuhr', name: 'الظهر' },
  { id: 'asr', name: 'العصر' },
  { id: 'maghrib', name: 'المغرب' },
  { id: 'isha', name: 'العشاء' },
];

export function cityName(s: Settings) {
  if (s.cityId === 'gps') return 'موقعي الحالي';
  return CITIES.find((c) => c.id === s.cityId)?.name ?? 'الرياض';
}

/** Times are computed on the device with the Umm al-Qura method: no internet needed. */
export function prayerTimes(s: Settings, date = new Date()) {
  const c = s.cityId === 'gps' && s.coords ? s.coords : (CITIES.find((x) => x.id === s.cityId) ?? CITIES[0]);
  const t = new PrayerTimes(new Coordinates(c.lat, c.lng), date, CalculationMethod.UmmAlQura());
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha } as Record<PrayerId | 'sunrise', Date>;
}

const localFmt = new Intl.DateTimeFormat('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true });
const saudiFmt = new Intl.DateTimeFormat('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Riyadh' });
/** Saudi cities always show Saudi time, even if the device clock is set to another zone. */
export const formatTime = (d: Date, s?: Settings) => (s && s.cityId !== 'gps' ? saudiFmt : localFmt).format(d);

/** The next prayer from now (rolls over to tomorrow's Fajr after Isha). */
export function nextPrayer(s: Settings, now = new Date()) {
  const t = prayerTimes(s, now);
  const upcoming = PRAYERS.find((p) => t[p.id] > now);
  if (upcoming) return { ...upcoming, at: t[upcoming.id] };
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { ...PRAYERS[0], at: prayerTimes(s, tomorrow).fajr };
}

/** The prayer whose time has come and not yet passed to the next one (null before Fajr). */
export function currentPrayer(s: Settings, now = new Date()): PrayerId | null {
  const t = prayerTimes(s, now);
  let cur: PrayerId | null = null;
  for (const p of PRAYERS) if (t[p.id] <= now) cur = p.id;
  return cur;
}

export function countdown(to: Date, now = new Date()) {
  const mins = Math.max(0, Math.round((to.getTime() - now.getTime()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} دقيقة`;
  if (m === 0) return h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`;
  return `${h} س ${m} د`;
}
