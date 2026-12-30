/**
 * How a press feels, in one place. Anything with `data-press` goes down in the same frame the thumb lands, makes its sound when
 * it was meant (not when a scroll begins on it), and shakes its head when it cannot be done.
 */
import { audio } from '../../audio';
import type { Cue } from '../../audio/cues';
import { systems } from '../../systems';

const find = (e: Event): HTMLElement | null => (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-press]') : null);
export function buzz(pattern: number | number[]): void {
  try { if (systems.settings().haptics) navigator.vibrate?.(pattern); } catch { /* no motor, or nothing loaded yet */ }
}
export function refuse(el: Element): void {
  audio.play('ui.deny');
  buzz([12, 40, 12]);
  el.classList.remove('refused');
  // Reading the layout restarts the animation when somebody insists.
  void (el as HTMLElement).offsetWidth;
  el.classList.add('refused');
}
export function installPress(root: HTMLElement): void {
  let down: HTMLElement | null = null;
  const lift = () => { down?.classList.remove('down'); down = null; };
  root.addEventListener('pointerdown', (e) => { lift(); down = find(e); if (down && down.getAttribute('aria-disabled') !== 'true') { down.classList.add('down'); buzz(6); } });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) root.addEventListener(type, lift);
  root.addEventListener('click', (e) => {
    const el = find(e);
    if (!el) return;
    if (el.getAttribute('aria-disabled') === 'true') { e.stopPropagation(); e.preventDefault(); refuse(el); return; }
    const cue = el.dataset.cue ?? 'ui.tap';
    if (cue !== 'none') audio.play(cue as Cue);
  }, true);
}
