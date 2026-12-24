import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Info, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { authMessage, cloud } from '../lib/cloud';
import { useAuth } from '../lib/auth';
import { prayerTimes } from '../lib/prayer';
import { cx } from '../lib/utils';
import { SkyScene, dayPhase } from '../components/Art';
import { Logo } from '../components/Logo';
import { Button, Field, TextInput } from '../components/ui';

type Mode = 'signin' | 'signup' | 'forgot' | 'sent' | 'confirm';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthScreen() {
  const { mode: backend, recovery } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const now = new Date();
  const phase = dayPhase(now, prayerTimes({ cityId: 'riyadh' }, now));

  if (recovery) return <NewPassword />;

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <div className="relative h-[calc(15rem+env(safe-area-inset-top))] shrink-0 overflow-hidden">
        <SkyScene phase={phase} className="absolute inset-0 h-full w-full" />
      </div>
      <main className="relative -mt-12 flex-1 rounded-t-[36px] bg-cream px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mx-auto w-36" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {mode === 'signin' || mode === 'signup' ? (
                <Credentials mode={mode} setMode={setMode} />
              ) : mode === 'forgot' ? (
                <Forgot setMode={setMode} />
              ) : (
                <Notice
                  title={mode === 'sent' ? 'أرسلنا لك رابطًا' : 'بقيت خطوة واحدة'}
                  body={
                    mode === 'sent'
                      ? 'افتح بريدك واضغط الرابط لتعيين كلمة مرور جديدة. إن لم تجد الرسالة، فابحث في مجلد الرسائل غير المرغوب فيها.'
                      : 'أرسلنا رسالة تفعيل إلى بريدك. اضغط الرابط فيها، ثم عد إلى هنا وسجّل الدخول.'
                  }
                  onBack={() => setMode('signin')}
                />
              )}
            </motion.div>
          </AnimatePresence>
          {backend === 'local' && (
            <p className="mt-8 flex items-start gap-2 rounded-2xl bg-sun-tint px-4 py-3 text-[12px] leading-6 text-sun-ink">
              <Info size={15} className="mt-1 shrink-0" />
              نسخة تجريبية: الحسابات والبيانات محفوظة على هذا الجهاز فقط إلى أن يُربط التطبيق بقاعدة البيانات.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

function Credentials({ mode, setMode }: { mode: 'signin' | 'signup'; setMode: (m: Mode) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const signup = mode === 'signup';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    const next: typeof errors = {};
    if (signup && !name.trim()) next.name = 'اكتب اسمك.';
    if (!EMAIL.test(em)) next.email = 'اكتب بريدًا إلكترونيًا صحيحًا، مثل name@gmail.com';
    if (signup ? password.length < 8 : !password) next.password = signup ? 'استخدم 8 أحرف على الأقل.' : 'اكتب كلمة المرور.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      if (signup) {
        const r = await cloud.signUp(name.trim(), em, password);
        if (r.needsConfirm) setMode('confirm');
      } else {
        await cloud.signIn(em, password);
      }
    } catch (err) {
      setErrors({ form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-7">
      <h1 className="text-center text-[24px] font-semibold text-cocoa">{signup ? 'ابدأ رحلتك' : 'أهلًا بعودتك'}</h1>
      <p className="mt-1 text-center text-[14px] text-ink-muted">{signup ? 'أنشئ حسابك، وتُحفظ خطتك في كل أجهزتك.' : 'سجّل الدخول لتكمل من حيث توقفت.'}</p>

      <GoogleButton signup={signup} onError={(m) => setErrors({ form: m })} />
      <div className="my-5 flex items-center gap-3 text-[12px] text-ink-faint">
        <span className="h-px flex-1 bg-sand" />
        أو بالبريد الإلكتروني
        <span className="h-px flex-1 bg-sand" />
      </div>

      <div className="space-y-4">
        {signup && (
          <Field label="الاسم" htmlFor="au-name" error={errors.name}>
            <TextInput id="au-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={40} aria-invalid={!!errors.name} placeholder="كيف نناديك؟" />
          </Field>
        )}
        <Field label="البريد الإلكتروني" htmlFor="au-email" error={errors.email}>
          <TextInput id="au-email" type="email" dir="ltr" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} className="text-left" placeholder="name@gmail.com" />
        </Field>
        <Field label="كلمة المرور" htmlFor="au-pass" error={errors.password} hint={signup ? '8 أحرف على الأقل' : undefined}>
          <div className="relative">
            <TextInput
              id="au-pass"
              type={show ? 'text' : 'password'}
              dir="ltr"
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!errors.password}
              className="pe-12 text-left"
            />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} className="absolute inset-y-0 end-1 my-auto flex h-10 w-10 items-center justify-center rounded-full text-ink-faint hover:text-brand">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        {!signup && (
          <button type="button" onClick={() => setMode('forgot')} className="text-[13px] font-medium text-brand">
            نسيت كلمة المرور؟
          </button>
        )}
      </div>

      {errors.form && (
        <p role="alert" className="mt-4 rounded-2xl bg-[#FDECEF] px-4 py-3 text-[13px] text-[#C2334D]">
          {errors.form}
        </p>
      )}

      <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
        {busy ? 'لحظة…' : signup ? 'إنشاء الحساب' : 'تسجيل الدخول'}
      </Button>
      <p className="mt-5 text-center text-[14px] text-ink-muted">
        {signup ? 'لديك حساب؟ ' : 'ليس لديك حساب؟ '}
        <button type="button" onClick={() => { setErrors({}); setMode(signup ? 'signin' : 'signup'); }} className="font-semibold text-brand">
          {signup ? 'سجّل الدخول' : 'أنشئ حسابًا'}
        </button>
      </p>
    </form>
  );
}

function GoogleButton({ signup, onError }: { signup: boolean; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await cloud.signInWithGoogle();
        } catch (err) {
          onError(authMessage(err));
          setBusy(false);
        }
      }}
      className="mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-full border border-sand-deep bg-white text-[15px] font-medium text-cocoa transition-colors hover:border-brand-soft hover:bg-brand-tint disabled:opacity-60"
    >
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5Z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44Z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5Z" />
      </svg>
      {busy ? 'لحظة…' : signup ? 'التسجيل بحساب Google' : 'الدخول بحساب Google'}
    </button>
  );
}

