/**
 * The two things the player's thumb talks to: the sights and the iron. Screen space.
 * Both are painted once, into textures, and only moved, turned, tinted and faded after that. The circle itself is the exception: it is
 * the truth about where the bullet can land, so its lines are redrawn at the right size instead of being stretched.
 */
import { CanvasSource, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { INK, mix, tone } from '../art/color';
import { curve, ellipse, Pen, sheet, type P } from '../art/pen';
import { approach, clamp, lerp, TAU, wander, type Vec } from '../core/math';

const BONE = 0xfff4da;
const EMBER = 0xffc65c;
const DARK = 0x1a1216;

/** Paintings are shared by every duel and never freed: together they are smaller than one coat. */
const painted = new Map<string, Texture>();
function paint(name: string, size: number, draw: (pen: Pen) => void): Texture {
  let t = painted.get(name);
  if (!t) {
    const s = sheet(size, size, 3, size / 2, size / 2);
    draw(new Pen(s.ctx, 7));
    t = new Texture({ source: new CanvasSource({ resource: s.canvas, resolution: 3 }) });
    painted.set(name, t);
  }
  return t;
}
const put = (t: Texture): Sprite => { const s = new Sprite(t); s.anchor.set(0.5); return s; };

/** A front sight: the bright post between its dark notch, seen end on. Pale metal, inked all round, so it holds on snow and on a mine at night. */
const post = (): Texture => paint('post', 24, (pen) => {
  const shape: P[] = [[-2.1, -6, 1], [2.1, -6, 1], [1.1, 4.4], [0, 7.4, 1], [-1.1, 4.4]];
  pen.contour(shape, 5.2, { color: INK });
  pen.form(shape, tone('#efe2c2', 0.6), { depth: 1.1, outline: 0.7, rim: 0.4 });
});
const pip = (): Texture => paint('pip', 16, (pen) => { pen.fill(ellipse(0, 0, 4.4, 4.4), INK, 0.85); pen.fill(ellipse(0, 0, 2.5, 2.5), '#fff4da'); });

export class Sights {
  readonly root = new Container();
  private readonly ring = new Graphics();
  private readonly posts = Array.from({ length: 4 }, () => put(post()));
  private readonly dot = put(pip());
  private shown = 0;
  private hot = 0;
  /** Smallest the circle has been, and for how long it has not got smaller. */
  private low = 0;
  private still = 0;
  private set = 0;
  private snap = 0;
  constructor() { this.root.addChild(this.ring, ...this.posts, this.dot); this.root.visible = false; }

  /** `radius` in screen pixels: exactly the circle the shot will land in. */
  update(dt: number, at: Vec, radius: number, ready: number, on: boolean): void {
    this.shown = approach(this.shown, ready > 0 ? (ready >= 1 ? 1 : 0.35 + ready * 0.4) : 0, ready > 0 ? 24 : 34, dt);
    this.hot = approach(this.hot, on && ready >= 1 ? 1 : 0, 18, dt);
    this.root.visible = this.shown > 0.02;
    if (!this.root.visible) { this.still = this.set = this.snap = this.low = 0; return; }
    // Settled: the circle has stopped shrinking. It says so once, with a snap, and stays lit until the thumb really disturbs it.
    if (ready < 1 || this.low === 0 || radius > this.low * 1.25 || radius < this.low * 0.985) { this.low = radius; this.still = 0; } else this.still += dt;
    const settled = ready >= 1 && this.still > 0.08;
    if (settled && this.set < 0.05) this.snap = 1;
    this.set = approach(this.set, settled ? 1 : 0, settled ? 30 : 12, dt);
    this.snap = Math.max(0, this.snap - dt * 4.5);

    const { ring, set, hot } = this;
    const r = Math.max(4, radius);
    const color = set > 0.5 ? EMBER : BONE;
    this.root.position.set(at.x, at.y);
    this.root.alpha = this.shown;
    ring.clear();
    // Outside the line it is ink, on the line it is light: one of the two is always visible.
    const wide = lerp(1.7, 2.6, set) + hot * 0.5;
    const gap = lerp(0.3, 0, set);
    const arcs = (w: number, c: number, a: number) => { for (let i = 0; i < 4; i++) { const from = (i / 4) * TAU + gap; ring.moveTo(Math.cos(from) * r, Math.sin(from) * r).arc(0, 0, r, from, from + TAU / 4 - gap * 2); } ring.stroke({ width: w, color: c, alpha: a, cap: set > 0.9 ? 'butt' : 'round' }); };
    if (hot > 0.05) ring.circle(0, 0, r).fill({ color, alpha: 0.1 * hot });
    arcs(wide + 3.4, DARK, 0.8);
    arcs(wide, color, 1);
    if (this.snap > 0) ring.circle(0, 0, r + (1 - this.snap) * 16).stroke({ width: 2.4 * this.snap, color: EMBER, alpha: this.snap });
    // The posts close in with the circle and stand off it by a hair.
    this.posts.forEach((p, i) => { const a = (i / 4) * TAU - Math.PI / 2; const k = clamp(0.4 + r / 45, 0.5, 1); const d = r + 8.5 * k + (1 - set) * 3; p.scale.set(k); p.position.set(Math.cos(a) * d, Math.sin(a) * d); p.rotation = a + Math.PI / 2; p.tint = set > 0.5 ? 0xffe2a8 : 0xffffff; });
    this.dot.scale.set((0.8 + hot * 0.35) * clamp(0.4 + r / 30, 0.6, 1));
  }
}

export type GripMode = 'idle' | 'held' | 'go' | 'up' | 'spent' | 'fumble';

/** The disc: a plate of blued steel in a brass rim, worn where thumbs go, and the grip of a revolver on it. 100 units across. */
const plate = (): Texture => paint('plate', 116, (pen) => {
  const brass = tone('#b98d3f', 0.7);
  const steel = tone('#3a3236', 0.4);
  const { ctx } = pen;
  pen.fill(ellipse(1.5, 3, 53, 53, 0, 72), INK, 0.45);
  pen.form(ellipse(0, 0, 50, 50, 0, 96), brass, { depth: 4, core: 1.8, outline: 2.6, rim: 1.3 });
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; pen.line([[Math.cos(a) * 45.2, Math.sin(a) * 45.2], [Math.cos(a) * 48.6, Math.sin(a) * 48.6]], 0.7, { color: brass.line, alpha: 0.75, wobble: 0 }); }
  pen.form(ellipse(0, 0, 43.5, 43.5, 0, 90), steel, { depth: -3, core: -1.4, outline: 1.8, rim: 0 });
  pen.inside(ellipse(0, 0, 42, 42, 0, 60), () => {
    // Scrollwork round the edge, rubbed away towards the middle.
    for (let i = 0; i < 10; i++) {
      ctx.save(); ctx.rotate((i / 10) * TAU); ctx.translate(0, -34);
      const s = i % 2 ? 1 : -1;
      const swirl = Array.from({ length: 16 }, (_, k): P => { const u = k / 15; const a = s * (u * TAU * 1.25 + 0.4); const d = 6.2 * (1 - u * 0.8); return [Math.cos(a) * d, Math.sin(a) * d]; });
      pen.line(curve(swirl, false, 0.5, 0.6), 1, { color: brass.shade, alpha: 0.95 });
      pen.line([[-9, 3], [-5, 5.6], [0, 6.2]], 0.9, { color: brass.shade, alpha: 0.9 });
      ctx.restore();
    }
    pen.fill(ellipse(-2, 4, 25, 26), steel.light, 0.35);
    pen.hatch({ x: -40, y: -40, w: 80, h: 80 }, { angle: 0.7, gap: 3.4, w: 0.5, color: steel.rim, alpha: 0.18, length: 0.5, loose: 0.8 });
    pen.grain({ x: -42, y: -42, w: 84, h: 84 }, 160, '#120c10', 0.4, 1);
  });
});
const handle = (): Texture => paint('handle', 116, (pen) => {
  const wood = tone('#7a4a2a', 0.4);
  const steel = tone('#8c9094', 0.7);
  const brass = tone('#c39a4a', 0.7);
  const grip = curve([[-8, -9, 1], [8, -10, 1], [10.5, -3], [13, 9], [18, 21], [18.5, 29, 1], [-3, 31, 1], [-4.5, 24], [-6, 12], [-9.5, 0]]);
  pen.fill(ellipse(6, 27, 20, 9), INK, 0.4);
  // Hammer, frame and the back of the cylinder, as you see them when you look down at your own hip.
  pen.form([[-5, -26, 1], [-3, -34], [3.5, -35.5], [6, -27, 1]], steel, { depth: 2, outline: 1.6, rim: 0.7 });
  for (const y of [-33, -31, -29]) pen.line([[-2.6, y], [4, y - 0.6]], 0.8, { color: steel.line });
  pen.form([[-13, -23], [-9, -28], [9, -29], [14, -23], [13, -12], [8, -8, 1], [-9, -7, 1], [-13, -13]], steel, { depth: 3, outline: 2, rim: 0.8 });
  pen.line([[-8, -24.5], [8, -25.4]], 1.6, { color: steel.rim, wobble: 0 }); pen.line([[-9, -21.8], [10, -22.8]], 1.3, { color: steel.deep, wobble: 0 });
  pen.form(grip, wood, { depth: 4, core: 1.9, outline: 2.2, rim: 1 });
  pen.inside(grip, () => { for (let i = 0; i < 8; i++) pen.line([[-8 + i * 2.6, -10], [-5 + i * 2.6, 6], [1 + i * 2.5, 20], [2 + i * 2.6, 33]], 0.75, { color: i % 3 ? wood.deep : wood.light, alpha: 0.7 }); pen.line([[6, -7], [8.6, 6], [13.4, 20]], 1.8, { color: wood.rim, alpha: 0.75 }); });
  pen.form([[-3.4, 27, 1], [18.6, 25, 1], [19, 30, 1], [-3, 32.4, 1]], brass, { depth: 1.2, outline: 1.4, rim: 0.6 });
  pen.form(ellipse(3, 9, 3.6, 3.6), brass, { depth: 1, outline: 1.2, rim: 0.6 });
  pen.line([[0.8, 9.8], [5.2, 8.2]], 0.9, { color: brass.line, wobble: 0 });
});
/** Pull up: three strokes of a brush, one shape, drawn three times above each other. */
const chevron = (): Texture => paint('chevron', 44, (pen) => { const c: P[] = [[-17, 9, 1], [0, -8, 1], [17, 9, 1], [13, 13, 1], [0, 0.5, 1], [-13, 13, 1]]; pen.contour(c, 6, { color: INK }); pen.fill(c, '#ffd27a'); pen.line([[-14, 8], [0, -5.4], [14, 8]], 1.6, { color: '#fff4da' }); });
/** A crack across the plate, for a hand that slipped. */
const crack = (): Texture => paint('crack', 116, (pen) => { for (const pts of [[[-40, -18], [-20, -6], [-12, -14], [6, 4], [16, -2], [41, 14]], [[-12, -14], [-6, -30], [-14, -42]], [[6, 4], [2, 20], [12, 42]]] as P[][]) { const sharp = pts.map(([x, y]): P => [x, y, 1]); pen.line(sharp, 7, { color: INK, wobble: 0.4, taper: [0.3, 0.1] }); pen.line(sharp, 3, { color: mix('#c81e17', '#ff8a5a', 0.2), wobble: 0.5, taper: [0.3, 0.1] }); } });

