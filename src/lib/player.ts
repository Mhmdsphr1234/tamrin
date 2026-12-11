// Turns a workout into the list of steps the player walks through (warm-up, sets, rests, cool-down)
// and estimates how long it takes. Pure functions: tested in tests/player.test.ts.
import type { ExerciseLookup } from './exercises';
import type { Muscle, ProgramItem, Workout } from './types';

export type Phase = 'warmup' | 'main' | 'cooldown';

export interface WorkStep {
  kind: 'work';
  phase: Phase;
  /** index into the entries of the session log */
  entry: number;
  exerciseId: string;
  set: number; // 1-based
  sets: number;
  mode: 'reps' | 'time';
  reps?: number;
  seconds?: number;
  side?: 'left' | 'right';
  perSide: boolean;
}
export interface RestStep {
  kind: 'rest';
  phase: Phase;
  seconds: number;
  /** short pause between two sides or two warm-up moves */
  short?: boolean;
}
export type Step = WorkStep | RestStep;

export interface PlanEntry {
  exerciseId: string;
  phase: Phase;
  sets: number;
}

export interface Plan {
  steps: Step[];
  entries: PlanEntry[];
}

const UPPER: Muscle[] = ['chest', 'shoulders', 'biceps', 'triceps', 'lats', 'middle back', 'traps', 'forearms'];
const LOWER: Muscle[] = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'];

export const WARMUP_SEC = 30;
export const COOLDOWN_SEC = 30;
const TRANSITION_SEC = 5;
/** rough seconds per repetition, used only for time estimates */
export const SEC_PER_REP = 3;

