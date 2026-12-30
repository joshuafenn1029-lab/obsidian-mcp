// Twenty people, and the eight things their faces can do. Numbers only; head.ts draws them. Same order as FACES in palette.ts.
import type { FaceShape } from '../rig/skeleton';
import type { BodyType } from '../types/appearance';

export type Mark = 'freckles' | 'mole' | 'pox' | 'bags' | 'scar-cheek' | 'scar-brow' | 'scar-lip' | 'scar-long' | 'burn' | 'dirt' | 'cleft' | 'notched-ear' | 'gold-tooth';

/** 0 is the plain average everywhere; most run from -1 to 1. */
export interface FaceDef {
  /** Width at the corner of the jaw, and how square it is. */
  jaw: number;
  /** Longer and stronger, or receding. */
  chin: number;
  /** 0 round, 1 hollow under high cheekbones. */
  hollow: number;
  /** 0-1: weight under the skin. */
  fat: number;
  /** 0-1: the ridge over the eyes. */
  ridge: number;
  /** Thickness of the eyebrows, 1 is normal. */
  brows: number;
  nose: { len: number; hump: number; tip: number; wide: number; bent?: boolean };
  eyes: { size: number; tilt: number; hood: number };
  mouth: { wide: number; full: number };
  /** 0-1. Lines, slack skin, thin lips. */
  age: number;
  marks: readonly Mark[];
}
const face = (o: Partial<FaceDef>): FaceDef => ({ jaw: 0, chin: 0, hollow: 0.3, fat: 0, ridge: 0.4, brows: 1, nose: { len: 0, hump: 0, tip: 0, wide: 0 }, eyes: { size: 0, tilt: 0, hood: 0.2 }, mouth: { wide: 0, full: 0 }, age: 0.2, marks: [], ...o });

