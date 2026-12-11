// "Ready-made programs": ready-made programs that ship with app updates.
// Each program is one JSON file in src/programs/ (format documented in docs/PROGRAMS.md);
// frames for custom exercises live in src/programs/assets/<program-id>/.
import { z } from 'zod';
import { LIBRARY_BY_ID } from './library';
import type { Equipment, Exercise, I18nText, Level, Muscle, Program, ProgramItem } from './types';
import { EQUIPMENT, MUSCLES } from './types';
import { translate } from './i18n';

const text = z
  .object({ fa: z.string().min(1).optional(), en: z.string().min(1).optional() })
  .strict()
  .refine((t) => !!(t.fa || t.en), 'needs fa or en');
const level = z.enum(['beginner', 'intermediate', 'expert']);
const muscle = z.enum(MUSCLES as [Muscle, ...Muscle[]]);
const equipment = z.enum(EQUIPMENT as [Equipment, ...Equipment[]]);
const suggestedKey = z.enum(['sets', 'reps', 'seconds', 'rest']);
/** where a program / workout is done: at home, or at a gym (machines, cables, barbells) */
const location = z.enum(['home', 'gym']);
const aboutText = z
  .object({ good: z.string().min(1), mistakes: z.array(z.string().min(1)).default([]), tips: z.array(z.string().min(1)).default([]) })
  .strict();

export const harkItemSchema = z
  .object({
    /** a library exercise id (e.g. "Pushups") or "custom:<id>" of an entry in customExercises */
    exercise: z.string().min(1),
    sets: z.number().int().min(1).max(20),
    reps: z.number().int().min(1).max(500).optional(),
    /** upper end of a range stated by the source ("12–15 reps"); reps is the lower end and the player's target */
    repsMax: z.number().int().min(2).max(500).optional(),
    seconds: z.number().int().min(5).max(3600).optional(),
    secondsMax: z.number().int().min(6).max(3600).optional(),
    rest: z.number().int().min(0).max(600),
    restAfter: z.number().int().min(0).max(900).optional(),
    note: text.optional(),
    /** values that the source did not state and Hark suggested */
    suggested: z.array(suggestedKey).default([])
  })
  .strict()
  .refine((i) => (i.reps === undefined) !== (i.seconds === undefined), 'give exactly one of reps or seconds')
  .refine((i) => i.repsMax === undefined || (i.reps !== undefined && i.repsMax > i.reps), 'repsMax needs reps and must be larger')
  .refine((i) => i.secondsMax === undefined || (i.seconds !== undefined && i.secondsMax > i.seconds), 'secondsMax needs seconds and must be larger');

export const harkCustomExerciseSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,60}$/),
    name: text,
    steps: z.object({ fa: z.array(z.string().min(1)).optional(), en: z.array(z.string().min(1)).optional() }).strict(),
    /** file names inside src/programs/assets/<program-id>/ (1 or 2 frames, start and end position) */
    frames: z.array(z.string().regex(/^[a-z0-9][a-z0-9._-]*\.(webp|png|jpg|jpeg|svg)$/)).max(2).default([]),
    primary: z.array(muscle).min(1),
    secondary: z.array(muscle).default([]),
    equipment: z.array(equipment).default([]),
    level: level.default('beginner'),
    timed: z.boolean().default(false),
    perSide: z.boolean().default(false),
    note: text.optional(),
    /** what it is good for, common mistakes and tips, shown on the exercise page */
    about: z.object({ fa: aboutText.optional(), en: aboutText.optional() }).strict().optional(),
    /** easier / harder variations (library ids or "custom:<id>"), offered by "Swap" in the player */
    easier: z.array(z.string().min(1)).default([]),
    harder: z.array(z.string().min(1)).default([])
  })
  .strict();

