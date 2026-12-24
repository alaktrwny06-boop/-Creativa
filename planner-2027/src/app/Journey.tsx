import { Check, ChevronLeft, Cloud, CloudOff, Download, LoaderCircle, LocateFixed, LogOut, MapPin, ShieldCheck, Upload, UserX } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Route } from '../lib/types';
import { STEPS } from '../lib/content';
import { completion, stepScores, usePlanner } from '../store/planner';
import { exportBackup, readBackup } from '../lib/backup';
import { useAuth } from '../lib/auth';
import { CITIES, cityName } from '../lib/prayer';
import { cx, fmt } from '../lib/utils';
import { Illustration } from '../components/Illustrations';
import { Logo } from '../components/Logo';
import { ConfirmDialog, useToast } from '../components/Overlay';
import { ProgressRing } from '../components/ui';
import { YearRuler } from '../components/YearRuler';
import { AppHeader, SectionTitle } from './AppHeader';

export function Journey({ go }: { go: (r: Route) => void }) {
  const data = usePlanner();
  const pct = completion(data);
  const scores = stepScores(data);
  const stations = STEPS.filter((s) => s.id !== 'summary');

  return (
    <div className="app-page">
      <AppHeader title="حسابي" />
      <Profile />

      <SectionTitle>مدينتي</SectionTitle>
      <CityPicker />

      <SectionTitle>رحلة 2027</SectionTitle>
      <p className="-mt-2 mb-3 text-[13px] leading-6 text-ink-muted">خطتك للسنة في ثماني محطات، ويمكنك العودة إلى أي محطة متى شئت.</p>
      <section className="rounded-[28px] bg-white p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] text-ink-muted">اكتمال الخطة</p>
          <p className="text-[26px] font-semibold tabular-nums text-brand">{fmt(pct)}٪</p>
        </div>
        <YearRuler value={pct} className="mt-3" />
      </section>

      <ol className="mt-3 space-y-2">
        {stations.map((s, i) => {
          const v = scores[s.id];
          const done = v >= 1;
          return (
            <li key={s.id}>
              <button type="button" onClick={() => go(s.id)} className="flex w-full items-center gap-3 rounded-[22px] bg-white p-3 text-start transition-colors hover:bg-brand-tint/40">
                <Illustration name={s.id} className="w-14 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] text-ink-faint">المحطة {fmt(i + 1)}</span>
                  <span className="block truncate text-[15px] font-semibold text-cocoa">{s.label}</span>
                </span>
                {done ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white">
                    <Check size={16} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="relative">
                    <ProgressRing value={v * 100} size={32} stroke={3} />
                  </span>
                )}
                <ChevronLeft size={18} className="text-ink-faint" />
              </button>
            </li>
          );
        })}
      </ol>

      <button type="button" onClick={() => go('summary')} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-medium text-white shadow-[0_12px_26px_-14px_rgba(137,66,254,0.9)]">
        عرض خطتي كاملة
      </button>

      <SectionTitle>بياناتي</SectionTitle>
      <DataActions />

      <footer className="mt-10 flex flex-col items-center gap-3 pb-4 text-center">
        <Logo className="w-24 opacity-90" />
        <p className="text-[12px] text-ink-faint">2027 | سنة أحقق فيها أحلامي · الإصدار 2.0</p>
      </footer>
    </div>
  );
}

function Profile() {
  const { user, sync, lastSaved, mode } = useAuth();
  const name = usePlanner((s) => s.name);
  const setName = usePlanner((s) => s.setName);
  const first = (name || user?.name || '').trim();
  const status =
    sync === 'saving'
      ? { icon: <LoaderCircle size={14} className="animate-spin" />, text: 'جارٍ الحفظ…', cls: 'text-ink-muted' }
      : sync === 'offline'
        ? { icon: <CloudOff size={14} />, text: 'بلا اتصال، ستُحفظ تغييراتك عند عودة الإنترنت', cls: 'text-sun-ink' }
        : sync === 'error'
          ? { icon: <CloudOff size={14} />, text: 'تعذّر الحفظ، سنعيد المحاولة تلقائيًا', cls: 'text-[#C2334D]' }
          : { icon: <Cloud size={14} />, text: mode === 'local' ? 'محفوظة على هذا الجهاز (نسخة تجريبية)' : `محفوظة في حسابك${lastSaved ? '' : ''}`, cls: 'text-[#2F8F68]' };
  return (
    <section className="relative overflow-hidden rounded-[30px] bg-brand p-5 text-white">
      <div aria-hidden className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-white/10" />
      <div aria-hidden className="absolute -bottom-12 left-20 h-28 w-28 rounded-full bg-sun/30" />
      <div className="relative flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-[26px] font-semibold text-brand">{first ? first[0] : '؟'}</span>
        <div className="min-w-0 flex-1">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="الاسم" maxLength={40} placeholder="اسمك" className="w-full bg-transparent text-[20px] font-semibold text-white outline-none placeholder:text-white/60" />
          <p dir="ltr" className="truncate text-right text-[13px] text-white/75">{user?.email}</p>
        </div>
      </div>
      <p className={cx('relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium', status.cls)}>
        {status.icon}
        {status.text}
      </p>
    </section>
  );
}

