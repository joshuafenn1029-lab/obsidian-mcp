// CONTRACT: the people one can be. Indexes are saved in every Appearance, so the order and the length of these lists never change.
// Pure data: enemies, the creation screen and the painters all read it.
import type { BodyType } from '../types/appearance';

export interface Swatch { name: string; color: string }

/** Lightest to darkest. */
export const SKIN_TONES: readonly Swatch[] = [
  { name: 'Pale', color: '#efcfb3' },
  { name: 'Fair', color: '#e2b48f' },
  { name: 'Tanned', color: '#d0986c' },
  { name: 'Olive', color: '#b98154' },
  { name: 'Bronze', color: '#9c653f' },
  { name: 'Brown', color: '#7d4d32' },
  { name: 'Dark', color: '#5f3a29' },
  { name: 'Deep', color: '#452b22' },
];

export const HAIR_COLORS: readonly Swatch[] = [
  { name: 'Black', color: '#2b2529' },
  { name: 'Dark brown', color: '#47311f' },
  { name: 'Chestnut', color: '#6b4427' },
  { name: 'Auburn', color: '#7c3c22' },
  { name: 'Ginger', color: '#b0622b' },
  { name: 'Straw', color: '#c8a25c' },
  { name: 'Grey', color: '#8d8882' },
  { name: 'White', color: '#ddd7cb' },
];

export interface FaceCard { name: string; age: 'young' | 'weathered' | 'old' }
const ages = (names: readonly string[]): readonly FaceCard[] => names.map((name, i) => ({ name, age: i < 3 ? 'young' : i < 7 ? 'weathered' : 'old' }));

/** By age: 0-2 young, 3-6 weathered, 7-9 old. What they look like is in faces.ts. */
export const FACES: Readonly<Record<BodyType, readonly FaceCard[]>> = {
  male: ages(['Fresh', 'Square', 'Narrow', 'Hawk', 'Broken nose', 'Scarred', 'Heavy', 'Leather', 'Hollow', 'Old wolf']),
  female: ages(['Freckled', 'Steady', 'Sharp', 'Strong', 'Scarred', 'Sunworn', 'Broad', 'Stern', 'Gaunt', 'Grand']),
};
