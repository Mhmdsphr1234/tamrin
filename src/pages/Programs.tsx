import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Play, Plus, Sparkles } from 'lucide-react';
import { go, useApp } from '../state';
import { db } from '../lib/db';
import { digits, levelName, STRINGS } from '../lib/i18n';
import { HARK_PROGRAMS } from '../lib/harkPrograms';
import { tx } from '../lib/library';
import { workoutMinutes } from '../lib/player';
import { weekOrder } from '../lib/dates';
import { Empty, PageHeader } from '../components/ui';
import { Chevron } from './Home';
import type { Program } from '../lib/types';

export function DaysLine({ days }: { days: number[] }) {
  const { t, lang } = useApp();
  if (!days.length) return <span>{t('any_day')}</span>;
  const s = new Set(days);
  const names = lang === 'fa' ? STRINGS.fa.wd_long : STRINGS.en.wd_short;
  return <span>{weekOrder(lang).filter((d) => s.has(d)).map((d) => names[d]).join(lang === 'fa' ? '، ' : ', ')}</span>;
}

function ProgramCard({ p }: { p: Program }) {
  const { t, lang, lookup, settings } = useApp();
  const days = [...new Set(p.workouts.flatMap((w) => w.days))];
  const n = p.workouts.reduce((a, w) => a + w.items.length, 0);
  const mins = p.workouts[0] ? workoutMinutes(p.workouts[0], lookup, { warmup: p.warmup, cooldown: p.cooldown, defaultRest: settings.defaultRest }) : 0;
  return (
    <div className="card" style={{ marginBottom: 10 }} data-testid="program-card">
      <button type="button" className="between" style={{ width: '100%', background: 'none', border: 0, padding: '14px 14px 8px', textAlign: 'start' }} onClick={() => go(`program/${encodeURIComponent(p.id)}`)}>
        <span>
          <span className="h2" style={{ display: 'block' }}>{p.name}</span>
          <span className="muted small">{t('items_count', { n })} · {t('est_duration', { n: mins })}{p.workouts.length > 1 ? ` · ${digits(p.workouts.length, lang)} ${t('workouts')}` : ''}</span>
        </span>
        <Chevron />
      </button>
      <div className="between" style={{ padding: '0 14px 14px' }}>
        <span className="muted small"><DaysLine days={days} /></span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => go(`play/mine/${encodeURIComponent(p.id)}/${encodeURIComponent(p.workouts[0]?.id ?? '')}`)} disabled={!p.workouts[0]?.items.length}>
          <Play size={16} fill="currentColor" />{t('start')}
        </button>
      </div>
    </div>
  );
}

export default function Programs() {
  const { t, lang } = useApp();
  const programs = useLiveQuery(() => db.programs.orderBy('updatedAt').reverse().toArray(), [], undefined);
  return (
    <div>
      <PageHeader title={t('programs_title')} actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => go('edit/new')} data-testid="new-program"><Plus size={17} />{t('new_program')}</button>} />
      <div className="section-title" style={{ marginTop: 4 }}><h2>{t('my_programs')}</h2></div>
      {programs && programs.length === 0 && (
        <Empty title={t('my_empty')} text={t('empty_home_text')} action={<button type="button" className="btn btn-primary" onClick={() => go('edit/new')}><Plus size={18} />{t('create_program')}</button>} />
      )}
      {programs?.map((p) => <ProgramCard key={p.id} p={p} />)}

      <div className="section-title"><h2 className="row" style={{ gap: 8 }}><Sparkles size={18} color="var(--ac)" />{t('hark_programs')}</h2></div>
      <p className="muted small" style={{ margin: '-4px 2px 10px' }}>{t('hark_programs_hint')}</p>
      {HARK_PROGRAMS.length === 0 ? (
        <Empty icon={<BookOpen size={30} />} title={t('hark_empty')} />
      ) : (
        HARK_PROGRAMS.map(({ program: h }) => (
          <button type="button" key={h.id} className="card" style={{ width: '100%', textAlign: 'start', padding: 14, marginBottom: 10 }} onClick={() => go(`hark/${h.id}`)} data-testid="hark-card">
            <div className="between">
              <span className="h2">{tx(h.name, lang)}</span>
              <Chevron />
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
              <span className="tag ac">{tx(h.style, lang)}</span>
              <span className="tag">{levelName(h.level, t)}</span>
              {h.durationMin && <span className="tag">{t('est_duration', { n: h.durationMin })}</span>}
            </div>
            <div className="muted small clamp2">{tx(h.description, lang)}</div>
          </button>
        ))
      )}
    </div>
  );
}
