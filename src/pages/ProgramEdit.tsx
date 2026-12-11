import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowUp, Camera, Check, Plus, Trash2, X } from 'lucide-react';
import { back, go, useApp, type Route } from '../state';
import { db } from '../lib/db';
import { clock, digits, equipmentName, levelName, muscleName } from '../lib/i18n';
import { stepsOf, tx } from '../lib/library';
import { customToExercise } from '../lib/exercises';
import { workoutMinutes } from '../lib/player';
import { weekOrder } from '../lib/dates';
import { STRINGS } from '../lib/i18n';
import { uuid } from '../lib/uuid';
import { imageToDataUrl } from '../services/files';
import { confirmDialog, ExerciseAnim, PageHeader, Seg, Sheet, Stepper, Thumb, Toggle } from '../components/ui';
import { ExerciseBrowser, emptyBrowserState, type BrowserState } from '../components/ExerciseBrowser';
import { defaultItem } from './ExercisePage';
import { EQUIPMENT, MUSCLES, type CustomExercise, type Equipment, type Exercise, type Level, type Muscle, type Program, type ProgramItem, type Workout } from '../lib/types';

function newWorkout(name: string): Workout {
  return { id: uuid().slice(0, 8), name, days: [], items: [] };
}

function ItemEditor({ it, index, count, onChange, onMove, onRemove }: { it: ProgramItem; index: number; count: number; onChange: (it: ProgramItem) => void; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  const { t, lang, ex } = useApp();
  const e = ex(it.exerciseId);
  return (
    <div className="card" style={{ padding: 12, marginBottom: 10 }} data-testid="item-editor">
      <div className="row" style={{ gap: 10 }}>
        <Thumb ex={e} />
        <div style={{ flex: 1, fontWeight: 700, lineHeight: 1.45 }}>{digits(index + 1, lang)}. {tx(e.name, lang)}{e.perSide && <span className="muted small"> ({t('per_side')})</span>}</div>
        <div className="row" style={{ gap: 4 }}>
          <button type="button" className="icon-btn ghost" style={{ width: 34, height: 34 }} aria-label={t('move_up')} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={17} /></button>
          <button type="button" className="icon-btn ghost" style={{ width: 34, height: 34 }} aria-label={t('move_down')} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={17} /></button>
          <button type="button" className="icon-btn ghost" style={{ width: 34, height: 34, color: 'var(--bad)' }} aria-label={t('remove')} onClick={onRemove}><Trash2 size={17} /></button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginTop: 10 }}>
        <div>
          <span className="label">{t('sets')}</span>
          <Stepper value={it.sets} min={1} max={20} onChange={(v) => onChange({ ...it, sets: v })} label={t('sets')} />
        </div>
        <div>
          <span className="label">{it.mode === 'time' ? t('time') : t('reps')}</span>
          {it.mode === 'time' ? (
            <Stepper value={it.seconds ?? 30} min={5} max={600} step={5} format={(v) => clock(v, lang)} onChange={(v) => onChange({ ...it, seconds: v })} />
          ) : (
            <Stepper value={it.reps ?? 10} min={1} max={200} onChange={(v) => onChange({ ...it, reps: v })} />
          )}
        </div>
        <div>
          <span className="label">{t('rest_between')}</span>
          <Stepper value={it.rest} min={0} max={300} step={5} format={(v) => `${digits(v, lang)}${t('seconds_short')}`} onChange={(v) => onChange({ ...it, rest: v })} />
        </div>
        <div>
          <span className="label">&nbsp;</span>
          <Seg value={it.mode} onChange={(m) => onChange({ ...it, mode: m, reps: m === 'reps' ? it.reps ?? 10 : it.reps, seconds: m === 'time' ? it.seconds ?? 30 : it.seconds })}
            options={[{ value: 'reps', label: t('mode_reps') }, { value: 'time', label: t('mode_time') }]} />
        </div>
      </div>
    </div>
  );
}

function CustomExerciseSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (id: string) => void }) {
  const { t, lang, toast, settings } = useApp();
  const [name, setName] = useState('');
  const [steps, setSteps] = useState('');
  const [timed, setTimed] = useState(false);
  const [perSide, setPerSide] = useState(false);
  const [level, setLevel] = useState<Level>(settings.level);
  const [primary, setPrimary] = useState<Muscle[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [frames, setFrames] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);

  const save = async () => {
    if (!name.trim()) return toast(t('custom_name'), 'err');
    const c: CustomExercise = {
      id: `custom:${uuid()}`, name: name.trim(), steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
      timed, perSide, level, equipment, primary, secondary: [], frames, createdAt: Date.now()
    };
    await db.customExercises.add(c);
    onSaved(c.id);
    setName(''); setSteps(''); setFrames([]); setPrimary([]); setEquipment([]);
  };
  const addPhoto = async (f: File | undefined) => {
    if (!f) return;
    try {
      const d = await imageToDataUrl(f);
      setFrames((x) => [...x, d].slice(0, 2));
    } catch {
      toast(t('error'), 'err');
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('new_custom')}
      footer={<button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={save} data-testid="custom-save"><Check size={18} />{t('save')}</button>}>
      <p className="muted small" style={{ marginTop: 0 }}>{t('custom_hint')}</p>
      <label className="label" htmlFor="cx-name">{t('custom_name')}</label>
      <input id="cx-name" className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} data-testid="custom-name" />
      <label className="label" htmlFor="cx-steps" style={{ marginTop: 12 }}>{t('custom_steps')}</label>
      <textarea id="cx-steps" className="input" value={steps} onChange={(e) => setSteps(e.target.value)} />
      <div className="label" style={{ marginTop: 12 }}>{t('custom_photos')}</div>
      <div className="row" style={{ gap: 8 }}>
        {frames.map((f, i) => (
          <div key={i} style={{ position: 'relative' }}>
            <img src={f} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 12 }} />
            <button type="button" className="icon-btn" style={{ position: 'absolute', top: -8, insetInlineEnd: -8, width: 28, height: 28 }} onClick={() => setFrames((x) => x.filter((_, j) => j !== i))}><X size={14} /></button>
          </div>
        ))}
        {frames.length < 2 && <button type="button" className="btn" onClick={() => file.current?.click()}><Camera size={18} />{t('add_photo')}</button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <div className="between" style={{ marginTop: 14 }}><span>{t('timed_ex')}</span><Toggle on={timed} onChange={setTimed} label={t('timed_ex')} /></div>
      <div className="between" style={{ marginTop: 10 }}><span>{t('per_side')}</span><Toggle on={perSide} onChange={setPerSide} label={t('per_side')} /></div>
      <div className="label" style={{ marginTop: 14 }}>{t('level')}</div>
      <Seg value={level} onChange={setLevel} options={(['beginner', 'intermediate', 'expert'] as Level[]).map((l) => ({ value: l, label: levelName(l, t) }))} />
      <div className="label" style={{ marginTop: 14 }}>{t('primary_muscles')}</div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {MUSCLES.map((m) => <button type="button" key={m} className={`chip ${primary.includes(m) ? 'on' : ''}`} onClick={() => setPrimary((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]))}>{muscleName(m, lang)}</button>)}
      </div>
      <div className="label" style={{ marginTop: 14 }}>{t('equipment')}</div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {EQUIPMENT.map((q) => <button type="button" key={q} className={`chip ${equipment.includes(q) ? 'on' : ''}`} onClick={() => setEquipment((x) => (x.includes(q) ? x.filter((y) => y !== q) : [...x, q]))}>{equipmentName(q, t)}</button>)}
      </div>
    </Sheet>
  );
}

