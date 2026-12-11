// Date labels: Persian UI uses the Jalali (solar hijri) calendar, English the Gregorian one.
import { isoToJalali, JALALI_MONTHS, jalaliMonthLength, toGregorian } from './jalali';
import { digits, STRINGS } from './i18n';
import type { Lang } from './types';

export function shortDate(day: string, lang: Lang): string {
  if (lang === 'fa') {
    const j = isoToJalali(day);
    return digits(`${j.jd} ${JALALI_MONTHS[j.jm - 1]}`, lang);
  }
  const [y, m, d] = day.split('-').map(Number);
  return `${STRINGS.en.months[m - 1].slice(0, 3)} ${d}${y !== new Date().getFullYear() ? `, ${y}` : ''}`;
}

export function tinyDate(day: string, lang: Lang): string {
  if (lang === 'fa') {
    const j = isoToJalali(day);
    return digits(`${j.jm}/${j.jd}`, lang);
  }
  const [, m, d] = day.split('-').map(Number);
  return `${m}/${d}`;
}

export function timeOfDay(ts: number, lang: Lang): string {
  const d = new Date(ts);
  return digits(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, lang);
}

export interface MonthGrid {
  title: string;
  /** null = padding cell */
  cells: Array<{ day: string; label: number } | null>;
}

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * Month grid for the history calendar. offset = months back from the current month.
 * Persian: Jalali month, week starts Saturday. English: Gregorian month, week starts Monday.
 */
export function monthGrid(lang: Lang, offset: number, today = new Date()): MonthGrid {
  if (lang === 'fa') {
    const tj = isoToJalali(iso(today.getFullYear(), today.getMonth() + 1, today.getDate()));
    let jy = tj.jy;
    let jm = tj.jm - offset;
    while (jm < 1) { jm += 12; jy -= 1; }
    const len = jalaliMonthLength(jy, jm);
    const g = toGregorian(jy, jm, 1);
    const first = new Date(g.gy, g.gm - 1, g.gd);
    const pad = (first.getDay() + 1) % 7; // Saturday = 0
    const cells: MonthGrid['cells'] = Array.from({ length: pad }, () => null);
    for (let d = 1; d <= len; d += 1) {
      const gg = toGregorian(jy, jm, d);
      cells.push({ day: iso(gg.gy, gg.gm, gg.gd), label: d });
    }
    return { title: digits(`${JALALI_MONTHS[jm - 1]} ${jy}`, lang), cells };
  }
  const first = new Date(today.getFullYear(), today.getMonth() - offset, 1);
  const y = first.getFullYear();
  const m = first.getMonth();
  const len = new Date(y, m + 1, 0).getDate();
  const pad = (first.getDay() + 6) % 7; // Monday = 0
  const cells: MonthGrid['cells'] = Array.from({ length: pad }, () => null);
  for (let d = 1; d <= len; d += 1) cells.push({ day: iso(y, m + 1, d), label: d });
  return { title: `${STRINGS.en.months[m]} ${y}`, cells };
}

/** Weekday header labels in display order. */
export function weekHeader(lang: Lang): string[] {
  const s = STRINGS[lang].wd_short;
  return lang === 'fa' ? s : [...s.slice(2), ...s.slice(0, 2)];
}

/** Weekday indices (0 = Saturday) in display order for pickers. */
export function weekOrder(lang: Lang): number[] {
  return lang === 'fa' ? [0, 1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 0, 1];
}