export class Grip {
  readonly root = new Container();
  private readonly nerve = new Graphics();
  private readonly plate = put(plate());
  private readonly handle = put(handle());
  private readonly crack = put(crack());
  private readonly up = Array.from({ length: 3 }, () => put(chevron()));
  private t = 0;
  private pos: Vec | null = null;
  private show = 0;
  private lit = 0;
  private hurt = 0;
  private press = 0;
  constructor() { this.root.addChild(this.nerve, this.plate, this.handle, this.crack, ...this.up); }

  update(dt: number, home: Vec, thumb: Vec | null, mode: GripMode, nerve: number, shaking: boolean, size: number): void {
    this.t += dt;
    const want = thumb ?? home;
    const from = this.pos ?? home;
    const pos = this.pos = { x: approach(from.x, want.x, thumb ? 40 : 12, dt), y: approach(from.y, want.y, thumb ? 40 : 12, dt) };
    const steady = mode === 'held' && nerve >= 1;
    this.show = approach(this.show, mode === 'spent' ? 0.28 : mode === 'up' ? 0.4 : 1, 12, dt);
    this.lit = approach(this.lit, steady || mode === 'go' ? 1 : 0, steady ? 24 : 10, dt);
    this.hurt = approach(this.hurt, mode === 'fumble' ? 1 : 0, mode === 'fumble' ? 40 : 7, dt);
    this.press = approach(this.press, mode === 'held' || mode === 'go' ? 1 : 0, 26, dt);

    const tremble = shaking ? lerp(4.5, 2, clamp(nerve)) : this.hurt * 3;
    this.root.position.set(pos.x + wander(this.t * 46, 1) * tremble, pos.y + wander(this.t * 41, 2) * tremble);
    this.root.alpha = this.show;
    // Breathing while it waits to be gripped, pushed in once it is.
    const k = (size / 50) * (mode === 'idle' ? 1 + Math.sin(this.t * 3.2) * 0.035 : 1) * (1 - this.press * 0.05);
    for (const s of [this.plate, this.handle, this.crack]) s.scale.set(k);
    this.handle.rotation = (shaking ? wander(this.t * 38, 5) * 0.09 : 0) - this.hurt * 0.42;
    this.handle.y = this.hurt * size * 0.12;
    this.plate.tint = this.hurt > 0.4 ? 0xe08a74 : mode === 'spent' ? 0x9a9298 : 0xffffff;
    this.crack.alpha = this.hurt;

    // The nerve: a track round the rim that fills, burns while the hand is steady, and falls to pieces when it starts to shake.
    const g = this.nerve;
    g.clear();
    const r = size * 1.17;
    const top = -Math.PI / 2;
    const track = () => { g.circle(0, 0, r).stroke({ width: size * 0.2, color: DARK, alpha: 0.62 }); };
    if (mode === 'held' && shaking) {
      track();
      for (let i = 0; i < 18; i++) { if (i / 18 > nerve) break; const a = top + (i / 18) * TAU + wander(this.t * 30, i) * 0.07; const q = r + wander(this.t * 34, i + 40) * size * 0.05; g.moveTo(Math.cos(a) * q, Math.sin(a) * q).arc(0, 0, q, a, a + 0.2).stroke({ width: size * 0.12, color: i % 2 ? 0xd8542a : 0xffa04a }); }
    } else if (mode === 'held') {
      track();
      if (this.lit > 0.02) g.circle(0, 0, r).stroke({ width: size * (0.34 + Math.sin(this.t * 9) * 0.03), color: 0xffb443, alpha: 0.4 * this.lit });
      if (nerve > 0) g.moveTo(0, -r).arc(0, 0, r, top, top + TAU * Math.min(0.9999, clamp(nerve))).stroke({ width: size * lerp(0.11, 0.15, this.lit), color: steady ? 0xffe9b0 : 0xd39a3e, cap: steady ? 'butt' : 'round' });
    } else if (mode === 'go') {
      const u = (this.t * 3) % 1;
      g.circle(0, 0, r + u * size * 0.5).stroke({ width: size * 0.14 * (1 - u) + 1, color: 0xffd27a, alpha: 1 - u });
      g.circle(0, 0, r).stroke({ width: size * 0.16, color: DARK, alpha: 0.7 }).circle(0, 0, r).stroke({ width: size * 0.1, color: 0xffe9b0 });
    }
    this.up.forEach((c, i) => {
      c.visible = mode === 'go';
      const u = (this.t * 2.4 + i / 3) % 1;
      c.position.set(0, -r - size * (0.45 + u * 1.25));
      c.alpha = Math.sin(u * Math.PI);
      c.scale.set((size / 40) * lerp(0.75, 1.05, u));
    });
  }
}
