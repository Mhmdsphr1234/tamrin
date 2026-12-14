# Persian voice guide · راهنمای صوتی فارسی

Since 1.4.0 the workout player speaks Persian with its **own recorded voice**, bundled in the app: no internet, and no
Persian text-to-speech engine needed on the phone (most Android phones have none). English still uses the phone’s
text-to-speech voice.

از نسخه‌ی ۱.۴.۰ راهنمای صوتی فارسی با صدای خود برنامه پخش می‌شود؛ بدون اینترنت و بدون نیاز به موتور «تبدیل متن به گفتار» گوشی.

## What it says

`src/lib/cues.ts` builds every cue as short segments; each Persian segment is looked up in `public/voice/fa/manifest.json`:

| When | Segments (example) |
| --- | --- |
| Get-ready countdown starts | «آماده شو» · move name |
| A move starts | («گرم کردن» / «سرد کردن» on the first move of that phase) · move name · («سمت راست» / «سمت چپ») · («ست ۲ از ۳» or «ست آخر») · «۱۲ تکرار» / «۳۰ ثانیه» |
| A rest starts | «استراحت» · «حرکت بعدی:» · move name |
| Halfway through a timed move (≥ 20 s) | «نصف راه» |
| Workout complete | «تمرین تمام شد. عالی بود!» |
| Settings → test button | «شروع» |

Clips: every fixed phrase, the Persian name of all 377 library moves and of every custom move of the ready-made programs,
“*n* reps” for 1–200, “*n* seconds” for 1–60 and 65–600 (steps of 5), and “set *x* of *y*” up to 10 sets — 821 clips,
~3.8 MB (Opus, mono, 24 kbit/s). A segment without a clip (e.g. the name of a move you created yourself, or a count outside
those ranges) is said by the phone’s text-to-speech in its place, if the phone has a Persian voice.

## How it plays (`src/services/feedback.ts`)

- Clips are fetched from `./voice/fa/` (inside the APK, or from the web server), decoded with Web Audio and scheduled
  back to back, so a cue sounds like one sentence; a new cue stops the previous one.
- The clips of the current workout are decoded when the player opens (`preloadVoice`), so cues start without delay.
- Voice clips start only after a beep has finished, never on top of it. The **Voice cues** switch turns everything off;
  loudness follows the phone’s media volume, like the beeps.
- If clips cannot be played at all (no Web Audio, or a browser that cannot decode Opus), the whole cue falls back to the
  device’s text-to-speech, as before 1.4.0.
- Web: the service worker caches clips the first time they are used (`tamrin-voice`); *Settings → Save all … for offline
  use* also fetches all clips when the app is in Persian.

## Voice and licence

- Engine: [Piper](https://github.com/OHF-Voice/piper1-gpl) (piper-tts 1.9.1, GPL-3.0), used **only at build time**; it is
  not part of the app.
- Voice: [`fa_IR-amir-medium`](https://huggingface.co/rhasspy/piper-voices/tree/main/fa/fa_IR/amir/medium) — dataset
  [Datacula Persian TTS](https://datacula.com/tts-databases), CC0; fine-tuned from `nl_BE-rdh-medium` (CC0 recordings).
- Why this voice: it is the only Persian Piper voice whose whole training chain is labelled CC0. `ganji`, `ganji_adabi` and
  `reza_ibrahim` descend from the lessac voice (non-commercial/research dataset terms), `gyro` and `magnoliasis` have no
  stated licence. Piper’s own notes add that the Datacula dataset does not document the speaker’s consent; Tamrin is free
  and non-commercial. Credits: Settings → About, README, [NOTICE.md](../NOTICE.md).
- Known limits of the voice: it collapses on very short single words (every phoneme gets the minimum length), so numbers
  are always recorded together with their word (“۱۲ تکرار”), and the few one-word move names (e.g. «قیچی») are recorded as
  «حرکتِ …». The build script detects the collapse and fails instead of shipping a broken clip.

## Regenerate the clips

Needed after adding or renaming a move, adding a ready-made program with custom moves, or changing a voice string in
`src/lib/i18n.ts` (the clips are read from these files, so they never drift from the app):

```bash
pip install piper-tts==1.9.1 numpy     # ffmpeg with libopus must be on PATH
python3 scripts/build_voice_fa.py      # downloads the voice (pinned revision) into .voice-cache/, builds what is missing
npm test                               # tests/voice.test.ts: every library / program move and every count has a clip
```

The script caches clips in `.voice-cache/` (git-ignored) and can run in pieces (`--limit 300`); `--force` rebuilds all.
It removes clips that are no longer needed and rewrites `manifest.json`. Commit `public/voice/fa/`.
The lookup key normalization exists twice and must stay identical: `voice_key()` in the script and `voiceKey()` in
`src/lib/voiceKey.ts` (the test checks the manifest against the app’s version).