export const FACE_DEFS: Readonly<Record<BodyType, readonly FaceDef[]>> = {
  male: [
    // Fresh: not much has happened to him yet.
    face({ jaw: -0.5, chin: -0.35, hollow: 0.1, fat: 0.12, ridge: 0.15, brows: 0.85, nose: { len: -0.45, hump: -0.35, tip: 0.6, wide: -0.2 }, eyes: { size: 0.35, tilt: 0, hood: 0 }, mouth: { wide: -0.1, full: 0.35 }, age: 0, marks: ['freckles'] }),
    // Square: the starting hero. Level eyes, a jaw to break a hand on.
    face({ jaw: 0.45, chin: 0.4, hollow: 0.35, ridge: 0.55, brows: 1.15, nose: { len: 0.05, hump: 0.15, tip: 0, wide: 0 }, eyes: { size: 0.05, tilt: 0.05, hood: 0.25 }, mouth: { wide: 0.1, full: 0.05 }, age: 0.16, marks: ['dirt'] }),
    // Narrow: all edges.
    face({ jaw: -0.75, chin: 0.5, hollow: 0.8, ridge: 0.35, brows: 0.8, nose: { len: 0.5, hump: 0.1, tip: 0.25, wide: -0.5 }, eyes: { size: -0.25, tilt: 0.5, hood: 0.1 }, mouth: { wide: -0.15, full: -0.35 }, age: 0.12, marks: ['mole'] }),
    // Hawk: the nose arrives first.
    face({ jaw: 0.05, chin: 0.2, hollow: 0.75, ridge: 0.8, brows: 1.25, nose: { len: 0.75, hump: 1, tip: -0.75, wide: -0.2 }, eyes: { size: -0.2, tilt: 0.25, hood: 0.45 }, mouth: { wide: 0.05, full: -0.4 }, age: 0.45, marks: ['bags'] }),
    // Broken nose: boxed for money.
    face({ jaw: 0.7, chin: 0.15, hollow: 0.2, fat: 0.15, ridge: 0.95, brows: 1.3, nose: { len: -0.1, hump: 0.3, tip: -0.2, wide: 0.75, bent: true }, eyes: { size: -0.3, tilt: -0.15, hood: 0.6 }, mouth: { wide: 0.3, full: 0.1 }, age: 0.4, marks: ['scar-brow', 'notched-ear', 'gold-tooth'] }),
    // Scarred: somebody tried.
    face({ jaw: 0.25, chin: 0.35, hollow: 0.6, ridge: 0.6, brows: 1, nose: { len: 0.2, hump: 0.25, tip: -0.1, wide: 0 }, eyes: { size: -0.05, tilt: 0.2, hood: 0.35 }, mouth: { wide: 0, full: -0.15 }, age: 0.42, marks: ['scar-long', 'scar-lip'] }),
    // Heavy: jowls and small eyes.
    face({ jaw: 0.9, chin: -0.2, hollow: 0, fat: 0.95, ridge: 0.5, brows: 1.1, nose: { len: -0.05, hump: 0, tip: 0.15, wide: 0.9 }, eyes: { size: -0.4, tilt: -0.1, hood: 0.5 }, mouth: { wide: 0.05, full: 0.3 }, age: 0.45, marks: ['pox'] }),
    // Leather: fifty summers without shade.
    face({ jaw: 0.2, chin: 0.25, hollow: 0.65, ridge: 0.7, brows: 1.35, nose: { len: 0.35, hump: 0.4, tip: -0.35, wide: 0.35 }, eyes: { size: -0.35, tilt: -0.1, hood: 0.7 }, mouth: { wide: 0.2, full: -0.6 }, age: 0.8, marks: ['bags', 'mole'] }),
    // Hollow: the skull is coming through.
    face({ jaw: -0.35, chin: 0.1, hollow: 1, ridge: 0.85, brows: 0.95, nose: { len: 0.55, hump: 0.55, tip: -0.5, wide: -0.35 }, eyes: { size: 0.05, tilt: -0.2, hood: 0.5 }, mouth: { wide: 0, full: -0.8 }, age: 0.9, marks: ['bags'] }),
    // Old wolf: still the most dangerous man in the room.
    face({ jaw: 0.4, chin: 0.5, hollow: 0.55, fat: 0.1, ridge: 0.9, brows: 1.7, nose: { len: 0.4, hump: 0.6, tip: -0.2, wide: 0.15 }, eyes: { size: -0.15, tilt: 0.3, hood: 0.6 }, mouth: { wide: 0.1, full: -0.5 }, age: 1, marks: ['scar-cheek', 'bags'] }),
  ],
  female: [
    // Freckled: nineteen, and faster than you.
    face({ jaw: -0.35, chin: -0.25, hollow: 0.05, fat: 0.1, ridge: 0, brows: 0.75, nose: { len: -0.5, hump: -0.4, tip: 0.65, wide: -0.1 }, eyes: { size: 0.4, tilt: 0.1, hood: 0 }, mouth: { wide: 0, full: 0.4 }, age: 0, marks: ['freckles'] }),
    // Steady: looks at you until you look away.
    face({ jaw: 0.1, chin: 0.15, hollow: 0.25, ridge: 0.1, brows: 0.95, nose: { len: -0.05, hump: 0, tip: 0.1, wide: 0 }, eyes: { size: 0.2, tilt: 0.2, hood: 0.1 }, mouth: { wide: 0.05, full: 0.35 }, age: 0.1, marks: ['dirt'] }),
    // Sharp: cheekbones like a warning.
    face({ jaw: -0.55, chin: 0.35, hollow: 0.75, ridge: 0.1, brows: 0.8, nose: { len: 0.3, hump: 0.1, tip: 0.2, wide: -0.45 }, eyes: { size: 0.15, tilt: 0.6, hood: 0.05 }, mouth: { wide: -0.1, full: 0.2 }, age: 0.12, marks: ['mole'] }),
    // Strong: broke horses, then men.
    face({ jaw: 0.6, chin: 0.45, hollow: 0.35, ridge: 0.3, brows: 1.15, nose: { len: 0.2, hump: 0.3, tip: -0.1, wide: 0.2 }, eyes: { size: 0, tilt: 0.1, hood: 0.25 }, mouth: { wide: 0.25, full: 0.15 }, age: 0.35, marks: ['notched-ear'] }),
    // Scarred: the knife missed the eye.
    face({ jaw: 0, chin: 0.2, hollow: 0.5, ridge: 0.2, brows: 0.95, nose: { len: 0.1, hump: 0.1, tip: 0, wide: -0.1 }, eyes: { size: 0.1, tilt: 0.3, hood: 0.2 }, mouth: { wide: 0, full: 0.15 }, age: 0.35, marks: ['scar-brow', 'scar-cheek'] }),
    // Sunworn: squints even indoors.
    face({ jaw: 0.15, chin: 0.1, hollow: 0.55, ridge: 0.25, brows: 0.85, nose: { len: 0.25, hump: 0.35, tip: -0.2, wide: 0.1 }, eyes: { size: -0.2, tilt: 0, hood: 0.4 }, mouth: { wide: 0.15, full: -0.2 }, age: 0.55, marks: ['freckles', 'bags'] }),
    // Broad: laughs loudest, hits hardest.
    face({ jaw: 0.75, chin: -0.1, hollow: 0, fat: 0.8, ridge: 0.15, brows: 0.95, nose: { len: -0.2, hump: 0, tip: 0.3, wide: 0.65 }, eyes: { size: -0.05, tilt: 0.05, hood: 0.3 }, mouth: { wide: 0.3, full: 0.45 }, age: 0.4, marks: ['mole'] }),
    // Stern: raised six and buried four.
    face({ jaw: 0.25, chin: 0.3, hollow: 0.5, ridge: 0.35, brows: 0.9, nose: { len: 0.35, hump: 0.3, tip: -0.3, wide: 0.1 }, eyes: { size: -0.15, tilt: -0.05, hood: 0.5 }, mouth: { wide: 0, full: -0.4 }, age: 0.78, marks: ['bags'] }),
    // Gaunt: nothing left to take.
    face({ jaw: -0.4, chin: 0.25, hollow: 1, ridge: 0.4, brows: 0.7, nose: { len: 0.5, hump: 0.5, tip: -0.45, wide: -0.3 }, eyes: { size: 0.1, tilt: 0.1, hood: 0.45 }, mouth: { wide: 0, full: -0.6 }, age: 0.88, marks: ['bags', 'scar-lip'] }),
    // Grand: owned the saloon, the street and the sheriff.
    face({ jaw: 0.35, chin: 0.1, hollow: 0.2, fat: 0.55, ridge: 0.25, brows: 0.85, nose: { len: 0.1, hump: 0.25, tip: 0, wide: 0.35 }, eyes: { size: 0, tilt: 0.25, hood: 0.5 }, mouth: { wide: 0.1, full: 0.05 }, age: 0.95, marks: ['mole'] }),
  ],
};