function Forgot({ setMode }: { setMode: (m: Mode) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!EMAIL.test(em)) return setError('اكتب بريدًا إلكترونيًا صحيحًا.');
    setBusy(true);
    try {
      await cloud.resetPassword(em);
      setMode('sent');
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-7">
      <button type="button" onClick={() => setMode('signin')} className="mb-4 inline-flex items-center gap-1 text-[13px] text-ink-muted hover:text-brand">
        <ArrowRight size={15} />
        رجوع
      </button>
      <h1 className="text-[22px] font-semibold text-cocoa">استعادة كلمة المرور</h1>
      <p className="mt-1 text-[14px] leading-7 text-ink-muted">اكتب بريدك، وسنرسل لك رابطًا لتعيين كلمة مرور جديدة.</p>
      <div className="mt-5">
        <Field label="البريد الإلكتروني" htmlFor="fg-email" error={error}>
          <TextInput id="fg-email" type="email" dir="ltr" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="text-left" placeholder="name@gmail.com" />
        </Field>
      </div>
      <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
        {busy ? 'لحظة…' : 'إرسال الرابط'}
      </Button>
    </form>
  );
}

function Notice({ title, body, onBack }: { title: string; body: string; onBack: () => void }) {
  return (
    <div className="mt-8 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint text-brand">
        <MailCheck size={30} />
      </span>
      <h1 className="mt-4 text-[22px] font-semibold text-cocoa">{title}</h1>
      <p className="mt-2 text-[14px] leading-7 text-ink-muted">{body}</p>
      <Button variant="secondary" className="mt-6" onClick={onBack}>
        العودة إلى تسجيل الدخول
      </Button>
    </div>
  );
}

function NewPassword() {
  const { endRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('استخدم 8 أحرف على الأقل.');
    try {
      await cloud.updatePassword(password);
      setDone(true);
      setTimeout(() => {
        window.location.hash = '';
        endRecovery();
      }, 1200);
    } catch (err) {
      setError(authMessage(err));
    }
  };
  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream px-6">
      <form onSubmit={submit} noValidate className="w-full max-w-sm">
        <Logo className="mx-auto w-32" />
        <h1 className="mt-6 text-center text-[22px] font-semibold text-cocoa">كلمة مرور جديدة</h1>
        <div className="mt-5">
          <Field label="كلمة المرور الجديدة" htmlFor="np" error={error} hint="8 أحرف على الأقل">
            <TextInput id="np" type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="text-left" />
          </Field>
        </div>
        <Button type="submit" size="lg" className={cx('mt-6 w-full')} disabled={done}>
          {done ? 'تم الحفظ ✓' : 'حفظ كلمة المرور'}
        </Button>
      </form>
    </div>
  );
}
