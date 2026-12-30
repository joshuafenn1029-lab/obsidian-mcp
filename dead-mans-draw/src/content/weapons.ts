// CONTRACT: every revolver and finish. Ids are forever. Numbers are owned by the combat engineer, names and looks by the art bible.
// 50 is the starter in every stat. A gun that is much better at something is worse at something else: nothing here is simply "best".
import type { PassiveId, WeaponClass, WeaponDef, WeaponLook, WeaponSkin, WeaponStats } from '../types/weapons';
import type { Rarity } from '../types/common';

const s = (draw: number, accuracy: number, steadiness: number, control: number, handling: number, range: number, power: number, reload: number): WeaponStats =>
  ({ draw, accuracy, steadiness, control, handling, range, power, reload });
const look = (shape: string, metal: string, grip: string, accent: string, engraving: 0 | 1 | 2, barrel: number): WeaponLook => ({ shape, metal, grip, accent, engraving, barrel });
const w = (id: string, name: string, cls: WeaponClass, rarity: Rarity, source: WeaponDef['source'], stats: WeaponStats, passive: [PassiveId, string, string], l: WeaponLook, voice: WeaponDef['voice'], flash: WeaponDef['flash'], blurb: string, price?: number): WeaponDef =>
  ({ id, name, class: cls, rarity, source, stats, passive: { id: passive[0], name: passive[1], text: passive[2] }, look: l, voice, flash, blurb, ...(price ? { price } : {}) });

