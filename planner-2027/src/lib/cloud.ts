import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlannerData } from './types';

export interface CloudUser {
  id: string;
  email: string;
  name?: string;
}
export type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'OTHER';

export interface Cloud {
  /** supabase = real accounts in the cloud; local = demo accounts on this device only */
  mode: 'supabase' | 'local';
  getUser(): Promise<CloudUser | null>;
  onChange(cb: (u: CloudUser | null, e: AuthEvent) => void): () => void;
  signUp(name: string, email: string, password: string): Promise<{ needsConfirm: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  /** redirects to Google and back; the session is picked up on return */
  signInWithGoogle(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  signOut(): Promise<void>;
  /** permanently deletes the account and everything in it */
  deleteAccount(): Promise<void>;
  load(uid: string): Promise<{ data: PlannerData; updatedAt: number } | null>;
  save(uid: string, data: PlannerData): Promise<void>;
  uploadImage(uid: string, id: string, dataUrl: string): Promise<void>;
  downloadImage(uid: string, id: string): Promise<string | null>;
  deleteImage(uid: string, id: string): Promise<void>;
}

/** Arabic messages for the errors people actually hit. */
export function authMessage(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e ?? '').toLowerCase();
  if (m.includes('google-demo')) return 'الدخول بحساب Google يعمل بعد ربط التطبيق بقاعدة البيانات.';
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) return 'الدخول بحساب Google غير مفعّل بعد.';
  if (m.includes('invalid login') || m.includes('invalid_credentials')) return 'البريد أو كلمة المرور غير صحيحة.';
  if (m.includes('already registered') || m.includes('already exists')) return 'هذا البريد مسجّل مسبقًا. سجّل الدخول بدلًا من ذلك.';
  if (m.includes('not confirmed')) return 'فعّل حسابك أولًا من الرسالة التي وصلت إلى بريدك.';
  if (m.includes('password') && (m.includes('6') || m.includes('8') || m.includes('weak') || m.includes('short'))) return 'كلمة المرور قصيرة. استخدم 8 أحرف على الأقل.';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) return 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.';
  if (m.includes('invalid') && m.includes('email')) return 'اكتب بريدًا إلكترونيًا صحيحًا.';
  if (m.includes('fetch') || m.includes('network') || m.includes('failed to')) return 'تعذّر الاتصال بالإنترنت. تأكد من اتصالك وحاول مرة أخرى.';
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
const dataUrlToBlob = (u: string) => {
  const [head, body] = u.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'image/jpeg';
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
};

/* ---------------- Supabase (production) ---------------- */

function supabaseCloud(url: string, key: string): Cloud {
  let client: SupabaseClient | null = null;
  const sb = async () => {
    if (!client) {
      const { createClient } = await import('@supabase/supabase-js');
      client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'bad-auth', detectSessionInUrl: true, flowType: 'pkce' } });
    }
    return client;
  };
  const toUser = (u: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null | undefined): CloudUser | null =>
    u ? { id: u.id, email: u.email ?? '', name: ((u.user_metadata?.name || u.user_metadata?.full_name || u.user_metadata?.given_name) as string) || undefined } : null;
  const redirect = () => window.location.origin + window.location.pathname;
  const check = <T extends { error: unknown }>(r: T) => {
    if (r.error) throw r.error;
    return r;
  };

  return {
    mode: 'supabase',
    async getUser() {
      const { data } = await (await sb()).auth.getSession();
      return toUser(data.session?.user);
    },
    onChange(cb) {
      let unsub = () => {};
      sb().then((c) => {
        const { data } = c.auth.onAuthStateChange((event, session) => {
          const e: AuthEvent = event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'PASSWORD_RECOVERY' ? event : 'OTHER';
          cb(toUser(session?.user), e);
        });
        unsub = () => data.subscription.unsubscribe();
      });
      return () => unsub();
    },
    async signUp(name, email, password) {
      const r = check(await (await sb()).auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: redirect() } }));
      // Supabase returns a user with no identities when the email is already taken (to avoid leaking accounts).
      if (r.data.user && r.data.user.identities?.length === 0) throw new Error('already registered');
      return { needsConfirm: !r.data.session };
    },
    async signInWithGoogle() {
      check(await (await sb()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect(), queryParams: { prompt: 'select_account' } } }));
    },
    async signIn(email, password) {
      check(await (await sb()).auth.signInWithPassword({ email, password }));
    },
    async resetPassword(email) {
      check(await (await sb()).auth.resetPasswordForEmail(email, { redirectTo: redirect() }));
    },
    async updatePassword(password) {
      check(await (await sb()).auth.updateUser({ password }));
    },
    async signOut() {
      await (await sb()).auth.signOut();
    },
    async deleteAccount() {
      const c = await sb();
      check(await c.rpc('delete_my_account'));
      await c.auth.signOut();
    },
    async load(uid) {
      const r = check(await (await sb()).from('planner_state').select('data, updated_at').eq('user_id', uid).maybeSingle());
      if (!r.data) return null;
      return { data: r.data.data as PlannerData, updatedAt: Number(r.data.updated_at) || 0 };
    },
    async save(uid, data) {
      check(await (await sb()).from('planner_state').upsert({ user_id: uid, data, updated_at: data.updatedAt }));
    },
    async uploadImage(uid, id, dataUrl) {
      check(await (await sb()).storage.from('board').upload(`${uid}/${id}.jpg`, dataUrlToBlob(dataUrl), { upsert: true, contentType: 'image/jpeg' }));
    },
    async downloadImage(uid, id) {
      const r = await (await sb()).storage.from('board').download(`${uid}/${id}.jpg`);
      return r.data ? blobToDataUrl(r.data) : null;
    },
    async deleteImage(uid, id) {
      await (await sb()).storage.from('board').remove([`${uid}/${id}.jpg`]);
    },
  };
}

