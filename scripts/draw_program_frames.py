#!/usr/bin/env python3
"""Hand-drawn stick-figure frames for the custom moves of the ready-made programs.

Same look as the library's drawn frames (scripts/build_library.py → svg_frame): 480x360 canvas, light gradient,
ground at y=340, near limbs dark, far limbs light. Poses are built from joint positions with fixed limb lengths
(simple forward/inverse kinematics) so the figure keeps its proportions between the start and end frame.
A small inset in the top corner shows the hand position seen from above where a side view cannot (wide / close /
fingers toward the feet / fists).

Usage: python3 scripts/draw_program_frames.py   → writes src/programs/assets/<program-id>/*.svg
(MOVES below says which drawn moves each program uses; a move used by several programs is written into each folder.)
"""
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'src', 'programs', 'assets')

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


# ---------- props ----------
BAND = '#f97316'


def dumbbell(c, vertical=False, color=INK):
    """A small dumbbell centred on c (side view: plates left/right; vertical: plates up/down)."""
    x, y = c
    if vertical:
        return (f'<g fill="{color}"><rect x="{x - 3:.0f}" y="{y - 15:.0f}" width="6" height="30" rx="2"/>'
                f'<rect x="{x - 11:.0f}" y="{y - 19:.0f}" width="22" height="9" rx="3"/><rect x="{x - 11:.0f}" y="{y + 10:.0f}" width="22" height="9" rx="3"/></g>')
    return (f'<g fill="{color}"><rect x="{x - 15:.0f}" y="{y - 3:.0f}" width="30" height="6" rx="2"/>'
            f'<rect x="{x - 19:.0f}" y="{y - 11:.0f}" width="9" height="22" rx="3"/><rect x="{x + 10:.0f}" y="{y - 11:.0f}" width="9" height="22" rx="3"/></g>')


def bench(x0, x1, top):
    return (f'<rect x="{x0}" y="{top}" width="{x1 - x0}" height="14" rx="4" fill="#64748b"/>'
            f'<rect x="{x0 + 10}" y="{top + 14}" width="10" height="{GROUND - top - 12}" fill="#94a3b8"/>'
            f'<rect x="{x1 - 20}" y="{top + 14}" width="10" height="{GROUND - top - 12}" fill="#94a3b8"/>')


def fig(neck, hip, arm, leg, arm_far=None, leg_far=None, head=None, o=FAR_OFF):
    return {'head': head or head_from(neck, hip), 'neck': neck, 'hip': hip,
            'arms': [arm, arm_far or off(arm, o)], 'legs': [leg, leg_far or off(leg, o)]}


# ---------- hip thrust: shoulders on a bench / sofa, side view, head to the left ----------
def hip_thrust(up, weight=False):
    neck = (150, GROUND - 74)
    foot = (350, GROUND)
    hip = polar(neck, 4 if up else 33, T)
    knee = ik(hip, foot, TH, SH, UP)
    hand = lerp(neck, hip, 0.85)
    hand = (hand[0], hand[1] - 6)
    el = ik(neck, hand, UA, FA, UP) if math.dist(neck, hand) < ARM else lerp(neck, hand, 0.5)
    f = fig(neck, hip, [neck, el, hand], [hip, knee, foot], head=head_from(neck, hip, tilt=-0.35))
    back = [bench(40, 168, GROUND - 64)]
    front = [dumbbell((hip[0] - 4, hip[1] - 16))] if weight else []
    return f, back, front


# ---------- wall sit (side view, back against a wall on the right) ----------
def wall_sit():
    wx = 342
    hip = (wx - 14, GROUND - SH - 4)
    neck = (wx - 14, hip[1] - T)
    knee = (hip[0] - TH, hip[1])
    foot = (knee[0], GROUND)
    hand = (knee[0] + 10, knee[1] - 8)
    el = ik(neck, hand, UA, FA, DOWN)
    f = fig(neck, hip, [neck, el, hand], [hip, knee, foot], head=(neck[0] - 4, neck[1] - HEAD))
    return f, [f'<rect x="{wx}" y="20" width="26" height="{GROUND - 18}" fill="#94a3b8"/>'], []


# ---------- high knees / marching in place (side view, facing left) ----------
def high_knees(phase):
    hip = (246, GROUND - LEG - 2)
    neck = (238, hip[1] - T)
    straight = [hip, lerp(hip, (hip[0] + 4, GROUND), TH / LEG), (hip[0] + 4, GROUND)]
    knee = (hip[0] - TH + 4, hip[1] + 8)
    lifted = [hip, knee, (knee[0] + 10, knee[1] + SH - 2)]
    fwd_el = polar(neck, 112, UA)
    fwd = [neck, fwd_el, polar(fwd_el, -150, FA)]                    # arm forward, fist up in front
    bk_el = polar(neck, 70, UA)
    bk = [neck, bk_el, polar(bk_el, -20, FA)]                        # arm back
    if phase == 0:
        f = fig(neck, hip, bk, lifted, arm_far=off(fwd), leg_far=off(straight))
    else:
        f = fig(neck, hip, fwd, straight, arm_far=off(bk), leg_far=off(lifted))
    f['head'] = (neck[0] - 3, neck[1] - HEAD)
    return f, [], []


