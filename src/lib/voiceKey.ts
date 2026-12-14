// Lookup key of a spoken text in the bundled Persian voice guide (public/voice/fa/manifest.json).
// MUST stay identical to voice_key() in scripts/build_voice_fa.py (tests/voice.test.ts checks the manifest against it).
const PUNCT = /[.!?؟:،,;«»()[\]"'\-–—/]/g;

export function voiceKey(text: string): string {
  return text
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u00a0/g, ' ')
    .replace(PUNCT, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A voice cue: short segments spoken one after another ("Push-ups", "Set 2 of 3", "12 reps"). A segment ending in ":"
 *  runs into the next one ("Next: Squat"); the others are separate sentences. */
export type Cue = string[];

/** The cue as one text for the device's text-to-speech. */
export function cueText(cue: Cue): string {
  return cue
    .filter(Boolean)
    .map((s, i, a) => (i === a.length - 1 || /[:.!؟?]$/.test(s) ? s : `${s}.`))
    .join(' ');
}
