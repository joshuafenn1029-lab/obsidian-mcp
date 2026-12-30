// One person as a set of painted regions. Garments never exist on their own: each painter adds its layers to the regions it touches,
// so a sleeve cannot come loose from a shoulder. Canvas only, no Pixi: the stage and the posters use the same paintings.
import { Pen, sheet } from '../art/pen';
import { INK, mix, SHADOW, tone, type Tone } from '../art/color';
import { itemById } from '../content/items';
import { hashSeed } from '../core/rng';
import type { FaceShape, HandShape } from '../rig/skeleton';
import type { Appearance, CosmeticItem, Slot } from '../types/appearance';
import { measure, type Body } from './body';
import { GUN_BOX } from './guns';
import { HAIR_COLORS, SKIN_TONES } from './palette';

export const HANDS: readonly HandShape[] = ['loose', 'ready', 'grip', 'fist', 'clutch', 'dead'];
export const FACE_SHAPES: readonly FaceShape[] = ['calm', 'narrow', 'grit', 'pain', 'shout', 'smirk', 'wide', 'dead'];

type Plain =
  | 'trunk' | 'collar' | 'armN' | 'armF' | 'legN' | 'legF' | 'footN' | 'footF' | 'hairBack' | 'hairFront' | 'shade' | 'hat' | 'gun'
  | 'skirtB' | 'skirtN' | 'skirtF' | 'tailA' | 'tailB' | 'sash' | 'holster' | 'holsterB';
export type RegionId = Plain | `handN.${HandShape}` | `handF.${HandShape}` | `head.${FaceShape}`;

export interface Box { x: number; y: number; w: number; h: number }
/** Room around the joint each region is drawn from, in units. Joint at (0,0). */
const BOXES: Record<Plain | 'handN' | 'handF' | 'head', Box> = {
  // Pelvis joint at the origin, upright.
  trunk: { x: -40, y: -100, w: 84, h: 122 },
  // Same space as the trunk, drawn over the jaw: turned-up collars, scarves, fur.
  collar: { x: -40, y: -112, w: 84, h: 74 },
  // Shoulder at the origin, hanging straight down; the wrist is at y = 69.
  armN: { x: -30, y: -14, w: 58, h: 96 }, armF: { x: -30, y: -14, w: 58, h: 96 },
  // Hip at the origin; the ankle is at y = 101.
  legN: { x: -26, y: -12, w: 52, h: 128 }, legF: { x: -26, y: -12, w: 52, h: 128 },
  // Ankle at the origin, toe to +x, sole at y = 9.
  footN: { x: -18, y: -16, w: 48, h: 30 }, footF: { x: -18, y: -16, w: 48, h: 30 },
  // Wrist at the origin, fingers towards +y, thumb side +x.
  handN: { x: -16, y: -13, w: 32, h: 40 }, handF: { x: -16, y: -13, w: 32, h: 40 },
  // Head joint at the origin, facing right.
  head: { x: -26, y: -52, w: 56, h: 76 }, hairBack: { x: -30, y: -48, w: 60, h: 70 }, shade: { x: -26, y: -52, w: 56, h: 76 }, hairFront: { x: -26, y: -52, w: 56, h: 76 },
  hat: { x: -54, y: -88, w: 116, h: 104 },
  // Pelvis joint at the origin, hanging straight down.
  skirtB: { x: -62, y: -22, w: 122, h: 124 }, skirtN: { x: -62, y: -22, w: 98, h: 124 }, skirtF: { x: -8, y: -22, w: 66, h: 124 },
  // Loose ends: the root at the origin, hanging straight down.
  tailA: { x: -16, y: -6, w: 32, h: 84 }, tailB: { x: -16, y: -6, w: 32, h: 84 },
  sash: { x: -16, y: -6, w: 32, h: 76 },
  // Gun space, see guns.ts.
  gun: GUN_BOX,
  // Grip of the holstered revolver at the origin.
  holster: { x: -22, y: -16, w: 40, h: 62 }, holsterB: { x: -22, y: -16, w: 40, h: 62 },
};
export const boxOf = (id: RegionId): Box => BOXES[id.split('.')[0] as keyof typeof BOXES];