# ---------- reverse snow angel (lying face down, head to the left) ----------
def snow_angel(overhead):
    hip = (300, GROUND - 16)
    neck = polar(hip, 188, T)
    knee = (hip[0] + TH, GROUND - 13)
    foot = (knee[0] + SH, GROUND - 11)
    if overhead:
        hand = polar(neck, 186, ARM)
        arm = [neck, lerp(neck, hand, UA / ARM), hand]
    else:
        hand = (neck[0] + ARM - 4, neck[1] - 22)                  # arms lifted beside the body, palms down
        arm = [neck, lerp(neck, hand, UA / ARM), hand]
    f = fig(neck, hip, arm, [hip, knee, foot], head=add(neck, (-HEAD, -6)))
    return f, [], []


# ---------- bird dog (on all fours, head to the left) ----------
def bird_dog(extended):
    hand = (166, GROUND)
    neck = (166, GROUND - ARM)
    knee = (282, GROUND - 2)
    hip = (282, GROUND - TH)
    foot = (knee[0] + SH, GROUND - 2)
    support_arm = [neck, lerp(neck, hand, UA / ARM), hand]
    support_leg = [hip, knee, foot]
    head = add(neck, (-HEAD + 2, -8))
    if not extended:
        return fig(neck, hip, support_arm, support_leg, head=head), [], []
    reach = polar(neck, 192, ARM)
    arm = [neck, lerp(neck, reach, UA / ARM), reach]                  # near arm reaches forward
    back = polar(hip, -4, LEG)
    leg = [hip, lerp(hip, back, TH / LEG), back]                      # far (opposite) leg reaches back
    return fig(neck, hip, arm, support_leg, arm_far=off(support_arm), leg_far=off(leg), head=head), [], []


# ---------- plank with a forward arm reach ----------
def plank_reach(reach):
    f = pushup(False, False, 150, 'back')
    if reach:
        sh = f['neck']
        h = polar(sh, 186, ARM)
        f['arms'] = [[sh, lerp(sh, h, UA / ARM), h], f['arms'][1]]
    return f, [], []


# ---------- floor dip / reverse push-up (sitting, hands behind, legs forward to the right) ----------
def floor_dip(down):
    hand = (150, GROUND)
    if down:
        neck = (176, GROUND - 66)
        el = ik(neck, hand, UA, FA, LEFT)
        hip = (176 + math.sqrt(T ** 2 - (GROUND - 10 - neck[1]) ** 2), GROUND - 10)
    else:
        neck = polar(hand, -78, ARM - 1)
        el = lerp(neck, hand, UA / ARM)
        hip = (neck[0] + math.sqrt(T ** 2 - (GROUND - 30 - neck[1]) ** 2), GROUND - 30)
    foot = (hip[0] + math.sqrt(LEG ** 2 - (GROUND - 4 - hip[1]) ** 2), GROUND - 4)
    f = fig(neck, hip, [neck, el, hand], [hip, lerp(hip, foot, TH / LEG), foot], head=head_from(neck, hip, tilt=-0.2))
    return f, [], []


# ---------- band row and band curl (standing on the band, facing left) ----------
def band_row(pulled):
    foot = (236, GROUND)
    hip = (262, GROUND - LEG + 12)
    knee = ik(hip, foot, TH, SH, LEFT)
    neck = polar(hip, 202, T)
    if pulled:
        hand = (hip[0] - 34, hip[1] - 18)
        el = ik(neck, hand, UA, FA, UP)
    else:
        hand = (neck[0] + 6, neck[1] + ARM - 2)
        el = lerp(neck, hand, UA / ARM)
    f = fig(neck, hip, [neck, el, hand], [hip, knee, foot], head=head_from(neck, hip, tilt=-0.25))
    band = [pl([(foot[0] - 6, GROUND - 4), hand], BAND, 6)]
    return f, band, []


def band_curl(up):
    foot = (244, GROUND)
    hip = (244, GROUND - LEG)
    neck = (240, hip[1] - T)
    el = (neck[0] - 12, neck[1] + UA - 4)
    hand = polar(el, -128, FA) if up else (el[0] - 6, el[1] + FA)
    f = fig(neck, hip, [neck, el, hand], [hip, lerp(hip, foot, TH / LEG), foot], head=(neck[0] - 3, neck[1] - HEAD))
    band = [pl([(foot[0] - 14, GROUND - 4), hand], BAND, 6)]
    return f, band, []


