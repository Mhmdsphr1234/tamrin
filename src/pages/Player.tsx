// Workout player: get-ready countdown, exercise steps (reps with a counter, or a timer), rests, warm-up and
// cool-down, easier/harder swap, beeps, vibration, optional voice cues, screen kept awake, and the session log.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, ChevronsRight, Pause, Play, Plus, Repeat, SkipForward, Trophy, X } from 'lucide-react';
import { go, useApp, type Route } from '../state';
import { db, dayKey } from '../lib/db';
import { clock, digits, durationText } from '../lib/i18n';
import { stepsOf, tx } from '../lib/library';
import { buildPlan, type Plan, type Step, type WorkStep } from '../lib/player';
import { HARK_PROGRAMS, harkToProgram } from '../lib/harkPrograms';
import { uuid } from '../lib/uuid';
import { beep, keepAwake, preloadVoice, rearmWakeLockOnVisible, speak, stopVoice, unlockAudio, vibrate } from '../services/feedback';
import { phaseIntro, planCues, readyCue, restCue, workCue } from '../lib/cues';
import type { Cue } from '../lib/voiceKey';
import { confirmDialog, ExerciseAnim, Ring, Sheet, Thumb } from '../components/ui';
import { defaultItem } from './ExercisePage';
import type { EntryLog, Program, Session, Workout } from '../lib/types';

interface Loaded {
  program: Program;
  workout: Workout;
}

