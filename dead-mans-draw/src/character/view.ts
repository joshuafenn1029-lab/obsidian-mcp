// CONTRACT: a dressed person on the stage. Placeholder drawing until the character artist replaces the insides.
import { Container, Graphics } from 'pixi.js';
import type { Appearance } from '../types/appearance';
import type { Impact } from '../types/duel';
import type { WeaponLook } from '../types/weapons';
import { itemById } from '../content/items';
import { fromBone, type BoneId, type Pose, type Solved } from '../rig/skeleton';
import { muzzleOffset } from '../rig/hit';

/** How the place lights its people. Colours are 0xrrggbb. */
export interface SceneLight { tint: number; rim: number; rimStrength: number; shadow: number; shadowAlpha: number }
export const DAYLIGHT: SceneLight = { tint: 0xffffff, rim: 0xffe0a3, rimStrength: 0.5, shadow: 0x241527, shadowAlpha: 0.35 };

export interface CharacterOptions { appearance: Appearance; look: WeaponLook; facing: 1 | -1; /** Texture pixels per unit. */ detail?: number }

export class CharacterView {
  /** Feet at (0,0). Mirroring for `facing` happens inside. */
  readonly root = new Container();
  private readonly body = new Container();
  private readonly g = new Graphics();
  private hat = true;
  private fill: number | null = null;
  private wounds: { bone: BoneId; x: number; y: number }[] = [];

  /** Painting a wardrobe takes a moment, so this yields to the browser while it works. */
  static async create(options: CharacterOptions): Promise<CharacterView> { return new CharacterView(options); }
  private constructor(private readonly options: CharacterOptions) {
    this.body.scale.x = options.facing;
    this.body.addChild(this.g);
    this.root.addChild(this.body);
    this.hat = Boolean(options.appearance.items.hat);
  }

  apply(s: Solved, pose: Pose, _dt: number, _wind: number): void {
    const { g } = this;
    const items = this.options.appearance.items;
    const color = (id: string | undefined, fallback: string): number => this.fill ?? parseInt((itemById(id ?? '')?.colors[0] ?? fallback).slice(1), 16);
    const skin = this.fill ?? 0xc98f66;
    g.clear();
    const limb = (a: BoneId, b: BoneId, w: number, c: number) => g.moveTo(s[a].x, s[a].y).lineTo(s[b].x, s[b].y).stroke({ width: w, color: c, cap: 'round' });
    const pants = color(items.pants, '#6a4c33');
    const shirt = color(items.coat ?? items.vest ?? items.shirt, '#e6dcc4');
    const sleeve = color(items.coat ?? items.shirt, '#e6dcc4');
    const boots = color(items.boots, '#5a3e29');
    const arm = (n: 'N' | 'F') => { limb(`arm${n}1`, `arm${n}2`, 15, sleeve); limb(`arm${n}2`, `hand${n}`, 12, sleeve); const h = fromBone(s, `hand${n}`, { x: 0, y: 6 }); g.circle(h.x, h.y, 6).fill(skin); if (pose.gun === `hand${n}`) { const a = fromBone(s, `hand${n}`, { x: -4, y: 6 }); const b = fromBone(s, `hand${n}`, muzzleOffset(this.options.look.barrel)); g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 5, color: this.fill ?? 0x3c3f44, cap: 'square' }); } };
    const leg = (n: 'N' | 'F') => { limb(`leg${n}1`, `leg${n}2`, 20, pants); limb(`leg${n}2`, `foot${n}`, 15, boots); const a = fromBone(s, `foot${n}`, { x: -2, y: 5 }); const b = fromBone(s, `foot${n}`, { x: 15, y: 6 }); g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 8, color: boots, cap: 'round' }); };
    arm('F'); leg('F'); leg('N');
    limb('pelvis', 'spine', 36, pants); limb('spine', 'chest', 38, shirt);
    const neck = fromBone(s, 'chest', { x: 1, y: -26 });
    g.moveTo(s.chest.x, s.chest.y).lineTo(neck.x, neck.y).stroke({ width: 42, color: shirt, cap: 'round' });
    const head = fromBone(s, 'head', { x: 4, y: -17 });
    g.ellipse(head.x, head.y, 14, 17).fill(skin);
    if (this.hat) { const c = color(items.hat, '#7a5230'); const a = fromBone(s, 'head', { x: -20, y: -30 }); const b = fromBone(s, 'head', { x: 27, y: -30 }); const t = fromBone(s, 'head', { x: 3, y: -42 }); g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 6, color: c, cap: 'round' }); g.circle(t.x, t.y, 13).fill(c); }
    arm('N');
    if (this.fill === null) for (const w of this.wounds) { const p = fromBone(s, w.bone, w); g.circle(p.x, p.y, 4).fill(0xa3120f); }
  }
  /** A bullet hole and blood where it struck, for the rest of the duel. */
  wound(hit: Impact, s: Solved): void {
    const bones: Partial<Record<NonNullable<Impact['part']>, BoneId>> = { head: 'head', chest: 'chest', stomach: 'pelvis', armN: 'armN2', armF: 'armF2', legN: 'legN1', legF: 'legF1' };
    const bone = hit.part && bones[hit.part];
    if (!bone) return;
    const j = s[bone];
    const dx = hit.local.x - j.x;
    const dy = hit.local.y - j.y;
    this.wounds.push({ bone, x: dx * Math.cos(-j.r) - dy * Math.sin(-j.r), y: dx * Math.sin(-j.r) + dy * Math.cos(-j.r) });
  }
  setHat(on: boolean): void { this.hat = on; }
  /** A free copy of the hat, drawn around its own middle, for when it leaves without its owner. */
  hatSprite(): Container { const g = new Graphics().roundRect(-24, -3, 48, 6, 3).fill(0x7a5230).circle(0, -8, 12).fill(0x7a5230); g.scale.x = this.options.facing; return g; }
  gunSprite(): Container { const g = new Graphics().rect(0, -2, 26, 4).fill(0x3c3f44).rect(-3, 0, 6, 11).fill(0x5a3a24); g.scale.x = this.options.facing; return g; }
  light(_light: SceneLight): void { /* character artist */ }
  /** One flat colour for the finishing panel; null puts the person back. */
  silhouette(color: number | null): void { this.fill = color; }
  destroy(): void { this.root.destroy({ children: true }); }
}
