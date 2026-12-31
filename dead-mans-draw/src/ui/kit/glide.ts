/**
 * Scrolling while the game is turned by us. Browsers decide which way a swipe goes before our rotation, so a sideways wall does not
 * move under a thumb that goes down the glass. Then, and only then, we drag and let glide ourselves. Otherwise the phone does it better.
 */
import { toGame, viewport } from '../../stage/viewport';

const SLACK = 7;
export function installGlide(root: HTMLElement): void {
  let el: HTMLElement | null = null;
  let id = -1;
  let from = { x: 0, y: 0 };
  let last = { x: 0, y: 0, t: 0 };
  let v = { x: 0, y: 0 };
  let moving = false;
  let swallow = false;
  let frame = 0;
  root.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(frame);
    swallow = false;
    if (!viewport.get().rotated || !(e.target instanceof Element) || e.target.closest('.slide, input, textarea')) return;
    el = e.target.closest<HTMLElement>('.scroll-x, .scroll-y');
    if (!el) return;
    id = e.pointerId;
    from = toGame(e.clientX, e.clientY);
    last = { ...from, t: e.timeStamp };
    v = { x: 0, y: 0 };
    moving = false;
  });
  root.addEventListener('pointermove', (e) => {
    if (!el || e.pointerId !== id) return;
    const at = toGame(e.clientX, e.clientY);
    if (!moving && Math.hypot(at.x - from.x, at.y - from.y) < SLACK) return;
    // From here on it is a push, not a press: whatever was going down comes up again.
    if (!moving) { moving = true; root.dispatchEvent(new PointerEvent('pointercancel')); }
    const dt = Math.max(1, e.timeStamp - last.t);
    el.scrollLeft -= at.x - last.x;
    el.scrollTop -= at.y - last.y;
    v = { x: v.x * 0.6 + ((at.x - last.x) / dt) * 0.4, y: v.y * 0.6 + ((at.y - last.y) / dt) * 0.4 };
    last = { ...at, t: e.timeStamp };
  });
  const release = (e: PointerEvent) => {
    if (!el || e.pointerId !== id) return;
    const box = el;
    el = null;
    if (!moving) return;
    swallow = true;
    let before = performance.now();
    const roll = (now: number) => {
      const dt = Math.min(40, now - before);
      before = now;
      box.scrollLeft -= v.x * dt;
      box.scrollTop -= v.y * dt;
      const k = 0.9975 ** dt;
      v = { x: v.x * k, y: v.y * k };
      if (Math.hypot(v.x, v.y) > 0.03) frame = requestAnimationFrame(roll);
    };
    frame = requestAnimationFrame(roll);
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  // The click that ends a push is not a choice.
  root.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
