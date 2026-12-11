import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkHarkProgram, harkProgramSchema, harkToProgram, HARK_PROGRAMS } from '../src/lib/harkPrograms';
import { buildPlan } from '../src/lib/player';
import { makeLookup } from '../src/lib/exercises';

const dir = new URL('../src/programs/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('Ready-made programs (src/programs/*.json)', () => {
  it.each(files.length ? files : ['(none yet)'])('%s is valid and complete', (f) => {
    if (f === '(none yet)') return;
    const json = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    const p = harkProgramSchema.parse(json);
    expect(f).toBe(`${p.id}.json`);
    const assets = new Set<string>();
    const ad = new URL(`assets/${p.id}/`, dir);
    if (existsSync(ad)) for (const a of readdirSync(ad)) assets.add(`${p.id}/${a}`);
    expect(checkHarkProgram(p, assets)).toEqual([]);
  });
  it('every bundled program loads in the app', () => {
    expect(HARK_PROGRAMS.length).toBe(files.length);
  });
  it('the documented example (docs/examples/program-example.json) follows the format', () => {
    const json = JSON.parse(readFileSync(new URL('../docs/examples/program-example.json', import.meta.url), 'utf8'));
    const p = harkProgramSchema.parse(json);
    expect(checkHarkProgram(p)).toEqual([]);
    const prog = harkToProgram(p, 'fa', 'x', 0);
    expect(prog.workouts[0].items[3].exerciseId).toBe('hark:example-full-body:hollow-hold');
    expect(prog.workouts[0].items[0].suggested).toEqual(['sets', 'rest']);
  });
  it('rejects broken programs', () => {
    const json = JSON.parse(readFileSync(new URL('../docs/examples/program-example.json', import.meta.url), 'utf8'));
    json.workouts[0].items[0].exercise = 'Not_An_Exercise';
    expect(checkHarkProgram(harkProgramSchema.parse(json))).not.toEqual([]);
    const both = structuredClone(json);
    both.workouts[0].items[1].seconds = 30; // reps and seconds together
    expect(harkProgramSchema.safeParse(both).success).toBe(false);
    expect(harkProgramSchema.safeParse({ ...json, extra: 1 }).success).toBe(false);
  });
  it('full-body home bodyweight: two levels, drawn custom moves with texts and variations', () => {
    const h = HARK_PROGRAMS.find((x) => x.program.id === 'full-body-home-bodyweight');
    expect(h).toBeTruthy();
    const p = h!.program;
    expect(p.workouts.map((w) => w.id)).toEqual(['beginner', 'advanced']);
    expect(p.source.url).toBe('https://www.instagram.com/reel/DgxfM7Ah7JB/');
    expect(p.warmup && p.cooldown).toBe(true);
    // every rest value was suggested by Hark (the video states none)
    for (const w of p.workouts) for (const it of w.items) expect(it.suggested).toContain('rest');
    for (const e of h!.exercises) {
      expect(e.frames.length).toBeGreaterThan(0);
      expect(e.about?.fa?.mistakes.length).toBeGreaterThan(0);
      expect(e.about?.en?.tips.length).toBeGreaterThan(0);
    }
    const lookup = makeLookup([]);
    const prog = harkToProgram(p, 'en', 'copy', 0);
    for (const w of prog.workouts) {
      const plan = buildPlan(w, lookup, { warmup: true, cooldown: true, defaultRest: 60 });
      expect(plan.steps.length).toBeGreaterThan(w.items.length);
      for (const it of w.items) for (const id of [it.exerciseId, ...(lookup(it.exerciseId)?.easier ?? []), ...(lookup(it.exerciseId)?.harder ?? [])]) expect(lookup(id), id).toBeTruthy();
    }
    expect(prog.fromHark).toBe(p.id);
    expect(prog.workouts[1].items[0].note).toBe('Chest'); // notes follow the language
    expect(harkToProgram(p, 'fa', 'c', 0).workouts[1].items[0].note).toBe('سینه');
  });
  it('1.2.0 programs: home and gym workouts are labelled, home workouts need no gym, ranges travel in the note', () => {
    const ids = ['home-and-gym-split', 'all-muscles-bodyweight', 'build-at-home-5-day', 'home-5-day-challenge', 'dumbbell-fat-loss-5-day'];
    const lookup = makeLookup([]);
    for (const id of ids) {
      const h = HARK_PROGRAMS.find((x) => x.program.id === id);
      expect(h, id).toBeTruthy();
      const p = h!.program;
      expect(p.addedIn).toBe('1.2.0');
      expect(p.source.retrievedAt).toBe('2026-12-11');
      expect(p.source.notes?.fa).toContain('PDF');
      const mixed = p.location.includes('home') && p.location.includes('gym');
      for (const w of p.workouts) {
        if (mixed) expect(w.location, `${id}/${w.id}`).toBeTruthy();
        const where = w.location ?? (p.location.length === 1 ? p.location[0] : undefined);
        for (const it of w.items) {
          const e = lookup(it.exercise.startsWith('custom:') ? `hark:${id}:${it.exercise.slice(7)}` : it.exercise)!;
          expect(e, it.exercise).toBeTruthy();
          if (where === 'home') expect(e.equipment, `${id}/${w.id}/${it.exercise}`).not.toContain('gym');
          // values the post did not state must be marked: rest is never stated in these posts
          expect(it.suggested).toContain('rest');
        }
      }
      for (const e of h!.exercises) {
        expect(e.frames.length).toBeGreaterThan(0);
        expect(e.about?.fa?.mistakes.length).toBeGreaterThan(0);
        expect(e.about?.en?.tips.length).toBeGreaterThan(0);
      }
    }
    const split = HARK_PROGRAMS.find((x) => x.program.id === 'home-and-gym-split')!.program;
    expect(split.location).toEqual(['home', 'gym']);
    const gym = split.workouts.filter((w) => w.location === 'gym');
    expect(gym.length).toBe(4);
    expect(gym.flatMap((w) => w.items).some((it) => lookup(it.exercise)?.equipment.includes('gym'))).toBe(true);
    // 4 × 12–15: the lower end is the target, the stated range is kept in the note
    const prog = harkToProgram(split, 'en', 'c', 0);
    const crunch = prog.workouts.find((w) => w.id === 'gym-abs')!.items[0];
    expect([crunch.sets, crunch.reps, crunch.note]).toEqual([4, 12, '12–15 reps']);
    expect(harkToProgram(split, 'fa', 'c', 0).workouts.find((w) => w.id === 'gym-abs')!.items[0].note).toBe('۱۲ تا ۱۵ تکرار');
    // a range needs a matching lower value
    const bad = structuredClone(split) as Record<string, any>;
    bad.workouts[0].items[0].repsMax = 5;
    expect(harkProgramSchema.safeParse(bad).success).toBe(false);
  });
  it('a library-only program builds a player plan', () => {
    const lookup = makeLookup([]);
    const plan = buildPlan({ id: 'w', name: 'w', days: [], items: [{ exerciseId: 'Pushups', sets: 2, mode: 'reps', reps: 10, rest: 30 }] }, lookup, { warmup: false, cooldown: false, defaultRest: 45 });
    expect(plan.steps.map((s) => s.kind)).toEqual(['work', 'rest', 'work']);
  });
});
