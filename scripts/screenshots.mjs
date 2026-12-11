#!/usr/bin/env node
// README screenshots from the real build: Persian + dark and English + light, phone size, with sample programs and
// three weeks of sample history. Also renders docs/hero.webp and docs/social-preview.png from those screenshots.
// Usage: npm run build && node scripts/screenshots.mjs
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { serve } from './serve.mjs';

const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });
const srv = await serve('../dist/', 4420);
const browser = await chromium.launch();

const today = new Date();
const irDay = (today.getDay() + 1) % 7;
const dayStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function seed(lang) {
  const fa = lang === 'fa';
  const item = (exerciseId, sets, reps, rest = 60, seconds) => (seconds ? { exerciseId, sets, mode: 'time', seconds, rest } : { exerciseId, sets, mode: 'reps', reps, rest });
  const now = Date.now();
  const programs = [
    {
      id: 'p-full', name: fa ? 'تمام‌بدن خانگی' : 'Full body at home', description: fa ? 'سه روز در هفته، با دمبل و وزن بدن' : 'Three days a week, dumbbells and bodyweight',
      warmup: true, cooldown: true, createdAt: now - 5e8, updatedAt: now,
      workouts: [{ id: 'a', name: fa ? 'روز A' : 'Day A', days: [irDay, (irDay + 2) % 7, (irDay + 4) % 7], items: [
        item('Goblet_Squat', 3, 12), item('Pushups', 3, 12), item('One-Arm_Dumbbell_Row', 3, 10), item('Dumbbell_Lunges', 3, 10), item('Plank', 3, 0, 30, 40)
      ] }]
    },
    {
      id: 'p-core', name: fa ? 'شکم و پهلو ۱۵ دقیقه‌ای' : '15-minute core', description: '', warmup: true, cooldown: false, createdAt: now - 4e8, updatedAt: now - 1e8,
      workouts: [{ id: 'a', name: 'A', days: [], items: [item('Crunches', 3, 20, 30), item('Russian_Twist', 3, 20, 30), item('Reverse_Crunch', 3, 15, 30), item('Side_Bridge', 2, 0, 20, 30)] }]
    }
  ];
  const sessions = [];
  const pattern = [1, 3, 4, 6, 8, 10, 11, 13, 15, 16, 18, 20];
  pattern.forEach((back, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back, 18, 30);
    const reps = 8 + Math.floor(i / 2);
    sessions.push({
      id: 's' + i, programId: 'p-full', programName: programs[0].name, workoutId: 'a', startedAt: d.getTime(), endedAt: d.getTime() + 1800e3,
      durationSec: 1500 + (i % 4) * 120, completed: true, day: dayStr(d),
      entries: [
        { exerciseId: 'Goblet_Squat', sets: [12, 12, 10].map((r) => ({ reps: r + Math.floor(i / 3), done: true })) },
        { exerciseId: 'Pushups', sets: [reps + 2, reps, reps - 1].map((r) => ({ reps: r, done: true })) },
        { exerciseId: 'Plank', sets: [30, 35, 40].map((s) => ({ seconds: s + i * 2, done: true })) }
      ]
    });
  });
  return { programs, sessions };
}

async function shoot(lang, scheme) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme, locale: lang === 'fa' ? 'fa-IR' : 'en-US' });
  const page = await ctx.newPage();
  await page.goto(srv.url);
  await page.waitForSelector('[data-testid=onboard-start]');
  if (lang === 'en') await page.locator('[data-testid=lang-seg] button', { hasText: 'English' }).click();
  await page.fill('#ob-name', lang === 'fa' ? 'سپهر' : 'Sepehr');
  await page.click('[data-testid=onboard-start]');
  await page.waitForSelector('[data-testid=tab-home]');
  const data = seed(lang);
  await page.evaluate(async ({ programs, sessions }) => {
    const db = await new Promise((ok, fail) => { const r = indexedDB.open('tamrin'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
    await new Promise((ok, fail) => {
      const tx = db.transaction(['programs', 'sessions', 'kv'], 'readwrite');
      programs.forEach((p) => tx.objectStore('programs').put(p));
      sessions.forEach((s) => tx.objectStore('sessions').put(s));
      tx.oncomplete = ok; tx.onerror = () => fail(tx.error);
    });
    db.close();
  }, data);
  const set = async (hash, wait = 900) => { await page.goto(srv.url + '#/' + hash); await page.reload(); await page.waitForTimeout(wait); };
  const name = (n) => `${OUT}${lang}-${scheme}-${n}.png`;
  await set('home'); await page.screenshot({ path: name('home') });
  await set('library'); await page.screenshot({ path: name('library') });
  await set('exercise/Goblet_Squat', 1400); await page.screenshot({ path: name('exercise') });
  await page.evaluate(() => document.querySelector('.main').scrollTo(0, 700)); await page.waitForTimeout(400); await page.screenshot({ path: name('muscles') });
  await set('history'); await page.screenshot({ path: name('progress') });
  await page.evaluate(() => document.querySelector('.main').scrollTo(0, 520)); await page.waitForTimeout(400); await page.screenshot({ path: name('charts') });
  await set('program/p-full'); await page.screenshot({ path: name('program') });
  await set('programs/ready'); await page.screenshot({ path: name('ready') });
  await set('hark/full-body-home-bodyweight'); await page.screenshot({ path: name('ready-program') });
  await set('settings'); await page.screenshot({ path: name('settings') });
  // player: skip get-ready and the warm-up straight to the first real exercise
  await page.goto(srv.url + '#/play/mine/p-full/a');
  await page.click('[data-testid=skip-ready]');
  for (let i = 0; i < 40; i += 1) {
    const n = await page.textContent('[data-testid=player-name]', { timeout: 2000 }).catch(() => null);
    if (n && /Goblet|گابلت/.test(n)) break;
    if (await page.locator('[data-testid=player-rest]').count()) await page.click('[data-testid=skip-rest]', { timeout: 2000 }).catch(() => undefined);
    else await page.click('[data-testid=skip-step]', { timeout: 2000 }).catch(() => undefined);
  }
  await page.waitForTimeout(900);
  await page.screenshot({ path: name('player') });
  await page.click('[data-testid=done-set]');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: name('rest') });
  await ctx.close();
}

