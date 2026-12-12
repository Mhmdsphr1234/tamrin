// Domain types shared by the UI, the database, the player and the "Ready-made programs" loader.

export type Lang = 'fa' | 'en';
export type Level = 'beginner' | 'intermediate' | 'expert';
/** Equipment the user may or may not own (bodyweight, a mat and a towel/belt are assumed).
 *  "gym" = gym-only equipment (machines, cables, barbells, ab wheel) used by the gym moves of ready-made programs. */
export type Equipment = 'dumbbell' | 'kettlebell' | 'band' | 'pullupBar' | 'bench' | 'gym';
export const EQUIPMENT: Equipment[] = ['dumbbell', 'kettlebell', 'band', 'pullupBar', 'bench', 'gym'];
export type Muscle =
  | 'abdominals' | 'abductors' | 'adductors' | 'biceps' | 'calves' | 'chest' | 'forearms' | 'glutes' | 'hamstrings'
  | 'lats' | 'lower back' | 'middle back' | 'neck' | 'quadriceps' | 'shoulders' | 'traps' | 'triceps';
export const MUSCLES: Muscle[] = [
  'chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'abdominals', 'lats', 'middle back', 'lower back', 'traps',
  'neck', 'glutes', 'quadriceps', 'hamstrings', 'adductors', 'abductors', 'calves'
];

/** "What it is good for", common mistakes and tips of an exercise. */
export interface AboutText { good: string; mistakes: string[]; tips: string[] }

/** Bilingual text. At least one language is present; the UI falls back to the other one. */
export type I18nText = { fa?: string; en?: string };

/** An exercise as the UI sees it, wherever it comes from (library, the user's own, or a Hark program). */
export interface Exercise {
  id: string;
  name: I18nText;
  steps: { fa?: string[]; en?: string[] };
  pattern?: string;
  level: Level;
  category: string;
  equipment: Equipment[];
  props: Array<'mat' | 'strap'>;
  primary: Muscle[];
  secondary: Muscle[];
  /** done for time rather than reps by default */
  timed: boolean;
  /** done once per side (left and right) */
  perSide: boolean;
  /** difficulty 1–10, used to find easier/harder variations */
  rank: number;
  /** image urls (1–2 frames, cross-faded); empty → placeholder */
  frames: string[];
  /** looping animated WebP (Open Exercises Dataset); shown instead of the cross-fade, frames stay as the fallback */
  anim?: string;
  easier: string[];
  harder: string[];
  similar: string[];
  source: 'library' | 'custom' | 'hark';
  /** extra notes for custom / hark exercises */
  note?: I18nText;
  /** what it is good for, common mistakes and tips (hark exercises; library ones use their movement pattern) */
  about?: { fa?: AboutText; en?: AboutText };
}

export interface ProgramItem {
  /** library id, "custom:<uuid>" (user) or "hark:<programId>:<id>" */
  exerciseId: string;
  sets: number;
  mode: 'reps' | 'time';
  reps?: number;
  seconds?: number;
  /** rest between sets, seconds */
  rest: number;
  /** rest after the last set before the next exercise, seconds */
  restAfter?: number;
  note?: string;
  /** which values were suggested by Hark instead of stated by the program's source */
  suggested?: Array<'sets' | 'reps' | 'seconds' | 'rest'>;
}

export interface Workout {
  id: string;
  name: string;
  /** weekdays 0 = Saturday … 6 = Friday (Iranian week order); empty = any day */
  days: number[];
  items: ProgramItem[];
}

export interface Program {
  id: string;
  name: string;
  description: string;
  level?: Level;
  warmup: boolean;
  cooldown: boolean;
  workouts: Workout[];
  createdAt: number;
  updatedAt: number;
  /** set when the program was copied from a Hark program */
  fromHark?: string;
}

export interface CustomExercise {
  id: string; // "custom:<uuid>"
  name: string;
  steps: string[];
  timed: boolean;
  perSide: boolean;
  level: Level;
  equipment: Equipment[];
  primary: Muscle[];
  secondary: Muscle[];
  /** data: URLs (webp/jpeg, resized in the browser) */
  frames: string[];
  createdAt: number;
}

export interface SetLog {
  reps?: number;
  seconds?: number;
  done: boolean;
}
export interface EntryLog {
  exerciseId: string;
  /** the exercise originally planned (differs after an easier/harder swap) */
  plannedId?: string;
  sets: SetLog[];
}
export interface Session {
  id: string;
  programId?: string;
  programName: string;
  workoutId?: string;
  workoutName?: string;
  startedAt: number;
  endedAt: number;
  /** active seconds (pauses excluded) */
  durationSec: number;
  completed: boolean;
  entries: EntryLog[];
  /** local calendar day YYYY-MM-DD */
  day: string;
}

export interface Reminder {
  id: number;
  /** weekdays 0 = Saturday … 6 = Friday */
  days: number[];
  hour: number;
  minute: number;
  enabled: boolean;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  lang: Lang;
  theme: ThemePref;
  onboarded: boolean;
  name: string;
  level: Level;
  equipment: Equipment[];
  sound: boolean;
  vibrate: boolean;
  voice: boolean;
  keepAwake: boolean;
  warmupDefault: boolean;
  cooldownDefault: boolean;
  defaultRest: number;
  getReadySec: number;
  reminders: Reminder[];
  weeklyGoal: number;
  autoUpdateCheck: boolean;
  lastUpdateCheck: number;
}