export const harkProgramSchema = z
  .object({
    format: z.literal(1),
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{2,60}$/),
    version: z.number().int().min(1),
    /** app version that first shipped this program, e.g. "1.1.0" */
    addedIn: z.string().regex(/^\d+\.\d+\.\d+$/),
    name: text,
    style: text,
    description: text,
    level,
    equipment: z.array(equipment).default([]),
    /** where it is done; ["home", "gym"] = it has home and gym workouts (shown as "Home + Gym") */
    location: z.array(location).min(1).default(['home']),
    daysPerWeek: z.number().int().min(1).max(7).optional(),
    durationMin: z.number().int().min(1).max(240).optional(),
    warmup: z.boolean().default(true),
    cooldown: z.boolean().default(true),
    source: z
      .object({
        type: z.enum(['instagram', 'youtube', 'tiktok', 'website', 'book', 'video-file', 'image', 'other']),
        title: z.string().min(1).optional(),
        author: z.string().min(1).optional(),
        url: z.string().url().optional(),
        retrievedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        notes: text.optional()
      })
      .strict(),
    workouts: z
      .array(
        z
          .object({
            id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,40}$/),
            name: text,
            /** suggested weekdays, 0 = Saturday … 6 = Friday */
            days: z.array(z.number().int().min(0).max(6)).default([]),
            /** set when the program mixes home and gym workouts */
            location: location.optional(),
            items: z.array(harkItemSchema).min(1)
          })
          .strict()
      )
      .min(1),
    customExercises: z.array(harkCustomExerciseSchema).default([])
  })
  .strict();

export type HarkProgram = z.infer<typeof harkProgramSchema>;

/** Checks that every exercise a program uses exists. Returns a list of problems (empty = OK). */
export function checkHarkProgram(p: HarkProgram, assetNames?: Set<string>): string[] {
  const errs: string[] = [];
  const customIds = new Set(p.customExercises.map((c) => c.id));
  if (customIds.size !== p.customExercises.length) errs.push('duplicate custom exercise id');
  const wIds = new Set(p.workouts.map((w) => w.id));
  if (wIds.size !== p.workouts.length) errs.push('duplicate workout id');
  const known = (ref: string) => (ref.startsWith('custom:') ? customIds.has(ref.slice(7)) : LIBRARY_BY_ID.has(ref));
  for (const c of p.customExercises) {
    for (const ref of [...c.easier, ...c.harder]) if (!known(ref)) errs.push(`${c.id}: unknown variation ${ref}`);
  }
  for (const w of p.workouts) {
    for (const it of w.items) {
      if (it.exercise.startsWith('custom:')) {
        if (!customIds.has(it.exercise.slice(7))) errs.push(`${w.id}: unknown custom exercise ${it.exercise}`);
      } else if (!LIBRARY_BY_ID.has(it.exercise)) {
        errs.push(`${w.id}: unknown library exercise ${it.exercise}`);
      }
      if (it.suggested.includes('reps') && it.reps === undefined) errs.push(`${w.id}: ${it.exercise} marks reps as suggested but has no reps`);
      if (it.suggested.includes('seconds') && it.seconds === undefined) errs.push(`${w.id}: ${it.exercise} marks seconds as suggested but has no seconds`);
    }
  }
  if (assetNames) {
    for (const c of p.customExercises) for (const f of c.frames) if (!assetNames.has(`${p.id}/${f}`)) errs.push(`missing asset ${p.id}/${f}`);
  }
  return errs;
}

