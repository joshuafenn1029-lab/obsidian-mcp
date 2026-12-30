/** A brass rider on a notched rule. Follows the thumb wherever the phone is turned, and the arrow keys. */
import { useRef } from 'preact/hooks';
import { audio } from '../../audio';
import { clamp } from '../../core/math';
import { toGame } from '../../stage/viewport';

export function Slide({ value, set, label, says }: { /** 0-1 */ value: number; set(v: number): void; label: string; says: string }) {
  const el = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const to = (e: PointerEvent) => {
    const r = (el.current as HTMLDivElement).getBoundingClientRect();
    const [a, b] = [toGame(r.left, r.top), toGame(r.right, r.bottom)];
    const left = Math.min(a.x, b.x);
    const v = Math.round(clamp((toGame(e.clientX, e.clientY).x - left) / Math.abs(b.x - a.x)) * 20) / 20;
    if (v !== value) { set(v); audio.play('tick', { volume: 0.5 }); }
  };
  return (
    <div class="slide" ref={el} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={says}
      onPointerDown={(e) => { held.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } to(e); }} onPointerMove={(e) => { if (held.current) to(e); }} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.05 : 0; if (d) { e.preventDefault(); set(clamp(value + d)); } }}>
      <i class="rule" /><i class="rider" style={`left:${value * 100}%`} />
    </div>
  );
}
