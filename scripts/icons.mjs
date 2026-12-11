#!/usr/bin/env node
// Renders the app icons from the logo SVG (same artwork as the Logo component) with Playwright.
// Outputs (committed): public/favicon.svg, public/pwa-192.png, public/pwa-512.png, public/pwa-maskable-512.png,
// public/apple-touch-icon.png, docs/icon-1024.png and android launcher / notification icons.
// Usage: node scripts/icons.mjs   (needs: npx playwright install chromium-headless-shell)
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const MARK = `<g transform="rotate(-32 32 32)" fill="#fff">
  <rect x="12" y="21" width="7" height="22" rx="3"/><rect x="19.5" y="25" width="4.5" height="14" rx="2"/>
  <rect x="23" y="29.5" width="18" height="5" rx="2.5"/><rect x="40" y="25" width="4.5" height="14" rx="2"/>
  <rect x="45" y="21" width="7" height="22" rx="3"/></g>`;
const GRAD = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d39a"/><stop offset="1" stop-color="#0b8f8a"/></linearGradient></defs>`;
export const ROUNDED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${GRAD}<rect width="64" height="64" rx="18" fill="url(#g)"/>${MARK}</svg>`;
const SQUARE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${GRAD}<rect width="64" height="64" fill="url(#g)"/><g transform="translate(9.6 9.6) scale(.7)">${MARK}</g></svg>`;
// Android adaptive icon foreground: transparent, mark inside the 66/108 safe zone
const FOREGROUND = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(26 26) scale(.875)">${MARK}</g></svg>`;
const NOTIF = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(-2 0)">${MARK}</g></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(svg, size, path, bg = 'transparent') {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${bg}">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await writeFile(path, await page.screenshot({ omitBackground: bg === 'transparent', clip: { x: 0, y: 0, width: size, height: size } }));
}

await writeFile('public/favicon.svg', ROUNDED);
await png(ROUNDED, 192, 'public/pwa-192.png');
await png(ROUNDED, 512, 'public/pwa-512.png');
await png(SQUARE, 512, 'public/pwa-maskable-512.png');
await png(SQUARE, 180, 'public/apple-touch-icon.png');
await mkdir('docs', { recursive: true });
await png(ROUNDED, 1024, 'docs/icon-1024.png');

const RES = 'android/app/src/main/res';
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
try {
  for (const [d, k] of Object.entries(dens)) {
    await mkdir(`${RES}/mipmap-${d}`, { recursive: true });
    await png(FOREGROUND, Math.round(108 * k), `${RES}/mipmap-${d}/ic_launcher_foreground.png`);
    await png(ROUNDED, Math.round(48 * k), `${RES}/mipmap-${d}/ic_launcher.png`);
    await png(ROUNDED.replace('rx="18"', 'rx="32"'), Math.round(48 * k), `${RES}/mipmap-${d}/ic_launcher_round.png`);
    await mkdir(`${RES}/drawable-${d}`, { recursive: true });
    await png(NOTIF, Math.round(24 * k), `${RES}/drawable-${d}/ic_stat_tamrin.png`);
  }
} catch (e) {
  console.warn('android icons skipped:', e.message);
}
await browser.close();
console.log('icons written');
