// App-wide state: settings (persisted), translations, exercise lookup, toasts and the hash router.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, loadSettings, saveSettings } from './lib/db';
import { translate, type T } from './lib/i18n';
import { makeLookup, missingExercise, type ExerciseLookup } from './lib/exercises';
import type { Exercise, Lang, Settings } from './lib/types';
import { setNativeTheme } from './services/native';

interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'err';
}

interface AppState {
  settings: Settings;
  ready: boolean;
  lang: Lang;
  t: T;
  update: (patch: Partial<Settings>) => Promise<void>;
  lookup: ExerciseLookup;
  ex: (id: string) => Exercise;
  toast: (text: string, kind?: 'ok' | 'err') => void;
  toasts: Toast[];
  dark: boolean;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const c = useContext(Ctx);
  if (!c) throw new Error('AppProvider missing');
  return c;
}

function systemDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sysDark, setSysDark] = useState(systemDark());
  const custom = useLiveQuery(() => db.customExercises.toArray(), [], []);

  useEffect(() => {
    loadSettings().then((s) => {
      setSettings(s);
      setReady(true);
    });
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => setSysDark(mq.matches);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, []);

  const lang = settings.lang;
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && sysDark);

  useEffect(() => {
    const r = document.documentElement;
    r.lang = lang;
    r.dir = lang === 'fa' ? 'rtl' : 'ltr';
    r.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1114' : '#f3f6f5');
    document.title = lang === 'fa' ? 'تمرین – ورزش در خانه' : 'Tamrin – home workouts';
    void setNativeTheme(dark);
  }, [lang, dark]);

  const current = useRef(settings);
  current.current = settings;
  const update = useCallback(async (patch: Partial<Settings>) => {
    const next = { ...current.current, ...patch };
    current.current = next;
    setSettings(next);
    await saveSettings(next);
  }, []);

  const t = useCallback<T>((key, vars) => translate(lang, key, vars), [lang]);
  const lookup = useMemo(() => makeLookup(custom ?? []), [custom]);
  const ex = useCallback((id: string) => lookup(id) ?? missingExercise(id), [lookup]);

  const toast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((x) => [...x.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2600);
  }, []);

  const value = useMemo<AppState>(() => ({ settings, ready, lang, t, update, lookup, ex, toast, toasts, dark }), [settings, ready, lang, t, update, lookup, ex, toast, toasts, dark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ---------- hash router ----------
export interface Route {
  page: string;
  parts: string[];
  query: URLSearchParams;
}

function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { page: parts[0] || 'home', parts: parts.slice(1), query: new URLSearchParams(q ?? '') };
}

export function useRoute(): Route {
  const [r, setR] = useState(parseHash);
  useEffect(() => {
    const f = () => setR(parseHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}

export function go(path: string, replace = false): void {
  const h = '#/' + path.replace(/^#?\/?/, '');
  if (replace) window.location.replace(h);
  else window.location.hash = h;
}

export function back(fallback = 'home'): void {
  if (window.history.length > 1) window.history.back();
  else go(fallback, true);
}