// ---- bundled programs (Vite) ----
const files = import.meta.glob('../programs/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const assets = import.meta.glob('../programs/assets/*/*.{webp,png,jpg,jpeg,svg}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const ASSET_URL = new Map(Object.entries(assets).map(([k, v]) => [k.replace('../programs/assets/', ''), v]));

export interface LoadedHarkProgram {
  program: HarkProgram;
  exercises: Exercise[];
}

function loadAll(): LoadedHarkProgram[] {
  const out: LoadedHarkProgram[] = [];
  for (const [path, json] of Object.entries(files)) {
    const parsed = harkProgramSchema.safeParse(json);
    if (!parsed.success) {
      console.warn('Invalid Hark program', path, parsed.error.issues);
      continue;
    }
    const p = parsed.data;
    const errs = checkHarkProgram(p);
    if (errs.length) {
      console.warn('Hark program has problems', path, errs);
      continue;
    }
    out.push({ program: p, exercises: p.customExercises.map((c) => customToExercise(p.id, c)) });
  }
  return out.sort((a, b) => (a.program.addedIn < b.program.addedIn ? 1 : a.program.addedIn > b.program.addedIn ? -1 : a.program.id.localeCompare(b.program.id)));
}

function customToExercise(programId: string, c: HarkProgram['customExercises'][number]): Exercise {
  return {
    id: `hark:${programId}:${c.id}`,
    name: c.name as I18nText,
    steps: c.steps,
    level: c.level as Level,
    category: c.timed ? 'stretching' : 'strength',
    equipment: c.equipment,
    props: [],
    primary: c.primary,
    secondary: c.secondary,
    timed: c.timed,
    perSide: c.perSide,
    rank: c.level === 'beginner' ? 3 : c.level === 'intermediate' ? 6 : 9,
    frames: c.frames.map((f) => ASSET_URL.get(`${programId}/${f}`)).filter((u): u is string => !!u),
    easier: c.easier.map((r) => refToId(programId, r)),
    harder: c.harder.map((r) => refToId(programId, r)),
    similar: [],
    source: 'hark',
    note: c.note,
    about: c.about
  };
}

function refToId(programId: string, ref: string): string {
  return ref.startsWith('custom:') ? `hark:${programId}:${ref.slice(7)}` : ref;
}

export const HARK_PROGRAMS: LoadedHarkProgram[] = loadAll();
export const HARK_EXERCISES = new Map(HARK_PROGRAMS.flatMap((p) => p.exercises).map((e) => [e.id, e]));

/** "12–15 reps" / "۳۰ تا ۴۵ ثانیه" for an item with a range, else "" */
export function rangeText(it: { reps?: number; repsMax?: number; seconds?: number; secondsMax?: number }, lang: 'fa' | 'en'): string {
  if (it.reps !== undefined && it.repsMax !== undefined) return translate(lang, 'range_reps', { a: it.reps, b: it.repsMax });
  if (it.seconds !== undefined && it.secondsMax !== undefined) return translate(lang, 'range_seconds', { a: it.seconds, b: it.secondsMax });
  return '';
}

export function harkItemToProgramItem(programId: string, it: HarkProgram['workouts'][number]['items'][number], lang: 'fa' | 'en' = 'fa'): ProgramItem {
  // a user's program keeps one target number (the lower end); the stated range travels in the note
  const note = [rangeText(it, lang), (lang === 'fa' ? it.note?.fa || it.note?.en : it.note?.en || it.note?.fa) || ''].filter(Boolean).join(' · ');
  return {
    exerciseId: refToId(programId, it.exercise),
    sets: it.sets,
    mode: it.seconds !== undefined ? 'time' : 'reps',
    reps: it.reps,
    seconds: it.seconds,
    rest: it.rest,
    restAfter: it.restAfter,
    note: note || undefined,
    suggested: it.suggested
  };
}

/** A Hark program as an editable program of the user (used for "Start" and "Add to my programs"). */
export function harkToProgram(h: HarkProgram, lang: 'fa' | 'en', id: string, now: number): Program {
  const pick = (t: { fa?: string; en?: string }) => (lang === 'fa' ? t.fa || t.en : t.en || t.fa) ?? '';
  return {
    id,
    name: pick(h.name),
    description: pick(h.description),
    level: h.level,
    warmup: h.warmup,
    cooldown: h.cooldown,
    workouts: h.workouts.map((w) => ({ id: w.id, name: pick(w.name), days: w.days, items: w.items.map((it) => harkItemToProgramItem(h.id, it, lang)) })),
    createdAt: now,
    updatedAt: now,
    fromHark: h.id
  };
}
