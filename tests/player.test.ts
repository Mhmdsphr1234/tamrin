import { describe, expect, it } from 'vitest';
import { buildPlan, cooldownIds, planSeconds, warmupIds, workedMuscles } from '../src/lib/player';
import { makeLookup } from '../src/lib/exercises';
import { LIBRARY_BY_ID } from '../src/lib/library';
import type { Workout } from '../src/lib/types';

const lookup = makeLookup([]);
const w: Workout = {
  id: 'w', name: 'Full body', days: [0, 2],
  items: [
    { exerciseId: 'Bodyweight_Squat', sets: 3, mode: 'reps', reps: 12, rest: 45 },
    { exerciseId: 'Side_Bridge', sets: 2, mode: 'time', seconds: 30, rest: 20, restAfter: 60 },
    { exerciseId: 'Pushups', sets: 2, mode: 'reps', reps: 8, rest: 60 }
  ]
};

describe('player plan', () => {
  it('walks sets with rests between, rest-after between exercises, no trailing rest', () => {
    const p = buildPlan(w, lookup, { warmup: false, cooldown: false, defaultRest: 45 });
    const work = p.steps.filter((s) => s.kind === 'work');
    // squat 3 + side bridge 2 sets × 2 sides + pushups 2
    expect(work.length).toBe(3 + 4 + 2);
    expect(p.steps[p.steps.length - 1].kind).toBe('work');
    const sideSteps = work.filter((s) => s.kind === 'work' && s.exerciseId === 'Side_Bridge');
    expect(sideSteps.map((s) => s.kind === 'work' && s.side)).toEqual(['right', 'left', 'right', 'left']);
    // rest after the side bridge uses restAfter
    const lastSide = p.steps.findIndex((s, i) => s.kind === 'work' && s.exerciseId === 'Pushups' && p.steps[i - 1]?.kind === 'rest');
    const before = p.steps[lastSide - 1];
    expect(before.kind === 'rest' && before.seconds).toBe(60);
    expect(p.entries.map((e) => e.exerciseId)).toEqual(['Bodyweight_Squat', 'Side_Bridge', 'Pushups']);
  });
  it('adds a warm-up and a cool-down that exist in the library', () => {
    const p = buildPlan(w, lookup, { warmup: true, cooldown: true, defaultRest: 45 });
    expect(p.entries[0].phase).toBe('warmup');
    expect(p.entries[p.entries.length - 1].phase).toBe('cooldown');
    expect(p.entries[p.entries.length - 1].exerciseId).toBe('Childs_Pose');
    const ms = workedMuscles(w.items, lookup);
    for (const id of [...warmupIds(ms), ...cooldownIds(ms)]) expect(LIBRARY_BY_ID.has(id), id).toBe(true);
    const sec = planSeconds(p);
    expect(sec).toBeGreaterThan(10 * 60);
    expect(sec).toBeLessThan(30 * 60);
  });
  it('picks upper-body warm-up moves for an upper-body workout', () => {
    const ms = workedMuscles([{ exerciseId: 'Pushups', sets: 3, mode: 'reps', reps: 10, rest: 60 }], lookup);
    expect(warmupIds(ms)).toContain('Dynamic_Chest_Stretch');
    expect(cooldownIds(ms)).toContain('Elbows_Back');
  });
});