export const WEAPONS: WeaponDef[] = [
  w('frontier', 'The Frontier', 'standard', 'common', 'start', s(50, 50, 50, 50, 50, 50, 50, 50), ['none', 'No tricks', 'It works. Most days that is the trick.'],
    look('army', '#6d7074', '#5a3a24', '#8a6a3c', 0, 24), 'standard', 'standard', 'Second-hand. The first hand is still attached to its owner, somewhere near Dustwater.'),
  w('quickhand', 'The Quickhand', 'fast', 'uncommon', 'shop', s(84, 40, 36, 44, 68, 32, 42, 60), ['hair-trigger', 'Hair trigger', 'Shots from the hip land closer to where you meant.'],
    look('snub', '#84888c', '#2e2420', '#b9bcbd', 0, 15), 'light', 'light', 'Out before the thought is finished. Steer it if you can.', 650),
  w('iron-horse', 'The Iron Horse', 'heavy', 'uncommon', 'shop', s(28, 54, 60, 22, 36, 56, 88, 30), ['heavy-slug', 'Heavy slug', 'Wounds that do not kill hurt half again as much.'],
    look('dragoon', '#4c4f54', '#4a2f1e', '#a3824a', 0, 30), 'heavy', 'heavy', 'Four pounds of argument. Slow to start, impossible to interrupt.', 800),
  w('eagle', 'The Eagle', 'accurate', 'rare', 'shop', s(38, 84, 74, 54, 44, 76, 50, 42), ['long-eye', 'Long eye', 'Distance opens your aim a third less.'],
    look('target', '#777c82', '#6b4024', '#c39a4a', 1, 31), 'crisp', 'long', 'It does not miss. That is a you problem.', 1900),
  w('ranch-hand', 'The Ranch Hand', 'standard', 'uncommon', 'loot', s(54, 48, 56, 60, 54, 44, 52, 74), ['second-wind', 'Second wind', 'Your nerve settles faster after the first exchange.'],
    look('army', '#7a6f62', '#8a5a34', '#5b3d27', 0, 23), 'standard', 'standard', 'Has driven more nails than bullets.'),
  w('sidewinder', 'The Sidewinder', 'fast', 'rare', 'loot', s(76, 52, 42, 48, 78, 36, 46, 64), ['fanning', 'Whip hand', 'The sights settle a quarter faster after a big move.'],
    look('bird', '#5d6266', '#a08b5c', '#6f5838', 1, 18), 'light', 'light', 'Snakeskin grip. Same temper as the donor.'),
  w('long-tom', 'Long Tom', 'accurate', 'rare', 'loot', s(20, 76, 66, 46, 30, 96, 58, 34), ['long-eye', 'Long eye', 'Distance opens your aim a third less.'],
    look('buntline', '#6a6e73', '#4b2e1d', '#c39a4a', 0, 40), 'crisp', 'long', 'You could knock on a door with it from across the street.'),
  w('mule-kick', 'The Mule Kick', 'heavy', 'rare', 'loot', s(36, 44, 44, 12, 42, 46, 98, 26), ['heavy-slug', 'Heavy slug', 'Wounds that do not kill hurt half again as much.'],
    look('dragoon', '#3e4044', '#2b2022', '#b06a3f', 1, 26), 'thunder', 'heavy', 'Both ends of this gun are dangerous.'),
  w('peacekeeper', 'The Deputy', 'standard', 'uncommon', 'loot', s(56, 58, 58, 56, 48, 52, 44, 52), ['mercy', 'Alive is worth more', 'Outlaws who yield pay a tenth more.'],
    look('army', '#8d9195', '#3a261b', '#b9bcbd', 0, 24), 'crisp', 'standard', 'Issued to a man who believed in arrests.'),
  w('river-queen', 'The River Queen', 'engraved', 'epic', 'loot', s(66, 66, 54, 52, 64, 46, 46, 56), ['lucky-seven', 'Luck of the river', 'One duel in seven, your first shot circle is half the size.'],
    look('bird', '#b9bcbd', '#efe6d6', '#d9ae4e', 2, 20), 'silver', 'silver', 'Mother-of-pearl, and she has outlived four captains.'),
  w('showstopper', 'The Showstopper', 'engraved', 'epic', 'loot', s(58, 60, 56, 40, 60, 54, 62, 48), ['crowd-pleaser', 'Crowd pleaser', 'Fancy shooting pays a quarter more.'],
    look('army', '#d9ae4e', '#7d2f28', '#f2ece0', 2, 25), 'thunder', 'firework', 'Loaded with something a circus was missing.'),
  w('undertaker', 'The Undertaker', 'legendary', 'legendary', 'legendary', s(46, 78, 70, 58, 50, 68, 84, 44), ['gravedigger', 'Six feet', 'A clean kill steadies your nerve for the whole next duel.'],
    look('grave', '#3a3742', '#1f1b20', '#8f86a3', 2, 29), 'grave', 'grave', 'It does not sound like a gun. It sounds like a lid.'),

  w('jackals-tooth', 'The Jackal’s Tooth', 'fast', 'boss', 'boss', s(82, 50, 44, 50, 70, 40, 56, 58), ['last-word', 'Dirty habits', 'Your first foul in a duel is forgiven.'],
    look('snub', '#56524d', '#d8cba8', '#8d7f66', 1, 17), 'light', 'standard', 'Bone grip, filed sight, no manners.'),
  w('sunday-best', 'Sunday Best', 'standard', 'boss', 'boss', s(52, 62, 72, 66, 52, 50, 64, 60), ['mercy', 'Alive is worth more', 'Outlaws who yield pay a tenth more.'],
    look('army', '#7f8387', '#5e2230', '#d9ae4e', 2, 24), 'standard', 'standard', 'Ma kept it wrapped in a hymn sheet.'),
  w('quicksilver', 'Quicksilver', 'accurate', 'boss', 'boss', s(48, 90, 78, 56, 52, 92, 48, 44), ['long-eye', 'Long eye', 'Distance opens your aim a third less.'],
    look('target', '#dfe3e4', '#2f4d4f', '#ffffff', 2, 34), 'silver', 'silver', 'Polished until it hurts to look at. That was the point.'),
  w('fifth-ace', 'The Fifth Ace', 'engraved', 'boss', 'boss', s(68, 58, 48, 50, 74, 46, 60, 66), ['marked-card', 'Marked card', 'One exchange in each duel, chosen at random, your draw is a fifth faster.'],
    look('bird', '#8c2f2f', '#efe4cb', '#d9ae4e', 2, 20), 'crisp', 'firework', 'There are four in the deck. There were always four in the deck.'),
  w('long-arm', 'The Long Arm', 'heavy', 'boss', 'boss', s(42, 68, 80, 48, 42, 70, 82, 36), ['cold-steel', 'Cold steel', 'Being hit spoils your aim half as much.'],
    look('dragoon', '#70767a', '#2b2426', '#b9bcbd', 1, 31), 'heavy', 'heavy', 'Of the law. It reached everybody but you.'),
  w('widowmaker', 'The Widow’s Kiss', 'engraved', 'boss', 'boss', s(70, 72, 60, 60, 66, 48, 58, 54), ['widowmaker', 'Till death', 'The tighter your first three seconds, the harder a wound lands.'],
    look('snub', '#4b3b48', '#1f1b20', '#c9b4c4', 2, 18), 'silver', 'grave', 'There are five notches. The last one is unfinished.'),
  w('the-drop', 'The Drop', 'heavy', 'boss', 'boss', s(44, 60, 64, 40, 48, 58, 94, 40), ['heavy-slug', 'Heavy slug', 'Wounds that do not kill hurt half again as much.'],
    look('dragoon', '#4a443c', '#a58d62', '#6f5a38', 1, 28), 'grave', 'heavy', 'Grip wound with rope he never got to use.'),
  w('last-rites', 'Last Rites', 'legendary', 'boss', 'boss', s(50, 74, 76, 62, 50, 60, 80, 48), ['gravedigger', 'Six feet', 'A clean kill steadies your nerve for the whole next duel.'],
    look('grave', '#57516a', '#6f6a78', '#c8c0dc', 2, 27), 'grave', 'grave', 'He read from it as if it were a book.'),
  w('reckoning', 'The Reckoning', 'legendary', 'boss', 'boss', s(74, 80, 74, 60, 70, 72, 76, 60), ['reckoning', 'Paid in full', 'After you are hit, your next shot settles twice as fast.'],
    look('reckoning', '#d8cfb8', '#1a1216', '#a3120f', 2, 27), 'thunder', 'firework', 'It was yours from the start. You only had to catch up.'),
];

