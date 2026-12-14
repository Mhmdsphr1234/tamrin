// What the workout player says, as voice cues (segments, see Cue in voiceKey.ts). Pure: tested in tests/voice.test.ts,
// whose Persian segments must all have a bundled clip (public/voice/fa/manifest.json).
import { digits, type T } from './i18n';
import type { Step, WorkStep } from './player';
import type { Lang } from './types';
import type { Cue } from './voiceKey';

/** "12 reps" / "30 sec" */
export function targetText(s: WorkStep, t: T, lang: Lang): string {
  return s.mode === 'time' ? `${digits(s.seconds ?? 30, lang)} ${t('sec')}` : `${digits(s.reps ?? 10, lang)} ${t('reps')}`;
}

/** "Set 2 of 3" / "Last set"; nothing for a single set or the second side of a set */
export function setText(s: WorkStep, t: T, lang: Lang): string | null {
  if (s.sets <= 1 || s.side === 'left') return null;
  if (s.set === s.sets) return t('voice_last');
  return `${t('set')} ${digits(s.set, lang)} ${t('of')} ${digits(s.sets, lang)}`;
}

/** Warm-up / cool-down is announced on its first move. */
export function phaseIntro(steps: Step[], i: number): 'warmup' | 'cooldown' | null {
  const s = steps[i];
  if (s?.kind !== 'work' || s.phase === 'main') return null;
  for (let k = i - 1; k >= 0; k -= 1) {
    const p = steps[k];
    if (p.kind === 'work') return p.phase === s.phase ? null : s.phase;
  }
  return s.phase;
}

export function workCue(s: WorkStep, name: string, t: T, lang: Lang, intro: 'warmup' | 'cooldown' | null = null): Cue {
  const cue: Cue = [];
  if (intro) cue.push(t(intro));
  cue.push(name);
  if (s.side) cue.push(s.side === 'left' ? t('side_left') : t('side_right'));
  const set = setText(s, t, lang);
  if (set) cue.push(set);
  cue.push(targetText(s, t, lang));
  return cue;
}

export function restCue(nextName: string | undefined, t: T): Cue {
  return nextName ? [t('voice_rest'), `${t('voice_next')}:`, nextName] : [t('voice_rest')];
}

export function readyCue(name: string, t: T): Cue {
  return [t('get_ready'), name];
}

/** Every cue a plan can produce (for preloading the clips). */
export function planCues(steps: Step[], nameOf: (id: string) => string, t: T, lang: Lang): Cue[] {
  const cues: Cue[] = [[t('voice_done')], [t('voice_halfway')]];
  const first = steps.find((s): s is WorkStep => s.kind === 'work');
  if (first) cues.push(readyCue(nameOf(first.exerciseId), t));
  steps.forEach((s, i) => {
    if (s.kind === 'work') cues.push(workCue(s, nameOf(s.exerciseId), t, lang, phaseIntro(steps, i)));
    else if (!s.short) {
      const n = steps.slice(i + 1).find((x): x is WorkStep => x.kind === 'work');
      cues.push(restCue(n ? nameOf(n.exerciseId) : undefined, t));
    }
  });
  return cues;
}