/** Muscles a workout trains, most-trained first. */
export function workedMuscles(items: ProgramItem[], lookup: ExerciseLookup): Muscle[] {
  const score = new Map<Muscle, number>();
  for (const it of items) {
    const e = lookup(it.exerciseId);
    if (!e) continue;
    for (const m of e.primary) score.set(m, (score.get(m) ?? 0) + 2 * it.sets);
    for (const m of e.secondary) score.set(m, (score.get(m) ?? 0) + it.sets);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
}

/** ~3 minutes: light cardio + joint mobility, tuned to upper/lower body focus. */
export function warmupIds(muscles: Muscle[]): string[] {
  const upper = muscles.some((m) => UPPER.includes(m));
  const lower = muscles.some((m) => LOWER.includes(m)) || !upper;
  const ids = ['Jumping_Jacks', 'Arm_Circles'];
  if (upper) ids.push('Dynamic_Chest_Stretch', 'Shoulder_Circles');
  if (lower) ids.push('Knee_Circles', 'Standing_Hip_Circles');
  ids.push('Worlds_Greatest_Stretch');
  return ids.slice(0, 6);
}

const STRETCH_FOR: Partial<Record<Muscle, string>> = {
  chest: 'Elbows_Back',
  shoulders: 'Shoulder_Stretch',
  triceps: 'Triceps_Stretch',
  biceps: 'Standing_Biceps_Stretch',
  lats: 'One_Arm_Against_Wall',
  'middle back': 'Upper_Back_Stretch',
  'lower back': 'Hug_Knees_To_Chest',
  traps: 'Side_Neck_Stretch',
  neck: 'Side_Neck_Stretch',
  abdominals: 'Standing_Lateral_Stretch',
  quadriceps: 'On_Your_Side_Quad_Stretch',
  hamstrings: 'Seated_Floor_Hamstring_Stretch',
  glutes: 'Ankle_On_The_Knee',
  calves: 'Calf_Stretch_Hands_Against_Wall',
  adductors: 'Groin_and_Back_Stretch',
  abductors: 'Knee_Across_The_Body',
  forearms: 'Kneeling_Forearm_Stretch'
};

/** ~3 minutes of stretches for the most-worked muscles, always ending with child's pose. */
export function cooldownIds(muscles: Muscle[]): string[] {
  const ids: string[] = [];
  for (const m of muscles) {
    const s = STRETCH_FOR[m];
    if (s && !ids.includes(s)) ids.push(s);
    if (ids.length >= 4) break;
  }
  if (ids.length < 3) for (const s of ['Hamstring_Stretch', 'Shoulder_Stretch', 'Cat_Stretch']) if (!ids.includes(s) && ids.length < 4) ids.push(s);
  ids.push('Childs_Pose');
  return ids;
}

export interface PlanOptions {
  warmup: boolean;
  cooldown: boolean;
  defaultRest: number;
}

export function buildPlan(workout: Workout, lookup: ExerciseLookup, opts: PlanOptions): Plan {
  const steps: Step[] = [];
  const entries: PlanEntry[] = [];
  const muscles = workedMuscles(workout.items, lookup);

  const timedBlock = (ids: string[], phase: Phase, sec: number) => {
    ids.forEach((id, i) => {
      const e = lookup(id);
      if (!e) return;
      const entry = entries.push({ exerciseId: id, phase, sets: 1 }) - 1;
      const sides: Array<'left' | 'right' | undefined> = e.perSide ? ['right', 'left'] : [undefined];
      sides.forEach((side, k) => {
        steps.push({ kind: 'work', phase, entry, exerciseId: id, set: 1, sets: 1, mode: 'time', seconds: e.perSide ? Math.round(sec * 0.67) : sec, side, perSide: e.perSide });
        if (k < sides.length - 1) steps.push({ kind: 'rest', phase, seconds: TRANSITION_SEC, short: true });
      });
      if (i < ids.length - 1) steps.push({ kind: 'rest', phase, seconds: TRANSITION_SEC, short: true });
    });
  };

  if (opts.warmup) {
    timedBlock(warmupIds(muscles), 'warmup', WARMUP_SEC);
    steps.push({ kind: 'rest', phase: 'warmup', seconds: 15 });
  }

  workout.items.forEach((it, idx) => {
    const e = lookup(it.exerciseId);
    const perSide = !!e?.perSide;
    const entry = entries.push({ exerciseId: it.exerciseId, phase: 'main', sets: it.sets }) - 1;
    for (let s = 1; s <= it.sets; s += 1) {
      const sides: Array<'left' | 'right' | undefined> = perSide && it.mode === 'time' ? ['right', 'left'] : [undefined];
      sides.forEach((side, k) => {
        steps.push({
          kind: 'work', phase: 'main', entry, exerciseId: it.exerciseId, set: s, sets: it.sets, mode: it.mode,
          reps: it.mode === 'reps' ? it.reps ?? 10 : undefined,
          seconds: it.mode === 'time' ? it.seconds ?? 30 : undefined,
          side, perSide
        });
        if (k < sides.length - 1) steps.push({ kind: 'rest', phase: 'main', seconds: TRANSITION_SEC, short: true });
      });
      const last = s === it.sets;
      const lastItem = idx === workout.items.length - 1;
      if (!last) steps.push({ kind: 'rest', phase: 'main', seconds: it.rest ?? opts.defaultRest });
      else if (!lastItem) steps.push({ kind: 'rest', phase: 'main', seconds: it.restAfter ?? it.rest ?? opts.defaultRest });
    }
  });

  if (opts.cooldown) {
    steps.push({ kind: 'rest', phase: 'cooldown', seconds: 15 });
    timedBlock(cooldownIds(muscles), 'cooldown', COOLDOWN_SEC);
  }
  // drop a trailing rest
  while (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
  return { steps, entries };
}

/** Estimated total seconds of a plan. */
export function planSeconds(plan: Plan): number {
  let t = 0;
  for (const s of plan.steps) {
    if (s.kind === 'rest') t += s.seconds;
    else if (s.mode === 'time') t += s.seconds ?? 30;
    else t += (s.reps ?? 10) * SEC_PER_REP * (s.perSide ? 2 : 1);
  }
  return t;
}

export function workoutMinutes(workout: Workout, lookup: ExerciseLookup, opts: PlanOptions): number {
  return Math.max(1, Math.round(planSeconds(buildPlan(workout, lookup, opts)) / 60));
}
