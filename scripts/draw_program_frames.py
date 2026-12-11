#!/usr/bin/env python3
"""Hand-drawn stick-figure frames for the custom moves of the ready-made programs.

Same look as the library's drawn frames (scripts/build_library.py → svg_frame): 480x360 canvas, light gradient,
ground at y=340, near limbs dark, far limbs light. Poses are built from joint positions with fixed limb lengths
(simple forward/inverse kinematics) so the figure keeps its proportions between the start and end frame.
A small inset in the top corner shows the hand position seen from above where a side view cannot (wide / close /
fingers toward the feet / fists).

Usage: python3 scripts/draw_program_frames.py   → writes src/programs/assets/<program-id>/*.svg
"""
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROGRAM = 'full-body-home-bodyweight'
OUT = os.path.join(ROOT, 'src', 'programs', 'assets', PROGRAM)

K = 1.15                                            # a little larger than the library figures: the app crops frames to 3:2
T, HEAD, UA, FA, TH, SH = (round(v * K) for v in (92, 26, 44, 42, 58, 56))   # torso (neck–hip), neck→head centre, upper arm, forearm, thigh, shin
ARM, LEG = UA + FA, TH + SH
GROUND = 318                                        # floor line (library: 338; raised so the floor stays visible at 3:2)
FAR, NEAR, INK = '#94a3b8', '#334155', '#0f172a'


def add(p, v, k=1.0):
    return (p[0] + v[0] * k, p[1] + v[1] * k)


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1])


def norm(v):
    n = math.hypot(*v)
    return (v[0] / n, v[1] / n)


def polar(p, deg, length):
    r = math.radians(deg)
    return (p[0] + math.cos(r) * length, p[1] + math.sin(r) * length)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def ik(a, b, l1, l2, pick):
    """Middle joint between a and b with segment lengths l1, l2. pick(cands) chooses one of the two solutions."""
    d = math.dist(a, b)
    d = min(d, l1 + l2 - 0.01)
    x = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - x * x, 0))
    u = norm(sub(b, a))
    m = add(a, u, x)
    c1 = (m[0] - u[1] * h, m[1] + u[0] * h)
    c2 = (m[0] + u[1] * h, m[1] - u[0] * h)
    return pick([c1, c2])


UP = lambda cs: min(cs, key=lambda c: c[1])        # noqa: E731
DOWN = lambda cs: max(cs, key=lambda c: c[1])      # noqa: E731
RIGHT = lambda cs: max(cs, key=lambda c: c[0])     # noqa: E731
LEFT = lambda cs: min(cs, key=lambda c: c[0])      # noqa: E731


def pl(pts, color, w=15):
    d = ' '.join(f'{x:.0f},{y:.0f}' for x, y in pts)
    return f'<polyline points="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def svg(fig, extras_back=(), extras_front=(), inset=None):
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360">',
           '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#dbe4ee"/></linearGradient></defs>',
           f'<rect width="480" height="360" fill="url(#g)"/><rect y="{GROUND + 2}" width="480" height="{358 - GROUND}" fill="#cbd5e1"/>']
    out += list(extras_back)
    out.append(pl(fig['legs'][1], FAR))
    out.append(pl(fig['arms'][1], FAR))
    out.append(pl([fig['neck'], fig['hip']], NEAR))
    out.append(pl(fig['legs'][0], NEAR))
    hx, hy = fig['head']
    out.append(f'<circle cx="{hx:.0f}" cy="{hy:.0f}" r="21" fill="{NEAR}"/>')
    out.append(pl(fig['arms'][0], NEAR))
    out += list(extras_front)
    if inset:
        out.append(inset)
    out.append('</svg>')
    return ''.join(out)


def head_from(neck, away_from, tilt=0.0):
    """Head centre continuing the line away_from → neck, optionally tilted up (negative = up)."""
    u = norm(sub(neck, away_from))
    return add(neck, (u[0], u[1] + tilt), HEAD)


