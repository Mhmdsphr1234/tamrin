// History statistics: streaks, weekly totals, per-exercise progress. Pure functions (tests/stats.test.ts).
import type { Session } from './types';

function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function dayOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

/** Days with at least one workout (any length counts – showing up is what matters). */
export function trainingDays(sessions: Session[]): Set<string> {
  return new Set(sessions.filter((s) => s.durationSec >= 60 || s.completed).map((s) => s.day));
}

/** Current streak in days: consecutive training days ending today (or yesterday, so it does not reset before you train today). */
export function currentStreak(sessions: Session[], today = new Date()): number {
  const days = trainingDays(sessions);
  let d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dayOf(d))) d = addDays(d, -1);
  let n = 0;
  while (days.has(dayOf(d))) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

export function longestStreak(sessions: Session[]): number {
  const days = [...trainingDays(sessions)].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of days) {
    const d = parseDay(k);
    run = prev && dayOf(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** First day of the week containing d. weekStart: 6 = Saturday (Iran), 1 = Monday. */
export function weekStartOf(d: Date, weekStart: number): Date {
  const diff = (d.getDay() - weekStart + 7) % 7;
  return addDays(d, -diff);
}

export interface WeekStat {
  start: string;
  workouts: number;
  minutes: number;
}

export function weeklyStats(sessions: Session[], weeks: number, weekStart: number, today = new Date()): WeekStat[] {
  const first = addDays(weekStartOf(today, weekStart), -7 * (weeks - 1));
  const out: WeekStat[] = [];
  for (let i = 0; i < weeks; i += 1) out.push({ start: dayOf(addDays(first, 7 * i)), workouts: 0, minutes: 0 });
  for (const s of sessions) {
    const d = parseDay(s.day);
    const idx = Math.floor((d.getTime() - first.getTime()) / (7 * 86_400_000) + 1e-6);
    if (idx < 0 || idx >= weeks) continue;
    out[idx].workouts += 1;
    out[idx].minutes += s.durationSec / 60;
  }
  out.forEach((w) => (w.minutes = Math.round(w.minutes)));
  return out;
}

export function thisWeekCount(sessions: Session[], weekStart: number, today = new Date()): number {
  const start = dayOf(weekStartOf(today, weekStart));
  const end = dayOf(addDays(weekStartOf(today, weekStart), 6));
  return sessions.filter((s) => s.day >= start && s.day <= end).length;
}

export interface ProgressPoint {
  day: string;
  /** best set: most reps or longest time */
  best: number;
  /** total reps or seconds in the session */
  total: number;
}

/** Per-session best and total for one exercise (reps, or seconds for timed moves). */
export function exerciseProgress(sessions: Session[], exerciseId: string): { unit: 'reps' | 'seconds'; points: ProgressPoint[] } {
  const pts: ProgressPoint[] = [];
  let unit: 'reps' | 'seconds' = 'reps';
  for (const s of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    for (const e of s.entries) {
      if (e.exerciseId !== exerciseId) continue;
      const done = e.sets.filter((x) => x.done);
      if (!done.length) continue;
      const timed = done.every((x) => x.reps === undefined && x.seconds !== undefined);
      if (timed) unit = 'seconds';
      const vals = done.map((x) => (timed ? x.seconds ?? 0 : x.reps ?? 0));
      pts.push({ day: s.day, best: Math.max(...vals), total: vals.reduce((a, b) => a + b, 0) });
    }
  }
  return { unit, points: pts };
}

/** Exercises that appear in the history, most frequent first. */
export function loggedExercises(sessions: Session[]): string[] {
  const c = new Map<string, number>();
  for (const s of sessions) for (const e of s.entries) if (e.sets.some((x) => x.done)) c.set(e.exerciseId, (c.get(e.exerciseId) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
