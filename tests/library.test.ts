import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filterLibrary, LIBRARY, LIBRARY_BY_ID, normalizeSearch, PATTERNS } from '../src/lib/library';
import { MUSCLES } from '../src/lib/types';

const pub = (u: string) => new URL('../public/' + decodeURIComponent(u.replace(/^\.\//, '')), import.meta.url);

describe('exercise library', () => {
  it('has the full home library with unique ids', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(350);
    expect(new Set(LIBRARY.map((e) => e.id)).size).toBe(LIBRARY.length);
  });
  it('every exercise is complete in both languages', () => {
    for (const e of LIBRARY) {
      expect(e.name.fa, e.id).toBeTruthy();
      expect(e.name.en, e.id).toBeTruthy();
      expect(e.steps.fa!.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.steps.en!.length, e.id).toBeGreaterThanOrEqual(1);
      expect(PATTERNS[e.pattern!], e.id).toBeTruthy();
      expect(e.primary.length, e.id).toBeGreaterThan(0);
      for (const m of [...e.primary, ...e.secondary]) expect(MUSCLES).toContain(m);
    }
  });
  it('every pattern has good-for, 3 mistakes and 3 tips in fa and en', () => {
    for (const [k, p] of Object.entries(PATTERNS)) {
      for (const l of ['fa', 'en'] as const) {
        expect(p[l].good, k).toBeTruthy();
        expect(p[l].mistakes.length, k).toBe(3);
        expect(p[l].tips.length, k).toBe(3);
      }
    }
  });
  it('every exercise has two bundled frames', () => {
    for (const e of LIBRARY) {
      expect(e.frames.length).toBe(2);
      for (const f of e.frames) expect(existsSync(pub(f)), f).toBe(true);
    }
  });
  it('animated moves (Open Exercises Dataset) match oed-map.json and are bundled', () => {
    const map = JSON.parse(readFileSync(new URL('../data/library/oed-map.json', import.meta.url), 'utf8'));
    const matched = Object.keys(map.matched);
    expect(matched.length).toBeGreaterThan(200);
    expect(matched.length + Object.keys(map.unmatched).length).toBe(LIBRARY.length);
    for (const id of matched) {
      const e = LIBRARY_BY_ID.get(id);
      expect(e, id).toBeTruthy();
      expect(e!.anim, id).toMatch(/^\.\/exercises\/oed\/.+\.webp$/);
      expect(existsSync(pub(e!.anim!)), e!.anim).toBe(true);
      expect(['high', 'medium']).toContain(map.matched[id].confidence);
    }
    for (const id of Object.keys(map.unmatched)) expect(LIBRARY_BY_ID.get(id)?.anim, id).toBeUndefined();
    expect(LIBRARY.filter((e) => e.anim).length).toBe(matched.length);
  });
  it('credits the Open Exercises Dataset (CC BY 4.0) with both links', () => {
    for (const f of ['../README.md', '../README.en.md', '../NOTICE.md', '../docs/LIBRARY.md', '../src/components/ui.tsx']) {
      const txt = readFileSync(new URL(f, import.meta.url), 'utf8');
      expect(txt, f).toContain('https://github.com/laurentwu/open-exercises-dataset');
      expect(txt, f).toContain('https://creativecommons.org/licenses/by/4.0/');
    }
  });
  it('variations point to existing exercises and go the right way', () => {
    for (const e of LIBRARY) {
      for (const id of [...e.easier, ...e.harder, ...e.similar]) expect(LIBRARY_BY_ID.has(id), `${e.id} → ${id}`).toBe(true);
      for (const id of e.easier) expect(LIBRARY_BY_ID.get(id)!.rank).toBeLessThan(e.rank);
      for (const id of e.harder) expect(LIBRARY_BY_ID.get(id)!.rank).toBeGreaterThan(e.rank);
    }
    expect(LIBRARY_BY_ID.get('Pushups')!.easier).toContain('Incline_Push-Up');
  });
  it('search works in Persian (any keyboard) and English', () => {
    expect(filterLibrary(LIBRARY, { q: 'شنا سوئدي' }).some((e) => e.id === 'Pushups')).toBe(true); // Arabic yeh
    expect(filterLibrary(LIBRARY, { q: 'push up' }).length).toBeGreaterThan(0);
    expect(filterLibrary(LIBRARY, { q: 'goblet' }).map((e) => e.id)).toContain('Goblet_Squat');
    expect(normalizeSearch('ك ي ۱۲')).toBe('ک ی 12');
  });
  it('filters by muscle, level, equipment and "only what I can do"', () => {
    const chest = filterLibrary(LIBRARY, { muscles: ['chest'] });
    expect(chest.every((e) => e.primary.includes('chest') || e.secondary.includes('chest'))).toBe(true);
    const none = filterLibrary(LIBRARY, { equipment: ['none'] });
    expect(none.every((e) => e.equipment.length === 0)).toBe(true);
    expect(none.length).toBeGreaterThan(100);
    const mine = filterLibrary(LIBRARY, { forMe: { level: 'beginner', equipment: [] } });
    expect(mine.every((e) => e.equipment.length === 0 && e.level !== 'expert')).toBe(true);
    expect(filterLibrary(LIBRARY, { equipment: ['pullupBar'] }).map((e) => e.id)).toContain('Pullups');
  });
  it('gym moves are tagged "gym", hidden from home users and never offered as a home variation', () => {
    const gym = filterLibrary(LIBRARY, { equipment: ['gym'] });
    expect(gym.map((e) => e.id)).toEqual(expect.arrayContaining(['Barbell_Squat', 'Leg_Press', 'Cable_Crossover', 'Wide-Grip_Lat_Pulldown', 'Ab_Roller']));
    expect(filterLibrary(LIBRARY, { forMe: { level: 'expert', equipment: ['dumbbell', 'kettlebell', 'band', 'pullupBar', 'bench'] } }).some((e) => e.equipment.includes('gym'))).toBe(false);
    expect(filterLibrary(LIBRARY, { forMe: { level: 'expert', equipment: ['gym'] } }).map((e) => e.id)).toContain('Leg_Press');
    const byId = new Map(LIBRARY.map((e) => [e.id, e]));
    for (const e of LIBRARY) {
      if (e.equipment.includes('gym')) continue;
      for (const v of [...e.easier, ...e.harder, ...e.similar]) expect(byId.get(v)!.equipment, `${e.id} → ${v}`).not.toContain('gym');
    }
  });
});
