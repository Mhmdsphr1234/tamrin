// Searchable, filterable exercise list – used by the library page and by the program editor's picker.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Info, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../state';
import { equipmentName, levelName, muscleName, digits } from '../lib/i18n';
import { filterLibrary, LIBRARY, tx, type LibraryFilter } from '../lib/library';
import { EQUIPMENT, MUSCLES, type Equipment, type Exercise, type Level, type Muscle } from '../lib/types';
import { MuscleMap } from './MuscleMap';
import { Seg, Sheet, Thumb, Toggle } from './ui';

export interface BrowserState {
  q: string;
  kind: NonNullable<LibraryFilter['kind']>;
  muscles: Muscle[];
  levels: Level[];
  equipment: Array<Equipment | 'none'>;
  forMe: boolean;
}
export const emptyBrowserState = (): BrowserState => ({ q: '', kind: 'all', muscles: [], levels: [], equipment: [], forMe: false });

const PAGE = 40;

export function ExerciseBrowser({ state, setState, extra = [], onOpen, selected, onToggleSelect }: {
  state: BrowserState;
  setState: (s: BrowserState) => void;
  /** custom exercises shown first */
  extra?: Exercise[];
  onOpen?: (e: Exercise) => void;
  selected?: string[];
  onToggleSelect?: (e: Exercise) => void;
}) {
  const { t, lang, settings } = useApp();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const more = useRef<HTMLDivElement>(null);

  const list = useMemo(
    () =>
      filterLibrary([...extra, ...LIBRARY], {
        q: state.q,
        kind: state.kind,
        muscles: state.muscles,
        levels: state.levels,
        equipment: state.equipment,
        forMe: state.forMe ? { level: settings.level, equipment: settings.equipment } : null
      }).sort((a, b) => (a.source !== b.source ? (a.source === 'library' ? 1 : -1) : tx(a.name, lang).localeCompare(tx(b.name, lang), lang))),
    [extra, state, settings.level, settings.equipment, lang]
  );

  useEffect(() => setLimit(PAGE), [state]);
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setLimit((l) => l + PAGE), { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [list.length, limit]);

  const nFilters = state.muscles.length + state.levels.length + state.equipment.length;
  const set = (p: Partial<BrowserState>) => setState({ ...state, ...p });
  const tog = <K extends 'muscles' | 'levels' | 'equipment'>(k: K, v: BrowserState[K][number]) => {
    const arr = state[k] as Array<typeof v>;
    set({ [k]: arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v] } as Partial<BrowserState>);
  };

  return (
    <div>
      <div className="row" style={{ gap: 8 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', insetInlineStart: 13, top: 14, color: 'var(--mu)' }} />
          <input className="input" style={{ paddingInlineStart: 40 }} value={state.q} onChange={(e) => set({ q: e.target.value })} placeholder={t('search_ph')} type="search" data-testid="lib-search" />
        </div>
        <button type="button" className="icon-btn" style={{ width: 46, height: 46, position: 'relative' }} aria-label={t('filters')} onClick={() => setFiltersOpen(true)} data-testid="lib-filters">
          <SlidersHorizontal size={19} />
          {nFilters > 0 && <span className="grad" style={{ position: 'absolute', top: -5, insetInlineEnd: -5, borderRadius: 10, fontSize: 11, minWidth: 19, height: 19, display: 'grid', placeItems: 'center', fontWeight: 800 }}>{digits(nFilters, lang)}</span>}
        </button>
      </div>
      <div className="scroll-x" style={{ margin: '12px -16px 4px' }}>
        {(['all', 'strength', 'stretch', 'cardio'] as const).map((k) => (
          <button type="button" key={k} className={`chip ${state.kind === k ? 'on' : ''}`} onClick={() => set({ kind: k })}>{t(`kind_${k}`)}</button>
        ))}
        <button type="button" className={`chip ${state.forMe ? 'on' : ''}`} onClick={() => set({ forMe: !state.forMe })} data-testid="for-me">
          {state.forMe && <Check size={14} />}{t('for_me_only')}
        </button>
      </div>
      {nFilters > 0 && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
          {state.muscles.map((m) => <button type="button" key={m} className="chip on" onClick={() => tog('muscles', m)}>{muscleName(m, lang)}<X size={13} /></button>)}
          {state.levels.map((l) => <button type="button" key={l} className="chip on" onClick={() => tog('levels', l)}>{levelName(l, t)}<X size={13} /></button>)}
          {state.equipment.map((q) => <button type="button" key={q} className="chip on" onClick={() => tog('equipment', q)}>{equipmentName(q, t)}<X size={13} /></button>)}
        </div>
      )}
      <div className="muted small" style={{ margin: '6px 2px 8px' }} data-testid="lib-count">{digits(list.length, lang)} {t('results')}</div>

      {list.length === 0 ? (
        <div className="card card-pad muted" style={{ textAlign: 'center' }}>{t('no_results')}</div>
      ) : (
        <div className="card">
          {list.slice(0, limit).map((e) => {
            const sel = selected?.includes(e.id);
            return (
              <div key={e.id} className="list-row" style={{ cursor: 'pointer', padding: '10px 12px' }} data-testid="ex-row" data-id={e.id}
                onClick={() => (onToggleSelect ? onToggleSelect(e) : onOpen?.(e))}>
                <Thumb ex={e} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 650, lineHeight: 1.45 }}>{tx(e.name, lang)}</div>
                  <div className="muted small clamp2">
                    {[...e.primary.map((m) => muscleName(m, lang)), levelName(e.level, t), ...(e.equipment.length ? e.equipment.map((q) => equipmentName(q, t)) : [t('eq_none')])].join(' · ')}
                  </div>
                </div>
                {onToggleSelect && (
                  <span className={sel ? 'grad' : ''} style={{ width: 28, height: 28, borderRadius: 9, border: sel ? 0 : '2px solid var(--line)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                    {sel && <Check size={17} />}
                  </span>
                )}
                {onToggleSelect && onOpen && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }} aria-label={t('how_to')}><Info size={18} /></button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {limit < list.length && <div ref={more} style={{ height: 40 }} />}

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title={t('filters')}
        footer={
          <div className="row">
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => set({ muscles: [], levels: [], equipment: [] })}>{t('clear')}</button>
            <button type="button" className="btn btn-primary" style={{ flex: 2 }} onClick={() => setFiltersOpen(false)} data-testid="filters-done">{digits(list.length, lang)} {t('results')}</button>
          </div>
        }>
        <div className="label">{t('muscle_map')} · <span className="muted">{t('tap_muscle')}</span></div>
        <MuscleMap selected={state.muscles} onToggle={(m) => tog('muscles', m)} />
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '10px 0 16px' }}>
          {MUSCLES.map((m) => <button type="button" key={m} className={`chip ${state.muscles.includes(m) ? 'on' : ''}`} onClick={() => tog('muscles', m)}>{muscleName(m, lang)}</button>)}
        </div>
        <div className="label">{t('level')}</div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {(['beginner', 'intermediate', 'expert'] as Level[]).map((l) => <button type="button" key={l} className={`chip ${state.levels.includes(l) ? 'on' : ''}`} onClick={() => tog('levels', l)}>{levelName(l, t)}</button>)}
        </div>
        <div className="label">{t('equipment')}</div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {(['none', ...EQUIPMENT] as Array<Equipment | 'none'>).map((q) => <button type="button" key={q} className={`chip ${state.equipment.includes(q) ? 'on' : ''}`} onClick={() => tog('equipment', q)}>{equipmentName(q, t)}</button>)}
        </div>
        <div className="between card card-pad" style={{ padding: '10px 14px' }}>
          <span style={{ fontWeight: 600 }}>{t('for_me_only')}</span>
          <Toggle on={state.forMe} onChange={(v) => set({ forMe: v })} label={t('for_me_only')} />
        </div>
        <div className="muted tiny" style={{ marginTop: 8 }}>
          <Seg value={state.kind} onChange={(k) => set({ kind: k })} options={(['all', 'strength', 'stretch', 'cardio'] as const).map((k) => ({ value: k, label: t(`kind_${k}`) }))} />
        </div>
      </Sheet>
    </div>
  );
}
