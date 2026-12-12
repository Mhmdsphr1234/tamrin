#!/usr/bin/env python3
"""Builds the exercise animations from the Open Exercises Dataset (see docs/LIBRARY.md).

Open Exercises Dataset (https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu,
licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

Input:  data/library/oed-map.json  (library id -> dataset id, only confident matches)
        the dataset's media/<id>.webp, from --media DIR or downloaded from the dataset website
Output (committed, so CI never needs Pillow or the network):
  public/exercises/oed/<library id>.webp     animation: resized to 384x288, padded to 432x288 (3:2, the app's frame)
                                             by repeating the edge pixels, re-encoded as WebP q60, same timing, loops
  public/exercises/oed/<library id>-0.webp   still: first frame (start position)
  public/exercises/oed/<library id>-1.webp   still: the frame that differs most from the first (end position)
The stills are the thumbnail, the paused picture, the reduced-motion cross-fade and the fallback if the animation fails.

Usage (maintainers):  python3 scripts/build_oed_media.py [--media /path/to/open-exercises-dataset/media] [--force] [--prune]
Existing outputs are kept unless --force (so it can be re-run in pieces); files of moves no longer in the map are removed.
--prune deletes the old free-exercise-db frames (public/exercises/<id>-0/1.*) of matched moves.
Needs Pillow with WebP support.
"""
import io, json, os, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = json.load(open(os.path.join(ROOT, 'data', 'library', 'oed-map.json'), encoding='utf-8'))['matched']
OUT = os.path.join(ROOT, 'public', 'exercises', 'oed')
BASE = 'https://laurentwu.github.io/open-exercises-dataset/media/'
W, H, PAD = 384, 288, 24  # 384x288 + 24 px each side = 432x288
QUALITY, STILL_QUALITY = 60, 60

media_dir = sys.argv[sys.argv.index('--media') + 1] if '--media' in sys.argv else None


def source(oed_id):
    if media_dir:
        with open(os.path.join(media_dir, f'{oed_id}.webp'), 'rb') as f:
            return f.read()
    with urllib.request.urlopen(BASE + f'{oed_id}.webp', timeout=60) as r:
        return r.read()


def pad(fr):
    """4:3 -> 3:2: repeat the outermost column on each side (the backgrounds are plain, so this is seamless)."""
    out = Image.new('RGB', (W + 2 * PAD, H))
    out.paste(fr, (PAD, 0))
    out.paste(fr.crop((0, 0, 1, H)).resize((PAD, H)), (0, 0))
    out.paste(fr.crop((W - 1, 0, W, H)).resize((PAD, H)), (W + PAD, 0))
    return out


def build(item):
    lib_id, oed_id = item
    im = Image.open(io.BytesIO(source(oed_id)))
    frames, durations = [], []
    for i in range(getattr(im, 'n_frames', 1)):
        im.seek(i)
        frames.append(pad(im.convert('RGB').resize((W, H), Image.LANCZOS)))
        durations.append(im.info.get('duration') or 180)
    # the dataset's frames carry 180 ms each (Pillow does not always report it)
    far = max(range(len(frames)), key=lambda k: sum(ImageStat.Stat(ImageChops.difference(frames[0], frames[k])).mean))
    # write to a temporary name first, so an interrupted run never leaves a half-written file behind
    save(frames[0], f'{lib_id}-0.webp', quality=STILL_QUALITY, method=6)
    save(frames[far], f'{lib_id}-1.webp', quality=STILL_QUALITY, method=6)
    if len(frames) > 1:
        save(frames[0], f'{lib_id}.webp', save_all=True, append_images=frames[1:], duration=durations, loop=0,
             quality=QUALITY, method=6)
    else:
        save(frames[0], f'{lib_id}.webp', quality=QUALITY, method=6)
    return lib_id


def save(img, name, **kw):
    tmp = os.path.join(OUT, '.tmp-' + name)
    img.save(tmp, format='WEBP', **kw)
    os.replace(tmp, os.path.join(OUT, name))


def outputs(lib_id):
    return [os.path.join(OUT, f'{lib_id}{s}.webp') for s in ('', '-0', '-1')]


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    keep = {p for k in MAP for p in outputs(k)}
    for f in os.listdir(OUT):
        if os.path.join(OUT, f) not in keep:
            os.remove(os.path.join(OUT, f))
    todo = [(k, v['oed']) for k, v in MAP.items() if '--force' in sys.argv or not all(map(os.path.exists, outputs(k)))]
    with ProcessPoolExecutor(os.cpu_count() or 4) as ex:
        done = list(ex.map(build, todo))
    print(f'built {len(done)} of {len(MAP)} moves')
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'animations: {len(os.listdir(OUT))} files, {total / 1e6:.1f} MB')

if __name__ == '__main__' and '--prune' in sys.argv:
    old = os.path.join(ROOT, 'public', 'exercises')
    n = 0
    for lib_id in MAP:
        for k in (0, 1):
            for ext in ('webp', 'svg'):
                p = os.path.join(old, f'{lib_id}-{k}.{ext}')
                if os.path.exists(p):
                    os.remove(p)
                    n += 1
    print(f'pruned {n} old frames of matched moves')
