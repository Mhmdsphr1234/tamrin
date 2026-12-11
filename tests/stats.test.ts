import { describe, expect, it } from 'vitest';
import { currentStreak, exerciseProgress, longestStreak, thisWeekCount, weeklyStats } from '../src/lib/stats';
import type { Session } from '../src/lib/types';

const s = (day: string, reps: number[] = [10], completed = true): Session => ({
  id: day + reps.join(), programName: 'p', startedAt: new Date(day + 'T10:00:00').getTime(), endedAt: 0, durationSec: 600, completed, day,
  entries: [{ exerciseId: 'Pushups', sets: reps.map((r) => ({ reps: r, done: true })) }]
});

describe('stats', () => {
  const today = new Date(2026, 11, 11); // Friday
  it('streak counts consecutive days up to today or yesterday', () => {
    expect(currentStreak([s('2026-12-11'), s('2026-12-10'), s('2026-12-09'), s('2026-12-07')], today)).toBe(3);
    expect(currentStreak([s('2026-12-10'), s('2026-12-09')], today)).toBe(2);
    expect(currentStreak([s('2026-12-08')], today)).toBe(0);
    expect(longestStreak([s('2026-12-01'), s('2026-12-02'), s('2026-12-03'), s('2026-12-05')])).toBe(3);
  });
  it('weeks start on Saturday (fa) or Monday (en)', () => {
    const list = [s('2026-12-05'), s('2026-12-06'), s('2026-12-11')]; // Sat, Sun, Fri
    expect(thisWeekCount(list, 6, today)).toBe(3);
    expect(thisWeekCount(list, 1, today)).toBe(1);
    const w = weeklyStats(list, 4, 6, today);
    expect(w.length).toBe(4);
    expect(w[3].workouts).toBe(3);
    expect(w[3].minutes).toBe(30);
  });
  it('exercise progress uses the best set per session', () => {
    const p = exerciseProgress([s('2026-12-01', [8, 10]), s('2026-12-03', [12, 9])], 'Pushups');
    expect(p.unit).toBe('reps');
    expect(p.points.map((x) => x.best)).toEqual([10, 12]);
    expect(p.points.map((x) => x.total)).toEqual([18, 21]);
  });
});
