import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarCheck, ChevronLeft, ChevronRight, Flame, Play, Plus, Sparkles, Timer } from 'lucide-react';
import { go, useApp } from '../state';
import { db, dayKey, irWeekday } from '../lib/db';
import { digits, durationText, STRINGS } from '../lib/i18n';
import { filterLibrary, LIBRARY, tx } from '../lib/library';
import { currentStreak, thisWeekCount } from '../lib/stats';
import { workoutMinutes } from '../lib/player';
import { shortDate, timeOfDay } from '../lib/dates';
import { ExerciseAnim } from '../components/ui';
import { HARK_PROGRAMS } from '../lib/harkPrograms';
import type { Program, Workout } from '../lib/types';

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d39a" />
          <stop offset="1" stopColor="#0b8f8a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#logo-g)" />
      <g transform="rotate(-32 32 32)" fill="#fff">
        <rect x="12" y="21" width="7" height="22" rx="3" />
        <rect x="19.5" y="25" width="4.5" height="14" rx="2" />
        <rect x="23" y="29.5" width="18" height="5" rx="2.5" />
        <rect x="40" y="25" width="4.5" height="14" rx="2" />
        <rect x="45" y="21" width="7" height="22" rx="3" />
      </g>
    </svg>
  );
}

export function Chevron({ size = 18 }: { size?: number }) {
  const { lang } = useApp();
  return lang === 'fa' ? <ChevronLeft size={size} /> : <ChevronRight size={size} />;
}

