// CONTRACT: a dressed person on the stage. The paintings come from dress.ts, where they go from figure.ts; this file hangs them on meshes and lights them.
import { CanvasSource, Container, GlProgram, Mesh, MeshGeometry, Shader, Sprite, Texture, UniformGroup } from 'pixi.js';
import type { Appearance } from '../types/appearance';
import type { HitPart, Impact } from '../types/duel';
import type { WeaponLook } from '../types/weapons';
import { BLOOD, INK, lightness, mix } from '../art/color';
import { curve, LIGHT, type P } from '../art/pen';
import { TAU } from '../core/math';
import { Rng } from '../core/rng';
import type { Pose, Solved } from '../rig/skeleton';
import { boxOf, FACE_SHAPES, type Costume, type RegionId } from './costume';
import { dress } from './dress';
import { Figure, type Part } from './figure';
import { GUN_BOX } from './guns';

/** How the place lights its people. Colours are 0xrrggbb. */
export interface SceneLight { tint: number; rim: number; rimStrength: number; shadow: number; shadowAlpha: number }
export const DAYLIGHT: SceneLight = { tint: 0xffffff, rim: 0xffe0a3, rimStrength: 0.5, shadow: 0x241527, shadowAlpha: 0.35 };

export interface CharacterOptions { appearance: Appearance; look: WeaponLook; facing: 1 | -1; /** Texture pixels per unit. */ detail?: number }

const VERTEX = `#version 300 es
in vec2 aPosition; in vec2 aUV; in float aRim;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
out vec2 vUV; out vec2 vAt; out float vRim;
void main() { vUV = aUV; vAt = aPosition; vRim = aRim; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;
// The rim follows the light, not the painting: the derivatives say which way "towards the light" is on this bit of bent cloth.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUV; in vec2 vAt; in float vRim;
uniform sampler2D uTexture; uniform vec4 uColor; uniform vec4 uTint; uniform vec4 uRim; uniform vec4 uFlat; uniform vec4 uPart;
out vec4 finalColor;
void main() {
  vec4 c = texture(uTexture, vUV);
  vec2 ux = dFdx(vUV), uy = dFdy(vUV), px = dFdx(vAt), py = dFdy(vAt);
  if (uPart.z > 0.5 && vUV.y < uPart.x + uPart.y * vUV.x) c = vec4(0.0);
  float det = px.x * py.y - px.y * py.x;
  float rim = 0.0;
  if (uRim.a * vRim > 0.01 && abs(det) > 1e-9) {
    vec2 gx = (ux * py.y - uy * px.y) / det, gy = (uy * px.x - ux * py.x) / det;
    vec2 to = gx * ${LIGHT.x.toFixed(3)} + gy * ${LIGHT.y.toFixed(3)};
    rim = textureLod(uTexture, vUV + to * 0.9, 0.0).a * (1.0 - textureLod(uTexture, vUV + to * 2.7, 0.0).a) * vRim * uRim.a;
    // Black cloth takes less of it, or every coat would look cut out.
    rim *= 0.38 + 0.62 * smoothstep(0.05, 0.5, dot(c.rgb, vec3(0.3, 0.55, 0.15)));
  }
  vec3 rgb = c.rgb * uTint.rgb * uPart.w;
  rgb = mix(rgb, uRim.rgb * c.a, rim);
  rgb = mix(rgb, uFlat.rgb * c.a, uFlat.a);
  finalColor = vec4(rgb, c.a) * uColor;
}`;
let program: GlProgram | null = null;
const rgb = (n: number): [number, number, number] => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

interface Hung { part: Part; mesh: Mesh<MeshGeometry, Shader>; own: UniformGroup }
/** A wound that is still bleeding. `down` is where the ground is, in the region's own space. */
interface Wound { region: RegionId; x: number; y: number; down: { x: number; y: number }; age: number; drawn: number; size: number; seed: number; color: string; dark: string }
const BLEED = 2.6;
const STEPS = 14;

export class CharacterView {
  /** Feet at (0,0). Mirroring for `facing` happens inside. */
  readonly root = new Container();
  private readonly body = new Container();
  private readonly figure: Figure;
  private readonly textures = new Map<RegionId, Texture>();
  private readonly hung: Hung[] = [];
  private readonly look: UniformGroup;
  private wounds: Wound[] = [];
  private gone = false;

