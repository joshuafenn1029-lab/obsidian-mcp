// CONTRACT: what a person wears. The same items dress the player and every enemy, so anything an enemy wears can be won.
import type { Rarity } from './common';

export const SLOTS = ['hat', 'trinket', 'hair', 'facialHair', 'eyewear', 'mouth', 'bandana', 'neck', 'shirt', 'vest', 'coat', 'strap', 'chest', 'gloves', 'belt', 'buckle', 'pants', 'boots'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_NAMES: Record<Slot, string> = {
  hat: 'Hats', trinket: 'Hat trinkets', hair: 'Hair', facialHair: 'Facial hair', eyewear: 'Eyewear', mouth: 'Cigars and such',
  bandana: 'Bandanas', neck: 'Neckwear', shirt: 'Shirts', vest: 'Vests', coat: 'Coats', strap: 'Straps', chest: 'Badges and pins',
  gloves: 'Gloves', belt: 'Belts', buckle: 'Buckles', pants: 'Trousers', boots: 'Boots',
};
/** Slots that can never be empty. */
export const REQUIRED_SLOTS: readonly Slot[] = ['shirt', 'pants', 'boots', 'belt'];

export type BodyType = 'male' | 'female';
export type Build = 'lean' | 'average' | 'heavy';

/** How an item comes into the player's hands. */
export type ItemSource = 'start' | 'loot' | 'shop' | 'boss' | 'legendary' | 'milestone' | 'contract' | 'achievement';

export interface CosmeticItem {
  /** '<slot>.<shape>-<variant>', e.g. 'hat.straw-worn'. Never change one that has shipped. */
  id: string;
  slot: Slot;
  name: string;
  /** One dry line, written like the shopkeeper would say it. */
  blurb: string;
  rarity: Rarity;
  /** Which painter in src/character draws it. */
  shape: string;
  /** Hex colours, main first. Each painter documents what it does with the rest. */
  colors: string[];
  source: ItemSource;
  /** Left out: fits everybody. */
  fits?: BodyType[];
  /** Slots that cannot be seen or worn together with this. */
  hides?: Slot[];
  /** Coins. Only for source 'shop'. */
  price?: number;
}

export interface Appearance {
  body: BodyType;
  build: Build;
  /** Index into SKIN_TONES, src/character/palette.ts. */
  skin: number;
  /** Index into the faces for this body type. */
  face: number;
  /** Index into HAIR_COLORS. */
  hairColor: number;
  items: Partial<Record<Slot, string>>;
}
