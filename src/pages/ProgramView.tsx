import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Copy, ExternalLink, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { go, useApp } from '../state';
import { db } from '../lib/db';
import { clock, digits, levelName, equipmentName } from '../lib/i18n';
import { HARK_PROGRAMS, harkToProgram } from '../lib/harkPrograms';
import { tx } from '../lib/library';
import { workoutMinutes } from '../lib/player';
import { shortDate } from '../lib/dates';
import { uuid } from '../lib/uuid';
import { confirmDialog, Empty, PageHeader, Thumb } from '../components/ui';
import { DaysLine } from './Programs';
import type { Program, ProgramItem } from '../lib/types';

export function ItemLine({ it }: { it: ProgramItem }) {
  const { t, lang, ex } = useApp();
  const e = ex(it.exerciseId);
  const sug = (k: 'sets' | 'reps' | 'seconds' | 'rest') => (it.suggested?.includes(k) ? <sup className="tag warn" style={{ fontSize: 10, padding: '0 5px', marginInlineStart: 3 }}>{t('suggested_value')}</sup> : null);
  return (
    <div className="list-row" style={{ padding: '10px 12px', cursor: 'pointer' }} onClick={() => go(`exercise/${encodeURIComponent(e.id)}`)}>
      <Thumb ex={e} />
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 650 }}>{tx(e.name, lang)}</div>
        <div className="muted small">
          {digits(it.sets, lang)} {t('sets')}{sug('sets')} ×{' '}
          {it.mode === 'time' ? <>{clock(it.seconds ?? 30, lang)}{sug('seconds')}</> : <>{digits(it.reps ?? 10, lang)} {t('reps')}{sug('reps')}</>}
          {e.perSide ? ` (${t('per_side')})` : ''} · {t('rest')} {digits(it.rest, lang)}{t('seconds_short')}{sug('rest')}
        </div>
        {it.note && <div className="muted tiny">{it.note}</div>}
      </div>
    </div>
  );
}