  /** Painting a wardrobe takes a moment, so this yields to the browser while it works. */
  static async create(options: CharacterOptions): Promise<CharacterView> {
    return new CharacterView(options, await dress(options.appearance, options.look, options.detail ?? 4));
  }
  private constructor(private readonly options: CharacterOptions, private readonly costume: Costume) {
    this.figure = new Figure(costume.body, costume.hang, (id) => costume.has(id));
    this.look = new UniformGroup({ uTint: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' }, uRim: { value: new Float32Array([1, 0.88, 0.64, 0]), type: 'vec4<f32>' }, uFlat: { value: new Float32Array([0, 0, 0, 0]), type: 'vec4<f32>' } });
    program ??= GlProgram.from({ vertex: VERTEX, fragment: FRAGMENT, name: 'figure' });
    for (const [id, s] of costume.sheets) this.textures.set(id, new Texture({ source: new CanvasSource({ resource: s.canvas, resolution: 1, scaleMode: 'linear', autoGenerateMipmaps: true }) }));
    for (const part of this.figure.parts) {
      const texture = this.textures.get(part.id)!;
      const geometry = new MeshGeometry({ positions: part.pos, uvs: part.grid.uv, indices: new Uint32Array(part.grid.index) });
      geometry.addAttribute('aRim', { buffer: part.rim, format: 'float32', stride: 4, offset: 0 });
      const own = new UniformGroup({ uPart: { value: new Float32Array([0, 0, 0, part.dim]), type: 'vec4<f32>' } });
      const shader = new Shader({ glProgram: program, resources: { uTexture: texture.source, uSampler: texture.source.style, look: this.look, own } });
      const mesh = new Mesh({ geometry, shader, texture }) as Hung['mesh'];
      this.hung.push({ part, mesh, own });
      this.body.addChild(mesh);
    }
    this.body.scale.x = options.facing;
    this.root.addChild(this.body);
    this.light(DAYLIGHT);
    this.setHat(this.figure.hatOn);
  }

  apply(s: Solved, pose: Pose, dt: number, wind: number): void {
    if (this.gone) return;
    this.figure.apply(s, pose, dt, wind);
    for (const { part, mesh } of this.hung) {
      if (mesh.visible !== part.on) mesh.visible = part.on;
      if (part.on) mesh.geometry.getAttribute('aPosition').buffer.update();
    }
    this.bleed(dt);
  }

  /** A bullet hole and blood where it struck, for the rest of the duel. Call after `apply`: it looks for what is drawn there now. */
  wound(hit: Impact, _s: Solved): void {
    const at = hit.part && this.find(hit.part, hit.local);
    if (!at) return;
    const sheet = this.costume.sheets.get(at.id)!;
    const px = sheet.ctx.getImageData(Math.round((at.x - sheet.box.x) * sheet.scale), Math.round((at.y - sheet.box.y) * sheet.scale), 1, 1).data;
    const cloth = hex(((px[0] ?? 90) << 16) | ((px[1] ?? 70) << 8) | (px[2] ?? 60));
    // On dark cloth blood is a wet, darker patch; on a white shirt it is red.
    const k = 1 - lightness(cloth);
    const color = mix(BLOOD, mix(cloth, '#3a0608', 0.75), Math.min(0.72, k * 0.95));
    this.wounds.push({ region: at.id, x: at.x, y: at.y, down: at.down, age: 0, drawn: 0, size: hit.part === 'head' ? 4 : hit.part === 'chest' || hit.part === 'stomach' ? 9.5 : 6.4, seed: (this.costume.seed ^ (hit.shot * 7919)) >>> 0, color, dark: mix(color, INK, 0.45) });
  }
  /** Which painting is under a point of the body, and where on it. */
  private find(part: HitPart, p: { x: number; y: number }): { id: RegionId; x: number; y: number; down: { x: number; y: number } } | null {
    const mine: Partial<Record<HitPart, readonly string[]>> = { head: ['head'], chest: ['trunk'], stomach: ['skirtN', 'trunk'], armN: ['armN', 'handN'], armF: ['armF', 'handF'], legN: ['skirtN', 'legN', 'footN'], legF: ['skirtF', 'legF', 'footF'] };
    const kinds = mine[part];
    if (!kinds) return null;
    let near: { d: number; found: ReturnType<CharacterView['find']> } = { d: Infinity, found: null };
    for (const kind of kinds) for (const { part: q } of [...this.hung].reverse()) {
      if (!q.on || q.id.split('.')[0] !== kind) continue;
      const { pos, grid } = q;
      const { index, rest } = grid;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [index[i]! * 2, index[i + 1]! * 2, index[i + 2]! * 2];
        const [ax, ay, bx, by, cx, cy] = [pos[a]!, pos[a + 1]!, pos[b]!, pos[b + 1]!, pos[c]!, pos[c + 1]!];
        const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (Math.abs(det) < 1e-6) continue;
        const solve = (x: number, y: number): [number, number] => { const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det; const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det; return [rest[a]! + (rest[b]! - rest[a]!) * u + (rest[c]! - rest[a]!) * v, rest[a + 1]! + (rest[b + 1]! - rest[a + 1]!) * u + (rest[c + 1]! - rest[a + 1]!) * v]; };
        const u = ((p.x - ax) * (cy - ay) - (cx - ax) * (p.y - ay)) / det;
        const v = ((bx - ax) * (p.y - ay) - (p.x - ax) * (by - ay)) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const [x, y] = solve(p.x, p.y);
        const spot = this.solid(q.id, x, y);
        if (!spot) continue;
        const d = Math.hypot(spot.x - x, spot.y - y);
        const [gx, gy] = solve(p.x, p.y + 1);
        const l = Math.hypot(gx - x, gy - y) || 1;
        const found = { id: q.id, x: spot.x, y: spot.y, down: { x: (gx - x) / l, y: (gy - y) / l } };
        if (d < 0.01) return found;
        if (d < near.d) near = { d, found };
      }
    }
    return near.found;
  }
  /** The painted point nearest to (x, y) in a region, itself if there is paint. */
  private solid(id: RegionId, x: number, y: number): { x: number; y: number } | null {
    const s = this.costume.sheets.get(id)!;
    const full = (px: number, py: number): boolean => { const cx = Math.round((px - s.box.x) * s.scale); const cy = Math.round((py - s.box.y) * s.scale); return cx >= 0 && cy >= 0 && cx < s.canvas.width && cy < s.canvas.height && (s.ctx.getImageData(cx, cy, 1, 1).data[3] ?? 0) > 120; };
    if (full(x, y)) return { x, y };
    for (const r of [2, 4, 7, 11]) for (let k = 0; k < 8; k++) { const px = x + Math.cos((k / 8) * TAU) * r; const py = y + Math.sin((k / 8) * TAU) * r; if (full(px, py)) return { x: px, y: py }; }
    return null;
  }
  private bleed(dt: number): void {
    for (const w of this.wounds) {
      if (w.drawn >= STEPS) continue;
      w.age += dt;
      const due = Math.min(STEPS, 1 + Math.floor((w.age / BLEED) * STEPS));
      if (due <= w.drawn) continue;
      w.drawn = due;
      // Every expression of a wounded face has the wound.
      const regions = w.region.startsWith('head.') ? FACE_SHAPES.map((f): RegionId => `head.${f}`) : [w.region];
      for (const id of regions) { const s = this.costume.sheets.get(id); if (!s) continue; soak(s.ctx, w, due / STEPS); this.textures.get(id)?.source.update(); }
    }
  }

  setHat(on: boolean): void {
    this.figure.hatOn = on && this.costume.has('hat');
    for (const { part, mesh } of this.hung) if (part.id === 'hat' || part.id === 'shade') mesh.visible = this.figure.hatOn;
    const { back, front } = this.costume.hang.hatLine;
    const box = boxOf('head.calm');
    // Hair over this line is under the hat.
    const at = (x: number): number => back + ((front - back) * (x + 20)) / 44;
    const v0 = (at(box.x) - box.y) / box.h;
    const v1 = (at(box.x + box.w) - box.y) / box.h;
    for (const { part, own } of this.hung) if (part.id.startsWith('head.')) { (own.uniforms as { uPart: Float32Array }).uPart.set([v0, v1 - v0, this.figure.hatOn ? 1 : 0, part.dim]); own.update(); }
  }
  /** A free copy of the hat, drawn around its own middle, for when it leaves without its owner. */
  hatSprite(): Container { return this.loose('hat', 2, -38); }
  gunSprite(): Container { return this.loose('gun', GUN_BOX.x + GUN_BOX.w * 0.35, -2); }
  private loose(id: RegionId, x: number, y: number): Container {
    const out = new Container();
    const texture = this.textures.get(id);
    if (texture) { const { scale, box } = this.costume.sheets.get(id)!; const s = new Sprite(texture); s.scale.set(1 / scale); s.position.set(box.x - x, box.y - y); s.tint = this.tint; out.addChild(s); }
    out.scale.x = this.options.facing;
    return out;
  }
  private tint = 0xffffff;
  light(light: SceneLight): void {
    this.tint = light.tint;
    const u = this.look.uniforms as { uTint: Float32Array; uRim: Float32Array };
    u.uTint.set([...rgb(light.tint), 1]);
    u.uRim.set([...rgb(light.rim), light.rimStrength]);
    this.look.update();
  }
  /** One flat colour for the finishing panel; null puts the person back. */
  silhouette(color: number | null): void { (this.look.uniforms as { uFlat: Float32Array }).uFlat.set(color === null ? [0, 0, 0, 0] : [...rgb(color), 1]); this.look.update(); }
  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    for (const { mesh } of this.hung) { const { geometry, shader } = mesh; mesh.destroy(); geometry.destroy(true); shader?.destroy(); }
    this.root.destroy({ children: true });
    for (const t of this.textures.values()) t.destroy(true);
    this.textures.clear();
    this.costume.destroy();
  }
}

