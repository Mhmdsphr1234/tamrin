#!/usr/bin/env python3
"""Builds the bundled Persian voice guide (see docs/VOICE.md).

Every Persian phrase the workout player speaks is pre-generated once, offline, with the free Piper text-to-speech
engine and the fa_IR "amir" (medium) voice, so the app can talk in Persian on phones that have no Persian
text-to-speech voice, without the internet.

Voice: fa_IR-amir-medium from https://huggingface.co/rhasspy/piper-voices (fa/fa_IR/amir/medium), trained on the
Datacula Persian TTS dataset (CC0), fine-tuned from the nl_BE "rdh" Piper voice (CC0). Piper itself
(https://github.com/OHF-Voice/piper1-gpl, GPL-3.0) is only used here, at build time; it is not part of the app.

Input (read from the repo, so the clips always match the app):
  src/lib/i18n.ts             the Persian voice strings (get ready, rest, next, halfway, set, of, ...)
  src/data/library.json       the Persian names of all library moves
  src/programs/*.json         the Persian names of the custom moves of the ready-made programs
Output (committed, so CI and the app build never need Piper):
  public/voice/fa/manifest.json   normalized text -> clip file, plus the number clips
  public/voice/fa/p/<hash>.ogg    phrases and move names
  public/voice/fa/n/r<n>.ogg      "<n> reps" for 1-200
  public/voice/fa/n/s<n>.ogg      "<n> seconds" for 1-60 and 65-600 in steps of 5
  public/voice/fa/n/set<x>-<y>.ogg "set <x> of <y>" for y up to 10
Each clip: Piper at 22.05 kHz -> silence trimmed -> loudness normalized (speech RMS -19 dBFS, peaks <= -1.5 dBFS)
-> Opus in Ogg, mono, 24 kbit/s.

Usage (maintainers):
  pip install piper-tts==1.9.1 numpy        # plus ffmpeg with libopus on PATH
  python3 scripts/build_voice_fa.py         # downloads the voice once into .voice-cache/, then builds what is missing
  python3 scripts/build_voice_fa.py --force # rebuild every clip
Clips are cached by (voice, spoken text, settings) in .voice-cache/ (git-ignored), so the script can be re-run in pieces
(--limit N builds at most N new clips per run). Clips no longer needed are removed from public/voice/fa/.
The key normalization must stay identical to voiceKey() in src/lib/voiceKey.ts (tests/voice.test.ts checks it).
"""
import hashlib, json, os, re, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'voice', 'fa')
CACHE = os.path.join(ROOT, '.voice-cache')
VOICE = 'fa_IR-amir-medium'
# pinned revision of rhasspy/piper-voices (MIT repository; voice licence in its MODEL_CARD)
HF_REV = '8906ee338f2b6ae9049217f711d93875525f4eb6'
HF_BASE = f'https://huggingface.co/rhasspy/piper-voices/resolve/{HF_REV}/fa/fa_IR/amir/medium/'
SR_OUT = 24000
BITRATE = '24k'
TARGET_RMS_DB = -19.0
PEAK_DB = -1.5
SENTENCE_GAP = 0.22  # s of silence between sentences inside one clip

FORCE = '--force' in sys.argv
LIMIT = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else None

# ---------------------------------------------------------------- text

PUNCT = re.compile(r'[.!?؟:،,;«»()\[\]"\'\-–—/]')


def voice_key(text):
    """Lookup key of a spoken text. MUST match voiceKey() in src/lib/voiceKey.ts."""
    s = text.replace('ي', 'ی').replace('ك', 'ک').replace('\u00a0', ' ')
    s = PUNCT.sub(' ', s)
    return re.sub(r'\s+', ' ', s).strip()


ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نُه', 'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده',
        'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده']
TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود']
HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد']