export default function ProgramView({ kind, id }: { kind: 'mine' | 'hark'; id: string }) {
  const { t, lang, lookup, settings, toast } = useApp();
  const mine = useLiveQuery(async () => (kind === 'mine' ? (await db.programs.get(id)) ?? undefined : undefined), [kind, id], null);
  const hark = kind === 'hark' ? HARK_PROGRAMS.find((h) => h.program.id === id)?.program : undefined;
  const copies = useLiveQuery(() => (kind === 'hark' ? db.programs.filter((x) => x.fromHark === id).count() : 0), [kind, id], 0);
  if (kind === 'mine' && mine === null) return null;
  const p: Program | undefined = kind === 'mine' ? mine ?? undefined : hark ? harkToProgram(hark, lang, `hark-${hark.id}`, 0) : undefined;
  if (!p) return <div><PageHeader title="" onBack /><Empty title={t('no_results')} /></div>;

  const remove = async () => {
    if (!(await confirmDialog(t('confirm_delete'), true))) return;
    await db.programs.delete(p.id);
    toast(t('deleted'));
    go('programs', true);
  };
  const duplicate = async () => {
    const now = Date.now();
    const copy: Program = { ...structuredClone(p), id: uuid(), name: `${p.name} (${lang === 'fa' ? 'کپی' : 'copy'})`, createdAt: now, updatedAt: now };
    await db.programs.add(copy);
    toast(t('copied'));
    go(`program/${copy.id}`);
  };
  const addMine = async () => {
    if (!hark) return;
    const now = Date.now();
    const copy = harkToProgram(hark, lang, uuid(), now);
    await db.programs.add(copy);
    toast(t('added_mine'));
    go('programs');
  };
  const playUrl = (wid: string) => (kind === 'mine' ? `play/mine/${encodeURIComponent(p.id)}/${encodeURIComponent(wid)}` : `play/hark/${encodeURIComponent(id)}/${encodeURIComponent(wid)}`);

  return (
    <div>
      <PageHeader title={p.name} onBack
        actions={kind === 'mine' ? (
          <>
            <button type="button" className="icon-btn" aria-label={t('edit')} onClick={() => go(`edit/${encodeURIComponent(p.id)}`)} data-testid="edit-program"><Pencil size={18} /></button>
          </>
        ) : undefined} />

      {hark && (
        <div className="card card-pad" style={{ marginBottom: 12 }}>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <span className="tag ac">{t('style')}: {tx(hark.style, lang)}</span>
            <span className="tag">{t(hark.location.includes('gym') ? (hark.location.includes('home') ? 'loc_home_gym' : 'loc_gym') : 'loc_home')}</span>
            <span className="tag">{levelName(hark.level, t)}</span>
            {hark.daysPerWeek && <span className="tag">{digits(hark.daysPerWeek, lang)}× / {lang === 'fa' ? 'هفته' : 'week'}</span>}
            {hark.equipment.map((q) => <span key={q} className="tag">{equipmentName(q, t)}</span>)}
          </div>
          <p style={{ margin: '0 0 10px', whiteSpace: 'pre-line' }}>{tx(hark.description, lang)}</p>
          <div className="card" style={{ background: 'var(--field)', padding: 12 }}>
            <div className="muted small" style={{ fontWeight: 700 }}>{t('source')}</div>
            <div style={{ fontWeight: 650 }}>{[hark.source.title, hark.source.author].filter(Boolean).join(' – ') || hark.source.type}</div>
            <div className="muted small">{hark.source.type} · {t('retrieved')}: {shortDate(hark.source.retrievedAt, lang)}</div>
            {hark.source.notes && <div className="muted small" style={{ marginTop: 4 }}>{tx(hark.source.notes, lang)}</div>}
            {hark.source.url && (
              <a className="btn btn-sm" style={{ marginTop: 8 }} href={hark.source.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />{t('open_source')}</a>
            )}
          </div>
          <p className="muted tiny" style={{ margin: '10px 2px 0' }}>{t('suggested_legend')}</p>
        </div>
      )}
      {!hark && p.description && <p className="muted" style={{ margin: '0 2px 12px' }}>{p.description}</p>}

      <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
        {p.warmup && <span className="tag ac">{t('auto_warmup')}</span>}
        {p.cooldown && <span className="tag ac">{t('auto_cooldown')}</span>}
      </div>

      {p.workouts.map((w) => {
        const where = hark?.workouts.find((x) => x.id === w.id)?.location;
        return (
        <div key={w.id}>
          <div className="section-title">
            <div>
              <h2>{p.workouts.length > 1 ? w.name : t('exercises')}</h2>
              {where && <span className={`tag ${where === 'gym' ? 'warn' : 'ac'}`} style={{ fontSize: 11.5, marginBottom: 2 }} data-testid="workout-location">{t(where === 'gym' ? 'loc_at_gym' : 'loc_at_home')}</span>}
              <div className="muted small"><DaysLine days={w.days} /> · {t('est_duration', { n: workoutMinutes(w, lookup, { warmup: p.warmup, cooldown: p.cooldown, defaultRest: settings.defaultRest }) })}</div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => go(playUrl(w.id))} disabled={!w.items.length} data-testid="start-workout"><Play size={16} fill="currentColor" />{t('start')}</button>
          </div>
          <div className="card">
            {w.items.length ? w.items.map((it, i) => <ItemLine key={i} it={it} />) : <div className="card-pad muted">{t('need_items')}</div>}
          </div>
        </div>
        );
      })}

      <div className="row" style={{ marginTop: 18, flexWrap: 'wrap' }}>
        {kind === 'mine' ? (
          <>
            <button type="button" className="btn" onClick={() => go(`edit/${encodeURIComponent(p.id)}`)}><Pencil size={17} />{t('edit')}</button>
            <button type="button" className="btn" onClick={duplicate} data-testid="dup-program"><Copy size={17} />{t('duplicate')}</button>
            <button type="button" className="btn btn-danger" onClick={remove} data-testid="del-program"><Trash2 size={17} />{t('delete')}</button>
          </>
        ) : (
          <div style={{ width: '100%' }}>
            {copies > 0 && <p className="muted small" style={{ margin: '0 2px 10px' }} data-testid="already-mine"><CheckCircle2 size={15} color="var(--ac)" style={{ verticalAlign: '-3px', marginInlineEnd: 4 }} />{t('already_mine')}</p>}
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={addMine} data-testid="add-to-mine"><Plus size={17} />{copies > 0 ? t('add_another_copy') : t('add_to_mine')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