function CityPicker() {
  const settings = usePlanner((s) => s.settings);
  const update = usePlanner((s) => s.updateSettings);
  const toast = useToast();
  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) return toast({ message: 'جهازك لا يدعم تحديد الموقع.' });
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        update({ cityId: 'gps', coords: { lat: +p.coords.latitude.toFixed(3), lng: +p.coords.longitude.toFixed(3) } });
        toast({ message: 'حُدّثت أوقات الصلاة حسب موقعك' });
      },
      () => {
        setLocating(false);
        toast({ message: 'لم نتمكن من تحديد موقعك. اختر مدينتك من القائمة.' });
      },
      { timeout: 10000 },
    );
  };
  return (
    <div className="rounded-[24px] bg-white p-4">
      <p className="mb-3 flex items-center gap-2 text-[13px] text-ink-muted">
        <MapPin size={15} className="text-brand" />
        أوقات الصلاة حسب تقويم أم القرى في: <b className="font-semibold text-cocoa">{cityName(settings)}</b>
      </p>
      <div className="flex gap-2">
        <select
          value={settings.cityId === 'gps' ? '' : settings.cityId}
          onChange={(e) => update({ cityId: e.target.value, coords: undefined })}
          aria-label="المدينة"
          className="field h-12 flex-1 appearance-none py-0"
        >
          {settings.cityId === 'gps' && <option value="">موقعي الحالي</option>}
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={locate} disabled={locating} className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-field bg-brand-tint px-4 text-[13px] font-medium text-brand disabled:opacity-60">
          {locating ? <LoaderCircle size={16} className="animate-spin" /> : <LocateFixed size={16} />}
          موقعي
        </button>
      </div>
    </div>
  );
}

function DataActions() {
  const data = usePlanner();
  const { signOut, deleteAccount, mode } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="overflow-hidden rounded-[24px] bg-white">
      <p className="flex items-start gap-3 border-b border-sand bg-brand-tint/60 px-4 py-3 text-[13px] leading-6 text-ink-muted">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-brand" />
        {mode === 'local'
          ? 'نسخة تجريبية: بياناتك محفوظة على هذا الجهاز فقط. احفظ نسخة احتياطية بين حين وآخر.'
          : 'كل ما تكتبه محفوظ في حسابك تلقائيًا، ويظهر لك في أي جهاز تسجّل الدخول منه. لا يطّلع عليه أحد غيرك.'}
      </p>
      <Row
        icon={<Download size={18} />}
        onClick={async () => {
          try {
            await exportBackup(data);
            toast({ message: 'تم حفظ نسخة احتياطية من خطتك' });
          } catch (e) {
            if ((e as { code?: string })?.code !== 'declined' && (e as { message?: string })?.message !== 'Share canceled') toast({ message: 'تعذّر حفظ النسخة الاحتياطية.' });
          }
        }}
      >
        حفظ نسخة احتياطية
      </Row>
      <Row icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>
        استعادة من نسخة احتياطية
      </Row>
      <Row icon={<LogOut size={18} />} danger onClick={() => setConfirm(true)}>
        تسجيل الخروج
      </Row>
      <Row icon={<UserX size={18} />} danger onClick={() => setConfirmDelete(true)}>
        حذف حسابي
      </Row>
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="حذف حسابك نهائيًا؟"
        body="سيُحذف حسابك وكل ما كتبته فيه من كل أجهزتك: المهام والأهداف والفضفضة والصور. لا يمكن التراجع عن هذا. احفظ نسخة احتياطية أولًا إن أردت."
        confirmLabel="حذف الحساب"
        onConfirm={async () => {
          try {
            await deleteAccount();
          } catch {
            toast({ message: 'تعذّر حذف الحساب. تأكد من اتصالك وحاول مرة أخرى.' });
          }
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            data.importData(await readBackup(f));
            toast({ message: 'تمت استعادة خطتك' });
          } catch {
            toast({ message: 'هذا الملف ليس نسخة احتياطية من التطبيق. اختر ملف ‎.json‎ حفظته منه.' });
          }
        }}
      />
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="تسجيل الخروج؟"
        body={mode === 'local' ? 'ستبقى بياناتك محفوظة على هذا الجهاز، وتعود إليها عند تسجيل الدخول بالبريد نفسه.' : 'بياناتك محفوظة في حسابك، وتعود إليها كاملة عند تسجيل الدخول مرة أخرى.'}
        confirmLabel="تسجيل الخروج"
        onConfirm={() => signOut()}
      />
    </div>
  );
}

function Row({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cx('flex w-full items-center gap-3 border-b border-sand px-4 py-3.5 text-start text-[15px] last:border-0 hover:bg-sand-soft/60', danger ? 'text-[#C2334D]' : 'text-ink')}>
      <span className={danger ? '' : 'text-brand'}>{icon}</span>
      <span className="flex-1">{children}</span>
      <ChevronLeft size={17} className="text-ink-faint" />
    </button>
  );
}
