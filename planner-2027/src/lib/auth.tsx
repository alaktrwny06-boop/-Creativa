import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cloud, type CloudUser } from './cloud';
import { clearImageCache, setImageRemote } from './images';
import { clearImages } from './backup';
import { snapshot, usePlanner } from '../store/planner';

export type SyncState = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

interface AuthCtx {
  user: CloudUser | null;
  /** true until the session (and the user's data) has been loaded */
  loading: boolean;
  /** opened from a password-reset email */
  recovery: boolean;
  sync: SyncState;
  lastSaved: number | null;
  mode: 'supabase' | 'local';
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  endRecovery: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);
export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('AuthProvider missing');
  return c;
};

const OWNER = 'planner-2027:owner';
/** device flags that belong to the person, not the device */
const PERSONAL_FLAGS = ['planner-2027:onboarded', 'planner-2027:last-step', 'planner-2027:celebrated'];

/** While true, local changes are not sent to the cloud (signing out, switching accounts). */
let suspended = false;

async function wipeLocal() {
  suspended = true;
  usePlanner.getState().reset();
  usePlanner.setState({ updatedAt: 0 });
  await clearImages().catch(() => {});
  clearImageCache();
  PERSONAL_FLAGS.forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem(OWNER);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const [sync, setSync] = useState<SyncState>('idle');
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const ready = useRef<string | null>(null);

  /** Pull the user's data, decide which copy wins, then keep the cloud copy up to date. */
  const attach = async (u: CloudUser) => {
    if (ready.current === u.id) return;
    ready.current = u.id;
    setLoading(true);
    try {
      if (localStorage.getItem(OWNER) !== u.id) await wipeLocal();
      const local = usePlanner.getState();
      const remote = await cloud.load(u.id);
      if (remote && remote.updatedAt >= (local.updatedAt || 0)) {
        usePlanner.getState().importData({ ...remote.data, updatedAt: remote.updatedAt });
      } else if (local.updatedAt) {
        await cloud.save(u.id, snapshot(usePlanner.getState()));
      }
      const s = usePlanner.getState();
      if (!s.name && u.name) s.setName(u.name);
      if (usePlanner.getState().name) localStorage.setItem('planner-2027:onboarded', '1');
      localStorage.setItem(OWNER, u.id);
      setImageRemote({
        upload: (id, url) => cloud.uploadImage(u.id, id, url),
        download: (id) => cloud.downloadImage(u.id, id),
        remove: (id) => cloud.deleteImage(u.id, id),
      });
      setSync('saved');
      setLastSaved(Date.now());
    } catch {
      setSync(navigator.onLine ? 'error' : 'offline');
    } finally {
      suspended = false;
      setUser(u);
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    if (/type=recovery/.test(window.location.hash)) setRecovery(true);
    cloud.getUser().then((u) => {
      if (!alive) return;
      if (u) attach(u);
      else setLoading(false);
    });
    const off = cloud.onChange((u, e) => {
      if (e === 'PASSWORD_RECOVERY') setRecovery(true);
      if (u && e !== 'SIGNED_OUT') attach(u);
      if (!u) {
        ready.current = null;
        setUser(null);
        setImageRemote(null);
      }
    });
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* autosave: every change is written to the cloud a moment later */
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    const flush = async () => {
      if (!pending || suspended) return;
      pending = false;
      setSync('saving');
      try {
        await cloud.save(user.id, snapshot(usePlanner.getState()));
        setSync('saved');
        setLastSaved(Date.now());
      } catch {
        pending = true;
        setSync(navigator.onLine ? 'error' : 'offline');
      }
    };
    const unsub = usePlanner.subscribe((s, prev) => {
      if (suspended || s.updatedAt === prev.updatedAt || !s.updatedAt) return;
      pending = true;
      clearTimeout(timer);
      timer = setTimeout(flush, 1200);
    });
    const onHide = () => document.visibilityState === 'hidden' && flush();
    const onOnline = () => flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', onOnline);
    return () => {
      clearTimeout(timer);
      flush();
      unsub();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', onOnline);
    };
  }, [user]);

  const signOut = async () => {
    if (user) await cloud.save(user.id, snapshot(usePlanner.getState())).catch(() => {});
    suspended = true;
    await cloud.signOut();
    await wipeLocal();
    window.location.hash = '';
  };

  const deleteAccount = async () => {
    suspended = true;
    try {
      await cloud.deleteAccount();
    } catch (e) {
      suspended = false;
      throw e;
    }
    await wipeLocal();
    window.location.hash = '';
  };

  return (
    <Ctx.Provider value={{ user, loading, recovery, sync, lastSaved, mode: cloud.mode, signOut, deleteAccount, endRecovery: () => setRecovery(false) }}>
      {children}
    </Ctx.Provider>
  );
}
