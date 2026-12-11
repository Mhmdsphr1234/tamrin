import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useApp } from '../state';
import { db, dayKey } from '../lib/db';
import { clock, digits, durationText } from '../lib/i18n';
import { tx } from '../lib/library';
import { currentStreak, exerciseProgress, loggedExercises, longestStreak, trainingDays, weeklyStats } from '../lib/stats';
import { monthGrid, shortDate, timeOfDay, tinyDate, weekHeader } from '../lib/dates';
import { BarChart, LineChart } from '../components/charts';
import { confirmDialog, Empty, PageHeader, Seg } from '../components/ui';

export default function History() {
  const { t, lang, ex, toast } = useApp();
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), [], undefined);
  const [month, setMonth] = useState(0);
  const [metric, setMetric] = useState<'workouts' | 'minutes'>('workouts');
  const [exId, setExId] = useState<string>('');
  const list = sessions ?? [];
  const days = useMemo(() => trainingDays(list), [list]);
  const grid = monthGrid(lang, month);
  const weeks = weeklyStats(list, 8, lang === 'fa' ? 6 : 1);
  const logged = useMemo(() => loggedExercises(list), [list]);
  const sel = exId || logged[0] || '';
  const prog = sel ? exerciseProgress(list, sel) : null;
  const today = dayKey(Date.now());

  if (!sessions) return null;
  const Prev = lang === 'fa' ? ChevronRight : ChevronLeft;
  const Next = lang === 'fa' ? ChevronLeft : ChevronRight;

  return (
    <div>
      <PageHeader title={t('history_title')} />
      <div className="row" style={{ gap: 10 }}>
        <div className="stat"><span className="muted small">{t('total_workouts')}</span><b>{digits(list.length, lang)}</b></div>
        <div className="stat"><span className="muted small">{t('streak')}</span><b>{digits(currentStreak(list), lang)}</b></div>
        <div className="stat"><span className="muted small">{t('longest_streak')}</span><b>{digits(longestStreak(list), lang)}</b></div>
      </div>

      <div className="section-title"><h2>{t('calendar')}</h2></div>
      <div className="card card-pad">
        <div className="between" style={{ marginBottom: 10 }}>
          <button type="button" className="icon-btn ghost" onClick={() => setMonth((m) => m + 1)} aria-label="previous"><Prev size={20} /></button>
          <b>{grid.title}</b>
          <button type="button" className="icon-btn ghost" onClick={() => setMonth((m) => Math.max(0, m - 1))} disabled={month === 0} aria-label="next"><Next size={20} /></button>
        </div>
        <div className="cal" style={{ marginBottom: 6 }}>{weekHeader(lang).map((d, i) => <div key={i} className="muted tiny" style={{ textAlign: 'center' }}>{d}</div>)}</div>
        <div className="cal" data-testid="calendar">
          {grid.cells.map((c, i) => c ? <div key={i} className={`d ${days.has(c.day) ? 'on' : ''} ${c.day === today ? 'today' : ''}`}>{digits(c.label, lang)}</div> : <div key={i} />)}
        </div>
      </div>

      {list.length === 0 ? (
        <div style={{ marginTop: 14 }}><Empty title={t('no_sessions')} /></div>
      ) : (
        <>
          <div className="section-title">
            <h2>{metric === 'workouts' ? t('per_week') : t('minutes_per_week')}</h2>
            <div style={{ width: 170 }}><Seg value={metric} onChange={setMetric} options={[{ value: 'workouts', label: t('workouts') }, { value: 'minutes', label: t('minutes_short') }]} /></div>
          </div>
          <div className="card card-pad">
            <BarChart values={weeks.map((w) => (metric === 'workouts' ? w.workouts : w.minutes))} labels={weeks.map((w) => tinyDate(w.start, lang))} />
          </div>

          {logged.length > 0 && prog && (
            <>
              <div className="section-title"><h2>{t('exercise_progress')}</h2></div>
              <div className="card card-pad">
                <select className="input" value={sel} onChange={(e) => setExId(e.target.value)} aria-label={t('pick_exercise')} data-testid="progress-select">
                  {logged.map((id) => <option key={id} value={id}>{tx(ex(id).name, lang)}</option>)}
                </select>
                <div className="muted small" style={{ margin: '10px 2px 0' }}>{t('best')} ({prog.unit === 'reps' ? t('reps') : t('sec')})</div>
                <LineChart values={prog.points.map((p) => p.best)} labels={prog.points.map((p) => tinyDate(p.day, lang))} />
              </div>
            </>
          )}

          <div className="section-title"><h2>{t('sessions')}</h2></div>
          <div className="card">
            {list.map((s) => (
              <div key={s.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{s.programName}{s.workoutName ? ` · ${s.workoutName}` : ''}{!s.completed && <span className="tag warn" style={{ marginInlineStart: 6 }}>{t('partial')}</span>}</div>
                  <div className="muted small">{shortDate(s.day, lang)} · {timeOfDay(s.startedAt, lang)} · {durationText(s.durationSec, lang)}</div>
                  <div className="muted tiny" style={{ marginTop: 4 }}>
                    {s.entries.map((e) => `${tx(ex(e.exerciseId).name, lang)} (${e.sets.map((x) => (x.reps !== undefined ? digits(x.reps, lang) : clock(x.seconds ?? 0, lang))).join('، ')})`).join(' · ')}
                  </div>
                </div>
                <button type="button" className="icon-btn ghost" aria-label={t('delete')} onClick={async () => { if (await confirmDialog(t('delete_session'), true)) { await db.sessions.delete(s.id); toast(t('deleted')); } }}><Trash2 size={17} /></button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
