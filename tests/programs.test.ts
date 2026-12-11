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
  it('a library-only program builds a player plan', () => {
    const lookup = makeLookup([]);
    const plan = buildPlan({ id: 'w', name: 'w', days: [], items: [{ exerciseId: 'Pushups', sets: 2, mode: 'reps', reps: 10, rest: 30 }] }, lookup, { warmup: false, cooldown: false, defaultRest: 45 });
    expect(plan.steps.map((s) => s.kind)).toEqual(['work', 'rest', 'work']);
  });
});
