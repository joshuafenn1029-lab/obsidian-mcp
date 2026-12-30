/** A sheet of painted material behind whatever it is given. */
import type { AriaRole, ComponentChildren, CSSProperties } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { viewport } from '../../stage/viewport';
import { BLEED, paintSurface, type SurfaceKind, type SurfaceOptions } from '../art/surfaces';
import { textures } from '../art/textures';

/** The last few sheets, so going back to a screen paints nothing. */
const cache = new Map<string, HTMLCanvasElement>();
const KEEP = 14;
function painted(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
  const hit = cache.get(key);
  const canvas = hit ?? make();
  cache.delete(key);
  cache.set(key, canvas);
  for (const old of cache.keys()) { if (cache.size <= KEEP) break; cache.delete(old); }
  return canvas;
}

interface Props extends SurfaceOptions { kind: SurfaceKind; class?: string; style?: CSSProperties | string; children?: ComponentChildren; role?: AriaRole; label?: string }
export function Surface({ kind, class: cls = '', style, children, role, label, ...o }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(o);
  useLayoutEffect(() => {
    const el = box.current as HTMLDivElement;
    const c = canvas.current as HTMLCanvasElement;
    let was = '';
    const paint = () => {
      const v = viewport.get();
      // offsetWidth ignores transforms, so it is right while the sheet is still sliding in and when the phone is upright.
      const [w, h] = [Math.round(el.offsetWidth / v.scale), Math.round(el.offsetHeight / v.scale)];
      if (w < 4 || h < 4) return;
      const scale = v.scale * Math.min(v.dpr, 2);
      const id = `${kind}/${w}x${h}@${scale.toFixed(2)}/${textures.get().arrived}/${key}`;
      if (id === was) return;
      was = id;
      const from = painted(id, () => paintSurface(kind, w, h, scale, o));
      c.width = from.width;
      c.height = from.height;
      c.style.cssText = `left:${-BLEED / 16}rem;top:${-BLEED / 16}rem;width:${(w + BLEED * 2) / 16}rem;height:${(h + BLEED * 2) / 16}rem`;
      c.getContext('2d')?.drawImage(from, 0, 0);
    };
    paint();
    const watch = new ResizeObserver(paint);
    watch.observe(el);
    const off = textures.subscribe(paint);
    return () => { watch.disconnect(); off(); };
  }, [kind, key]);
  return <div ref={box} class={`surface ${kind} ${cls}`} style={style} role={role} aria-label={label}><canvas ref={canvas} class="surface-paint" aria-hidden="true" />{children}</div>;
}