export const SKINS: WeaponSkin[] = [
  { id: 'skin.blued', name: 'Deep bluing', rarity: 'uncommon', source: 'loot', look: { metal: '#2f3a4d', accent: '#5b6d8c' }, blurb: 'The colour of just before dawn.' },
  { id: 'skin.nickel', name: 'Bright nickel', rarity: 'uncommon', source: 'loot', look: { metal: '#c6cacc', accent: '#f0f2f2' }, blurb: 'You can check your teeth in it.' },
  { id: 'skin.rust', name: 'Honest rust', rarity: 'common', source: 'loot', look: { metal: '#7a4a30', accent: '#a4683f', engraving: 0 }, blurb: 'Tetanus is also a deterrent.' },
  { id: 'skin.brass', name: 'Brass frame', rarity: 'rare', source: 'loot', look: { metal: '#b98d3f', grip: '#4a2f1e', accent: '#e0bd6e' }, blurb: 'Warm to the hand, loud to the eye.' },
  { id: 'skin.bone', name: 'Bone and black', rarity: 'rare', source: 'contract', look: { metal: '#2b272d', grip: '#ddd0b0', accent: '#8d7f66' }, blurb: 'Whose bone is a question for later.' },
  { id: 'skin.copper', name: 'Old copper', rarity: 'rare', source: 'contract', look: { metal: '#8a5a3c', grip: '#2f4d4f', accent: '#5fa08f', engraving: 1 }, blurb: 'Green in the grooves, like a church roof.' },
  { id: 'skin.jackal', name: 'Jackal’s claws', rarity: 'boss', source: 'boss', look: { metal: '#4b4742', grip: '#8d7f66', accent: '#d8cba8', engraving: 1 }, blurb: 'Three long scratches down the frame. Not decorative.' },
  { id: 'skin.scarlet', name: 'Scarlet lacquer', rarity: 'boss', source: 'boss', look: { metal: '#7a2424', grip: '#1f1b20', accent: '#d9ae4e', engraving: 2 }, blurb: 'Red Jack had it painted. Twice, after an accident.' },
  { id: 'skin.mourning', name: 'Mourning lace', rarity: 'boss', source: 'boss', look: { metal: '#2a2430', grip: '#4b3b48', accent: '#b9a7bd', engraving: 2 }, blurb: 'Etched so finely it looks soft.' },
  { id: 'skin.gold', name: 'Fool’s gold', rarity: 'epic', source: 'milestone', look: { metal: '#d9ae4e', grip: '#f2ece0', accent: '#fff0c0', engraving: 2 }, blurb: 'Not real gold. Do not tell anyone. Everyone is shooting at you.' },
  { id: 'skin.dawn', name: 'First light', rarity: 'legendary', source: 'legendary', look: { metal: '#c7a27e', grip: '#5e2230', accent: '#ffd9a0', engraving: 2 }, blurb: 'Whoever carried this always fought at sunrise.' },
  { id: 'skin.ledger', name: 'Tally marks', rarity: 'epic', source: 'milestone', look: { metal: '#5a5e63', grip: '#3d2a20', accent: '#e6dcc4', engraving: 1 }, blurb: 'One scratch for each. You will need a longer gun.' },
];

const guns = new Map(WEAPONS.map((g) => [g.id, g]));
const finishes = new Map(SKINS.map((f) => [f.id, f]));
export const weaponById = (id: string): WeaponDef => guns.get(id) ?? (WEAPONS[0] as WeaponDef);
export const skinById = (id: string | undefined): WeaponSkin | undefined => (id ? finishes.get(id) : undefined);
export const lookOf = (weapon: WeaponDef, skin?: WeaponSkin): WeaponLook => ({ ...weapon.look, ...skin?.look });
