// The bundled Persian voice guide (public/voice/fa/, built by scripts/build_voice_fa.py): every Persian cue the player
// can say has a clip, the clips exist and are real Opus files, and the lookup keys match voiceKey().
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cueText, voiceKey } from '../src/lib/voiceKey';
import { phaseIntro, planCues, workCue } from '../src/lib/cues';
import { translate, type T } from '../src/lib/i18n';
import { LIBRARY } from '../src/lib/library';
import { HARK_PROGRAMS, harkToProgram } from '../src/lib/harkPrograms';
import { buildPlan, type WorkStep } from '../src/lib/player';
import { makeLookup, missingExercise } from '../src/lib/exercises';
import { tx } from '../src/lib/library';

const dir = new URL('../public/voice/fa/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8')) as { voice: string; phrases: Record<string, string> };
const has = (s: string) => voiceKey(s) in manifest.phrases;
const t: T = (k, v) => translate('fa', k, v);
const lookup = makeLookup([]);

describe('Persian voice guide', () => {
  it('uses the documented voice and only real, compact Opus clips', () => {
    expect(manifest.voice).toBe('fa_IR-amir-medium');
    const files = new Set(Object.values(manifest.phrases));
    expect(files.size).toBeGreaterThan(700);
    let total = 0;
    for (const f of files) {
      const p = new URL(f, dir);
      expect(existsSync(p), f).toBe(true);
      const buf = readFileSync(p);
      expect(buf.subarray(0, 4).toString('latin1'), f).toBe('OggS');
      expect(buf.includes(Buffer.from('OpusHead')), f).toBe(true);
      total += statSync(p).size;
    }
    expect(total).toBeLessThan(5 * 1024 * 1024);
  });

  it('manifest keys are normalized exactly like voiceKey() in the app', () => {
    for (const k of Object.keys(manifest.phrases)) expect(voiceKey(k)).toBe(k);
  });

  it('every library move has its Persian name as a clip', () => {
    const missing = LIBRARY.map((e) => e.name.fa ?? '').filter((n) => !has(n));
    expect(missing).toEqual([]);
  });

  it('every custom move of the ready-made programs has a clip, and so has a deleted move', () => {
    const names = HARK_PROGRAMS.flatMap((p) => p.exercises.map((e) => tx(e.name, 'fa')));
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => !has(n))).toEqual([]);
    expect(has(tx(missingExercise('x').name, 'fa'))).toBe(true);
  });

  it('covers every fixed phrase, every rep and second count the editor allows, and set x of y', () => {
    for (const k of ['get_ready', 'voice_go', 'voice_rest', 'voice_next', 'voice_done', 'voice_halfway', 'voice_last', 'side_left', 'side_right', 'warmup', 'cooldown'] as const)
      expect(has(t(k)), k).toBe(true);
    const step = (o: Partial<WorkStep>): WorkStep => ({ kind: 'work', phase: 'main', entry: 0, exerciseId: 'Pushups', set: 1, sets: 1, mode: 'reps', perSide: false, ...o });
    const missing: string[] = [];
    for (let n = 1; n <= 200; n += 1) for (const seg of workCue(step({ reps: n }), 'شنا سوئدی', t, 'fa')) if (!has(seg)) missing.push(seg);
    for (let n = 5; n <= 600; n += 5) for (const seg of workCue(step({ mode: 'time', seconds: n }), 'شنا سوئدی', t, 'fa')) if (!has(seg)) missing.push(seg);
    for (let n = 1; n <= 60; n += 1) for (const seg of workCue(step({ mode: 'time', seconds: n }), 'شنا سوئدی', t, 'fa')) if (!has(seg)) missing.push(seg);
    for (let of = 2; of <= 10; of += 1) for (let s = 1; s <= of; s += 1) for (const seg of workCue(step({ set: s, sets: of, reps: 10 }), 'شنا سوئدی', t, 'fa')) if (!has(seg)) missing.push(seg);
    expect(missing).toEqual([]);
  });

  it('every cue of every ready-made workout (with warm-up and cool-down) is fully covered', () => {
    const missing = new Set<string>();
    let cues = 0;
    for (const h of HARK_PROGRAMS) {
      const prog = harkToProgram(h.program, 'fa', 'x', 0);
      for (const w of prog.workouts) {
        const plan = buildPlan(w, lookup, { warmup: true, cooldown: true, defaultRest: 45 });
        for (const c of planCues(plan.steps, (id) => tx((lookup(id) ?? missingExercise(id)).name, 'fa'), t, 'fa')) {
          cues += 1;
          for (const seg of c) if (!has(seg)) missing.add(seg);
        }
      }
    }
    expect(cues).toBeGreaterThan(100);
    expect([...missing]).toEqual([]);
  });

  it('announces warm-up and cool-down on their first move only, and set info once per set', () => {
    const w = { id: 'w', name: 'x', days: [], items: [{ exerciseId: 'Side_Bridge', sets: 2, mode: 'time' as const, seconds: 30, rest: 20 }] };
    const plan = buildPlan(w, lookup, { warmup: true, cooldown: true, defaultRest: 45 });
    const intros = plan.steps.map((_, i) => phaseIntro(plan.steps, i)).filter(Boolean);
    expect(intros).toEqual(['warmup', 'cooldown']);
    const main = plan.steps.filter((s): s is WorkStep => s.kind === 'work' && s.phase === 'main');
    const cues = main.map((s) => workCue(s, 'پل پهلو', t, 'fa'));
    expect(cues[0]).toEqual(['پل پهلو', 'سمت راست', 'ست ۱ از ۲', '۳۰ ثانیه']);
    expect(cues[1]).toEqual(['پل پهلو', 'سمت چپ', '۳۰ ثانیه']);
    expect(cues[2]).toEqual(['پل پهلو', 'سمت راست', 'ست آخر', '۳۰ ثانیه']);
  });

  it('builds the device text-to-speech text from the segments', () => {
    expect(cueText(['Rest', 'Next:', 'Squat'])).toBe('Rest. Next: Squat');
    expect(cueText(['Push-ups', 'Set 2 of 3', '12 reps'])).toBe('Push-ups. Set 2 of 3. 12 reps');
    expect(voiceKey('شنا پایک (هفت)')).toBe('شنا پایک هفت');
    expect(voiceKey('كشش ۹۰-۹۰')).toBe('کشش ۹۰ ۹۰');
  });
});
