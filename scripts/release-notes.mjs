#!/usr/bin/env node
// Builds the body of a GitHub Release from release-notes/<version>.md.
//   node scripts/release-notes.mjs 1.5.0            > notes.md   (body: one-liners + download hint)
//   node scripts/release-notes.mjs 1.5.0 --title                 (title, e.g. «تمرین ۱.۵.۰»)
//   node scripts/release-notes.mjs --check                        (validate every file in release-notes/)
//
// Rule (docs/RELEASING.md): release notes are Persian only – a few "- " one-liners, no English, no headings.
// The script refuses notes that break the rule, so a release can't go out with long or English notes.
// CHANGELOG.md keeps the longer Persian + English history; it is no longer copied into releases.
import { readdirSync, readFileSync } from 'node:fs';

export const REPO = 'Mhmdsphr1234/tamrin';
export const WEB_URL = 'https://tamrin.lmnop.dpdns.org';
export const MAX_LINE = 120; // characters per one-liner (≈ 1–1.5 lines on GitHub)
export const MIN_ITEMS = 1;
export const MAX_ITEMS = 6;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const faDigits = (s) => String(s).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
export const releaseTitle = (version) => `تمرین ${faDigits(String(version).replace(/^v/, ''))}`;

/** Returns a list of problems (empty = valid). */
export function checkNotes(md) {
  const problems = [];
  const lines = String(md ?? '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
  if (lines.length < MIN_ITEMS) problems.push('no items');
  if (lines.length > MAX_ITEMS) problems.push(`too many items (${lines.length} > ${MAX_ITEMS})`);
  lines.forEach((line, i) => {
    const n = i + 1;
    if (!/^- \S/.test(line)) problems.push(`line ${n}: must be a "- " bullet`);
    const text = line.replace(/^- /, '');
    if (text.length > MAX_LINE) problems.push(`line ${n}: too long (${text.length} > ${MAX_LINE})`);
    // no English: no Latin letters in the visible text (link targets are not visible)
    const visible = text.replace(/\]\([^)]*\)/g, ']');
    if (/[A-Za-z]/.test(visible)) problems.push(`line ${n}: Latin letters – release notes are Persian only`);
  });
  return problems;
}

export function downloadHint(version) {
  const v = String(version).replace(/^v/, '');
  const apk = `https://github.com/${REPO}/releases/download/v${v}/Tamrin-${v}.apk`;
  return `دانلود: [فایل اندروید](${apk}) · [نسخه‌ی وب](${WEB_URL}) — روی نسخه‌ی قبلی نصب می‌شود و داده‌ها می‌مانند.`;
}

/** Release body: the one-liners, then "---" (the in-app update dialog stops there) and the download hint. */
export function releaseBody(md, version) {
  const problems = checkNotes(md);
  if (problems.length) throw new Error(`release-notes/${version}.md:\n  ` + problems.join('\n  '));
  const items = String(md).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
  return `${items.join('\n')}\n\n---\n\n${downloadHint(version)}\n`;
}

const dir = new URL('../release-notes/', import.meta.url);
export const notesFile = (version) => new URL(`${String(version).replace(/^v/, '')}.md`, dir);

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [arg, flag] = process.argv.slice(2);
  try {
    if (arg === '--check') {
      const files = readdirSync(dir).filter((f) => /^\d+\.\d+\.\d+\.md$/.test(f));
      for (const f of files) releaseBody(readFileSync(new URL(f, dir), 'utf8'), f.replace(/\.md$/, ''));
      console.log(`ok: ${files.length} release notes`);
    } else if (arg && flag === '--title') {
      process.stdout.write(releaseTitle(arg) + '\n');
    } else if (arg) {
      const v = arg.replace(/^v/, '');
      let md;
      try { md = readFileSync(notesFile(v), 'utf8'); } catch { throw new Error(`missing release-notes/${v}.md`); }
      process.stdout.write(releaseBody(md, v));
    } else {
      console.error('usage: release-notes.mjs <version> [--title] | --check');
      process.exit(2);
    }
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(1);
  }
}
