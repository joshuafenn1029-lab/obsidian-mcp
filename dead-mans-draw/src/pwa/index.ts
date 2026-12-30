// CONTRACT: installing, playing offline, and keeping the screen awake.
import { createStore } from '../core/store';

export interface PwaState {
  /** Running from the home screen. */
  installed: boolean;
  /** Everything is on the phone; no connection needed. */
  offline: 'unsupported' | 'loading' | 'ready';
  /** 0-1 while loading. */
  progress: number;
  /** Android and desktop can ask directly; iPhones need the Share menu. */
  canPrompt: boolean;
  ios: boolean;
  /** A newer version is on the phone and will be used at the next start. */
  updated: boolean;
}
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const pwa = createStore<PwaState>({
  installed: typeof matchMedia !== 'undefined' && (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true),
  offline: 'unsupported', progress: 0, canPrompt: false,
  ios: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1),
  updated: false,
});

interface PromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let waiting: PromptEvent | null = null;

export function startPwa(): void {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as PromptEvent; pwa.set({ canPrompt: true }); });
  addEventListener('appinstalled', () => { waiting = null; pwa.set({ canPrompt: false, installed: true }); });
  // Only a built site has a worker. Some hosts (a preview inside another page) refuse one; the game does not mind.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const had = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) pwa.set({ updated: true }); });
  navigator.serviceWorker.addEventListener('message', (e: MessageEvent<{ type?: string; done: number; total: number; missing: number }>) => {
    if (e.data?.type !== 'dmd:offline') return;
    const { done, total, missing } = e.data;
    pwa.set({ progress: total ? done / total : 1, offline: done >= total && !missing ? 'ready' : 'loading' });
  });
  navigator.serviceWorker.register('worker.js').then(async () => {
    pwa.set({ offline: 'loading' });
    const ready = await navigator.serviceWorker.ready;
    ready.active?.postMessage('dmd:fetch-all');
  }).catch(() => {});
}

export async function promptInstall(): Promise<boolean> {
  if (!waiting) return false;
  const e = waiting;
  waiting = null;
  pwa.set({ canPrompt: false });
  await e.prompt();
  return (await e.userChoice).outcome === 'accepted';
}

/** A duel has no touches for seconds at a time; the screen must not dim in the middle of the wait. */
let lock: { release(): Promise<void> } | null = null;
export async function keepAwake(on: boolean): Promise<void> {
  try {
    if (on && !lock) lock = await (navigator as unknown as { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null;
    else if (!on && lock) { const l = lock; lock = null; await l.release(); }
  } catch { lock = null; }
}