export default function ProgramEdit({ id, route }: { id: string; route: Route }) {
  const { t, lang, settings, toast, ex, lookup } = useApp();
  const isNew = id === 'new';
  const [p, setP] = useState<Program | null>(null);
  const [dirty, setDirty] = useState(false);
  const [wi, setWi] = useState(0);
  const [picker, setPicker] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [bstate, setBstate] = useState<BrowserState>(emptyBrowserState);
  const [customOpen, setCustomOpen] = useState(false);
  const [preview, setPreview] = useState<Exercise | null>(null);
  const customs = useLiveQuery(() => db.customExercises.orderBy('createdAt').reverse().toArray(), [], []);
  const customEx = useMemo(() => customs.map(customToExercise), [customs]);

  useEffect(() => {
    (async () => {
      if (!isNew) {
        const x = await db.programs.get(id);
        if (x) return setP(structuredClone(x));
      }
      const now = Date.now();
      const w = newWorkout(t('workout_default_name', { n: 1 }));
      const add = route.query.get('add');
      const e = add ? lookup(add) : undefined;
      if (e) w.items.push(defaultItem(e, settings.defaultRest));
      setP({ id: uuid(), name: '', description: '', warmup: settings.warmupDefault, cooldown: settings.cooldownDefault, workouts: [w], createdAt: now, updatedAt: now });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!p) return null;
  const w = p.workouts[Math.min(wi, p.workouts.length - 1)];
  const change = (np: Program) => { setP(np); setDirty(true); };
  const setW = (nw: Workout) => change({ ...p, workouts: p.workouts.map((x) => (x.id === nw.id ? nw : x)) });
  const setItems = (items: ProgramItem[]) => setW({ ...w, items });

  const save = async () => {
    if (!p.name.trim()) return toast(t('need_name'), 'err');
    if (!p.workouts.some((x) => x.items.length)) return toast(t('need_items'), 'err');
    const clean = { ...p, name: p.name.trim(), workouts: p.workouts.filter((x) => x.items.length || p.workouts.length === 1), updatedAt: Date.now() };
    await db.programs.put(clean);
    setDirty(false);
    toast(t('saved'));
    go(`program/${encodeURIComponent(clean.id)}`, true);
  };
  const leave = async () => {
    if (dirty && !(await confirmDialog(t('unsaved')))) return;
    back('programs');
  };
  const addSelected = () => {
    setItems([...w.items, ...sel.map((sid) => defaultItem(ex(sid), settings.defaultRest))]);
    setSel([]);
    setPicker(false);
  };
  const toggleDay = (d: number) => setW({ ...w, days: w.days.includes(d) ? w.days.filter((x) => x !== d) : [...w.days, d].sort() });
  const mins = workoutMinutes(w, lookup, { warmup: p.warmup, cooldown: p.cooldown, defaultRest: settings.defaultRest });

  return (
    <div>
      <PageHeader title={isNew ? t('new_program') : t('edit')} onBack={leave}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={save} data-testid="save-program"><Check size={17} />{t('save')}</button>} />

      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <label className="label" htmlFor="pname">{t('program_name')}</label>
          <input id="pname" className="input" value={p.name} maxLength={80} placeholder={t('program_name_ph')} onChange={(e) => change({ ...p, name: e.target.value })} data-testid="program-name" />
        </div>
        <div>
          <label className="label" htmlFor="pdesc">{t('program_desc')}</label>
          <input id="pdesc" className="input" value={p.description} maxLength={300} onChange={(e) => change({ ...p, description: e.target.value })} />
        </div>
        <div className="between"><div><b>{t('auto_warmup')}</b><div className="muted small">{t('warmup_hint')}</div></div><Toggle on={p.warmup} onChange={(v) => change({ ...p, warmup: v })} label={t('auto_warmup')} /></div>
        <div className="between"><div><b>{t('auto_cooldown')}</b><div className="muted small">{t('cooldown_hint')}</div></div><Toggle on={p.cooldown} onChange={(v) => change({ ...p, cooldown: v })} label={t('auto_cooldown')} /></div>
      </div>

      {p.workouts.length > 1 && (
        <div className="scroll-x" style={{ marginTop: 14 }}>
          {p.workouts.map((x, i) => <button type="button" key={x.id} className={`chip ${i === wi ? 'on' : ''}`} onClick={() => setWi(i)}>{x.name || t('workout_default_name', { n: i + 1 })}</button>)}
        </div>
      )}

      <div className="card card-pad" style={{ marginTop: 14 }}>
        {p.workouts.length > 1 && (
          <div style={{ marginBottom: 12 }}>
            <label className="label" htmlFor="wname">{t('workout_name')}</label>
            <div className="row" style={{ gap: 8 }}>
              <input id="wname" className="input" value={w.name} maxLength={60} onChange={(e) => setW({ ...w, name: e.target.value })} />
              <button type="button" className="icon-btn" style={{ color: 'var(--bad)' }} aria-label={t('remove_workout')} onClick={async () => { if (await confirmDialog(t('remove_workout') + '?', true)) { change({ ...p, workouts: p.workouts.filter((x) => x.id !== w.id) }); setWi(0); } }}><Trash2 size={18} /></button>
            </div>
          </div>
        )}
        <span className="label">{t('training_days')}</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {weekOrder(lang).map((d) => (
            <button type="button" key={d} className={`chip ${w.days.includes(d) ? 'on' : ''}`} style={{ minWidth: 44, justifyContent: 'center' }} onClick={() => toggleDay(d)} data-testid={`day-${d}`}>
              {STRINGS[lang].wd_short[d]}
            </button>
          ))}
        </div>
        <div className="muted small" style={{ marginTop: 6 }}>{w.days.length ? '' : t('any_day')}</div>
      </div>

      <div className="section-title">
        <h2>{t('exercises')} <span className="muted small">· {t('est_duration', { n: mins })}</span></h2>
      </div>
      {w.items.map((it, i) => (
        <ItemEditor key={i + it.exerciseId} it={it} index={i} count={w.items.length}
          onChange={(n) => setItems(w.items.map((x, j) => (j === i ? n : x)))}
          onMove={(d) => { const a = [...w.items]; [a[i], a[i + d]] = [a[i + d], a[i]]; setItems(a); }}
          onRemove={() => setItems(w.items.filter((_, j) => j !== i))} />
      ))}
      <button type="button" className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={() => setPicker(true)} data-testid="add-exercises"><Plus size={20} />{t('add_exercises')}</button>
      <button type="button" className="btn" style={{ width: '100%', marginTop: 10 }} onClick={() => { const n = p.workouts.length + 1; change({ ...p, workouts: [...p.workouts, newWorkout(t('workout_default_name', { n }))] }); setWi(p.workouts.length); }}>
        <Plus size={18} />{t('add_workout')}
      </button>

      <Sheet open={picker} onClose={() => setPicker(false)} title={t('select_exercises')}
        footer={<button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={!sel.length} onClick={addSelected} data-testid="add-selected">{t('add_selected', { n: sel.length })}</button>}>
        <button type="button" className="btn" style={{ width: '100%', marginBottom: 12 }} onClick={() => setCustomOpen(true)} data-testid="new-custom"><Plus size={18} />{t('new_custom')}</button>
        <ExerciseBrowser state={bstate} setState={setBstate} extra={customEx} selected={sel}
          onToggleSelect={(e) => setSel((x) => (x.includes(e.id) ? x.filter((y) => y !== e.id) : [...x, e.id]))}
          onOpen={(e) => setPreview(e)} />
      </Sheet>
      <CustomExerciseSheet open={customOpen} onClose={() => setCustomOpen(false)} onSaved={(cid) => { setSel((x) => [...x, cid]); setCustomOpen(false); }} />
      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview ? tx(preview.name, lang) : ''}>
        {preview && (
          <>
            <ExerciseAnim ex={preview} style={{ borderRadius: 16 }} eager />
            <ol className="steps" style={{ marginTop: 12 }}>{stepsOf(preview, lang).map((s, i) => <li key={i}><span>{s}</span></li>)}</ol>
          </>
        )}
      </Sheet>
    </div>
  );
}
