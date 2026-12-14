import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareSemver, versionCodeOf } from '../src/lib/version';
import { notesForLang, parseRelease } from '../src/services/updates';
import { capWeekday } from '../src/services/reminders';
// @ts-expect-error plain JS helper
import { changelogSection } from '../scripts/changelog-section.mjs';
// @ts-expect-error plain JS helper
import { checkNotes, releaseBody, releaseTitle } from '../scripts/release-notes.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('release plumbing', () => {
  it('versionCode = major*10000 + minor*100 + patch', () => {
    expect(versionCodeOf('1.0.0')).toBe(10000);
    expect(versionCodeOf('1.2.3')).toBe(10203);
    expect(() => versionCodeOf('1.100.0')).toThrow();
  });
  it('CHANGELOG.md has notes for the current version in both languages', () => {
    const md = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
    const sec = changelogSection(md, pkg.version);
    expect(sec).toBeTruthy();
    expect(sec).toContain('### فارسی');
    expect(sec).toContain('### English');
  });
  it('release notes for the current version are short Persian-only one-liners', () => {
    const md = readFileSync(new URL(`../release-notes/${pkg.version}.md`, import.meta.url), 'utf8');
    expect(checkNotes(md)).toEqual([]);
    const body = releaseBody(md, pkg.version);
    expect(body.split('\n---\n')[0]).not.toMatch(/[A-Za-z]/);
    expect(notesForLang(body, 'fa')).toBe(body);
    expect(releaseTitle('v1.4.0')).toBe('تمرین ۱.۴.۰');
    expect(checkNotes('- new thing')).not.toEqual([]);
    expect(checkNotes('### فارسی\n- چیز')).not.toEqual([]);
    expect(checkNotes('- ' + 'آ'.repeat(200))).not.toEqual([]);
  });
  it('update check parses GitHub releases and picks the notes language', () => {
    const body = '### فارسی\n- چیز جدید\n\n### English\n- new thing\n\n---\nDownload…';
    const r = parseRelease({ tag_name: 'v1.1.0', body, html_url: 'https://github.com/Mhmdsphr1234/tamrin/releases/tag/v1.1.0', published_at: '2026-12-20T00:00:00Z' }, '1.0.0', 'en');
    expect(r.newer).toBe(true);
    expect(r.notes).toBe('• new thing');
    expect(notesForLang(body, 'fa').trim()).toBe('- چیز جدید');
    expect(parseRelease({ tag_name: 'v1.0.0' }, '1.0.0').newer).toBe(false);
    expect(() => parseRelease({ tag_name: 'v2.0.0-beta.1' }, '1.0.0')).toThrow();
    expect(compareSemver('1.0.10', '1.0.9')).toBe(1);
  });
  it('maps app weekdays (Saturday first) to Android notification weekdays (Sunday = 1)', () => {
    expect(capWeekday(0)).toBe(7); // Saturday
    expect(capWeekday(1)).toBe(1); // Sunday
    expect(capWeekday(6)).toBe(6); // Friday
  });
});
