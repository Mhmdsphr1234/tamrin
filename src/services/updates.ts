// In-app update check. Privacy: contacts ONLY the public GitHub API, only when the user taps
// "Check for updates" (or once a day if they turned that on), and sends no identifiers or data.
// Installing is done by the user: the stable APK link opens in the system browser.
import { compareSemver, parseSemver } from '../lib/version';

export const REPO = 'Mhmdsphr1234/tamrin';
export const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;
export const APK_URL = `https://github.com/${REPO}/releases/latest/download/Tamrin.apk`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`;
export const REPO_URL = `https://github.com/${REPO}`;
export const WEB_URL = 'https://tamrin.lmnop.dpdns.org';

export interface UpdateInfo {
  latest: string;
  newer: boolean;
  notes: string;
  url: string;
  publishedAt: string;
}

/** Markdown release notes → short plain text (never rendered as HTML). */
export function notesToText(md: string, max = 3000): string {
  const text = String(md ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n---\n')[0]
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]{0,200}>/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^[ \t]*[-*][ \t]+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text;
}

/** Release notes have a "### فارسی" and a "### English" part: keep the one for the UI language. */
export function notesForLang(md: string, lang: 'fa' | 'en'): string {
  const text = String(md ?? '').replace(/\r\n?/g, '\n');
  const parts = text.split(/^###\s+(فارسی|English)\s*$/m);
  if (parts.length < 3) return text;
  const want = lang === 'fa' ? 'فارسی' : 'English';
  for (let i = 1; i < parts.length; i += 2) if (parts[i] === want) return parts[i + 1];
  return text;
}

export function parseRelease(json: unknown, current: string, lang: 'fa' | 'en' = 'fa'): UpdateInfo {
  const r = json as { tag_name?: unknown; body?: unknown; html_url?: unknown; published_at?: unknown; draft?: unknown; prerelease?: unknown };
  if (!r || typeof r !== 'object' || typeof r.tag_name !== 'string') throw new Error('bad response');
  const s = parseSemver(r.tag_name);
  if (!s || s.pre || r.draft || r.prerelease) throw new Error('not a stable release');
  const latest = `${s.major}.${s.minor}.${s.patch}`;
  const url = typeof r.html_url === 'string' && r.html_url.startsWith(`https://github.com/${REPO}/`) ? r.html_url : RELEASES_PAGE;
  return {
    latest,
    newer: compareSemver(latest, current) > 0,
    notes: notesToText(notesForLang(typeof r.body === 'string' ? r.body : '', lang)),
    url,
    publishedAt: typeof r.published_at === 'string' ? r.published_at.slice(0, 10) : ''
  };
}

export async function checkForUpdate(current: string, lang: 'fa' | 'en' = 'fa', fetcher: typeof fetch = fetch): Promise<UpdateInfo> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetcher(LATEST_API, {
      headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error('http ' + res.status);
    return parseRelease(await res.json(), current, lang);
  } finally {
    clearTimeout(timer);
  }
}

export const DAY_MS = 86_400_000;
export function dailyCheckDue(enabled: boolean, last: number, now = Date.now()): boolean {
  return enabled && (now - last >= DAY_MS || last > now);
}
