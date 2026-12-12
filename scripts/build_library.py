#!/usr/bin/env python3
"""Builds the bundled exercise library from the sources in data/library/.

Inputs (all committed):
  data/library/source-exercises.json  selected entries of yuhonas/free-exercise-db (public domain, Unlicense): the home-doable
                                      subset plus the gym moves used by ready-made programs (tagged "gym")
  data/library/fa/*.txt               Persian name, movement pattern and steps:  id|name|pattern|step~step~step
  data/library/patterns.json          bilingual "good for", common mistakes and tips per movement pattern
  data/library/overrides.json         equipment, timed/per-side flags, difficulty ranks, missing English steps, gym/dumbbell extras
  data/library/oed-map.json           moves animated with the Open Exercises Dataset (CC BY 4.0); their media is made by
                                      scripts/build_oed_media.py into public/exercises/oed/

Outputs (committed, so CI never needs ImageMagick):
  src/data/library.json   compact exercise list used by the app
  src/data/patterns.json  copy of the pattern texts
  public/exercises/<id>-0.webp, <id>-1.webp   start/end frames (480px, WebP q50) of the moves without an animation

Usage (maintainers):  python3 scripts/build_library.py [--images /path/to/free-exercise-db/exercises]
The image step runs only when --images is given (needs ImageMagick `convert` with WebP support).
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data', 'library')

src = {x['id']: x for x in json.load(open(os.path.join(D, 'source-exercises.json'), encoding='utf-8'))}
patterns = json.load(open(os.path.join(D, 'patterns.json'), encoding='utf-8'))
ov = json.load(open(os.path.join(D, 'overrides.json'), encoding='utf-8'))
OED = json.load(open(os.path.join(D, 'oed-map.json'), encoding='utf-8'))['matched']

fa = {}
for f in sorted(os.listdir(os.path.join(D, 'fa'))):
    for n, line in enumerate(open(os.path.join(D, 'fa', f), encoding='utf-8'), 1):
        line = line.strip()
        if not line:
            continue
        parts = line.split('|')
        if len(parts) != 4:
            sys.exit(f'{f}:{n}: expected 4 fields')
        i, name, pat, steps = parts
        if i in fa:
            sys.exit(f'duplicate {i}')
        if i not in src:
            sys.exit(f'{f}:{n}: {i} is not in source-exercises.json')
        if pat not in patterns:
            sys.exit(f'{f}:{n}: unknown pattern {pat}')
        fa[i] = (name.strip(), pat, [s.strip() for s in steps.split('~') if s.strip()])
missing = sorted(set(src) - set(fa))
if missing:
    sys.exit('no Persian text for: ' + ', '.join(missing))

LEVEL_RANK = {'beginner': 3, 'intermediate': 6, 'expert': 9}
STRETCH = {'stretch_legs', 'stretch_hips', 'stretch_upper', 'stretch_back', 'mobility'}
EQ = {'dumbbell': 'dumbbell', 'kettlebells': 'kettlebell', 'bands': 'band'}
GYM_EQ = {'barbell', 'cable', 'machine', 'e-z curl bar'}           # gym-only equipment → "gym" (machine, cable, barbell)
BENCH_RE = re.compile('نیمکت|صندلی|پله|جعبه')
MAT_RE = re.compile('دراز بکشید|روی زمین بنشینید|چهار دست و پا|زانو بزنید|روی زانوها|روی زمین دراز|حالت شنا|روی ساعدها|پلانک|حالت لانج|روی زمین بگذارید')


def clean_en(lines):
    out = []
    for s in lines:
        s = re.sub(r'\s+', ' ', s).strip()
        if s:
            out.append(s)
    return out


FRAMES = json.load(open(os.path.join(D, 'frames.json'), encoding='utf-8'))


def svg_frame(f):
    def pl(pts, color):
        d = ' '.join(f'{x},{y}' for x, y in pts)
        return f'<polyline points="{d}" fill="none" stroke="{color}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>'

    def kb(x, y):
        return (f'<path d="M{x-11} {y-8} q11 -22 22 0" fill="none" stroke="#0f172a" stroke-width="6"/>'
                f'<circle cx="{x}" cy="{y+8}" r="15" fill="#0f172a"/>')
    far, near = '#94a3b8', '#334155'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360">',
           '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#dbe4ee"/></linearGradient></defs>',
           '<rect width="480" height="360" fill="url(#g)"/><rect y="340" width="480" height="20" fill="#cbd5e1"/>']
    if f.get('kb') and f['kb'][2]:
        out.append(kb(f['kb'][0], f['kb'][1]))
    out.append(pl(f['legs'][1], far))
    out.append(pl(f['arms'][1], far))
    out.append(pl([f['neck'], f['hip']], near))
    out.append(pl(f['legs'][0], near))
    hx, hy = f['head']
    out.append(f'<circle cx="{hx}" cy="{hy}" r="21" fill="{near}"/>')
    out.append(pl(f['arms'][0], near))
    if f.get('kb') and not f['kb'][2]:
        out.append(kb(f['kb'][0], f['kb'][1]))
    out.append('</svg>')
    return ''.join(out)


lib = []
for i in sorted(src):
    x = src[i]
    name_fa, pat, steps_fa = fa[i]
    steps_en = clean_en(ov['en'].get(i) or x['instructions'])
    if not steps_en:
        sys.exit(f'no English steps for {i}')
    eq = []
    if x['equipment'] in EQ:
        eq.append(EQ[x['equipment']])
    if i == 'Band_Assisted_Pull-Up' or i == 'Seated_Band_Hamstring_Curl':
        eq.append('band')
    if i in ov['pullupBar']:
        eq.append('pullupBar')
    gym = x['equipment'] in GYM_EQ or i in ov.get('gym', [])
    if gym:
        eq.append('gym')
    if i in ov.get('dumbbellExtra', []):
        eq.append('dumbbell')
    text = ' '.join(steps_fa)
    if not gym and ((BENCH_RE.search(text) and i not in ov['noBench']) or i in ov['benchExtra']):
        eq.append('bench')
    props = []
    if i in ov['strap']:
        props.append('strap')
    if MAT_RE.search(text):
        props.append('mat')
    timed = i in ov['timed'] or (pat in STRETCH and i not in ov['repsNotTimed']) or pat == 'neck'
    rank = ov['rank'].get(i, LEVEL_RANK.get(x['level'], 3))
    lib.append({
        'id': i,
        'n': [x['name'].strip(), name_fa],
        's': [steps_en, steps_fa],
        'p': pat,
        'l': x['level'][0],
        'c': x['category'],
        'eq': sorted(set(eq)),
        'pr': props,
        'm1': x['primaryMuscles'],
        'm2': x['secondaryMuscles'],
        't': 1 if timed else 0,
        'ps': 1 if i in ov['perSide'] else 0,
        'r': rank,
        **({'a': 1} if i in OED else {'im': 'svg'} if i in FRAMES else {}),
    })

# Easier / harder / similar variations inside the same movement pattern.
by_pat = {}
for e in lib:
    by_pat.setdefault(e['p'], []).append(e)


def sim(a, b):
    s = 0
    s += 3 * len(set(a['m1']) & set(b['m1']))
    s += len(set(a['m2']) & set(b['m2']))
    s += 2 if set(a['eq']) - {'bench'} == set(b['eq']) - {'bench'} else 0
    return s


for e in lib:
    # a home move never offers a gym-only variation (the player's Swap must stay doable at home)
    peers = [o for o in by_pat[e['p']] if o['id'] != e['id'] and ('gym' in e['eq'] or 'gym' not in o['eq'])]
    if e['p'] in STRETCH:
        e['v'] = [[], [], [o['id'] for o in sorted(peers, key=lambda o: -sim(e, o))[:4]]]
        continue
    easier = sorted([o for o in peers if o['r'] < e['r']], key=lambda o: (-sim(e, o), e['r'] - o['r']))[:3]
    harder = sorted([o for o in peers if o['r'] > e['r']], key=lambda o: (-sim(e, o), o['r'] - e['r']))[:3]
    same = sorted([o for o in peers if o['r'] == e['r']], key=lambda o: -sim(e, o))[:3]
    e['v'] = [[o['id'] for o in easier], [o['id'] for o in harder], [o['id'] for o in same]]

os.makedirs(os.path.join(ROOT, 'src', 'data'), exist_ok=True)
with open(os.path.join(ROOT, 'src', 'data', 'library.json'), 'w', encoding='utf-8') as f:
    json.dump(lib, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(ROOT, 'src', 'data', 'patterns.json'), 'w', encoding='utf-8') as f:
    json.dump(patterns, f, ensure_ascii=False, separators=(',', ':'))
print(f'library: {len(lib)} exercises')

if '--images' in sys.argv:
    img_root = sys.argv[sys.argv.index('--images') + 1]
    out = os.path.join(ROOT, 'public', 'exercises')
    os.makedirs(out, exist_ok=True)
    jobs = []
    for e in lib:
        if e['id'] in OED:
            continue  # animated: see scripts/build_oed_media.py
        if e['id'] in FRAMES:
            for k, fr in enumerate(FRAMES[e['id']]):
                with open(os.path.join(out, f"{e['id']}-{k}.svg"), 'w') as fh:
                    fh.write(svg_frame(fr))
            continue
        for k in (0, 1):
            jobs.append((os.path.join(img_root, e['id'], f'{k}.jpg'), os.path.join(out, f"{e['id']}-{k}.webp")))

    def conv(j):
        subprocess.run(['convert', j[0], '-resize', '480x', '-strip', '-quality', '50', '-define', 'webp:method=6', j[1]], check=True)

    with ThreadPoolExecutor(8) as ex:
        list(ex.map(conv, jobs))
    total = sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out))
    print(f'images: {len(jobs)} files, {total / 1e6:.1f} MB')