/** What moves in a face. Lengths in units; the rest 0-1 or -1..1. */
export interface Look {
  /** Inner ends of the brows: down is anger, up is pain. */
  browIn: number;
  browOut: number;
  /** Extra height of the near brow alone. */
  cock: number;
  /** 0 shut, 1 staring. */
  lid: number;
  /** How far the lower lid is pushed up. */
  squint: number;
  gaze: { x: number; y: number };
  jaw: number;
  mouth: 'line' | 'teeth' | 'open' | 'smirk' | 'slack' | 'grimace';
  /** Corners up or down. */
  corner: number;
  furrow: number;
  fold: number;
}
export const LOOKS: Readonly<Record<FaceShape, Look>> = {
  calm: { browIn: 0.15, browOut: 0, cock: 0, lid: 0.62, squint: 0.1, gaze: { x: 0.35, y: 0 }, jaw: 0, mouth: 'line', corner: -0.15, furrow: 0.15, fold: 0.25 },
  narrow: { browIn: 1.05, browOut: 0.25, cock: 0, lid: 0.4, squint: 0.55, gaze: { x: 0.5, y: 0.1 }, jaw: 0, mouth: 'line', corner: -0.5, furrow: 0.8, fold: 0.5 },
  grit: { browIn: 1.35, browOut: 0.2, cock: 0, lid: 0.42, squint: 0.8, gaze: { x: 0.5, y: 0.1 }, jaw: 0.5, mouth: 'teeth', corner: -0.35, furrow: 1, fold: 1 },
  pain: { browIn: -0.55, browOut: -1, cock: 0, lid: 0.05, squint: 0.95, gaze: { x: 0.2, y: 0 }, jaw: 1.5, mouth: 'grimace', corner: -0.6, furrow: 0.9, fold: 1 },
  shout: { browIn: 1.1, browOut: 0.5, cock: 0, lid: 0.82, squint: 0.35, gaze: { x: 0.5, y: 0 }, jaw: 3.7, mouth: 'open', corner: -0.1, furrow: 0.9, fold: 1 },
  smirk: { browIn: 0.35, browOut: 0.3, cock: 0.75, lid: 0.5, squint: 0.35, gaze: { x: 0.45, y: 0 }, jaw: 0, mouth: 'smirk', corner: 0.9, furrow: 0.1, fold: 0.7 },
  wide: { browIn: -0.7, browOut: 0.4, cock: 0.2, lid: 1.08, squint: 0, gaze: { x: 0.4, y: 0 }, jaw: 1.2, mouth: 'slack', corner: -0.1, furrow: 0.3, fold: 0.2 },
  dead: { browIn: -0.2, browOut: -0.3, cock: 0, lid: 0.4, squint: 0, gaze: { x: -0.1, y: -0.75 }, jaw: 1.5, mouth: 'slack', corner: -0.3, furrow: 0, fold: 0.1 },
};
