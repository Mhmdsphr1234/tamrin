import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { TamrinDB, DEFAULT_SETTINGS } from '../src/lib/db';
import { exportBackup, parseBackup, restoreBackup } from '../src/lib/backup';
import type { Program } from '../src/lib/types';

const prog: Program = {
  id: 'p1', name: 'Full body', description: '', warmup: true, cooldown: true, createdAt: 1, updatedAt: 1,
  workouts: [{ id: 'a', name: 'A', days: [0], items: [{ exerciseId: 'Pushups', sets: 3, mode: 'reps', reps: 10, rest: 60 }] }]
};

describe('backup', () => {
  it('round-trips all tables and settings', async () => {
    const a = new TamrinDB('t-a');
    await a.programs.put(prog);
    await a.sessions.put({ id: 's1', programName: 'Full body', startedAt: 1, endedAt: 2, durationSec: 60, completed: true, day: '2026-12-11', entries: [{ exerciseId: 'Pushups', sets: [{ reps: 10, done: true }] }] });
    await a.customExercises.put({ id: 'custom:abc', name: 'Hollow hold', steps: ['x'], timed: true, perSide: false, level: 'beginner', equipment: [], primary: ['abdominals'], secondary: [], frames: ['data:image/webp;base64,AAAA'], createdAt: 1 });
    const b = await exportBackup(a, '1.0.0', { ...DEFAULT_SETTINGS, lang: 'en', name: 'Sepehr', onboarded: true });
    const text = JSON.stringify(b);
    const parsed = parseBackup(text);
    const c = new TamrinDB('t-c');
    await c.programs.put({ ...prog, id: 'other' });
    await restoreBackup(c, parsed);
    expect((await c.programs.toArray()).map((p) => p.id)).toEqual(['p1']);
    expect(await c.sessions.count()).toBe(1);
    expect(await c.customExercises.count()).toBe(1);
    expect(parsed.data.settings.lang).toBe('en');
    expect(parsed.data.settings.name).toBe('Sepehr');
  });
  it('rejects files that are not a Tamrin backup', () => {
    expect(() => parseBackup('not json')).toThrow('bad_backup');
    expect(() => parseBackup('{"kind":"taraz-backup"}')).toThrow('bad_backup');
    expect(() => parseBackup(JSON.stringify({ kind: 'tamrin-backup', schemaVersion: 99, appVersion: '9', createdAt: '', data: {} }))).toThrow('bad_backup');
  });
  it('ignores unknown or mistyped settings', () => {
    const b = { kind: 'tamrin-backup', schemaVersion: 1, appVersion: '1.0.0', createdAt: '', data: { programs: [], sessions: [], customExercises: [], settings: { lang: 'de', sound: 'yes', weeklyGoal: 4, evil: true } } };
    const p = parseBackup(JSON.stringify(b));
    expect(p.data.settings.lang).toBe('fa');
    expect(p.data.settings.sound).toBe(true);
    expect(p.data.settings.weeklyGoal).toBe(4);
    expect('evil' in p.data.settings).toBe(false);
  });
});
