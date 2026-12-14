#!/usr/bin/env node
// End-to-end check of the built web app (dist/) in Chromium:
//   onboarding (fa) → build a program → run the whole workout in the player (warm-up, sets, rests, swap,
//   cool-down) → history/calendar → English + light theme → library search in both languages → backup export/import →
//   Programs tabs (My programs / Ready-made programs) and adding a ready-made program.
// Fails (exit 1) on any console error, failed request or horizontal overflow.
// Usage: npm run build && node scripts/e2e.mjs
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { serve } from './serve.mjs';

const srv = await serve('../dist/', 4410);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', acceptDownloads: true });
// 1.4.0: count voice clips the player starts (beeps are oscillators, voice clips are decoded audio buffers)
await ctx.addInitScript(() => {
  window.__voiceClips = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (this.buffer && this.buffer.duration > 0.2) window.__voiceClips.push(Math.round(this.buffer.duration * 100) / 100);
    return start.apply(this, a);
  };
});
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push('pageerror: ' + e));
page.on('console', (m) => m.type() === 'error' && problems.push('console: ' + m.text()));
page.on('requestfailed', (r) => problems.push('requestfailed: ' + r.url()));
page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`));
const log = (...a) => console.log('•', ...a);
const assert = (c, msg) => { if (!c) throw new Error('ASSERT: ' + msg); };

/** waits until `sel` matches exactly n elements; returns the last count seen */
async function count(sel, n) {
  return page.waitForFunction(([s, k]) => document.querySelectorAll(s).length === k, [sel, n], { timeout: 4000 }).then(() => n, () => page.locator(sel).count());
}

async function overflow() {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth + Math.max(0, (document.querySelector('.main')?.scrollWidth ?? 0) - (document.querySelector('.main')?.clientWidth ?? 0)));
}

try {
  await page.goto(srv.url);
  await page.waitForSelector('[data-testid=onboard-start]');
  assert((await page.getAttribute('html', 'dir')) === 'rtl', 'Persian is RTL by default');
  await page.fill('#ob-name', 'سپهر');
  await page.click('[data-testid=onboard-start]');
  await page.waitForSelector('[data-testid=tab-home]');
  log('onboarding ok');

  // library search in Persian and English
  await page.click('[data-testid=tab-library]');
  await page.fill('[data-testid=lib-search]', 'اسکات');
  await page.waitForTimeout(300);
  const nFa = await page.locator('[data-testid=ex-row]').count();
  await page.fill('[data-testid=lib-search]', 'push');
  await page.waitForTimeout(300);
  const nEn = await page.locator('[data-testid=ex-row]').count();
  assert(nFa > 3 && nEn > 3, `search fa=${nFa} en=${nEn}`);
  log('library search fa/en', nFa, nEn);
  // muscle filter through the map
  await page.fill('[data-testid=lib-search]', '');
  await page.click('[data-testid=lib-filters]');
  await page.locator('svg [data-muscle="chest"]').first().click();
  await page.click('[data-testid=filters-done]');
  const nChest = Number((await page.textContent('[data-testid=lib-count]')).replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  assert(nChest > 5 && nChest < 377, 'chest filter count ' + nChest);
  log('muscle map filter', nChest);

  // exercise page with hand-drawn frames
  await page.goto(srv.url + '#/exercise/Kettlebell_Halo_With_Overhead_Extension');
  await page.waitForSelector('[data-testid=try-now]');
  const ok = await page.waitForFunction(() => { const im = [...document.querySelectorAll('.anim img')]; return im.length > 0 && im.every((i) => i.complete && i.naturalWidth > 0); }, null, { timeout: 5000 }).then(() => true, () => false);
  assert(ok, 'hand-drawn frames load');

  // 1.3.0: an animated move (Open Exercises Dataset) plays its animation, credits the dataset, and honours reduced motion
  await page.goto(srv.url + '#/exercise/Burpees');
  await page.waitForSelector('[data-testid=try-now]');
  const animOk = await page.waitForFunction(() => { const im = document.querySelector('.anim[data-anim="1"] img.loop'); return !!im && im.complete && im.naturalWidth === 432 && /\/exercises\/oed\/Burpees\.webp$/.test(im.src); }, null, { timeout: 5000 }).then(() => true, () => false);
  assert(animOk, 'Burpees animation loads');
  const links = await page.locator('[data-testid=oed-credit] a').evaluateAll((as) => as.map((a) => a.href));
  const hasLink = (u) => links.some((h) => h === u); // exact match, not a substring check
  assert(hasLink('https://github.com/laurentwu/open-exercises-dataset') && hasLink('https://creativecommons.org/licenses/by/4.0/'), 'exercise page credits the dataset: ' + links);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert(await page.waitForFunction(() => !document.querySelector('.anim img.loop') && document.querySelectorAll('.anim:not(.thumb) img.f0, .anim:not(.thumb) img.f1').length === 2, null, { timeout: 4000 }).then(() => true, () => false), 'reduced motion shows the still cross-fade');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForSelector('.anim[data-anim="1"] img.loop');
  log('animated move ok');

  // build a program
  await page.click('[data-testid=tab-programs]');
  await page.click('[data-testid=new-program]');
  await page.fill('[data-testid=program-name]', 'تمرین آزمایشی');
  await page.click('[data-testid=add-exercises]');
  await page.locator('.sheet [data-testid=lib-search]').fill('Pushups');
  await page.locator('.sheet [data-testid=ex-row][data-id="Pushups"]').click();
  await page.locator('.sheet [data-testid=lib-search]').fill('plank');
  await page.locator('.sheet [data-testid=ex-row][data-id="Plank"]').click();
  await page.click('[data-testid=add-selected]');
  assert((await page.locator('[data-testid=item-editor]').count()) === 2, 'two items');
  // make it short: 2 sets each
  for (const ed of await page.locator('[data-testid=item-editor]').all()) await ed.locator('.stepper').first().locator('button').first().click();
  await page.click('[data-testid=day-0]');
  await page.click('[data-testid=save-program]');
  await page.waitForSelector('[data-testid=start-workout]');
  log('program saved');

  // 1.4.0: turn on the voice guide (Persian: bundled Piper clips, no device text-to-speech needed)
  const voiceReqs = [];
  page.on('response', (r) => /\/voice\/fa\//.test(r.url()) && voiceReqs.push(`${r.status()} ${r.url().replace(/^.*\/voice\//, '')}`));
  const programUrl = page.url();
  await page.click('[data-testid=tab-settings]');
  await page.locator('[role=switch][aria-label="راهنمای صوتی"]').click();
  await page.locator('[data-testid=voice-credit]').waitFor();
  const vlinks = await page.locator('[data-testid=voice-credit] a').evaluateAll((as) => as.map((a) => a.href));
  assert(vlinks.some((h) => h.includes('piper1-gpl')) && vlinks.some((h) => h.includes('fa_IR/amir/medium')) && vlinks.some((h) => h.includes('publicdomain/zero')), 'About credits Piper and the voice: ' + vlinks);
  await page.goto(programUrl);
  await page.waitForSelector('[data-testid=start-workout]');

  // run the workout
  await page.click('[data-testid=start-workout]');
  await page.waitForSelector('[data-testid=player-ready]');
  await page.click('[data-testid=skip-ready]');
  let swapped = false;
  for (let i = 0; i < 200; i += 1) {
    if (await page.locator('[data-testid=player-done]').count()) break;
    if (await page.locator('[data-testid=player-rest]').count()) { await page.click('[data-testid=skip-rest]', { timeout: 3000 }).catch(() => undefined); continue; }
    if (await page.locator('[data-testid=player-work]').count()) {
      const name = await page.textContent('[data-testid=player-name]', { timeout: 3000 }).catch(() => '');
      if (!swapped && name.includes('شنا سوئدی') && !name.includes('شیب')) {
        await page.click('[data-testid=swap]');
        await page.locator('[data-testid=swap-option]').first().click();
        const n2 = await page.textContent('[data-testid=player-name]');
        assert(n2 !== name, 'swap changed the exercise');
        swapped = true;
        log('swapped', name, '→', n2);
      }
      await page.click('[data-testid=done-set]', { timeout: 3000 }).catch(() => undefined);
      continue;
    }
    await page.waitForTimeout(100);
  }
  await page.waitForSelector('[data-testid=player-done]');
  assert(swapped, 'swap was tested');
  log('workout finished');
  await page.waitForTimeout(600);
  const clipsPlayed = await page.evaluate(() => window.__voiceClips.length);
  const oggOk = voiceReqs.filter((r) => /^200 fa\/[pn]\/.+\.ogg$/.test(r)).length;
  assert(voiceReqs.includes('200 fa/manifest.json') && oggOk >= 5 && !voiceReqs.some((r) => !r.startsWith('200')), 'voice clips load: ' + voiceReqs.slice(0, 8));
  assert(clipsPlayed >= 5, 'voice clips are played (decoded Opus): ' + clipsPlayed);
  log('persian voice guide ok', `${oggOk} clips loaded, ${clipsPlayed} played`);
  await page.click('[data-testid=back-home]');
  await page.click('[data-testid=tab-history]');
  await page.waitForSelector('[data-testid=calendar] .d.on', { timeout: 5000 });
  assert((await page.locator('[data-testid=calendar] .d.on').count()) === 1, 'calendar shows today');
  log('history + calendar ok');

  // English + light theme
  await page.click('[data-testid=tab-settings]');
  await page.locator('[data-testid=set-lang] button', { hasText: 'English' }).click();
  await page.locator('[data-testid=set-theme] button', { hasText: 'Light' }).click();
  assert((await page.getAttribute('html', 'dir')) === 'ltr', 'English is LTR');
  assert((await page.getAttribute('html', 'data-theme')) === 'light', 'light theme');
  const about = await page.locator('[data-testid=oed-credit]').first().textContent();
  assert(/Open Exercises Dataset/.test(about) && /Laurent Wu/.test(about) && /CC BY 4\.0/.test(about) && /re-encoded/.test(about), 'About credits the dataset and the changes: ' + about);
  log('english + light ok');

  // backup export + import
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid=export]')]);
  const path = await dl.path();
  const backup = JSON.parse(await readFile(path, 'utf8'));
  assert(backup.kind === 'tamrin-backup' && backup.data.programs.length === 1 && backup.data.sessions.length === 1, 'backup content');
  await page.setInputFiles('[data-testid=import-file]', path);
  await page.click('[data-testid=confirm-yes]');
  await page.waitForTimeout(500);
  log('backup export/import ok');

  // Programs: two tabs; ready-made programs are only copied when the user asks
  const HARK_ID = 'full-body-home-bodyweight';
  await page.goto(srv.url + '#/programs');
  await page.waitForSelector('[data-testid=panel-mine]');
  assert((await page.getAttribute('[data-testid=seg-mine]', 'aria-selected')) === 'true', 'My programs tab is selected by default');
  const mine0 = await count('[data-testid=program-card]', 1);
  assert(mine0 === 1, 'one own program before adding, got ' + mine0);
  await page.click('[data-testid=seg-ready]');
  await page.waitForSelector('[data-testid=panel-ready]');
  assert((await count('[data-testid=program-card]', 0)) === 0, 'ready tab does not list own programs');
  assert((await page.locator('[data-testid=hark-card]').count()) >= 1, 'ready-made programs listed');
  assert((await page.textContent('[data-testid=seg-ready]')).includes('Ready-made programs'), 'ready tab label');
  assert(await page.evaluate(() => [...document.querySelectorAll('[data-testid=programs-seg] button')].every((x) => x.scrollWidth <= x.clientWidth + 1)), 'tab labels fit');
  await page.click('[data-testid=seg-mine]');
  await page.waitForSelector('[data-testid=panel-mine]');
  assert((await count('[data-testid=program-card]', 1)) === 1, 'opening the ready tab adds nothing');
  await page.goto(srv.url + '#/programs/ready');
  assert((await page.locator('[data-testid=hark-card]').count()) === 6, 'six ready-made programs listed');
  await page.click(`[data-testid=hark-card][data-id=${HARK_ID}]`);
  await page.waitForSelector('[data-testid=add-to-mine]');
  assert(page.url().includes('#/hark/' + HARK_ID), 'opened the ready-made program');
  assert((await page.locator('[data-testid=already-mine]').count()) === 0, 'not marked as added yet');
  assert((await page.locator('a[href*="instagram.com"]').count()) === 1, 'source link shown');
  const thumbs = await page.evaluate(async () => Promise.all([...document.querySelectorAll('.main .thumb img')].map((i) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im.naturalWidth > 0); im.onerror = () => ok(false); im.src = i.src; }))));
  assert(thumbs.length === 22 && thumbs.every(Boolean), 'every exercise of both workouts has a frame that loads (' + thumbs.length + ')');
  await page.click('[data-testid=add-to-mine]');
  await page.waitForSelector('[data-testid=panel-mine]');
  assert((await page.getAttribute('[data-testid=seg-mine]', 'aria-selected')) === 'true', 'switched to My programs after adding');
  assert((await page.locator('.toast').count()) >= 1, 'toast after adding');
  assert((await count('[data-testid=program-card]', 2)) === 2, 'copy added to My programs');
  await page.goto(srv.url + '#/hark/' + HARK_ID);
  await page.waitForSelector('[data-testid=already-mine]');
  await page.click('[data-testid=add-to-mine]');
  await page.waitForSelector('[data-testid=panel-mine]');
  assert((await count('[data-testid=program-card]', 3)) === 3, 'another copy can be added');
  log('programs tabs + add to my programs ok');
  // a drawn custom move of the ready-made program
  await page.goto(srv.url + '#/exercise/' + encodeURIComponent('hark:' + HARK_ID + ':pike-push-up'));
  await page.waitForSelector('[data-testid=try-now]');
  assert(await page.waitForFunction(() => { const im = [...(document.querySelector('.anim:not(.thumb)')?.querySelectorAll('img') ?? [])]; return im.length === 2 && im.every((i) => i.complete && i.naturalWidth > 0); }, null, { timeout: 5000 }).then(() => true, () => false), 'custom move frames load');
  assert((await page.locator('ul.dots li').count()) >= 4, 'custom move shows mistakes and tips');
  log('custom move page ok');

  // 1.2.0: a program with home and gym workouts
  const SPLIT = 'home-and-gym-split';
  await page.goto(srv.url + '#/programs/ready');
  await page.waitForSelector('[data-testid=panel-ready]');
  assert((await page.textContent(`[data-testid=hark-card][data-id=${SPLIT}] [data-testid=hark-location]`)).includes('Home + Gym'), 'Home + Gym tag on the ready-made card');
  assert((await page.textContent(`[data-testid=hark-card][data-id=build-at-home-5-day] [data-testid=hark-location]`)).trim() === 'Home', 'Home tag on a home-only program');
  await page.click(`[data-testid=hark-card][data-id=${SPLIT}]`);
  await page.waitForSelector('[data-testid=add-to-mine]');
  const wl = await page.locator('[data-testid=workout-location]').allTextContents();
  assert(wl.length === 8 && wl.filter((x) => x.includes('gym')).length === 4, 'each workout says home or gym: ' + wl.join(' | '));
  const thumbs2 = await page.evaluate(async () => Promise.all([...document.querySelectorAll('.main .thumb img')].map((i) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im.naturalWidth > 0); im.onerror = () => ok(false); im.src = i.src; }))));
  assert(thumbs2.length === 40 && thumbs2.every(Boolean), 'every exercise of the home + gym program has a frame that loads (' + thumbs2.length + ')');
  assert((await page.textContent('.main')).includes('12–15 reps'), 'stated rep ranges are shown');
  for (const id of ['all-muscles-bodyweight', 'build-at-home-5-day', 'home-5-day-challenge', 'dumbbell-fat-loss-5-day']) {
    await page.goto(srv.url + '#/hark/' + id);
    await page.waitForSelector('[data-testid=add-to-mine]');
    const ok = await page.evaluate(async () => Promise.all([...document.querySelectorAll('.main .thumb img')].map((i) => new Promise((r) => { const im = new Image(); im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false); im.src = i.src; }))));
    assert(ok.length >= 25 && ok.every(Boolean), `${id}: every frame loads (${ok.length})`);
  }
  log('home + gym programs ok');

  for (const p of ['home', 'library', 'programs', 'programs/ready', 'hark/full-body-home-bodyweight', 'hark/home-and-gym-split', 'history', 'settings', 'exercise/Goblet_Squat']) {
    await page.goto(srv.url + '#/' + p);
    await page.waitForTimeout(400);
    const o = await overflow();
    assert(o <= 1, `horizontal overflow ${o}px on ${p}`);
  }
  log('no horizontal overflow');
} catch (e) {
  problems.push(String(e.stack || e));
  await page.screenshot({ path: 'e2e-failure.png' }).catch(() => undefined);
}

await browser.close();
await srv.close();
if (problems.length) {
  console.error('E2E FAILED:\n' + problems.join('\n'));
  process.exit(1);
}
console.log('E2E passed');
