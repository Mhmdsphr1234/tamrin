// Workout feedback: beeps (Web Audio, no sound files), vibration, voice cues (text-to-speech) and keeping the
// screen awake. Every function fails silently: a missing feature must never break a workout.
import { isNative } from './native';
import type { Lang } from '../lib/types';

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Call from a user gesture (the Start button) so later beeps are allowed by the browser. */
export function unlockAudio(): void {
  const a = audio();
  if (!a) return;
  try {
    const o = a.createOscillator();
    const g = a.createGain();
    g.gain.value = 0.0001;
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.01);
  } catch {
    /* ignore */
  }
}

export function beep(kind: 'tick' | 'go' | 'end' = 'tick'): void {
  const a = audio();
  if (!a) return;
  try {
    const freq = kind === 'tick' ? 660 : kind === 'go' ? 990 : 523;
    const dur = kind === 'tick' ? 0.12 : 0.35;
    const repeats = kind === 'end' ? 3 : 1;
    for (let i = 0; i < repeats; i += 1) {
      const t0 = a.currentTime + i * 0.18;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'sine';
      o.frequency.value = kind === 'end' ? freq * (1 + i * 0.26) : freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }
  } catch {
    /* ignore */
  }
}

export async function vibrate(ms: number | number[]): Promise<void> {
  try {
    if (isNative()) {
      const { Haptics } = await import('@capacitor/haptics');
      const total = Array.isArray(ms) ? ms.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : ms;
      await Haptics.vibrate({ duration: Math.min(1000, total) });
      return;
    }
    navigator.vibrate?.(ms);
  } catch {
    /* ignore */
  }
}

let voiceOk: boolean | null = null;

/** Speaks a short cue. Native: Android text-to-speech engine; web: speechSynthesis. */
export async function speak(text: string, lang: Lang): Promise<void> {
  const tag = lang === 'fa' ? 'fa-IR' : 'en-US';
  try {
    if (isNative()) {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      if (voiceOk === null) {
        try {
          const { languages } = await TextToSpeech.getSupportedLanguages();
          voiceOk = languages.some((l) => l.toLowerCase().startsWith(lang));
        } catch {
          voiceOk = true;
        }
      }
      if (!voiceOk) return;
      await TextToSpeech.stop().catch(() => undefined);
      await TextToSpeech.speak({ text, lang: tag, rate: 1.0, pitch: 1.0, volume: 1.0, category: 'playback' });
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth) return;
    const voices = synth.getVoices();
    const v = voices.find((x) => x.lang.toLowerCase().startsWith(lang));
    if (!v && voices.length) return; // no voice for this language: stay silent rather than mispronounce
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = tag;
    if (v) u.voice = v;
    synth.speak(u);
  } catch {
    /* ignore */
  }
}

/** Whether a voice for the language seems to be available (for the hint in settings). */
export async function voiceAvailable(lang: Lang): Promise<boolean> {
  try {
    if (isNative()) {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      const { languages } = await TextToSpeech.getSupportedLanguages();
      return languages.some((l) => l.toLowerCase().startsWith(lang));
    }
    const voices = window.speechSynthesis?.getVoices() ?? [];
    return voices.some((x) => x.lang.toLowerCase().startsWith(lang));
  } catch {
    return false;
  }
}

let wakeLock: { release: () => Promise<void> } | null = null;

export async function keepAwake(on: boolean): Promise<void> {
  try {
    if (isNative()) {
      const { KeepAwake } = await import('@capacitor-community/keep-awake');
      if (on) await KeepAwake.keepAwake();
      else await KeepAwake.allowSleep();
      return;
    }
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (on) {
      if (!wakeLock && nav.wakeLock) wakeLock = await nav.wakeLock.request('screen');
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}

/** The browser drops the wake lock when the tab is hidden; take it again when the player is visible. */
export function rearmWakeLockOnVisible(active: () => boolean): () => void {
  const f = () => {
    if (document.visibilityState === 'visible' && active()) {
      wakeLock = null;
      void keepAwake(true);
    }
  };
  document.addEventListener('visibilitychange', f);
  return () => document.removeEventListener('visibilitychange', f);
}