function hashDay(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export default function Home() {
  const { t, lang, settings, lookup } = useApp();
  const programs = useLiveQuery(() => db.programs.orderBy('updatedAt').reverse().toArray(), [], undefined);
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), [], []);
  const today = new Date();
  const wd = irWeekday(today);
  const hour = today.getHours();
  const greet = hour < 12 ? t('greeting_morning') : hour < 17 ? t('greeting_day') : t('greeting_evening');

  const todays: Array<{ p: Program; w: Workout }> = useMemo(
    () => (programs ?? []).flatMap((p) => p.workouts.filter((w) => w.days.includes(wd)).map((w) => ({ p, w }))),
    [programs, wd]
  );
  const anyWorkouts = (programs ?? []).flatMap((p) => p.workouts.map((w) => ({ p, w })));
  const streak = currentStreak(sessions);
  const week = thisWeekCount(sessions, lang === 'fa' ? 6 : 1);
  const totalMin = sessions.reduce((a, s) => a + s.durationSec, 0);

  const suggestions = useMemo(() => {
    const pool = filterLibrary(LIBRARY, { forMe: { level: settings.level, equipment: settings.equipment }, kind: 'strength' });
    const seed = hashDay(new Date().toDateString());
    return [...pool].sort((a, b) => ((hashDay(a.id) ^ seed) % 997) - ((hashDay(b.id) ^ seed) % 997)).slice(0, 8);
  }, [settings.level, settings.equipment]);

  const opts = { warmup: true, cooldown: true, defaultRest: settings.defaultRest };
  const startUrl = (p: Program, w: Workout) => `play/mine/${encodeURIComponent(p.id)}/${encodeURIComponent(w.id)}`;

  return (
    <div>
      <div className="between" style={{ marginBottom: 16 }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo size={42} />
          <div>
            <div className="h2" style={{ fontSize: 19 }}>{greet}{settings.name ? `${lang === 'fa' ? '،' : ','} ${settings.name}` : ''}</div>
            <div className="muted small">{STRINGS[lang].wd_long[wd]} {shortDate(dayKey(Date.now()), lang)}</div>
          </div>
        </div>
      </div>

      {/* today */}
      <div className="hero-card" style={{ marginBottom: 14 }}>
        <div className="glow" />
        <div className="row" style={{ gap: 8, opacity: 0.9, fontSize: 13.5, fontWeight: 600 }}><CalendarCheck size={16} />{t('today_plan')}</div>
        {todays.length ? (
          todays.slice(0, 2).map(({ p, w }) => (
            <div key={p.id + w.id} style={{ marginTop: 10 }}>
              <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.3 }}>{p.workouts.length > 1 ? `${p.name} · ${w.name}` : p.name}</div>
              <div style={{ opacity: 0.85, fontSize: 13.5, margin: '2px 0 12px' }}>
                {t('items_count', { n: w.items.length })} · {t('est_duration', { n: workoutMinutes(w, lookup, { ...opts, warmup: p.warmup, cooldown: p.cooldown }) })}
              </div>
              <button type="button" className="btn btn-lg" style={{ background: '#fff', color: '#065f46', border: 0, width: '100%' }} onClick={() => go(startUrl(p, w))} data-testid="start-today">
                <Play size={20} fill="currentColor" />{t('start_workout')}
              </button>
            </div>
          ))
        ) : (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 19, fontWeight: 800 }}>{anyWorkouts.length ? t('no_plan_today') : t('empty_home_title')}</div>
            <div style={{ opacity: 0.88, fontSize: 13.5, marginTop: 2 }}>{anyWorkouts.length ? t('rest_day_hint') : t('empty_home_text')}</div>
            {!anyWorkouts.length && (
              <div className="row" style={{ marginTop: 12, flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn" style={{ background: '#fff', color: '#065f46', border: 0 }} onClick={() => go('edit/new')} data-testid="home-create">
                  <Plus size={18} />{t('create_program')}
                </button>
                <button type="button" className="btn" style={{ background: 'rgba(255,255,255,.16)', color: '#fff', border: 0 }} onClick={() => go('library')}>{t('browse_library')}</button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="row" style={{ gap: 10 }}>
        <div className="stat"><span className="muted small row" style={{ gap: 6 }}><Flame size={15} color="var(--warn)" />{t('streak')}</span><b>{digits(streak, lang)} <small className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{t('days')}</small></b></div>
        <div className="stat"><span className="muted small row" style={{ gap: 6 }}><CalendarCheck size={15} color="var(--ac)" />{t('this_week')}</span><b>{digits(week, lang)}<small className="muted" style={{ fontSize: 13, fontWeight: 600 }}> / {digits(settings.weeklyGoal, lang)}</small></b></div>
        <div className="stat"><span className="muted small row" style={{ gap: 6 }}><Timer size={15} color="var(--ac2)" />{t('total_time')}</span><b style={{ fontSize: 17 }}>{durationText(totalMin, lang)}</b></div>
      </div>

      {!!anyWorkouts.length && !todays.length && (
        <>
          <div className="section-title"><h2>{t('quick_start')}</h2></div>
          <div className="card">
            {anyWorkouts.slice(0, 4).map(({ p, w }) => (
              <button type="button" key={p.id + w.id} className="list-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'start' }} onClick={() => go(startUrl(p, w))}>
                <span className="icon-btn grad" style={{ borderRadius: 12, border: 0 }}><Play size={18} fill="currentColor" /></span>
                <span style={{ flex: 1 }}>
                  <span style={{ fontWeight: 700, display: 'block' }}>{p.workouts.length > 1 ? `${p.name} · ${w.name}` : p.name}</span>
                  <span className="muted small">{t('items_count', { n: w.items.length })}</span>
                </span>
                <Chevron />
              </button>
            ))}
          </div>
        </>
      )}

      {programs && !programs.length && HARK_PROGRAMS.length > 0 && (
        <button type="button" className="card card-pad between" style={{ width: '100%', marginTop: 12, textAlign: 'start' }} onClick={() => go('programs/ready')} data-testid="home-ready">
          <span className="row" style={{ gap: 10 }}><Sparkles size={22} color="var(--ac)" /><span><b>{t('hark_programs')}</b><br /><span className="muted small clamp2">{t('hark_programs_hint')}</span></span></span><Chevron />
        </button>
      )}

      <div className="section-title" style={{ display: 'block' }}>
        <h2>{t('suggested_for_you')}</h2>
        <div className="muted small">{t('suggested_hint')}</div>
      </div>
      <div className="scroll-x">
        {suggestions.map((e) => (
          <button type="button" key={e.id} className="card" style={{ width: 168, flex: 'none', overflow: 'hidden', padding: 0, textAlign: 'start' }} onClick={() => go(`exercise/${encodeURIComponent(e.id)}`)}>
            <ExerciseAnim ex={e} />
            <div style={{ padding: '8px 10px 10px' }}>
              <div className="clamp2" style={{ fontWeight: 650, fontSize: 13.5, lineHeight: 1.45, minHeight: 39 }}>{tx(e.name, lang)}</div>
            </div>
          </button>
        ))}
      </div>

      {sessions.length > 0 && (
        <>
          <div className="section-title"><h2>{t('recent_workouts')}</h2><button type="button" className="btn btn-ghost btn-sm" onClick={() => go('history')}>{t('see_all')}</button></div>
          <div className="card">
            {sessions.slice(0, 3).map((s) => (
              <div key={s.id} className="list-row">
                <span className="icon-btn" style={{ borderRadius: 12, color: 'var(--ac)' }}><CalendarCheck size={18} /></span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 650 }}>{s.programName}{s.workoutName && s.workoutName !== s.programName ? ` · ${s.workoutName}` : ''}</div>
                  <div className="muted small">{shortDate(s.day, lang)} · {timeOfDay(s.startedAt, lang)} · {durationText(s.durationSec, lang)}{!s.completed ? ` · ${t('partial')}` : ''}</div>
                </div>
                <span className="muted small">{digits(s.entries.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0), lang)} {t('sets')}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ height: 8 }} />
    </div>
  );
}
