// Front and back body outline; each muscle group is a shape that is highlighted (primary / secondary) and,
// in the library filter, can be tapped to toggle that muscle.
import type { ReactNode } from 'react';
import { useApp } from '../state';
import { muscleName } from '../lib/i18n';
import type { Muscle } from '../lib/types';

type Shape = { m: Muscle; d?: string; e?: [number, number, number, number, number?] };

// Ellipse: [cx, cy, rx, ry, rotateDeg]. Coordinates in a 200 × 400 box, body centred on x = 100.
const mirror = (s: Shape): Shape[] => {
  if (s.e) {
    const [cx, cy, rx, ry, rot = 0] = s.e;
    return [s, { m: s.m, e: [200 - cx, cy, rx, ry, -rot] }];
  }
  if (s.d) {
    const d2 = s.d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)},${y}`);
    return [s, { m: s.m, d: d2 }];
  }
  return [s];
};

const FRONT: Shape[] = [
  { m: 'neck', d: 'M92,50 L108,50 L109,64 L91,64 Z' },
  ...mirror({ m: 'traps', d: 'M90,58 L74,68 L92,66 Z' }),
  ...mirror({ m: 'shoulders', e: [66, 80, 13, 15, -12] }),
  ...mirror({ m: 'chest', d: 'M78,70 Q90,66 99,69 L99,100 Q88,106 77,100 Q72,86 78,70 Z' }),
  ...mirror({ m: 'biceps', e: [57, 112, 8.5, 19, 10] }),
  ...mirror({ m: 'forearms', e: [49, 156, 7.5, 21, 10] }),
  { m: 'abdominals', d: 'M87,106 L113,106 Q115,140 112,170 L88,170 Q85,140 87,106 Z' },
  ...mirror({ m: 'abdominals', d: 'M76,106 L85,108 L86,160 L79,150 Q74,128 76,106 Z' }),
  ...mirror({ m: 'abductors', e: [72, 192, 6, 15, 8] }),
  ...mirror({ m: 'adductors', d: 'M92,184 L99,188 L98,236 Q92,222 90,200 Z' }),
  ...mirror({ m: 'quadriceps', e: [84, 228, 13, 40, 4] }),
  ...mirror({ m: 'calves', e: [84, 316, 9, 30, 2] })
];

const BACK: Shape[] = [
  { m: 'neck', d: 'M92,48 L108,48 L108,60 L92,60 Z' },
  { m: 'traps', d: 'M100,52 L76,68 L100,98 L124,68 Z' },
  ...mirror({ m: 'shoulders', e: [66, 80, 13, 15, -12] }),
  { m: 'middle back', d: 'M90,88 L110,88 L108,124 L92,124 Z' },
  ...mirror({ m: 'lats', d: 'M76,92 L89,100 L91,146 L82,140 Q74,118 76,92 Z' }),
  { m: 'lower back', d: 'M88,128 L112,128 L113,162 L87,162 Z' },
  ...mirror({ m: 'triceps', e: [57, 110, 8.5, 19, 10] }),
  ...mirror({ m: 'forearms', e: [49, 156, 7.5, 21, 10] }),
  ...mirror({ m: 'glutes', e: [88, 184, 14, 17, 0] }),
  ...mirror({ m: 'abductors', e: [71, 190, 5.5, 14, 8] }),
  ...mirror({ m: 'hamstrings', e: [85, 238, 12.5, 34, 3] }),
  ...mirror({ m: 'calves', e: [85, 310, 11, 28, 2] })
];

function Body() {
  // neutral silhouette under the muscle shapes
  const c = 'var(--body)';
  return (
    <g fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="100" cy="28" r="19" stroke="none" />
      <path d="M70,66 Q100,54 130,66 L128,170 Q100,182 72,170 Z" stroke="none" />
      <line x1="68" y1="76" x2="54" y2="132" strokeWidth="20" />
      <line x1="54" y1="132" x2="46" y2="182" strokeWidth="15" />
      <line x1="132" y1="76" x2="146" y2="132" strokeWidth="20" />
      <line x1="146" y1="132" x2="154" y2="182" strokeWidth="15" />
      <circle cx="44" cy="192" r="8" stroke="none" />
      <circle cx="156" cy="192" r="8" stroke="none" />
      <path d="M72,168 L128,168 L124,200 L76,200 Z" stroke="none" />
      <line x1="85" y1="196" x2="84" y2="280" strokeWidth="27" />
      <line x1="115" y1="196" x2="116" y2="280" strokeWidth="27" />
      <line x1="84" y1="282" x2="85" y2="360" strokeWidth="18" />
      <line x1="116" y1="282" x2="115" y2="360" strokeWidth="18" />
      <ellipse cx="83" cy="372" rx="12" ry="7" stroke="none" />
      <ellipse cx="117" cy="372" rx="12" ry="7" stroke="none" />
    </g>
  );
}

function View({ shapes, primary, secondary, selected, onToggle, label }: { shapes: Shape[]; primary: Muscle[]; secondary: Muscle[]; selected?: Muscle[]; onToggle?: (m: Muscle) => void; label: string }) {
  const { lang } = useApp();
  const fill = (m: Muscle) =>
    selected?.includes(m) || primary.includes(m) ? 'var(--m-on)' : secondary.includes(m) ? 'var(--m-2)' : 'var(--m-off)';
  const nodes: ReactNode[] = shapes.map((s, i) => {
    const common = {
      key: i,
      className: `muscle ${onToggle ? 'click' : ''}`,
      fill: fill(s.m),
      onClick: onToggle ? () => onToggle(s.m) : undefined,
      'data-muscle': s.m
    };
    if (s.e) {
      const [cx, cy, rx, ry, rot = 0] = s.e;
      return <ellipse {...common} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`}><title>{muscleName(s.m, lang)}</title></ellipse>;
    }
    return <path {...common} d={s.d}><title>{muscleName(s.m, lang)}</title></path>;
  });
  return (
    <figure style={{ margin: 0, textAlign: 'center', flex: 1 }}>
      <svg viewBox="0 0 200 385" style={{ width: '100%', maxWidth: 170, height: 'auto' }} role="img" aria-label={label}>
        <Body />
        {nodes}
      </svg>
      <figcaption className="muted tiny">{label}</figcaption>
    </figure>
  );
}

export function MuscleMap({ primary = [], secondary = [], selected, onToggle }: { primary?: Muscle[]; secondary?: Muscle[]; selected?: Muscle[]; onToggle?: (m: Muscle) => void }) {
  const { t } = useApp();
  return (
    <div className="row" style={{ justifyContent: 'center', gap: 6, alignItems: 'flex-start' }} dir="ltr">
      <View shapes={FRONT} primary={primary} secondary={secondary} selected={selected} onToggle={onToggle} label={t('front')} />
      <View shapes={BACK} primary={primary} secondary={secondary} selected={selected} onToggle={onToggle} label={t('back_side')} />
    </div>
  );
}
