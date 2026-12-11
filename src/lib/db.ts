// Local database (IndexedDB via Dexie). Everything stays on the device.
import Dexie, { type Table } from 'dexie';
import type { CustomExercise, Program, Session, Settings } from './types';

export interface KV {
  key: string;
  value: unknown;
}

export class TamrinDB extends Dexie {
  programs!: Table<Program, string>;
  sessions!: Table<Session, string>;
  customExercises!: Table<CustomExercise, string>;
  kv!: Table<KV, string>;

  constructor(name = 'tamrin') {
    super(name);
    this.version(1).stores({
      programs: 'id, updatedAt',
      sessions: 'id, startedAt, day, programId',
      customExercises: 'id, createdAt',
      kv: 'key'
    });
  }
}

export const db = new TamrinDB();

export const DEFAULT_SETTINGS: Settings = {
  lang: 'fa',
  theme: 'system',
  onboarded: false,
  name: '',
  level: 'beginner',
  equipment: [],
  sound: true,
  vibrate: true,
  voice: false,
  keepAwake: true,
  warmupDefault: true,
  cooldownDefault: true,
  defaultRest: 45,
  getReadySec: 10,
  reminders: [],
  weeklyGoal: 3,
  autoUpdateCheck: false,
  lastUpdateCheck: 0
};

export async function loadSettings(d: TamrinDB = db): Promise<Settings> {
  const row = await d.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export async function saveSettings(s: Settings, d: TamrinDB = db): Promise<void> {
  await d.kv.put({ key: 'settings', value: s });
}

/** Local calendar day "YYYY-MM-DD" of a timestamp. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Weekday in the app's convention: 0 = Saturday … 6 = Friday. */
export function irWeekday(d: Date): number {
  return (d.getDay() + 1) % 7;
}