export interface Skin extends Tone { blush: string; lip: string; index: number }
/** Skin goes red in the shade, not grey, and dark skin keeps its light. */
export function skinTone(index: number): Skin {
  const base = (SKIN_TONES[index] ?? SKIN_TONES[2]!).color;
  const k = index / 7;
  return {
    index, base,
    shade: mix(mix(base, mix('#8a3528', '#30100f', k), 0.3), SHADOW, 0.17 + k * 0.2),
    deep: mix(mix(base, mix('#6b2424', '#22090c', k), 0.36), SHADOW, 0.42 + k * 0.14),
    light: mix(base, mix('#ffe2b4', '#e09a62', k), 0.34),
    rim: mix(base, '#fff0d2', 0.62 - k * 0.12),
    line: mix(base, INK, 0.9),
    blush: mix(base, '#b8412c', 0.34 - k * 0.1),
    lip: mix(base, '#8f2f2c', 0.42 - k * 0.12),
  };
}

export interface Sheet { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; box: Box; scale: number }

/** A chain of cloth, hair or leather that swings. Which region is drawn along it, where it is tied on, and how it behaves. */
export interface Tail { region: 'tailA' | 'tailB' | 'sash'; bone: 'head' | 'neck' | 'chest' | 'pelvis'; at: { x: number; y: number }; length: number; /** Rest direction: 0 hangs down, positive swings towards his back. */ rest: number; stiff: number; behind: boolean }

/** What the painters tell the people who hang the pictures. */
export interface Hanging {
  /** Where the hat sits: hair above the line from (x -20, `back`) to (x 24, `front`) in head space is under it. */
  hatLine: { back: number; front: number };
  /** Trousers in the boots (the foot goes over the shaft) or over them (the hem goes over the foot). */
  tucked: boolean;
  /** How far down the coat reaches, trunk space. 0: no skirts. */
  coat: number;
  tails: Tail[];
}

export class Costume {
  readonly body: Body;
  readonly skin: Skin;
  readonly hair: Tone;
  readonly seed: number;
  readonly sheets = new Map<RegionId, Sheet>();
  readonly hang: Hanging = { hatLine: { back: -26, front: -29 }, tucked: false, coat: 0, tails: [] };

  constructor(readonly who: Appearance, readonly scale: number) {
    this.body = measure(who.body, who.build);
    this.skin = skinTone(who.skin);
    this.hair = tone((HAIR_COLORS[who.hairColor] ?? HAIR_COLORS[1]!).color, 0.35);
    this.seed = hashSeed(JSON.stringify([who.body, who.build, who.face, who.skin, Object.entries(who.items).sort()]));
  }

  wears(slot: Slot): CosmeticItem | undefined { const id = this.who.items[slot]; return id ? itemById(id) : undefined; }
  /** The part of the id after the dash: 'work-white' gives 'white'. */
  static variant(item: CosmeticItem): string { return item.id.slice(item.id.indexOf('-') + 1); }

  /** The region's canvas, made on first use. */
  sheet(id: RegionId): Sheet {
    let s = this.sheets.get(id);
    if (!s) {
      const box = boxOf(id);
      const made = sheet(box.w, box.h, this.scale, -box.x, -box.y);
      s = { canvas: made.canvas, ctx: made.ctx, box, scale: this.scale };
      this.sheets.set(id, s);
    }
    return s;
  }
  /** A pen on a region. `salt` keeps the same drawing the same whatever else is worn. */
  pen(id: RegionId, salt = ''): Pen { return new Pen(this.sheet(id).ctx, hashSeed(`${this.who.face}${this.who.body}/${id}/${salt}`)); }
  has(id: RegionId): boolean { return this.sheets.has(id); }

  destroy(): void {
    // Safari keeps the memory of a canvas until it is resized.
    for (const s of this.sheets.values()) { s.canvas.width = 0; s.canvas.height = 0; }
    this.sheets.clear();
  }
}

export type Painter = (c: Costume, item: CosmeticItem) => void;
