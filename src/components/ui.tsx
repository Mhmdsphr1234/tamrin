import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Dumbbell, Minus, Plus, X } from 'lucide-react';
import { back, useApp } from '../state';
import { digits } from '../lib/i18n';
import type { Exercise } from '../lib/types';
import { tx } from '../lib/library';

export function BackIcon({ size = 20 }: { size?: number }) {
  const { lang } = useApp();
  return lang === 'fa' ? <ArrowRight size={size} /> : <ArrowLeft size={size} />;
}

export function PageHeader({ title, sub, onBack, actions }: { title: ReactNode; sub?: ReactNode; onBack?: (() => void) | true; actions?: ReactNode }) {
  const { t } = useApp();
  return (
    <div className="row" style={{ marginBottom: 14, alignItems: 'flex-start' }}>
      {onBack && (
        <button type="button" className="icon-btn" aria-label={t('back')} onClick={() => (onBack === true ? back() : onBack())}>
          <BackIcon />
        </button>
      )}
      <div style={{ flex: 1 }}>
        <h1 className="h1">{title}</h1>
        {sub && <div className="muted small" style={{ marginTop: 2 }}>{sub}</div>}
      </div>
      {actions && <div className="row" style={{ gap: 8 }}>{actions}</div>}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const { t } = useApp();
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="grabber" />
        <div className="sheet-head">
          <div className="h2">{title}</div>
          <button type="button" className="icon-btn ghost" aria-label={t('close')} onClick={onClose}><X size={20} /></button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div style={{ padding: '10px 16px 14px', borderTop: '1px solid var(--line)' }}>{footer}</div>}
      </div>
    </>
  );
}