def words(n):
    """Persian number words, 0 < n < 1000, for the voice: "nine" written نُه so it is not read as "no", and "and"
    written as a zamma on the previous word (بیستُ یک = "bisto yek", as people say it, not "bist va yek")."""
    parts = []
    h, r = divmod(n, 100)
    if h:
        parts.append(HUNDREDS[h])
    if r >= 20:
        parts.append(TENS[r // 10])
        if r % 10:
            parts.append(ONES[r % 10])
    elif r:
        parts.append(ONES[r])
    return 'ُ '.join(parts)


FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'


def spoken(text):
    """What Piper is given: digits as words, brackets and dashes as short pauses."""
    s = ''.join(str(FA_DIGITS.index(c)) if c in FA_DIGITS else c for c in text)
    s = re.sub(r'\d+', lambda m: words(int(m.group())), s)
    s = re.sub(r'\s*[()]\s*', '، ', s).replace('-', ' ').replace('–', ' ')
    s = re.sub(r'(،\s*)+', '، ', s)
    s = re.sub(r'\s+', ' ', s).strip(' ،')
    return s


# ---------------------------------------------------------------- phrases

def fa_strings():
    src = open(os.path.join(ROOT, 'src', 'lib', 'i18n.ts'), encoding='utf-8').read()
    block = src[src.index('const fa: Strings = {'):]
    block = block[:block.index('\n};')]
    return dict(re.findall(r"(\w+): '((?:[^'\\]|\\.)*)'", block))


# the strings of src/lib/i18n.ts the player speaks (Player.tsx: announce, finish, halfway, get ready; Settings: test)
VOICE_KEYS = ['get_ready', 'voice_go', 'voice_rest', 'voice_next', 'voice_done', 'voice_halfway', 'voice_last',
              'side_left', 'side_right', 'warmup', 'cooldown']
COUNT_KEYS = ['reps', 'sec', 'set', 'of']  # only inside the counted phrases below
EXTRA = ['حرکت حذف‌شده']  # missingExercise() in src/lib/exercises.ts


def phrases():
    fa = fa_strings()
    out = []
    for k in VOICE_KEYS + COUNT_KEYS:
        if k not in fa:
            sys.exit(f'i18n.ts has no fa string {k}')
    for k in VOICE_KEYS:
        if k not in fa:
            sys.exit(f'i18n.ts has no fa string {k}')
        out.append(fa[k])
    out += EXTRA
    lib = json.load(open(os.path.join(ROOT, 'src', 'data', 'library.json'), encoding='utf-8'))
    out += [e['n'][1] for e in lib]
    pdir = os.path.join(ROOT, 'src', 'programs')
    for f in sorted(os.listdir(pdir)):
        if f.endswith('.json'):
            p = json.load(open(os.path.join(pdir, f), encoding='utf-8'))
            out += [c['name']['fa'] for c in p.get('customExercises', []) if c.get('name', {}).get('fa')]
    seen, uniq = set(), []
    for t in out:
        k = voice_key(t)
        if k and k not in seen:
            seen.add(k)
            uniq.append(t)
    return uniq


def fa_digits(n):
    return ''.join(FA_DIGITS[int(c)] for c in str(n))


def counted_clips():
    """Numbers are only spoken together with their word ("12 reps", "30 seconds", "set 2 of 3"): the voice cannot
    say a lone short word like "2" (its duration predictor collapses on very short inputs), and whole phrases sound
    more natural than glued-together pieces. Covers every value the program editor can set (reps 1-200, seconds
    5-600 in steps of 5) plus 1-60 s and sets up to 10. Key = the text the player builds (Persian digits)."""
    fa = fa_strings()
    out = {}
    for n in range(1, 201):
        out[f'r{n}'] = (f'{fa_digits(n)} {fa["reps"]}', f'{words(n)} {fa["reps"]}')
    for n in list(range(1, 61)) + list(range(65, 601, 5)):
        out[f's{n}'] = (f'{fa_digits(n)} {fa["sec"]}', f'{words(n)} {fa["sec"]}')
    for of in range(2, 11):
        for x in range(1, of):
            out[f'set{x}-{of}'] = (f'{fa["set"]} {fa_digits(x)} {fa["of"]} {fa_digits(of)}', f'{fa["set"]} {words(x)} {fa["of"]} {words(of)}')
    return out


# ---------------------------------------------------------------- audio

def model():
    d = os.path.join(CACHE, 'models')
    os.makedirs(d, exist_ok=True)
    for f in (f'{VOICE}.onnx', f'{VOICE}.onnx.json', 'MODEL_CARD'):
        p = os.path.join(d, f)
        if not os.path.exists(p):
            print('downloading', f)
            urllib.request.urlretrieve(HF_BASE + f, p + '.part')
            os.replace(p + '.part', p)
    return os.path.join(d, f'{VOICE}.onnx')


_voice = None


MIN_FRAMES_PER_PHONEME = 1.6  # healthy speech is ~2.6; ~1.0 means every phoneme got the minimum duration


def synth(text):
    """Returns (audio, sample rate), or None if the voice collapsed (very short inputs: every phoneme gets one
    frame and the result is an unintelligible blip). Sentences are synthesized one by one, as Piper does."""
    import numpy as np
    global _voice
    if _voice is None:
        from piper import PiperVoice
        _voice = PiperVoice.load(model())
    chunks = []
    for sentence in _voice.phonemize(text):
        ids = _voice.phonemes_to_ids(sentence)
        best = None
        for _ in range(3):  # the duration predictor is stochastic: retry a borderline sentence
            a = _voice.phoneme_ids_to_audio(ids)
            ratio = len(a) / _voice.config.hop_length / len(ids)
            if best is None or ratio > best[1]:
                best = (a, ratio)
            if ratio >= MIN_FRAMES_PER_PHONEME:
                break
        if best[1] < MIN_FRAMES_PER_PHONEME:
            return None
        if chunks:
            chunks.append(np.zeros(int(SENTENCE_GAP * 22050), dtype=np.float32))
        chunks.append(trim(best[0].astype(np.float32), 22050))
    return np.concatenate(chunks), 22050


def trim(a, sr):
    import numpy as np
    win = int(0.02 * sr)
    n = max(1, len(a) // win)
    env = np.array([np.sqrt(np.mean(a[i * win:(i + 1) * win] ** 2) + 1e-12) for i in range(n)])
    thr = env.max() * 10 ** (-38 / 20)
    on = np.where(env > thr)[0]
    if not len(on):
        return a
    s = max(0, on[0] * win - int(0.03 * sr))
    e = min(len(a), (on[-1] + 1) * win + int(0.06 * sr))
    out = a[s:e].copy()
    f = int(0.008 * sr)  # tiny fades: no clicks
    out[:f] *= np.linspace(0, 1, f)
    out[-f:] *= np.linspace(1, 0, f)
    return out


def normalize(a, sr):
    import numpy as np
    win = int(0.02 * sr)
    n = max(1, len(a) // win)
    env = np.array([np.sqrt(np.mean(a[i * win:(i + 1) * win] ** 2) + 1e-12) for i in range(n)])
    active = env[env > env.max() * 10 ** (-30 / 20)]
    rms = float(np.sqrt(np.mean(active ** 2))) if len(active) else float(env.max())
    g = 10 ** (TARGET_RMS_DB / 20) / max(rms, 1e-6)
    peak = float(np.abs(a).max()) * g
    lim = 10 ** (PEAK_DB / 20)
    if peak > lim:
        g *= lim / peak
    return (a * g).astype(np.float32)


def encode(a, sr, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-',
                    '-ar', str(SR_OUT), '-c:a', 'libopus', '-b:a', BITRATE, '-application', 'voip', '-vbr', 'on',
                    '-frame_duration', '20', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact',
                    path], input=a.tobytes(), check=True)


FAILED = []


def build(text, path, budget, say=None, name=False):
    """Builds one clip unless it is current. Returns True if it did work. A move name the voice cannot say on its
    own (a single short word, e.g. «قیچی») is spoken as «حرکتِ …» ("the move …")."""
    import numpy as np
    say = say or spoken(text)
    h = hashlib.sha1(f'{VOICE}|{HF_REV}|{say}|{TARGET_RMS_DB}|{PEAK_DB}|{SENTENCE_GAP}|{BITRATE}'.encode()).hexdigest()[:16]
    stamp = os.path.join(CACHE, 'stamps', os.path.relpath(path, OUT) + '.src')
    cached = os.path.join(CACHE, 'wav', h + '.f32')
    if not FORCE and os.path.exists(path) and os.path.exists(stamp) and open(stamp).read() == h:
        return False
    if budget[0] <= 0:
        return False
    budget[0] -= 1
    if os.path.exists(cached) and not FORCE:
        a = np.fromfile(cached, dtype=np.float32)
    else:
        r = synth(say)
        if r is None and name:
            r = synth('حرکتِ ' + say)
        if r is None:
            FAILED.append(text)
            return False
        a = normalize(*r)
        os.makedirs(os.path.dirname(cached), exist_ok=True)
        a.tofile(cached)
    encode(a, 22050, path)
    os.makedirs(os.path.dirname(stamp), exist_ok=True)
    open(stamp, 'w').write(h)
    return True


def main():
    texts = phrases()
    nums = counted_clips()
    fixed = {voice_key(fa_strings()[k]) for k in VOICE_KEYS}
    budget = [LIMIT if LIMIT is not None else 10 ** 9]
    manifest = {'voice': VOICE, 'source': f'https://huggingface.co/rhasspy/piper-voices/tree/{HF_REV}/fa/fa_IR/amir/medium',
                'engine': 'Piper (piper-tts 1.9.1)', 'format': 'audio/ogg; codecs=opus', 'phrases': {}}
    wanted = set()
    built = 0
    for t in texts:
        k = voice_key(t)
        rel = 'p/' + hashlib.sha1(k.encode()).hexdigest()[:10] + '.ogg'
        manifest['phrases'][k] = rel
        wanted.add(rel)
        built += build(t, os.path.join(OUT, rel), budget, name=k not in fixed)
    for k, (text, say) in nums.items():
        rel = f'n/{k}.ogg'
        manifest['phrases'][voice_key(text)] = rel
        wanted.add(rel)
        built += build(text, os.path.join(OUT, rel), budget, say=say)
    if FAILED:
        sys.exit('the voice could not say: ' + ', '.join(FAILED))
    missing = [r for r in wanted if not os.path.exists(os.path.join(OUT, r))]
    if missing:
        print(f'built {built} clips this run; {len(missing)} still missing – run again')
        sys.exit(2)
    # remove clips that are no longer needed
    for sub in ('p', 'n'):
        d = os.path.join(OUT, sub)
        for f in os.listdir(d):
            if f.endswith('.ogg') and f'{sub}/{f}' not in wanted:
                os.remove(os.path.join(d, f))
    manifest['phrases'] = dict(sorted(manifest['phrases'].items()))
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=0, sort_keys=False)
        f.write('\n')
    size = sum(os.path.getsize(os.path.join(OUT, r)) for r in wanted)
    print(f'{len(wanted)} clips ({len(texts)} phrases and move names, {len(nums)} counted phrases), '
          f'{size} bytes ({size / 1e6:.2f} MB); built {built} this run')


if __name__ == '__main__':
    main()
