// The Android app (Capacitor) loads the same built web app from local files.
// Builds made with `npm run build:native` set VITE_TARGET=native: no service worker, no PWA install UI.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

export const NATIVE_BUILD = import.meta.env.VITE_TARGET === 'native';
export const isNative = (): boolean => Capacitor.isNativePlatform();

/** Match the Android system bar icons to the app theme. */
export async function setNativeTheme(dark: boolean): Promise<void> {
  if (!isNative()) return;
  try {
    await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  } catch {
    /* older shell: ignore */
  }
}

/** Android back: close an open sheet first, then go back, and exit only from the home page. */
export async function initNativeBack(): Promise<void> {
  if (!isNative()) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', ({ canGoBack }) => {
    if (document.querySelector('[role="dialog"]')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return;
    }
    const page = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    if (page === '' || page === 'home') App.exitApp();
    else if (page.startsWith('play')) window.dispatchEvent(new CustomEvent('tamrin:back'));
    else if (canGoBack) window.history.back();
    else window.location.hash = '#/home';
  });
}

/** Open a link in the system browser (Android) or a new tab (web). */
export function openExternal(url: string): void {
  if (!/^https:\/\//.test(url)) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}
