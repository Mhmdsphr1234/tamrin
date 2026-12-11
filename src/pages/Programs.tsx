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
          <span className="h2" style={{ display: 'block' }}>{p.name}{p.fromHark && <span className="tag ac" style={{ fontSize: 11, padding: '0 7px', marginInlineStart: 6, verticalAlign: 'middle' }}>{t('from_ready')}</span>}</span>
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

export type ProgramsTab = 'mine' | 'ready';

export default function Programs({ tab = 'mine' }: { tab?: ProgramsTab }) {
  const { t, lang } = useApp();
  const programs = useLiveQuery(() => db.programs.orderBy('updatedAt').reverse().toArray(), [], undefined);
  const setTab = (x: ProgramsTab) => go(x === 'mine' ? 'programs' : 'programs/ready', true);
  return (
    <div>
      <PageHeader title={t('programs_title')} actions={tab === 'mine' ? <button type="button" className="btn btn-primary btn-sm" onClick={() => go('edit/new')} data-testid="new-program"><Plus size={17} />{t('new_program')}</button> : undefined} />
      <div className="seg wrap" role="tablist" aria-label={t('programs_title')} style={{ marginBottom: 12 }} data-testid="programs-seg">
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')} data-testid="seg-mine">
          <span className="row" style={{ gap: 6, justifyContent: 'center' }}>{t('my_programs')}{programs?.length ? <span className="tag" style={{ padding: '0 7px', fontSize: 11.5 }}>{digits(programs.length, lang)}</span> : null}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'ready'} className={tab === 'ready' ? 'on' : ''} onClick={() => setTab('ready')} data-testid="seg-ready">
          <span className="row" style={{ gap: 6, justifyContent: 'center' }}><Sparkles size={15} style={{ flex: 'none' }} />{t('hark_programs')}{HARK_PROGRAMS.length ? <span className="tag" style={{ padding: '0 7px', fontSize: 11.5 }}>{digits(HARK_PROGRAMS.length, lang)}</span> : null}</span>
        </button>
      </div>

      {tab === 'mine' ? (
        <div role="tabpanel" data-testid="panel-mine">
          <p className="muted small" style={{ margin: '0 2px 10px' }}>{t('my_programs_hint')}</p>
          {programs && programs.length === 0 && (
            <Empty title={t('my_empty')} text={t('my_empty_hint')} action={
              <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                <button type="button" className="btn btn-primary" onClick={() => go('edit/new')}><Plus size={18} />{t('create_program')}</button>
                {HARK_PROGRAMS.length > 0 && <button type="button" className="btn" onClick={() => setTab('ready')}><Sparkles size={18} />{t('browse_ready')}</button>}
              </div>
            } />
          )}
          {programs?.map((p) => <ProgramCard key={p.id} p={p} />)}
        </div>
      ) : (
        <div role="tabpanel" data-testid="panel-ready">
          <p className="muted small" style={{ margin: '0 2px 10px' }}>{t('hark_programs_hint')}</p>
          {HARK_PROGRAMS.length === 0 ? (
            <Empty icon={<BookOpen size={30} />} title={t('hark_empty')} />
          ) : (
            HARK_PROGRAMS.map(({ program: h }) => (
              <button type="button" key={h.id} className="card" style={{ width: '100%', textAlign: 'start', padding: 14, marginBottom: 10 }} onClick={() => go(`hark/${h.id}`)} data-testid="hark-card" data-id={h.id}>
                <div className="between">
                  <span className="h2">{tx(h.name, lang)}</span>
                  <Chevron />
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
                  <span className="tag ac">{tx(h.style, lang)}</span>
                  <span className="tag" data-testid="hark-location">{t(h.location.includes('gym') ? (h.location.includes('home') ? 'loc_home_gym' : 'loc_gym') : 'loc_home')}</span>
                  <span className="tag">{levelName(h.level, t)}</span>
                  {h.durationMin && <span className="tag">{t('est_duration', { n: h.durationMin })}</span>}
                  {h.workouts.length > 1 && <span className="tag">{digits(h.workouts.length, lang)} {t('workouts')}</span>}
                </div>
                <div className="muted small clamp2">{tx(h.description, lang)}</div>
                {h.source.author && <div className="muted tiny" style={{ marginTop: 6 }}>{t('source')}: <span dir="ltr">{h.source.author}</span></div>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
