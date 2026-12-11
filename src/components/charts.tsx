// Tiny dependency-free SVG charts.
import { useApp } from '../state';
import { digits } from '../lib/i18n';

export function BarChart({ values, labels, height = 140 }: { values: number[]; labels: string[]; height?: number }) {
  const { lang } = useApp();
  const max = Math.max(1, ...values);
  const n = values.length;
  const w = 320;
  const bw = w / n;
  return (
    <svg viewBox={`0 0 ${w} ${height + 34}`} style={{ width: '100%', height: 'auto', direction: 'ltr' }}>
      {values.map((v, i) => {
        const h = (v / max) * height;
        const x = (lang === 'fa' ? n - 1 - i : i) * bw;
        return (
          <g key={i}>
            <rect x={x + bw * 0.18} y={height - h + 14} width={bw * 0.64} height={Math.max(h, v ? 3 : 0)} rx={6} fill={i === n - 1 ? 'var(--ac)' : 'var(--m-2)'} />
            {v > 0 && <text x={x + bw / 2} y={height - h + 9} textAnchor="middle" fontSize="11" fill="var(--mu)">{digits(v, lang)}</text>}
            <text x={x + bw / 2} y={height + 30} textAnchor="middle" fontSize="10.5" fill="var(--mu)">{labels[i]}</text>
          </g>
        );
      })}
      <line x1="0" x2={w} y1={height + 14.5} y2={height + 14.5} stroke="var(--line)" />
    </svg>
  );
}

export function LineChart({ values, labels, height = 150 }: { values: number[]; labels: string[]; height?: number }) {
  const { lang } = useApp();
  const w = 320;
  const pad = 18;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const n = values.length;
  const xs = (i: number) => {
    const x = n === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (n - 1);
    return lang === 'fa' ? w - x : x;
  };
  const ys = (v: number) => 14 + (1 - (v - min) / (max - min || 1)) * height;
  const pts = values.map((v, i) => `${xs(i)},${ys(v)}`).join(' ');
  const showEvery = Math.ceil(n / 6);
  return (
    <svg viewBox={`0 0 ${w} ${height + 40}`} style={{ width: '100%', height: 'auto', direction: 'ltr' }}>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ac)" stopOpacity=".35" />
          <stop offset="1" stopColor="var(--ac)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {n > 1 && <polygon points={`${xs(0)},${height + 14} ${pts} ${xs(n - 1)},${height + 14}`} fill="url(#lg)" />}
      <polyline points={pts} fill="none" stroke="var(--ac)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <g key={i}>
          <circle cx={xs(i)} cy={ys(v)} r="4.5" fill="var(--card)" stroke="var(--ac)" strokeWidth="2.5" />
          {(i % showEvery === 0 || i === n - 1) && (
            <>
              <text x={xs(i)} y={ys(v) - 9} textAnchor="middle" fontSize="11" fill="var(--tx)">{digits(v, lang)}</text>
              <text x={xs(i)} y={height + 34} textAnchor="middle" fontSize="10" fill="var(--mu)">{labels[i]}</text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