/* ---------------- Local demo (no server configured) ---------------- */

function localCloud(): Cloud {
  const ACC = 'bad-demo:accounts';
  const SES = 'bad-demo:session';
  const listeners = new Set<(u: CloudUser | null, e: AuthEvent) => void>();
  type Acc = { id: string; name: string; hash: string };
  const accounts = (): Record<string, Acc> => JSON.parse(localStorage.getItem(ACC) || '{}');
  const hash = async (s: string) => {
    if (!crypto?.subtle) return s;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bad2027:' + s));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  };
  const current = (): CloudUser | null => {
    const email = localStorage.getItem(SES);
    const a = email ? accounts()[email] : undefined;
    return a && email ? { id: a.id, email, name: a.name } : null;
  };
  const emit = (e: AuthEvent) => listeners.forEach((l) => l(current(), e));
  const wait = () => new Promise((r) => setTimeout(r, 250));

  return {
    mode: 'local',
    async getUser() {
      return current();
    },
    onChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signUp(name, email, password) {
      await wait();
      const all = accounts();
      if (all[email]) throw new Error('already registered');
      if (password.length < 8) throw new Error('password short');
      all[email] = { id: 'demo-' + Math.random().toString(36).slice(2, 10), name, hash: await hash(password) };
      localStorage.setItem(ACC, JSON.stringify(all));
      localStorage.setItem(SES, email);
      emit('SIGNED_IN');
      return { needsConfirm: false };
    },
    async signInWithGoogle() {
      throw new Error('google-demo');
    },
    async signIn(email, password) {
      await wait();
      const a = accounts()[email];
      if (!a || a.hash !== (await hash(password))) throw new Error('invalid login');
      localStorage.setItem(SES, email);
      emit('SIGNED_IN');
    },
    async resetPassword() {
      await wait();
    },
    async updatePassword(password) {
      const email = localStorage.getItem(SES);
      const all = accounts();
      if (email && all[email]) {
        all[email].hash = await hash(password);
        localStorage.setItem(ACC, JSON.stringify(all));
      }
    },
    async signOut() {
      localStorage.removeItem(SES);
      emit('SIGNED_OUT');
    },
    async deleteAccount() {
      const email = localStorage.getItem(SES);
      const all = accounts();
      if (email && all[email]) {
        localStorage.removeItem('bad-demo:data:' + all[email].id);
        delete all[email];
        localStorage.setItem(ACC, JSON.stringify(all));
      }
      localStorage.removeItem(SES);
      emit('SIGNED_OUT');
    },
    async load(uid) {
      const v = localStorage.getItem('bad-demo:data:' + uid);
      if (!v) return null;
      const data = JSON.parse(v) as PlannerData;
      return { data, updatedAt: data.updatedAt ?? 0 };
    },
    async save(uid, data) {
      localStorage.setItem('bad-demo:data:' + uid, JSON.stringify(data));
    },
    // demo mode keeps images in this device's IndexedDB only
    async uploadImage() {},
    async downloadImage() {
      return null;
    },
    async deleteImage() {},
  };
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloud: Cloud = URL_ && KEY_ ? supabaseCloud(URL_, KEY_) : localCloud();
