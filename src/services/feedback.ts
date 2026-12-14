// Workout feedback: beeps (Web Audio, no sound files), vibration, voice cues and keeping the screen awake.
// Voice cues: in Persian the app plays its own recorded clips (public/voice/fa/, made offline with Piper, see
// docs/VOICE.md), so it talks even on phones without a Persian text-to-speech voice; any segment without a clip, and
// English, use the device's text-to-speech. Every function fails silently: a missing feature must never break a workout.
import { isNative } from './native';
import type { Lang } from '../lib/types';
import { cueText, voiceKey, type Cue } from '../lib/voiceKey';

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

/** AudioContext time when the last beep ends: voice clips start after it, never on top of it */
let beepUntil = 0;

export function beep(kind: 'tick' | 'go' | 'end' = 'tick'): void {
  const a = audio();
  if (!a) return;
  try {
    const freq = kind === 'tick' ? 660 : kind === 'go' ? 990 : 523;
    const dur = kind === 'tick' ? 0.12 : 0.35;
    const repeats = kind === 'end' ? 3 : 1;
    beepUntil = Math.max(beepUntil, a.currentTime + (repeats - 1) * 0.18 + dur + 0.02);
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

/** Device text-to-speech (native: Android engine; web: speechSynthesis). Resolves when the text has been spoken. */
async function deviceSpeak(text: string, lang: Lang): Promise<void> {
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
    await new Promise<void>((done) => {
      const timer = window.setTimeout(done, 1500 + text.length * 120);
      u.onend = u.onerror = () => {
        window.clearTimeout(timer);
        done();
      };
      synth.speak(u);
    });
  } catch {
    /* ignore */
  }
}

// ---- bundled Persian voice clips ----

interface VoiceManifest {
  voice: string;
  /** voiceKey(text) -> clip file, relative to VOICE_BASE */
  phrases: Record<string, string>;
}
const VOICE_BASE = './voice/fa/';
let manifest: Promise<VoiceManifest | null> | null = null;
function voiceManifest(): Promise<VoiceManifest | null> {
  if (!manifest) {
    manifest = fetch(VOICE_BASE + 'manifest.json')
      .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
      .catch(() => null);
    void manifest.then((m) => {
      if (!m) manifest = null; // try again next time (e.g. offline web before the first visit was cached)
    });
  }
  return manifest;
}

/** URLs of all voice clips (web: Settings → save everything for offline use). */
export async function voiceFiles(): Promise<string[]> {
  const m = await voiceManifest();
  return m ? [VOICE_BASE + 'manifest.json', ...new Set(Object.values(m.phrases))].map((f) => (f.startsWith(VOICE_BASE) ? f : VOICE_BASE + f)) : [];
}

/** decoded clips, most recently used last (kept small: a decoded second of audio is ~190 KB) */
const clips = new Map<string, Promise<AudioBuffer | null>>();
const MAX_CLIPS = 120;
function clip(a: AudioContext, file: string): Promise<AudioBuffer | null> {
  let p = clips.get(file);
  if (p) {
    clips.delete(file);
    clips.set(file, p);
    return p;
  }
  p = fetch(VOICE_BASE + file)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((buf) => new Promise<AudioBuffer>((ok, fail) => {
      const r = a.decodeAudioData(buf, ok, fail); // callback form too: older WebViews
      if (r && typeof r.then === 'function') r.then(ok, fail);
    }))
    .catch(() => {
      clips.delete(file); // not cached: a later try may work (network back, …)
      return null;
    });
  clips.set(file, p);
  while (clips.size > MAX_CLIPS) clips.delete(clips.keys().next().value as string);
  return p;
}

/** Decodes the clips of the given cues ahead of time, so the first cue of a workout starts without a delay. */
export async function preloadVoice(cues: Cue[], lang: Lang): Promise<void> {
  if (lang !== 'fa') return;
  try {
    const a = audio();
    const m = await voiceManifest();
    if (!a || !m) return;
    const files = new Set(cues.flat().map((s) => m.phrases[voiceKey(s)]).filter(Boolean));
    await Promise.all([...files].slice(0, MAX_CLIPS).map((f) => clip(a, f)));
  } catch {
    /* ignore */
  }
}

let voiceSeq = 0;
let playing: AudioBufferSourceNode[] = [];

/** Stops the cue being spoken (a new cue always replaces the previous one). */
export function stopVoice(): void {
  voiceSeq += 1;
  for (const s of playing) {
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
  }
  playing = [];
  try {
    if (!isNative()) window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, Math.max(0, ms)));

/** Plays a Persian cue from the bundled clips. Returns false when the clips cannot be used at all (no Web Audio, no
 *  manifest, or no segment decodes, e.g. a browser without Opus), so the caller uses the device voice instead. */
async function speakClips(cue: Cue, seq: number): Promise<boolean> {
  const a = audio();
  if (!a) return false;
  const m = await voiceManifest();
  if (!m) return false;
  const segs = await Promise.all(cue.map(async (text) => {
    const f = m.phrases[voiceKey(text)];
    return { text, buf: f ? await clip(a, f) : null };
  }));
  if (seq !== voiceSeq) return true; // replaced by a newer cue meanwhile
  if (!segs.some((s) => s.buf)) return false;
  let t = Math.max(a.currentTime + 0.03, beepUntil + 0.08);
  for (const s of segs) {
    if (seq !== voiceSeq) return true;
    const gap = /:$/.test(s.text) ? 0.05 : 0.14;
    if (s.buf) {
      const src = a.createBufferSource();
      src.buffer = s.buf;
      src.connect(a.destination);
      src.onended = () => {
        playing = playing.filter((x) => x !== src);
      };
      src.start(t);
      playing.push(src);
      t += s.buf.duration + gap;
    } else {
      // no clip (e.g. a custom exercise's own name): the device voice says just this part, in its place
      await sleep((t - a.currentTime) * 1000);
      if (seq !== voiceSeq) return true;
      await deviceSpeak(s.text, 'fa');
      t = Math.max(a.currentTime + 0.03, beepUntil + 0.08) + gap;
    }
  }
  return true;
}

/** Speaks a short cue: a string, or segments (see Cue). Persian: bundled clips; otherwise the device voice. */
export async function speak(cue: Cue | string, lang: Lang): Promise<void> {
  const parts = (typeof cue === 'string' ? [cue] : cue).map((s) => s.trim()).filter(Boolean);
  stopVoice();
  if (!parts.length) return;
  const seq = voiceSeq;
  try {
    if (lang === 'fa' && (await speakClips(parts, seq))) return;
  } catch {
    /* fall back to the device voice */
  }
  if (seq !== voiceSeq) return;
  await deviceSpeak(cueText(parts), lang);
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
