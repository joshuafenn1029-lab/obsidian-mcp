/** The two things the player's thumb talks to: the sights and the iron. Screen space, redrawn every frame. */
import { Container, Graphics } from 'pixi.js';
import { approach, clamp, lerp, TAU, wander, type Vec } from '../core/math';

const BONE = 0xf4ead2;
const DARK = 0x1a1216;

export class Sights {
  readonly root = new Container();
  private readonly g = new Graphics();
  private shown = 0;
  private hot = 0;
  constructor() { this.root.addChild(this.g); }
  /** `radius` in screen pixels: exactly the circle the shot will land in. */
  update(dt: number, at: Vec, radius: number, ready: number, on: boolean): void {
    this.shown = approach(this.shown, ready > 0 ? (ready >= 1 ? 1 : 0.4) : 0, 26, dt);
    this.hot = approach(this.hot, on ? 1 : 0, 18, dt);
    const { g } = this;
    g.clear();
    if (this.shown < 0.02) return;
    g.position.set(at.x, at.y);
    g.alpha = this.shown;
    const r = Math.max(5, radius);
    const thick = 1.6 + this.hot * 0.9;
    for (const [w, c, a] of [[thick + 2.4, DARK, 0.75], [thick, BONE, 1]] as const) {
      // Four arcs, open at the compass points.
      for (let i = 0; i < 4; i++) { const from = (i / 4) * TAU + 0.26; g.moveTo(Math.cos(from) * r, Math.sin(from) * r).arc(0, 0, r, from, from + TAU / 4 - 0.52).stroke({ width: w, color: c, alpha: a, cap: 'round' }); }
      for (let i = 0; i < 4; i++) { const a0 = (i / 4) * TAU; const [x, y] = [Math.cos(a0), Math.sin(a0)]; g.moveTo(x * (r + 3), y * (r + 3)).lineTo(x * (r + 10), y * (r + 10)).stroke({ width: w * 0.9, color: c, alpha: a, cap: 'round' }); }
    }
    g.circle(0, 0, 3).fill({ color: DARK, alpha: 0.8 }).circle(0, 0, 1.9).fill(BONE);
  }
}

export type GripMode = 'idle' | 'held' | 'go' | 'up' | 'spent' | 'fumble';

export class Grip {
  readonly root = new Container();
  private readonly g = new Graphics();
  private t = 0;
  private pos: Vec = { x: 0, y: 0 };
  private show = 0;
  constructor() { this.root.addChild(this.g); }
  update(dt: number, home: Vec, thumb: Vec | null, mode: GripMode, nerve: number, shaking: boolean, size: number): void {
    this.t += dt;
    const want = thumb ?? home;
    const k = thumb ? 40 : 12;
    this.pos = { x: approach(this.pos.x || home.x, want.x, k, dt), y: approach(this.pos.y || home.y, want.y, k, dt) };
    this.show = approach(this.show, mode === 'spent' ? 0.18 : mode === 'up' ? 0.4 : 1, 12, dt);
    const { g } = this;
    g.clear();
    const j = shaking ? 2.4 : 0;
    g.position.set(this.pos.x + wander(this.t * 40, 1) * j, this.pos.y + wander(this.t * 37, 2) * j);
    g.alpha = this.show;
    const pulse = mode === 'idle' ? 1 + Math.sin(this.t * 3.4) * 0.03 : 1;
    const r = size * pulse;
    g.circle(0, 0, r).fill({ color: DARK, alpha: 0.42 });
    g.circle(0, 0, r).stroke({ width: 3, color: mode === 'fumble' ? 0xa3120f : 0xc39a4a, alpha: 0.9 });
    if (mode === 'held') g.moveTo(0, -r - 6).arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(nerve)).stroke({ width: 5, color: nerve >= 1 ? 0xffe0a3 : 0xc39a4a, cap: 'round' });
    // A revolver grip, seen from above.
    const s = size / 46;
    g.poly([-7, -20, 8, -20, 12, -4, 15, 18, 6, 24, -6, 22, -8, 4].map((v) => v * s)).fill({ color: 0x6b4427, alpha: 0.95 }).poly([-9, -26, 10, -26, 10, -19, -9, -19].map((v) => v * s)).fill({ color: 0x8c9094, alpha: 0.95 });
    if (mode === 'go') { const u = (this.t * 2.2) % 1; for (let i = 0; i < 3; i++) { const y = -r - 14 - i * 11 - u * 8; g.moveTo(-9, y + 7).lineTo(0, y).lineTo(9, y + 7).stroke({ width: 4, color: 0xffe0a3, alpha: lerp(1, 0.2, i / 3), cap: 'round', join: 'round' }); } }
  }
}
