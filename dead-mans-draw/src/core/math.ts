// CONTRACT: small maths used everywhere.
export interface Vec { x: number; y: number }
export const TAU = Math.PI * 2;
export const vec = (x = 0, y = 0): Vec => ({ x, y });
export const clamp = (v: number, min = 0, max = 1): number => (v < min ? min : v > max ? max : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number): number => (a === b ? 0 : clamp((v - a) / (b - a)));
export const remap = (v: number, a: number, b: number, c: number, d: number): number => lerp(c, d, invLerp(a, b, v));
export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const rotate = (p: Vec, r: number): Vec => { const c = Math.cos(r); const s = Math.sin(r); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; };
export const deg = (d: number): number => (d * Math.PI) / 180;
/** Shortest way round from a to b. */
export const angleTo = (a: number, b: number): number => ((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI;
/** Frame-rate independent approach: `rate` is roughly how many times per second the gap shrinks to a third. */
export const approach = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);

export const ease = {
  in: (t: number): number => t * t,
  out: (t: number): number => 1 - (1 - t) * (1 - t),
  inOut: (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  outCubic: (t: number): number => 1 - (1 - t) ** 3,
  inCubic: (t: number): number => t ** 3,
  outBack: (t: number): number => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  outElastic: (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin(((t * 10 - 0.75) * TAU) / 3) + 1),
};

/** Damped spring, stable at any step we use. */
export class Spring {
  v = 0;
  constructor(public x = 0, public target = 0, public stiffness = 120, public damping = 14) {}
  step(dt: number): number {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.stiffness * (this.target - this.x) - this.damping * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v: number): void { this.v += v; }
  snap(x: number): void { this.x = x; this.target = x; this.v = 0; }
}

/** Smooth wandering value in -1..1; the same seed always wanders the same way. */
export function wander(t: number, seed = 0): number {
  return (Math.sin(t * 1.0 + seed * 1.7) * 0.5 + Math.sin(t * 2.23 + seed * 4.1) * 0.3 + Math.sin(t * 4.91 + seed * 9.3) * 0.2);
}