function useLoaded(route: Route): Loaded | null | undefined {
  const { lang, lookup, settings } = useApp();
  const [r, setR] = useState<Loaded | null | undefined>(undefined);
  const [kind, a, b] = route.parts;
  useEffect(() => {
    (async () => {
      if (kind === 'mine') {
        const p = await db.programs.get(a);
        const w = p?.workouts.find((x) => x.id === b) ?? p?.workouts[0];
        return setR(p && w ? { program: p, workout: w } : null);
      }
      if (kind === 'hark') {
        const h = HARK_PROGRAMS.find((x) => x.program.id === a)?.program;
        if (!h) return setR(null);
        const p = harkToProgram(h, lang, `hark-${h.id}`, Date.now());
        const w = p.workouts.find((x) => x.id === b) ?? p.workouts[0];
        return setR({ program: p, workout: w });
      }
      if (kind === 'ex') {
        const e = lookup(a);
        if (!e) return setR(null);
        const name = tx(e.name, lang);
        const w: Workout = { id: 'try', name, days: [], items: [defaultItem(e, settings.defaultRest)] };
        return setR({ program: { id: '', name, description: '', warmup: false, cooldown: false, workouts: [w], createdAt: 0, updatedAt: 0 }, workout: w });
      }
      setR(null);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, a, b]);
  return r;
}

export default function Player({ route }: { route: Route }) {
  const loaded = useLoaded(route);
  const { t } = useApp();
  if (loaded === undefined) return <div className="player" />;
  if (loaded === null)
    return (
      <div className="player" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <p>{t('no_results')}</p>
          <button type="button" className="btn" onClick={() => go('home', true)}>{t('back_home')}</button>
        </div>
      </div>
    );
  return <Run loaded={loaded} />;
}

type Mode = { kind: 'ready'; until: number; left: number } | { kind: 'step' } | { kind: 'done'; session: Session };

function Run({ loaded }: { loaded: Loaded }) {
  const { t, lang, settings, lookup, ex } = useApp();
  const { program, workout } = loaded;
  const plan: Plan = useMemo(
    () => buildPlan(workout, lookup, { warmup: program.warmup, cooldown: program.cooldown, defaultRest: settings.defaultRest }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout.id]
  );
  const [steps, setSteps] = useState<Step[]>(plan.steps);
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState<Mode>({ kind: 'ready', until: 0, left: settings.getReadySec });
  const [paused, setPaused] = useState(false);
  const [remaining, setRemaining] = useState(0); // seconds left on the current timer (time step or rest)
  const [timerOn, setTimerOn] = useState(false);
  const [reps, setReps] = useState(0);
  const [showSteps, setShowSteps] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const logs = useRef<EntryLog[]>(plan.entries.map((e) => ({ exerciseId: e.exerciseId, sets: Array.from({ length: e.sets }, () => ({ done: false })) })));
  const started = useRef(Date.now());
  const active = useRef(0); // active seconds
  const endAt = useRef(0);
  const lastTick = useRef(-1);
  const halfSaid = useRef(false);
  const step = steps[idx] as Step | undefined;
  const say = useCallback((c: Cue) => settings.voice && void speak(c, lang), [settings.voice, lang]);
  const buzz = useCallback((ms: number | number[]) => settings.vibrate && void vibrate(ms), [settings.vibrate]);
  const sound = useCallback((k: 'tick' | 'go' | 'end') => settings.sound && beep(k), [settings.sound]);

  // keep the screen on while the player is open
  useEffect(() => {
    if (!settings.keepAwake) return;
    void keepAwake(true);
    const off = rearmWakeLockOnVisible(() => true);
    return () => {
      off();
      void keepAwake(false);
    };
  }, [settings.keepAwake]);

  // active-time counter
  useEffect(() => {
    if (paused || mode.kind === 'done') return;
    const i = window.setInterval(() => (active.current += 1), 1000);
    return () => window.clearInterval(i);
  }, [paused, mode.kind]);

  const nextWork = useCallback((from: number): WorkStep | undefined => steps.slice(from).find((s): s is WorkStep => s.kind === 'work'), [steps]);

  const announce = useCallback((s: Step | undefined, at = idx) => {
    if (!s) return;
    if (s.kind === 'work') {
      say(workCue(s, tx(ex(s.exerciseId).name, lang), t, lang, phaseIntro(steps, at)));
    } else if (!s.short) {
      const n = nextWork(at + 1);
      say(restCue(n ? tx(ex(n.exerciseId).name, lang) : undefined, t));
    }
  }, [ex, lang, say, t, nextWork, idx, steps]);

  // decode the voice clips of this workout ahead of time; stop talking when the player closes
  useEffect(() => {
    if (settings.voice) void preloadVoice(planCues(plan.steps, (id) => tx(ex(id).name, lang), t, lang), lang);
    return () => stopVoice();
  }, [plan, settings.voice, lang, ex, t]);

  // entering a step: set up its timer
  const enter = useCallback((i: number, list = steps) => {
    const s = list[i];
    halfSaid.current = false;
    lastTick.current = -1;
    if (!s) return;
    if (s.kind === 'rest') {
      setRemaining(s.seconds);
      endAt.current = Date.now() + s.seconds * 1000;
      setTimerOn(true);
    } else if (s.mode === 'time') {
      setRemaining(s.seconds ?? 30);
      endAt.current = Date.now() + (s.seconds ?? 30) * 1000;
      setTimerOn(true);
    } else {
      setTimerOn(false);
      setReps(s.reps ?? 10);
    }
  }, [steps]);

  const finish = useCallback(async (completed: boolean) => {
    const entries = logs.current
      .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
      .filter((e, i) => e.sets.length && plan.entries[i]?.phase === 'main');
    const now = Date.now();
    const session: Session = {
      id: uuid(), programId: program.id || undefined, programName: program.name, workoutId: workout.id, workoutName: program.workouts.length > 1 ? workout.name : undefined,
      startedAt: started.current, endedAt: now, durationSec: active.current, completed, entries, day: dayKey(started.current)
    };
    if (entries.length) await db.sessions.add(session);
    void keepAwake(false);
    if (completed) {
      sound('end');
      buzz([200, 100, 200, 100, 400]);
      say([t('voice_done')]);
    }
    setMode({ kind: 'done', session });
  }, [plan.entries, program, workout, sound, buzz, say, t]);

  const advance = useCallback(() => {
    const n = idx + 1;
    if (n >= steps.length) {
      void finish(true);
      return;
    }
    setIdx(n);
    enter(n);
    const s = steps[n];
    if (s.kind === 'work') { sound('go'); buzz(150); } else if (!s.short) buzz([80, 60, 80]);
    announce(s, n);
  }, [idx, steps, enter, finish, sound, buzz, announce]);

  const completeWork = useCallback((value?: number) => {
    const s = steps[idx];
    if (s?.kind !== 'work') return;
    const log = logs.current[s.entry];
    const set = log.sets[s.set - 1];
    if (set) {
      set.done = true;
      if (s.mode === 'time') set.seconds = (set.seconds ?? 0) + (value ?? s.seconds ?? 0);
      else set.reps = value ?? s.reps;
    }
    advance();
  }, [steps, idx, advance]);

  // the clock
  useEffect(() => {
    if (mode.kind === 'done' || paused) return;
    const tick = () => {
      if (mode.kind === 'ready') {
        const left = Math.ceil((mode.until - Date.now()) / 1000);
        if (left !== lastTick.current) {
          lastTick.current = left;
          if (left <= 3 && left > 0) sound('tick');
        }
        if (left <= 0) {
          setMode({ kind: 'step' });
          enter(0);
          sound('go');
          buzz(150);
          announce(steps[0], 0);
        } else setMode({ ...mode, left });
        return;
      }
      if (!timerOn) return;
      const left = Math.max(0, (endAt.current - Date.now()) / 1000);
      setRemaining(left);
      const whole = Math.ceil(left);
      if (whole !== lastTick.current) {
        lastTick.current = whole;
        if (whole <= 3 && whole > 0) sound('tick');
        const s = steps[idx];
        if (s?.kind === 'work' && s.mode === 'time' && !halfSaid.current && (s.seconds ?? 0) >= 20 && left <= (s.seconds ?? 0) / 2) {
          halfSaid.current = true;
          say([t('voice_halfway')]);
        }
      }
      if (left <= 0) {
        const s = steps[idx];
        if (s?.kind === 'work') completeWork(s.seconds);
        else advance();
      }
    };
    const i = window.setInterval(tick, 200);
    return () => window.clearInterval(i);
  }, [mode, paused, timerOn, idx, steps, enter, advance, completeWork, sound, buzz, say, t, announce]);

  const startReady = useCallback(() => {
    unlockAudio();
    if (settings.getReadySec <= 0) {
      setMode({ kind: 'step' });
      enter(0);
      announce(steps[0], 0);
    } else {
      setMode({ kind: 'ready', until: Date.now() + settings.getReadySec * 1000, left: settings.getReadySec });
      const first = steps[0];
      if (first?.kind === 'work') say(readyCue(tx(ex(first.exerciseId).name, lang), t));
    }
  }, [settings.getReadySec, enter, announce, steps, say, t, ex, lang]);

  // first mount: start the get-ready countdown
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    startReady();
  }, [startReady]);

  const togglePause = () => {
    setPaused((p) => {
      if (p) endAt.current = Date.now() + remaining * 1000; // resume
      if (mode.kind === 'ready' && p) setMode({ ...mode, until: Date.now() + mode.left * 1000 });
      return !p;
    });
  };

  const end = useCallback(async () => {
    if (mode.kind === 'done') return go('home', true);
    if (await confirmDialog(t('end_confirm'))) await finish(false);
  }, [mode.kind, t, finish]);

  useEffect(() => {
    const f = () => void end();
    window.addEventListener('tamrin:back', f);
    return () => window.removeEventListener('tamrin:back', f);
  }, [end]);

  const swapTo = (newId: string) => {
    const s = steps[idx];
    if (s?.kind !== 'work') return;
    const entry = s.entry;
    const log = logs.current[entry];
    if (!log.plannedId) log.plannedId = log.exerciseId;
    log.exerciseId = newId;
    const ne = lookup(newId);
    const list = steps.map((x) => (x.kind === 'work' && x.entry === entry ? { ...x, exerciseId: newId, perSide: ne?.perSide ?? x.perSide } : x));
    setSteps(list);
    setSwapOpen(false);
    announce(list[idx]);
  };

  // ---------- render ----------
  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const workDone = steps.slice(0, idx).filter((s) => s.kind === 'work').length;
  const pct = mode.kind === 'done' ? 100 : (workDone / Math.max(1, workTotal)) * 100;

  if (mode.kind === 'done') return <Summary session={mode.session} />;

  const top = (
    <div className="player-top">
      <button type="button" className="icon-btn" aria-label={t('end_workout')} onClick={end} data-testid="end-workout"><X size={20} /></button>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <span className="muted small" style={{ fontVariantNumeric: 'tabular-nums' }}>{digits(workDone, lang)}/{digits(workTotal, lang)}</span>
      <button type="button" className="icon-btn" aria-label={paused ? t('resume') : t('pause')} onClick={togglePause} data-testid="pause">{paused ? <Play size={19} /> : <Pause size={19} />}</button>
    </div>
  );

  if (mode.kind === 'ready') {
    const first = nextWork(0);
    const e = first ? ex(first.exerciseId) : undefined;
    return (
      <div className="player rest-screen" data-testid="player-ready">
        {top}
        <div className="player-body" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 16 }}>
          <div className="h2 muted">{t('get_ready')}</div>
          <Ring size={210} progress={mode.left / Math.max(1, settings.getReadySec)}><span className="big-num">{digits(mode.left, lang)}</span></Ring>
          {e && (
            <div className="card" style={{ width: '100%', maxWidth: 420, overflow: 'hidden' }}>
              <ExerciseAnim ex={e} eager />
              <div style={{ padding: 12, fontWeight: 700 }}>{t('up_next')}: {tx(e.name, lang)}</div>
            </div>
          )}
        </div>
        <div className="player-foot">
          <button type="button" className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => setMode({ ...mode, until: Date.now() })} data-testid="skip-ready"><ChevronsRight size={20} />{t('start')}</button>
        </div>
      </div>
    );
  }

  if (!step) return null;

  if (step.kind === 'rest') {
    const n = nextWork(idx + 1);
    const e = n ? ex(n.exerciseId) : undefined;
    return (
      <div className="player rest-screen" data-testid="player-rest">
        {top}
        <div className="player-body" style={{ alignItems: 'center', gap: 14, paddingTop: 8 }}>
          <div className="h2" style={{ color: 'var(--ac)' }}>{t('rest_time')}</div>
          <Ring size={200} progress={remaining / Math.max(1, step.seconds)}><span className="big-num">{clock(remaining, lang)}</span></Ring>
          <div className="row">
            <button type="button" className="btn" onClick={() => { endAt.current += 15000; setRemaining((r) => r + 15); }} data-testid="add15"><Plus size={17} />{t('add_15')}</button>
            <button type="button" className="btn" onClick={advance} data-testid="skip-rest"><SkipForward size={17} />{t('skip')}</button>
          </div>
          {e && n && (
            <div className="card" style={{ width: '100%', maxWidth: 460, overflow: 'hidden' }}>
              <ExerciseAnim ex={e} eager paused={paused} />
              <div style={{ padding: 12 }}>
                <div className="muted small">{t('up_next')}{n.phase !== 'main' ? ` · ${t(n.phase === 'warmup' ? 'phase_warmup' : 'phase_cooldown')}` : ''}</div>
                <div style={{ fontWeight: 750, fontSize: 17 }}>{tx(e.name, lang)}</div>
                <div className="muted small">{t('set')} {digits(n.set, lang)}/{digits(n.sets, lang)} · {n.mode === 'time' ? clock(n.seconds ?? 30, lang) : `${digits(n.reps ?? 10, lang)} ${t('reps')}`}{n.side ? ` · ${n.side === 'left' ? t('side_left') : t('side_right')}` : ''}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const e = ex(step.exerciseId);
  const variations = [...e.easier.map((id) => ({ id, k: 'easier' as const })), ...e.harder.map((id) => ({ id, k: 'harder' as const })), ...e.similar.map((id) => ({ id, k: 'similar' as const }))];
  const phaseLabel = step.phase === 'warmup' ? t('phase_warmup') : step.phase === 'cooldown' ? t('phase_cooldown') : t('phase_main');

  return (
    <div className="player" data-testid="player-work">
      {top}
      <div className="player-body">
        <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
          <ExerciseAnim ex={e} eager paused={paused} />
        </div>
        <div style={{ margin: '12px 2px 4px' }}>
          <div className="row muted small" style={{ gap: 8 }}>
            <span className="tag ac">{phaseLabel}</span>
            {step.phase === 'main' && <span>{t('set')} {digits(step.set, lang)} {t('of')} {digits(step.sets, lang)}{step.set === step.sets && step.sets > 1 ? ` · ${t('last_set')}` : ''}</span>}
            {step.side && <span className="tag warn">{step.side === 'left' ? t('side_left') : t('side_right')}</span>}
            {!step.side && step.perSide && <span className="tag">{t('per_side')}</span>}
          </div>
          <h1 className="h1" style={{ marginTop: 6 }} data-testid="player-name">{tx(e.name, lang)}</h1>
        </div>
        <div style={{ display: 'grid', placeItems: 'center', margin: '8px 0 6px' }}>
          {step.mode === 'time' ? (
            <Ring size={176} progress={remaining / Math.max(1, step.seconds ?? 30)}><span className="big-num" data-testid="timer">{clock(remaining, lang)}</span></Ring>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div className="muted small">{t('reps_done')} <span className="muted">({t('target')}: {digits(step.reps ?? 10, lang)})</span></div>
              <div className="row" style={{ justifyContent: 'center', gap: 18, marginTop: 6 }}>
                <button type="button" className="icon-btn" style={{ width: 54, height: 54, borderRadius: 18, fontSize: 26 }} onClick={() => setReps((r) => Math.max(0, r - 1))} aria-label="-1">−</button>
                <span className="big-num" style={{ minWidth: 90, textAlign: 'center' }} data-testid="reps">{digits(reps, lang)}</span>
                <button type="button" className="icon-btn" style={{ width: 54, height: 54, borderRadius: 18, fontSize: 26 }} onClick={() => setReps((r) => r + 1)} aria-label="+1">+</button>
              </div>
            </div>
          )}
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setShowSteps(true)}><BookOpen size={16} />{t('show_steps')}</button>
          <button type="button" className="btn btn-sm" onClick={() => setSwapOpen(true)} data-testid="swap"><Repeat size={16} />{t('swap')}</button>
          <button type="button" className="btn btn-sm" onClick={advance} data-testid="skip-step"><SkipForward size={16} />{t('skip')}</button>
        </div>
      </div>
      <div className="player-foot">
        {step.mode === 'time' ? (
          <button type="button" className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => completeWork(Math.round((step.seconds ?? 30) - remaining))} data-testid="done-set"><Check size={20} />{t('done')}</button>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => completeWork(reps)} data-testid="done-set"><Check size={20} />{t('done_set')}</button>
        )}
      </div>

      <Sheet open={showSteps} onClose={() => setShowSteps(false)} title={tx(e.name, lang)}>
        <ol className="steps">{stepsOf(e, lang).map((s, i) => <li key={i}><span>{s}</span></li>)}</ol>
      </Sheet>
      <Sheet open={swapOpen} onClose={() => setSwapOpen(false)} title={t('swap_title')}>
        {variations.length === 0 ? <p className="muted">{t('no_variations')}</p> : (
          <div className="card">
            {variations.map(({ id, k }) => {
              const v = ex(id);
              return (
                <button type="button" key={id} className="list-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'start' }} onClick={() => swapTo(id)} data-testid="swap-option">
                  <Thumb ex={v} />
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontWeight: 650 }}>{tx(v.name, lang)}</span>
                    <span className={`tag ${k === 'easier' ? 'ac' : k === 'harder' ? 'warn' : ''}`}>{t(k)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Summary({ session }: { session: Session }) {
  const { t, lang, ex } = useApp();
  const sets = session.entries.reduce((a, e) => a + e.sets.length, 0);
  return (
    <div className="player rest-screen" data-testid="player-done">
      <div className="player-body" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 'calc(40px + env(safe-area-inset-top, 0px))', gap: 10 }}>
        <div className="grad" style={{ width: 92, height: 92, borderRadius: 30, display: 'grid', placeItems: 'center', boxShadow: '0 14px 34px var(--glow)' }}><Trophy size={44} /></div>
        <h1 className="h1" style={{ fontSize: 28 }}>{session.completed ? t('workout_complete') : t('session_summary')}</h1>
        <div className="muted">{session.programName}</div>
        <div className="row" style={{ gap: 10, width: '100%', maxWidth: 420, marginTop: 8 }}>
          <div className="stat"><span className="muted small">{t('duration')}</span><b>{durationText(session.durationSec, lang)}</b></div>
          <div className="stat"><span className="muted small">{t('sets_done')}</span><b>{digits(sets, lang)}</b></div>
        </div>
        <div className="card" style={{ width: '100%', maxWidth: 460, textAlign: 'start', marginTop: 8 }}>
          {session.entries.map((e, i) => (
            <div key={i} className="list-row">
              <Thumb ex={ex(e.exerciseId)} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 650 }}>{tx(ex(e.exerciseId).name, lang)}</div>
                <div className="muted small">{e.sets.map((s) => (s.reps !== undefined ? digits(s.reps, lang) : clock(s.seconds ?? 0, lang))).join(' · ')}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="player-foot">
        <button type="button" className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => go('home', true)} data-testid="back-home">{t('back_home')}</button>
      </div>
    </div>
  );
}
