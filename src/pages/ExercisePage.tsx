import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowUp, ListPlus, Play, Plus, Shuffle, Target } from 'lucide-react';
import { go, useApp } from '../state';
import { db } from '../lib/db';
import { equipmentName, levelName, muscleName } from '../lib/i18n';
import { musclesOf, patternText, stepsOf, tx } from '../lib/library';
import { MuscleMap } from '../components/MuscleMap';
import { Empty, ExerciseAnim, OedCredit, PageHeader, Sheet, Thumb } from '../components/ui';
import { Chevron } from './Home';
import type { Exercise, ProgramItem } from '../lib/types';

export function defaultItem(e: Exercise, rest: number): ProgramItem {
  return e.timed
    ? { exerciseId: e.id, sets: e.category === 'stretching' ? 1 : 3, mode: 'time', seconds: 30, rest }
    : { exerciseId: e.id, sets: 3, mode: 'reps', reps: e.perSide ? 8 : 10, rest };
}

function VarList({ title, ids, icon }: { title: string; ids: string[]; icon: React.ReactNode }) {
  const { lang, ex } = useApp();
  if (!ids.length) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="row muted small" style={{ gap: 6, fontWeight: 700, margin: '0 2px 6px' }}>{icon}{title}</div>
      <div className="card">
        {ids.map((id) => {
          const e = ex(id);
          return (
            <button type="button" key={id} className="list-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'start', padding: '8px 12px' }} onClick={() => go(`exercise/${encodeURIComponent(id)}`)}>
              <Thumb ex={e} />
              <span style={{ flex: 1, fontWeight: 600 }}>{tx(e.name, lang)}</span>
              <Chevron />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ExercisePage({ id }: { id: string }) {
  const { t, lang, lookup, settings, toast } = useApp();
  const e = lookup(id);
  const [pick, setPick] = useState(false);
  const programs = useLiveQuery(() => db.programs.orderBy('updatedAt').reverse().toArray(), [], []);
  if (!e) return <div><PageHeader title="" onBack /><Empty title={t('no_results')} /></div>;
  const pat = patternText(e, lang);
  const { primary, secondary } = musclesOf(e);
  const steps = stepsOf(e, lang);

  const addTo = async (programId: string, workoutId: string) => {
    const p = await db.programs.get(programId);
    if (!p) return;
    const workouts = p.workouts.map((w) => (w.id === workoutId ? { ...w, items: [...w.items, defaultItem(e, settings.defaultRest)] } : w));
    await db.programs.put({ ...p, workouts, updatedAt: Date.now() });
    setPick(false);
    toast(t('added_to', { name: p.name }));
  };

  return (
    <div>
      <PageHeader title={tx(e.name, lang)} sub={lang === 'fa' && e.name.en !== e.name.fa ? <span dir="ltr">{e.name.en}</span> : undefined} onBack />
      <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
        <ExerciseAnim ex={e} eager />
        <div style={{ padding: 14 }}>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            <span className="tag ac">{levelName(e.level, t)}</span>
            <span className="tag">{e.timed ? t('timed_ex') : t('reps_ex')}</span>
            {e.perSide && <span className="tag">{t('per_side')}</span>}
            {(e.equipment.length ? e.equipment : (['none'] as const)).map((q) => <span key={q} className="tag">{equipmentName(q, t)}</span>)}
          </div>
          <div className="row" style={{ marginTop: 12, gap: 8 }}>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => go(`play/ex/${encodeURIComponent(e.id)}`)} data-testid="try-now"><Play size={18} fill="currentColor" />{t('try_now')}</button>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setPick(true)} data-testid="add-to-program"><ListPlus size={18} />{t('add_to_program')}</button>
          </div>
        </div>
      </div>

      <div className="section-title"><h2>{t('how_to')}</h2></div>
      <div className="card card-pad">
        <ol className="steps" dir={lang === 'en' || !e.steps.fa?.length ? 'auto' : undefined}>
          {steps.map((s, i) => <li key={i}><span>{s}</span></li>)}
        </ol>
        {e.note && <p className="muted small" style={{ marginBottom: 0 }}>{tx(e.note, lang)}</p>}
      </div>

      {pat && (
        <>
          <div className="section-title"><h2>{t('good_for')}</h2></div>
          <div className="card card-pad row" style={{ alignItems: 'flex-start' }}>
            <Target size={20} color="var(--ac)" style={{ flex: 'none', marginTop: 3 }} />
            <p style={{ margin: 0 }}>{pat.good}</p>
          </div>
        </>
      )}

      <div className="section-title"><h2>{t('muscles')}</h2></div>
      <div className="card card-pad">
        <MuscleMap primary={primary} secondary={secondary} />
        <div style={{ marginTop: 10 }}>
          <div className="muted small" style={{ fontWeight: 700 }}>{t('primary_muscles')}</div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '6px 0 10px' }}>
            {primary.map((m) => <button type="button" key={m} className="chip on" onClick={() => go(`library?muscle=${encodeURIComponent(m)}`)}>{muscleName(m, lang)}</button>)}
          </div>
          {secondary.length > 0 && (
            <>
              <div className="muted small" style={{ fontWeight: 700 }}>{t('secondary_muscles')}</div>
              <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {secondary.map((m) => <button type="button" key={m} className="chip" onClick={() => go(`library?muscle=${encodeURIComponent(m)}`)}>{muscleName(m, lang)}</button>)}
              </div>
            </>
          )}
        </div>
      </div>

      {pat && (
        <>
          <div className="section-title"><h2>{t('mistakes')}</h2></div>
          <div className="card card-pad" style={{ color: 'var(--tx)' }}>
            <ul className="dots" style={{ color: 'var(--bad)' }}>
              {pat.mistakes.map((m, i) => <li key={i}><span style={{ color: 'var(--tx)' }}>{m}</span></li>)}
            </ul>
          </div>
          <div className="section-title"><h2>{t('tips')}</h2></div>
          <div className="card card-pad">
            <ul className="dots" style={{ color: 'var(--ac)' }}>
              {pat.tips.map((m, i) => <li key={i}><span style={{ color: 'var(--tx)' }}>{m}</span></li>)}
            </ul>
          </div>
        </>
      )}

      {e.props.length > 0 && (
        <p className="muted small" style={{ margin: '14px 4px 0' }}>{t('props')}: {e.props.map((p) => t(p === 'mat' ? 'prop_mat' : 'prop_strap')).join('، ')}</p>
      )}

      {(e.easier.length + e.harder.length + e.similar.length) > 0 && (
        <>
          <div className="section-title"><h2>{t('variations')}</h2></div>
          <VarList title={t('easier')} ids={e.easier} icon={<ArrowDown size={15} />} />
          <VarList title={t('harder')} ids={e.harder} icon={<ArrowUp size={15} />} />
          <VarList title={t('similar')} ids={e.similar} icon={<Shuffle size={15} />} />
        </>
      )}

      {e.source === 'library' && (
        <p className="muted tiny credit" style={{ margin: '16px 4px 0' }}>
          {e.anim ? <><OedCredit changes={false} /> {t('source_credit_anim')}</> : t('source_credit')}
        </p>
      )}

      <Sheet open={pick} onClose={() => setPick(false)} title={t('pick_program')}>
        <div className="card" style={{ marginBottom: 12 }}>
          {programs.flatMap((p) =>
            p.workouts.map((w) => (
              <button type="button" key={p.id + w.id} className="list-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'start' }} onClick={() => addTo(p.id, w.id)} data-testid="pick-program">
                <span style={{ flex: 1, fontWeight: 650 }}>{p.workouts.length > 1 ? `${p.name} · ${w.name}` : p.name}</span>
                <Plus size={18} />
              </button>
            ))
          )}
        </div>
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => go(`edit/new?add=${encodeURIComponent(e.id)}`)}><Plus size={18} />{t('new_program')}</button>
      </Sheet>
    </div>
  );
}
