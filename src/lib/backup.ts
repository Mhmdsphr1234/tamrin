// Backup file: one JSON document with every table. Import validates the whole file before touching the database.
import { z } from 'zod';
import { DEFAULT_SETTINGS, type TamrinDB } from './db';
import type { CustomExercise, Program, Session, Settings } from './types';

export const BACKUP_KIND = 'tamrin-backup';
export const BACKUP_SCHEMA = 1;

export interface Backup {
  kind: typeof BACKUP_KIND;
  schemaVersion: number;
  appVersion: string;
  createdAt: string;
  data: {
    programs: Program[];
    sessions: Session[];
    customExercises: CustomExercise[];
    settings: Settings;
  };
}

const level = z.enum(['beginner', 'intermediate', 'expert']);
const item = z.object({
  exerciseId: z.string().min(1).max(200),
  sets: z.number().int().min(1).max(50),
  mode: z.enum(['reps', 'time']),
  reps: z.number().int().min(0).max(1000).optional(),
  seconds: z.number().int().min(0).max(36000).optional(),
  rest: z.number().int().min(0).max(3600),
  restAfter: z.number().int().min(0).max(3600).optional(),
  note: z.string().max(2000).optional(),
  suggested: z.array(z.enum(['sets', 'reps', 'seconds', 'rest'])).optional()
});
const program = z.object({
  id: z.string().min(1).max(100),
  name: z.string().max(200),
  description: z.string().max(5000),
  level: level.optional(),
  warmup: z.boolean(),
  cooldown: z.boolean(),
  workouts: z.array(z.object({ id: z.string().min(1).max(100), name: z.string().max(200), days: z.array(z.number().int().min(0).max(6)), items: z.array(item) })),
  createdAt: z.number(),
  updatedAt: z.number(),
  fromHark: z.string().optional()
});
const session = z.object({
  id: z.string().min(1).max(100),
  programId: z.string().optional(),
  programName: z.string().max(200),
  workoutId: z.string().optional(),
  workoutName: z.string().max(200).optional(),
  startedAt: z.number(),
  endedAt: z.number(),
  durationSec: z.number().min(0),
  completed: z.boolean(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  entries: z.array(z.object({
    exerciseId: z.string().min(1).max(200),
    plannedId: z.string().max(200).optional(),
    sets: z.array(z.object({ reps: z.number().min(0).optional(), seconds: z.number().min(0).optional(), done: z.boolean() }))
  }))
});
const muscles = z.array(z.string().max(40));
const custom = z.object({
  id: z.string().regex(/^custom:[A-Za-z0-9-]{1,80}$/),
  name: z.string().max(200),
  steps: z.array(z.string().max(2000)).max(50),
  timed: z.boolean(),
  perSide: z.boolean(),
  level,
  equipment: z.array(z.enum(['dumbbell', 'kettlebell', 'band', 'pullupBar', 'bench', 'gym'])),
  primary: muscles,
  secondary: muscles,
  frames: z.array(z.string().regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/)).max(2),
  createdAt: z.number()
});

export const backupSchema = z.object({
  kind: z.literal(BACKUP_KIND),
  schemaVersion: z.number().int().min(1).max(BACKUP_SCHEMA),
  appVersion: z.string().max(40),
  createdAt: z.string().max(40),
  data: z.object({
    programs: z.array(program),
    sessions: z.array(session),
    customExercises: z.array(custom),
    settings: z.record(z.string(), z.unknown())
  })
});

export async function exportBackup(d: TamrinDB, appVersion: string, settings: Settings): Promise<Backup> {
  return {
    kind: BACKUP_KIND,
    schemaVersion: BACKUP_SCHEMA,
    appVersion,
    createdAt: new Date().toISOString(),
    data: {
      programs: await d.programs.toArray(),
      sessions: await d.sessions.toArray(),
      customExercises: await d.customExercises.toArray(),
      settings
    }
  };
}

/** Parses and validates a backup file. Throws Error('bad_backup') for anything that is not a valid Tamrin backup. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('bad_backup');
  }
  const r = backupSchema.safeParse(json);
  if (!r.success) throw new Error('bad_backup');
  const s = r.data.data.settings as Partial<Settings>;
  const settings: Settings = { ...DEFAULT_SETTINGS, ...pickSettings(s), onboarded: true };
  return { ...(r.data as unknown as Backup), data: { ...(r.data.data as unknown as Backup['data']), settings } };
}

function pickSettings(s: Partial<Settings>): Partial<Settings> {
  const out: Partial<Settings> = {};
  const keys = Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>;
  for (const k of keys) {
    const v = s[k];
    if (v === undefined) continue;
    if (typeof v !== typeof DEFAULT_SETTINGS[k]) continue;
    if (Array.isArray(DEFAULT_SETTINGS[k]) !== Array.isArray(v)) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  if (out.lang && out.lang !== 'fa' && out.lang !== 'en') delete out.lang;
  return out;
}

/** Replaces all data with the backup (one transaction: all or nothing). */
export async function restoreBackup(d: TamrinDB, b: Backup): Promise<void> {
  await d.transaction('rw', [d.programs, d.sessions, d.customExercises, d.kv], async () => {
    await d.programs.clear();
    await d.sessions.clear();
    await d.customExercises.clear();
    await d.programs.bulkPut(b.data.programs);
    await d.sessions.bulkPut(b.data.sessions);
    await d.customExercises.bulkPut(b.data.customExercises);
    await d.kv.put({ key: 'settings', value: b.data.settings });
  });
}
