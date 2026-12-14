import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Strict Content-Security-Policy for production builds (dev needs inline scripts for hot reload).
// The app never talks to any server; the only network request is the optional "check for updates"
// (api.github.com), made only when the user taps it. Native builds (`vite build --mode native`, used for the
// Android app): Capacitor injects its bridge as an inline script, so inline scripts are allowed there and no
// service worker is generated.
function cspFor(native: boolean): string {
  return (
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'" +
    (native ? " 'unsafe-inline'" : '') +
    "; connect-src 'self' https://api.github.com; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
  );
}
function csp(native: boolean): Plugin {
  return {
    name: 'tamrin-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${cspFor(native)}" />`)
  };
}

export default defineConfig(({ mode }) => {
  const NATIVE = mode === 'native';
  return {
    base: './',
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    plugins: [
      react(),
      csp(NATIVE),
      VitePWA({
        disable: NATIVE,
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'تمرین – Tamrin',
          short_name: 'تمرین',
          description: 'ورزش در خانه، آفلاین – Offline home workouts',
          lang: 'fa',
          dir: 'rtl',
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#0b1114',
          theme_color: '#0b1114',
          categories: ['health', 'fitness', 'sports'],
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
          ]
        },
        workbox: {
          // the app shell is precached; the ~20 MB of exercise animations and frames and the ~4 MB of Persian voice clips
          // are cached as they are used (or all at once with Settings → "Save all exercise images for offline")
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,webp}'],
          globIgnores: ['exercises/**', 'voice/**'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.includes('/exercises/'),
              handler: 'CacheFirst',
              options: { cacheName: 'tamrin-exercises', expiration: { maxEntries: 2000 } }
            },
            {
              // Persian voice clips + their manifest (the manifest changes with the app version: network first)
              urlPattern: ({ url }) => url.pathname.endsWith('/voice/fa/manifest.json'),
              handler: 'NetworkFirst',
              options: { cacheName: 'tamrin-voice-manifest', networkTimeoutSeconds: 3 }
            },
            {
              urlPattern: ({ url }) => url.pathname.includes('/voice/'),
              handler: 'CacheFirst',
              options: { cacheName: 'tamrin-voice', expiration: { maxEntries: 1500 } }
            }
          ]
        }
      })
    ],
    build: { target: 'es2020', chunkSizeWarningLimit: 900, outDir: NATIVE ? 'dist-native' : 'dist' }
  };
});
