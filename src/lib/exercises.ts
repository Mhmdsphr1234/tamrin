// One lookup for every exercise: bundled library, the user's custom exercises and Hark program exercises.
import { HARK_EXERCISES } from './harkPrograms';
import { LIBRARY_BY_ID } from './library';
import type { CustomExercise, Exercise } from './types';

export function customToExercise(c: CustomExercise): Exercise {
  return {
    id: c.id,
    name: { fa: c.name, en: c.name },
    steps: { fa: c.steps, en: c.steps },
    level: c.level,
    category: c.timed ? 'stretching' : 'strength',
    equipment: c.equipment,
    props: [],
    primary: c.primary,
    secondary: c.secondary,
    timed: c.timed,
    perSide: c.perSide,
    rank: c.level === 'beginner' ? 3 : c.level === 'intermediate' ? 6 : 9,
    frames: c.frames,
    easier: [],
    harder: [],
    similar: [],
    source: 'custom'
  };
}

export type ExerciseLookup = (id: string) => Exercise | undefined;

export function makeLookup(custom: CustomExercise[]): ExerciseLookup {
  const map = new Map(custom.map((c) => [c.id, customToExercise(c)]));
  return (id) => LIBRARY_BY_ID.get(id) ?? map.get(id) ?? HARK_EXERCISES.get(id);
}

/** Shown when a program refers to an exercise that no longer exists (e.g. a deleted custom exercise). */
export function missingExercise(id: string): Exercise {
  return {
    id,
    name: { fa: 'حرکت حذف‌شده', en: 'Deleted exercise' },
    steps: {},
    level: 'beginner',
    category: 'strength',
    equipment: [],
    props: [],
    primary: [],
    secondary: [],
    timed: false,
    perSide: false,
    rank: 3,
    frames: [],
    easier: [],
    harder: [],
    similar: [],
    source: 'custom'
  };
}