# ---------- small top-view inset: where the hands go ----------
def inset(kind):
    x0, y0, w, h = 340, 30, 128, 100
    g = [f'<g><rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="14" fill="#ffffff" fill-opacity="0.75" stroke="#cbd5e1" stroke-width="2"/>']
    cx = x0 + w / 2
    sy = y0 + 42                                         # shoulder line
    g.append(f'<line x1="{cx - 24}" y1="{sy}" x2="{cx + 24}" y2="{sy}" stroke="{NEAR}" stroke-width="7" stroke-linecap="round"/>')
    g.append(f'<circle cx="{cx}" cy="{sy - 16}" r="10" fill="{NEAR}"/>')
    g.append(f'<line x1="{cx}" y1="{sy}" x2="{cx}" y2="{y0 + h - 10}" stroke="{FAR}" stroke-width="7" stroke-linecap="round"/>')
    spread = {'wide': 48, 'close': 12, 'reverse': 24, 'fist': 24}[kind]
    hy = sy + 16
    for s in (-1, 1):
        hx = cx + s * spread
        if kind == 'fist':
            g.append(f'<rect x="{hx - 7}" y="{hy - 7}" width="14" height="14" rx="5" fill="{INK}"/>')
        elif kind == 'reverse':
            g.append(f'<ellipse cx="{hx}" cy="{hy}" rx="6" ry="7" fill="{INK}"/>')
            for f in (-4, 0, 4):
                g.append(f'<line x1="{hx + f}" y1="{hy + 4}" x2="{hx + f}" y2="{hy + 15}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
        else:
            g.append(f'<ellipse cx="{hx}" cy="{hy}" rx="6" ry="7" fill="{INK}"/>')
            for f in (-4, 0, 4):
                g.append(f'<line x1="{hx + f}" y1="{hy - 4}" x2="{hx + f}" y2="{hy - 14}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
    if kind in ('wide', 'close'):
        a = spread + 4
        g.append(f'<path d="M{cx - a} {y0 + h - 14} H{cx + a}" stroke="#10b981" stroke-width="3" marker-start="url(#ar)" marker-end="url(#ar)"/>')
        g.insert(0, '<defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#10b981"/></marker></defs>')
    g.append('</g>')
    return ''.join(g)


# ---------- push-up family (side view, head to the left) ----------
FAR_OFF = (9, -3)


def off(pts, o=FAR_OFF):
    return [(x + o[0], y + o[1]) for x, y in pts]


def pushup(on_knees, down, hand_x, elbow='back', hand_lift=0):
    hand = (hand_x, GROUND - hand_lift)
    body = T + TH if on_knees else T + LEG
    s_up = polar(hand, -96, ARM)
    # the pivot (knees or toes) stays put between the two frames
    dy = GROUND - s_up[1] - (2 if on_knees else 0)
    pivot = (s_up[0] + math.sqrt(body ** 2 - dy ** 2), GROUND - (2 if on_knees else 0))
    if down:
        sy = GROUND - 44 - hand_lift
        dy2 = pivot[1] - sy
        shoulder = (pivot[0] - math.sqrt(body ** 2 - dy2 ** 2), sy)
    else:
        shoulder = s_up
    u = norm(sub(pivot, shoulder))
    hip = add(shoulder, u, T)
    if on_knees:
        knee = pivot
        foot = polar(knee, -28, SH)
        leg = [hip, knee, foot]
    else:
        knee = add(shoulder, u, T + TH)
        leg = [hip, knee, pivot]
    if down:
        el = ik(shoulder, hand, UA, FA, UP)
        if elbow == 'back':      # elbows tucked: they travel back toward the hips
            el = ik(shoulder, hand, UA, FA, lambda cs: max(cs, key=lambda c: c[0] - c[1] * 0.3))
        arm = [shoulder, el, hand]
    else:
        arm = [shoulder, lerp(shoulder, hand, UA / ARM), hand]
    head = head_from(shoulder, hip, tilt=-0.12)
    return {'head': head, 'neck': shoulder, 'hip': hip, 'arms': [arm, off(arm)], 'legs': [leg, off(leg)]}


def fist(fig):
    h = fig['arms'][0][2]
    hf = fig['arms'][1][2]
    return ([f'<rect x="{hf[0] - 10:.0f}" y="{hf[1] - 6:.0f}" width="20" height="16" rx="6" fill="{FAR}"/>'],
            [f'<rect x="{h[0] - 10:.0f}" y="{h[1] - 6:.0f}" width="20" height="16" rx="6" fill="{INK}"/>'])


def fingers_to_feet(fig):
    h = fig['arms'][0][2]
    hf = fig['arms'][1][2]
    return ([pl([(hf[0], GROUND - 3), (hf[0] + 20, GROUND - 3)], FAR, 9)],
            [pl([(h[0], GROUND - 2), (h[0] + 20, GROUND - 2)], INK, 9)])


# ---------- pike (side view) ----------
def pike(down):
    hand, foot = (160, GROUND), (360, GROUND)
    hip = polar(foot, -112, LEG)
    if down:
        target = (196, GROUND - 24)                               # head close to the floor in front of the hands
        u = norm(sub(target, hip))
        shoulder = add(hip, u, T)
        el = ik(shoulder, hand, UA, FA, UP)
        head = add(shoulder, u, HEAD)
    else:
        shoulder = ik(hip, hand, T, ARM - 1, UP)
        el = lerp(shoulder, hand, UA / ARM)
        head = add(shoulder, norm(sub(shoulder, hip)), HEAD)
        head = (head[0] + 4, head[1] + 6)                 # head tucked between the arms
    knee = lerp(hip, foot, TH / LEG)
    arm = [shoulder, el, hand]
    leg = [hip, knee, foot]
    return {'head': head, 'neck': shoulder, 'hip': hip, 'arms': [arm, off(arm, (8, -2))], 'legs': [leg, off(leg, (8, -2))]}


# ---------- sumo squat (front view) ----------
def sumo(down):
    drop = 66 if down else 0
    hy = GROUND - 0.995 * math.sqrt(LEG ** 2 - 64 ** 2) + drop
    hip = (240, hy)
    neck = (240, hy - T)
    head = (240, hy - T - HEAD - 2)
    legs = []
    for side, pick in ((1, RIGHT), (-1, LEFT)):
        hj = (240 + side * 11, hip[1] + 1)
        foot = (240 + side * 76, GROUND)
        knee = ik(hj, foot, TH, SH, pick)
        legs.append([hj, knee, foot])
    arms = []
    for side in (1, -1):
        sh = (240 + side * 20, neck[1] + 8)
        hand = (240 + side * 6, neck[1] + 46)
        el = (240 + side * 39, neck[1] + 46)
        arms.append([sh, el, hand])
    return {'head': head, 'neck': neck, 'hip': hip, 'arms': arms, 'legs': legs}


def feet_out(fig):
    out = []
    for leg, c in ((fig['legs'][1], FAR), (fig['legs'][0], NEAR)):
        f = leg[2]
        s = 1 if f[0] > 240 else -1
        out.append(pl([f, (f[0] + s * 16, f[1] - 2)], c, 11))
    return out


def write(name, content):
    with open(os.path.join(OUT, name), 'w') as fh:
        fh.write(content)


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.svg'):
            os.remove(os.path.join(OUT, f))
    # push-ups on the knees: wide and close hands
    for name, hx, el, kind in (('knee-wide-push-up', 190, 'up', 'wide'), ('knee-close-push-up', 200, 'back', 'close')):
        for i, down in enumerate((False, True)):
            write(f'{name}-{i}.svg', svg(pushup(True, down, hx, el), inset=inset(kind)))
    # knuckle push-up (on the toes, on the fists)
    for i, down in enumerate((False, True)):
        fig = pushup(False, down, 140, 'back', hand_lift=10)
        b, f = fist(fig)
        write(f'knuckle-push-up-{i}.svg', svg(fig, b, f, inset('fist')))
    # reverse-hand push-up (fingers toward the feet), on the knees and on the toes
    for name, knees in (('reverse-hand-knee-push-up', True), ('reverse-hand-push-up', False)):
        for i, down in enumerate((False, True)):
            fig = pushup(knees, down, 190 if knees else 140, 'back')
            b, f = fingers_to_feet(fig)
            write(f'{name}-{i}.svg', svg(fig, b, f, inset('reverse')))
    # pike push-up and the pike hold (top position)
    write('pike-push-up-0.svg', svg(pike(False)))
    write('pike-push-up-1.svg', svg(pike(True)))
    # sumo squat (front view, feet wide, toes out)
    for i, down in enumerate((False, True)):
        fig = sumo(down)
        write(f'sumo-squat-{i}.svg', svg(fig, extras_front=feet_out(fig)))
    print('frames written to', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    main()