await shoot('fa', 'dark');
await shoot('en', 'light');

// hero banner (README) + social preview (GitHub, 1280×640)
async function banner(path, w, h, lang) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const img = async (f) => 'data:image/png;base64,' + (await readFile(OUT + f)).toString('base64');
  const shots = lang === 'fa'
    ? [await img('fa-dark-player.png'), await img('fa-dark-home.png'), await img('fa-dark-exercise.png')]
    : [await img('en-light-player.png'), await img('en-light-home.png'), await img('en-light-exercise.png')];
  const logo = (await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8'));
  const font = (await readFile(new URL('../node_modules/@fontsource/vazirmatn/files/vazirmatn-arabic-800-normal.woff2', import.meta.url))).toString('base64');
  const font2 = (await readFile(new URL('../node_modules/@fontsource/vazirmatn/files/vazirmatn-latin-800-normal.woff2', import.meta.url))).toString('base64');
  await page.setContent(`<html><head><style>
    @font-face{font-family:V;src:url(data:font/woff2;base64,${font}) format('woff2');unicode-range:U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF}
    @font-face{font-family:V;src:url(data:font/woff2;base64,${font2}) format('woff2')}
    body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:V,sans-serif;color:#fff;
      background:radial-gradient(900px 500px at 80% 10%,rgba(34,211,154,.35),transparent 70%),radial-gradient(700px 500px at 10% 100%,rgba(14,165,163,.35),transparent 70%),#0b1114}
    .wrap{display:flex;align-items:center;height:100%;padding:0 70px;gap:40px;direction:rtl}
    .txt{flex:1} .txt h1{font-size:78px;margin:18px 0 6px;line-height:1.1} .txt p{font-size:27px;margin:0;opacity:.85;line-height:1.6}
    .txt .en{direction:ltr;text-align:right;font-size:22px;opacity:.65;margin-top:14px}
    .phones{display:flex;gap:18px;align-items:center}
    .ph{width:${Math.round(h * 0.34)}px;border-radius:26px;overflow:hidden;border:6px solid #1f2b31;box-shadow:0 20px 50px rgba(0,0,0,.45)}
    .ph img{width:100%;display:block} .ph.mid{transform:translateY(-14px) scale(1.06)}
    .logo svg{width:92px;height:92px}
  </style></head><body><div class="wrap">
    <div class="txt"><div class="logo">${logo}</div><h1>تمرین</h1><p>ورزش در خانه، بدون اینترنت.<br>۳۵۷ حرکت با انیمیشن، برنامه‌ی دلخواه، پخش تمرین.</p>
      <p class="en">Tamrin – home workouts, fully offline</p></div>
    <div class="phones"><div class="ph"><img src="${shots[2]}"></div><div class="ph mid"><img src="${shots[1]}"></div><div class="ph"><img src="${shots[0]}"></div></div>
  </div></body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path });
  await page.close();
}
await banner(new URL('../docs/hero.png', import.meta.url).pathname, 1600, 800, 'fa');
await banner(new URL('../docs/social-preview.png', import.meta.url).pathname, 1280, 640, 'fa');

await browser.close();
await srv.close();

// compact WebP copies for the README (the PNGs are deleted, social preview stays PNG for GitHub)
for (const f of (await import('node:fs')).readdirSync(OUT).filter((x) => x.endsWith('.png'))) {
  execFileSync('convert', [OUT + f, '-quality', '80', OUT + f.replace('.png', '.webp')]);
  await rm(OUT + f);
}
execFileSync('convert', [new URL('../docs/hero.png', import.meta.url).pathname, '-quality', '85', new URL('../docs/hero.webp', import.meta.url).pathname]);
await rm(new URL('../docs/hero.png', import.meta.url).pathname);
console.log('screenshots written to docs/screenshots/, docs/hero.webp, docs/social-preview.png');