// ---- confirm dialog (promise based) ----
let confirmImpl: ((text: string, danger: boolean) => Promise<boolean>) | null = null;
export function confirmDialog(text: string, danger = false): Promise<boolean> {
  return confirmImpl ? confirmImpl(text, danger) : Promise.resolve(window.confirm(text));
}
export function ConfirmHost() {
  const { t } = useApp();
  const [state, setState] = useState<{ text: string; danger: boolean; done: (v: boolean) => void } | null>(null);
  useEffect(() => {
    confirmImpl = (text, danger) => new Promise((done) => setState({ text, danger, done }));
    return () => {
      confirmImpl = null;
    };
  }, []);
  if (!state) return null;
  const close = (v: boolean) => {
    state.done(v);
    setState(null);
  };
  return (
    <Sheet open onClose={() => close(false)} title={null}>
      <p style={{ fontSize: 16, margin: '0 2px 18px', lineHeight: 1.8 }}>{state.text}</p>
      <div className="row">
        <button type="button" className="btn" style={{ flex: 1 }} onClick={() => close(false)}>{t('cancel')}</button>
        <button type="button" className={`btn ${state.danger ? 'btn-danger' : 'btn-primary'}`} style={{ flex: 1 }} onClick={() => close(true)} data-testid="confirm-yes">
          {state.danger ? t('delete') : t('ok')}
        </button>
      </div>
    </Sheet>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((x) => <div key={x.id} className={`toast ${x.kind === 'err' ? 'err' : ''}`}>{x.text}</div>)}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

export function SettingRow({ title, hint, children, onClick }: { title: ReactNode; hint?: ReactNode; children?: ReactNode; onClick?: () => void }) {
  return (
    <div className="list-row" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{title}</div>
        {hint && <div className="muted small">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, testid }: { value: T; options: Array<{ value: T; label: ReactNode }>; onChange: (v: T) => void; testid?: string }) {
  return (
    <div className="seg" data-testid={testid}>
      {options.map((o) => (
        <button type="button" key={o.value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, format, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; format?: (v: number) => string; label?: string }) {
  const { lang } = useApp();
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div className="stepper" aria-label={label}>
      <button type="button" aria-label="-" onClick={() => onChange(clamp(value - step))}><Minus size={16} /></button>
      <div className="val">{format ? format(value) : digits(value, lang)}</div>
      <button type="button" aria-label="+" onClick={() => onChange(clamp(value + step))}><Plus size={16} /></button>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card card-pad" style={{ textAlign: 'center', padding: '28px 18px' }}>
      <div style={{ display: 'grid', placeItems: 'center', marginBottom: 10, color: 'var(--ac)' }}>{icon ?? <Dumbbell size={34} />}</div>
      <div className="h2">{title}</div>
      {text && <p className="muted" style={{ margin: '6px 0 14px' }}>{text}</p>}
      {action}
    </div>
  );
}

/** True while the system asks for reduced motion (follows changes live). */
export function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

/**
 * The exercise picture. Animated moves (Open Exercises Dataset) play their looping animation; it shows its start still
 * while paused, with reduced motion it gives way to the slow cross-fade of its start/end stills, and if it cannot be
 * loaded the cross-fade takes over. Other moves cross-fade their start/end frames.
 */
export function ExerciseAnim({ ex, className = '', style, paused, eager }: { ex: Exercise; className?: string; style?: React.CSSProperties; paused?: boolean; eager?: boolean }) {
  const { lang } = useApp();
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState<string | null>(null);
  const [f0, f1] = ex.frames;
  const alt = tx(ex.name, lang);
  const loading = eager ? 'eager' : 'lazy';
  const anim = ex.anim && failed !== ex.anim && !reduce ? ex.anim : null;
  if (anim) {
    return (
      <div className={`anim moving ${className}`} style={style} data-anim="1">
        {f0 && <img className="still" src={f0} alt={paused ? alt : ''} aria-hidden={paused ? undefined : true} loading={loading} decoding="async" draggable={false} />}
        {!paused && <img className="loop" src={anim} alt={alt} loading={loading} decoding="async" draggable={false} onError={() => setFailed(anim)} />}
      </div>
    );
  }
  return (
    <div className={`anim ${paused ? 'paused' : ''} ${className}`} style={style}>
      {f0 ? (
        <>
          <img className="f0" src={f0} alt={alt} loading={loading} decoding="async" draggable={false} />
          {f1 && <img className="f1" src={f1} alt="" aria-hidden="true" loading={loading} decoding="async" draggable={false} />}
        </>
      ) : (
        <div className="ph"><Dumbbell size={28} /></div>
      )}
    </div>
  );
}

export const OED_URL = 'https://github.com/laurentwu/open-exercises-dataset';
export const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const PIPER_URL = 'https://github.com/OHF-Voice/piper1-gpl';
export const VOICE_URL = 'https://huggingface.co/rhasspy/piper-voices/tree/main/fa/fa_IR/amir/medium';
export const CC0_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';

/** Attribution required by CC BY 4.0 for the Open Exercises Dataset animations (both links stay clickable). */
export function OedCredit({ changes = true }: { changes?: boolean }) {
  const { t } = useApp();
  return (
    <span data-testid="oed-credit">
      {t('oed_animations')}{' '}
      <a href={OED_URL} target="_blank" rel="noopener noreferrer" dir="ltr">Open Exercises Dataset</a>{' '}
      {t('oed_by')}{' '}
      <a href={CC_BY_URL} target="_blank" rel="noopener noreferrer" dir="ltr">CC BY 4.0</a>.
      {changes && <> {t('oed_changes')}</>}
    </span>
  );
}

export function Thumb({ ex }: { ex: Exercise }) {
  const { lang } = useApp();
  return (
    <div className="anim thumb">
      {ex.frames[0] ? <img src={ex.frames[0]} alt={tx(ex.name, lang)} loading="lazy" decoding="async" /> : <div className="ph"><Dumbbell size={20} /></div>}
    </div>
  );
}

/** Progress ring for timers. */
export function Ring({ size, progress, stroke = 12, children, color = 'var(--ac)' }: { size: number; progress: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--field)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: 'stroke-dashoffset .35s linear' }} />
      </svg>
      <div className="ring-val">{children}</div>
    </div>
  );
}

/** Credit for the bundled Persian voice clips (Settings → About; see NOTICE.md and docs/VOICE.md). */
export function VoiceCredit() {
  const { t } = useApp();
  return (
    <span data-testid="voice-credit">
      {t('voice_credit_a')}{' '}
      <a href={PIPER_URL} target="_blank" rel="noopener noreferrer" dir="ltr">Piper</a>{' '}
      {t('voice_credit_b')}{' '}
      (<a href={VOICE_URL} target="_blank" rel="noopener noreferrer" dir="ltr">fa_IR-amir-medium</a>){' '}
      {t('voice_credit_d')}{' '}
      <a href={CC0_URL} target="_blank" rel="noopener noreferrer" dir="ltr">CC0</a>. {t('voice_credit_c')}
    </span>
  );
}