# ---------- dumbbell thruster (front view): front squat with dumbbells at the shoulders → press overhead ----------
def thruster(top):
    drop = 0 if top else 62
    hy = GROUND - 0.995 * math.sqrt(LEG ** 2 - 40 ** 2) + drop
    hip = (240, hy)
    neck = (240, hy - T)
    head = (240, hy - T - HEAD - 2)
    legs, arms, bells = [], [], []
    for side, pick in ((1, RIGHT), (-1, LEFT)):
        hj = (240 + side * 11, hip[1] + 1)
        foot = (240 + side * 50, GROUND)
        legs.append([hj, ik(hj, foot, TH, SH, pick), foot])
        sh = (240 + side * 22, neck[1] + 8)
        if top:
            hand = (240 + side * 40, sh[1] - 66)                 # pressed overhead (elbows soft, stays inside the 3:2 crop)
            el = ik(sh, hand, UA, FA, RIGHT if side > 0 else LEFT)
        else:
            hand = (240 + side * 36, sh[1] - 6)
            el = (240 + side * 44, sh[1] + 34)
        arms.append([sh, el, hand])
        bells.append(dumbbell((hand[0], hand[1] - 2)))
    return {'head': head, 'neck': neck, 'hip': hip, 'arms': arms, 'legs': legs}, [], bells


def render(pose):
    f, back, front = pose
    return svg(f, back, front)


# drawn moves by name → list of frames
def library_of_moves():
    m = {}
    for name, hx, el, kind in (('knee-wide-push-up', 190, 'up', 'wide'), ('knee-close-push-up', 200, 'back', 'close')):
        m[name] = [svg(pushup(True, down, hx, el), inset=inset(kind)) for down in (False, True)]
    frames = []
    for down in (False, True):
        fg = pushup(False, down, 140, 'back', hand_lift=10)
        b, f = fist(fg)
        frames.append(svg(fg, b, f, inset('fist')))
    m['knuckle-push-up'] = frames
    for name, knees in (('reverse-hand-knee-push-up', True), ('reverse-hand-push-up', False)):
        frames = []
        for down in (False, True):
            fg = pushup(knees, down, 190 if knees else 140, 'back')
            b, f = fingers_to_feet(fg)
            frames.append(svg(fg, b, f, inset('reverse')))
        m[name] = frames
    m['pike-push-up'] = [svg(pike(False)), svg(pike(True))]
    m['sumo-squat'] = [svg(sumo(d), extras_front=feet_out(sumo(d))) for d in (False, True)]
    # 1.2.0
    m['hip-thrust'] = [render(hip_thrust(u)) for u in (False, True)]
    m['dumbbell-hip-thrust'] = [render(hip_thrust(u, weight=True)) for u in (False, True)]
    m['wall-sit'] = [render(wall_sit())]
    m['high-knees'] = [render(high_knees(i)) for i in (0, 1)]
    m['reverse-snow-angel'] = [render(snow_angel(o)) for o in (False, True)]
    m['bird-dog'] = [render(bird_dog(e)) for e in (False, True)]
    m['plank-reach'] = [render(plank_reach(r)) for r in (False, True)]
    m['floor-dip'] = [render(floor_dip(d)) for d in (False, True)]
    m['band-bent-over-row'] = [render(band_row(p)) for p in (False, True)]
    m['band-curl'] = [render(band_curl(u)) for u in (False, True)]
    m['dumbbell-thruster'] = [render(thruster(t)) for t in (False, True)]
    return m


# which drawn moves each ready-made program uses
MOVES = {
    'full-body-home-bodyweight': ['knee-wide-push-up', 'knee-close-push-up', 'knuckle-push-up', 'reverse-hand-knee-push-up',
                                  'reverse-hand-push-up', 'pike-push-up', 'sumo-squat'],
    'home-and-gym-split': ['wall-sit', 'band-bent-over-row', 'band-curl'],
    'all-muscles-bodyweight': ['pike-push-up', 'reverse-snow-angel', 'bird-dog'],
    'build-at-home-5-day': ['pike-push-up', 'hip-thrust'],
    'home-5-day-challenge': ['plank-reach', 'floor-dip'],
    'dumbbell-fat-loss-5-day': ['dumbbell-hip-thrust', 'high-knees', 'dumbbell-thruster'],
}


def main():
    moves = library_of_moves()
    for program, names in MOVES.items():
        out = os.path.join(ASSETS, program)
        os.makedirs(out, exist_ok=True)
        for f in os.listdir(out):
            if f.endswith('.svg'):
                os.remove(os.path.join(out, f))
        for name in names:
            for i, content in enumerate(moves[name]):
                with open(os.path.join(out, f'{name}-{i}.svg'), 'w') as fh:
                    fh.write(content)
    print('frames written to', os.path.relpath(ASSETS, ROOT), '·', ', '.join(MOVES))


if __name__ == '__main__':
    main()