/** One step of a growing stain. Drawn over the last one, only where there is already paint, so it never leaves the cloth. */
function soak(ctx: CanvasRenderingContext2D, w: Wound, k: number): void {
  const rng = new Rng(w.seed);
  const grow = 1 - (1 - k) ** 2;
  const r = w.size * (0.28 + 0.72 * grow);
  const bumps = Array.from({ length: 15 }, (_, i) => rng.range(0.82, 1.1) + (i % 4 === 0 ? rng.range(0, 0.3) : 0));
  const blob = (q: number, color: string, alpha: number): void => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const c = curve(bumps.map((b, i): P => { const a = (i / bumps.length) * TAU; const ex = Math.cos(a) * q * b; const ey = Math.sin(a) * q * b; const sag = 1 + 0.32 * Math.max(0, (ex * w.down.x + ey * w.down.y) / (q || 1)); return [w.x + ex * sag, w.y + ey * sag]; }));
    ctx.beginPath();
    c.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  blob(r, w.color, 0.62);
  blob(r * 0.72, w.color, 0.9);
  blob(r * 0.4, w.dark, 0.75);
  // Drops round it, thrown when it struck.
  ctx.fillStyle = w.color;
  for (let i = 0; i < 7; i++) { const a = rng.next() * TAU; const d = w.size * rng.range(1, 1.9); const q = rng.range(0.35, 1); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(w.x + Math.cos(a) * d, w.y + Math.sin(a) * d, q, q * 0.75, a, 0, TAU); ctx.fill(); }
  // It runs down.
  ctx.strokeStyle = w.color;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.95;
  for (let i = 0; i < 3; i++) {
    const side = rng.range(-0.55, 0.55) * w.size;
    const length = w.size * rng.range(0.9, 2.5) * Math.max(0, (k - 0.25 - i * 0.12) / 0.75);
    const width = rng.range(0.9, 1.8);
    if (length <= 0) continue;
    const x = w.x - w.down.y * side; const y = w.y + w.down.x * side;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w.down.x * (r * 0.6 + length), y + w.down.y * (r * 0.6 + length)); ctx.stroke();
  }
  // The hole itself, with a torn lip.
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#120608';
  ctx.beginPath(); ctx.ellipse(w.x, w.y, 1.5, 1.25, 0.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = w.dark; ctx.lineWidth = 0.6;
  for (let i = 0; i < 6; i++) { const a = rng.next() * TAU; ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 1.3, w.y + Math.sin(a) * 1.2); ctx.lineTo(w.x + Math.cos(a) * rng.range(2, 3.2), w.y + Math.sin(a) * rng.range(1.8, 3)); ctx.stroke(); }
  ctx.restore();
}
