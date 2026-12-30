// CONTRACT: how big the game is, and which way up.
//
// The game is always landscape. A phone held upright (or with rotation lock on: iOS ignores the manifest's orientation) gets
// the whole game turned by 90 degrees, so turning the phone is all it ever takes. Everything inside #game uses GAME
// coordinates; `toGame` converts pointer positions. Sizes in CSS are in rem: 1rem is 16px on a 844x390 screen and scales with it.
import { clamp, type Vec } from '../core/math';
import { createStore } from '../core/store';

export interface Viewport {
  w: number; h: number;
  /** Turned by us because the phone is upright. */
  rotated: boolean;
  /** 1 on a 844x390 phone. */
  scale: number;
  dpr: number;
  safe: { left: number; right: number; top: number; bottom: number };
}
export const viewport = createStore<Viewport>({ w: 844, h: 390, rotated: false, scale: 1, dpr: 1, safe: { left: 0, right: 0, top: 0, bottom: 0 } });

let probe: HTMLElement | null = null;
function insets(): { l: number; r: number; t: number; b: number } {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
  }
  const c = getComputedStyle(probe);
  const n = (v: string) => parseFloat(v) || 0;
  return { l: n(c.paddingLeft), r: n(c.paddingRight), t: n(c.paddingTop), b: n(c.paddingBottom) };
}

/**
 * The room we really have. From the home screen iOS now and then reports a height that leaves out the status bar until the
 * phone is turned once; there the game owns the whole screen, so the screen's own size is the truth.
 */
function room(): { iw: number; ih: number } {
  const iw = window.innerWidth;
  const ih = Math.max(window.innerHeight, document.documentElement.clientHeight);
  if ((navigator as { standalone?: boolean }).standalone === true) {
    const [short, long] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
    if (iw === short && ih < long && long - ih < 80) return { iw, ih: long };
    if (iw === long && ih < short && short - ih < 80) return { iw, ih: short };
  }
  return { iw, ih };
}

export function layout(): void {
  const game = document.getElementById('game');
  if (!game) return;
  const { iw, ih } = room();
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const rotated = touch && ih > iw;
  const i = insets();
  let w = rotated ? ih : iw;
  let h = rotated ? iw : ih;
  // A tall desktop window gets a letterbox instead of a stretched game.
  if (!rotated && w / h < 1.25) h = Math.round(w / 1.25);
  const safe = rotated ? { left: i.t, right: i.b, top: i.r, bottom: i.l } : { left: i.l, right: i.r, top: i.t, bottom: i.b };
  const scale = clamp(Math.min(w / 844, h / 390), 0.68, 2.2);
  const style = game.style;
  style.width = `${w}px`;
  style.height = `${h}px`;
  style.transformOrigin = '0 0';
  style.transform = rotated ? `translate(${iw}px, 0) rotate(90deg)` : h < ih ? `translate(0, ${Math.round((ih - h) / 2)}px)` : '';
  document.documentElement.style.fontSize = `${16 * scale}px`;
  for (const side of ['left', 'right', 'top', 'bottom'] as const) game.style.setProperty(`--safe-${side}`, `${safe[side]}px`);
  game.dataset.rotated = String(rotated);
  viewport.set({ w, h, rotated, scale, dpr: Math.min(3, window.devicePixelRatio || 1), safe });
}

/** A pointer position in game coordinates. */
export function toGame(clientX: number, clientY: number): Vec {
  const { rotated } = viewport.get();
  if (rotated) return { x: clientY, y: window.innerWidth - clientX };
  const top = document.getElementById('game')?.getBoundingClientRect().top ?? 0;
  return { x: clientX, y: clientY - top };
}

export function watchViewport(): void {
  layout();
  let queued = 0;
  const again = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(layout); };
  window.addEventListener('resize', again);
  // iOS reports the old size for a moment after turning.
  window.addEventListener('orientationchange', () => { again(); setTimeout(layout, 120); setTimeout(layout, 500); });
  window.visualViewport?.addEventListener('resize', again);
}
