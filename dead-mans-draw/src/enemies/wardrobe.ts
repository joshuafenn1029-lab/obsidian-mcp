/**
 * Who wears what. Outfits are cut by hand, a few for every trade, with alternatives that go together; a territory adds its own habits, and
 * rarity decides which of the alternatives somebody could afford. What they wear is what they leave behind, so nothing here may be a thing
 * only the player starts with, or only a boss, a legend, a milestone or a contract gives.
 */
import type { Rng } from '../core/rng';
import { itemById } from '../content/items';
import { REQUIRED_SLOTS, SLOTS, type Appearance, type BodyType, type CosmeticItem, type Slot } from '../types/appearance';
import type { ArchetypeId, Rarity, TerritoryId } from '../types/common';

/** Alternatives per slot, separated by spaces. A dash is a real choice: nothing. */
type Cut = Partial<Record<Slot, string>>;
export type Class = Extract<Rarity, 'common' | 'uncommon' | 'rare' | 'epic'>;

const CUTS: Record<ArchetypeId, Cut[]> = {
  drunk: [
    { hat: 'bowler-brown stovepipe-worn slouch-grey', shirt: 'union-red work-blue', vest: '- plain-brown', strap: 'suspenders-plain', pants: 'work-grey canvas-tan', boots: 'spurred-brown laced-tall', belt: 'cartridge-brown sash-madder', mouth: '- cigarillo-thin pipe-corncob' },
    { hat: 'stovepipe-worn bowler-black', shirt: 'stripe-town ruffle-white', vest: 'stripe-grey brocade-teal brocade-wine', coat: 'frock-grey -', neck: 'tie-town cravat-silk -', pants: 'stripe-town work-grey black-fine', boots: 'laced-tall riding-black', belt: 'cartridge-brown sash-madder', chest: 'watch-chain -', eyewear: '- monocle-gold spectacles-wire' },
    { hat: 'cattleman-trail straw-field sombrero-ochre', shirt: 'check-red work-rust', bandana: 'kerchief-mustard scarf-wool -', coat: 'jacket-canvas serape-striped serape-green -', pants: 'denim-blue canvas-tan', boots: 'spurred-brown twotone-tan snake-skin', belt: 'cartridge-brown snake-skin', mouth: 'wheat-stalk match-chewed -' },
  ],
  kid: [
    { hat: 'cattleman-trail plainsman-tan cattleman-cream', shirt: 'check-red work-blue bib-navy', bandana: 'kerchief-brick kerchief-navy mask-paisley', vest: 'plain-brown hide-cow -', pants: 'denim-blue chaps-leather chaps-woolly', boots: 'spurred-brown twotone-tan', belt: 'cartridge-brown double-rig', gloves: '- work-tan gauntlet-fringe' },
    { hat: 'bowler-brown engineer-striped', shirt: 'stripe-town work-blue', vest: 'plain-brown stripe-grey', pants: 'work-grey stripe-town', boots: 'laced-tall spurred-brown', belt: 'studded-dark cartridge-brown', strap: 'suspenders-plain -', mouth: 'toothpick-plain match-chewed' },
    { hat: 'straw-field campaign-olive tengallon-tall', shirt: 'work-rust buckskin-tan', bandana: 'kerchief-mustard kerchief-navy', coat: '- jacket-denim fringe-tan', pants: 'canvas-tan buckskin-fringe', boots: 'spurred-brown moccasin-tall snake-skin', belt: 'cartridge-brown snake-skin', gloves: 'fingerless-grey -' },
  ],
  outlaw: [
    { hat: 'cattleman-black slouch-grey cattleman-trail', shirt: 'work-rust check-red bib-navy black-silk', bandana: 'mask-black kerchief-black mask-paisley scarf-crimson', coat: 'duster-tan duster-black jacket-canvas', pants: 'work-grey denim-blue chaps-leather', boots: 'spurred-brown riding-black', belt: 'cartridge-black cartridge-brown double-rig', gloves: 'riding-black fingerless-grey -', strap: 'bandolier-single bandolier-crossed -' },
    { hat: 'sombrero-ochre sombrero-silver', shirt: 'work-blue stripe-town', coat: 'serape-striped serape-green', pants: 'canvas-tan work-grey buckskin-fringe', boots: 'spurred-brown snake-skin', belt: 'cartridge-brown studded-dark', mouth: 'cigarillo-thin cigar-fat', eyewear: '- patch-leather' },
    { hat: 'bowler-brown plainsman-slate bowler-black', shirt: 'stripe-town check-pine', vest: 'leather-black plain-black plain-brown', bandana: 'kerchief-brick kerchief-black', pants: 'work-grey stripe-town', boots: 'laced-tall riding-black', belt: 'studded-dark cartridge-black', strap: 'shoulder-rig suspenders-plain -', eyewear: 'patch-leather -' },
  ],
  gunslinger: [
    { hat: 'cattleman-black plainsman-tan plainsman-slate', shirt: 'work-blue stripe-town black-silk', vest: 'plain-black leather-black plain-brown', neck: 'string-black bolo-silver bolo-turquoise', pants: 'work-grey stripe-town black-fine', boots: 'riding-black spurred-brown silver-toe', belt: 'cartridge-black cartridge-brown double-rig', gloves: '- riding-black stud-silver' },
    { hat: 'plainsman-tan cattleman-cream campaign-olive', shirt: 'work-rust check-pine buckskin-tan', bandana: 'kerchief-navy kerchief-mustard', vest: 'plain-brown fringe-suede', pants: 'denim-blue canvas-tan', boots: 'spurred-brown twotone-tan snake-skin', belt: 'cartridge-brown snake-skin', gloves: 'work-tan -' },
    { hat: 'cattleman-trail slouch-blue cattleman-black', shirt: 'bib-navy work-blue', coat: 'duster-tan duster-black frock-grey', neck: 'string-black bones-string', pants: 'denim-blue cavalry-blue', boots: 'spurred-brown riding-black', belt: 'cartridge-brown double-rig' },
  ],
  showman: [
    { hat: 'stovepipe-worn gambler-black gambler-wine', shirt: 'stripe-town ruffle-white', vest: 'brocade-wine brocade-teal stripe-grey', coat: 'frock-wine bolero-red -', neck: 'cravat-silk tie-town', pants: 'stripe-town black-fine', boots: 'twotone-tan riding-black silver-toe', belt: 'sash-madder studded-dark', gloves: 'gauntlet-fringe -', chest: 'rose-lapel watch-chain -' },
    { hat: 'tengallon-tall sombrero-silver sombrero-ochre plainsman-tan', shirt: 'bib-navy buckskin-tan work-rust', coat: 'fringe-tan -', vest: 'fringe-suede hide-cow corset-laced', bandana: 'kerchief-brick scarf-crimson kerchief-mustard', pants: 'skirt-ruffled buckskin-fringe chaps-leather canvas-tan chaps-woolly', boots: 'twotone-tan spurred-brown snake-skin', belt: 'studded-dark snake-skin cartridge-brown', gloves: 'gauntlet-fringe work-tan' },
  ],
  heavy: [
    { hat: 'bowler-brown cattleman-trail tengallon-tall', shirt: 'union-red work-rust', strap: 'suspenders-plain bandolier-single', vest: '- leather-black', pants: 'work-grey canvas-tan', boots: 'laced-tall spurred-brown', belt: 'studded-dark cartridge-brown', gloves: 'work-tan fingerless-grey', mouth: 'cigar-fat - match-chewed' },
    { hat: 'fur-trapper slouch-grey', shirt: 'check-red check-pine', coat: 'fur-buffalo jacket-canvas', pants: 'chaps-woolly canvas-tan chaps-leather', boots: 'laced-tall moccasin-tall', belt: 'cartridge-brown double-rig', gloves: 'work-tan' },
    { hat: 'cattleman-black bowler-black campaign-olive', shirt: 'stripe-town work-blue', vest: 'hide-cow plain-black leather-black', bandana: 'kerchief-brick kerchief-black', coat: '- duster-black', pants: 'work-grey denim-blue', boots: 'spurred-brown riding-black', belt: 'cartridge-black studded-dark', strap: '- bandolier-crossed' },
  ],
  bountyhunter: [
    { hat: 'plainsman-slate campaign-olive cattleman-black', shirt: 'check-pine work-blue', coat: 'bounty-long duster-tan duster-black', bandana: 'kerchief-navy scarf-wool kerchief-black', pants: 'canvas-tan work-grey chaps-leather', boots: 'riding-black spurred-brown laced-tall', belt: 'double-rig cartridge-brown cartridge-black', strap: 'satchel-worn rope-coil bandolier-single', gloves: 'riding-black fingerless-grey' },
    { hat: 'slouch-grey fur-trapper', shirt: 'buckskin-tan work-rust', coat: 'fringe-tan jacket-canvas bounty-long', neck: 'bones-string -', pants: 'buckskin-fringe canvas-tan', boots: 'moccasin-tall spurred-brown', belt: 'cartridge-brown snake-skin', strap: 'rope-coil bandolier-crossed satchel-worn' },
    { hat: 'bowler-black bowler-brown', shirt: 'stripe-town', vest: 'stripe-grey plain-black', coat: 'frock-grey caped-navy', neck: 'tie-town string-black', pants: 'stripe-town work-grey', boots: 'laced-tall riding-black', belt: 'cartridge-black cartridge-brown', eyewear: 'spectacles-wire round-dark', chest: 'badge-deputy watch-chain -' },
  ],
  trickshooter: [
    { hat: 'cattleman-cream plainsman-tan tengallon-tall', shirt: 'bib-navy stripe-town', vest: 'fringe-suede hide-cow plain-brown', neck: 'bolo-turquoise bolo-silver string-black', pants: 'chaps-leather denim-blue', boots: 'twotone-tan spurred-brown', belt: 'studded-dark cartridge-brown', gloves: 'gauntlet-fringe fingerless-grey' },
    { hat: 'bowler-brown bowler-black gambler-black', shirt: 'stripe-town ruffle-white', vest: 'brocade-teal stripe-grey plain-brown', pants: 'stripe-town work-grey', boots: 'laced-tall riding-black', belt: 'sash-madder cartridge-brown', neck: 'tie-town cravat-silk', eyewear: 'monocle-gold spectacles-wire -', mouth: 'toothpick-plain -' },
    { hat: 'campaign-olive slouch-blue', shirt: 'buckskin-tan work-blue', coat: 'fringe-tan bolero-red -', bandana: 'kerchief-mustard kerchief-navy', pants: 'buckskin-fringe canvas-tan', boots: 'moccasin-tall spurred-brown', belt: 'cartridge-brown snake-skin', gloves: 'fingerless-grey stud-silver' },
  ],
  sheriff: [
    { hat: 'cattleman-black plainsman-tan cattleman-cream', shirt: 'stripe-town work-blue', vest: 'plain-black stripe-grey', chest: 'star-sheriff badge-deputy', neck: 'string-black tie-town bolo-silver', pants: 'stripe-town work-grey black-fine', boots: 'riding-black spurred-brown', belt: 'cartridge-black cartridge-brown' },
    { hat: 'campaign-olive plainsman-slate', shirt: 'bib-navy work-blue', coat: 'duster-tan frock-grey caped-navy', chest: 'badge-deputy star-sheriff', pants: 'cavalry-blue work-grey', boots: 'riding-black laced-tall spurred-brown', belt: 'cartridge-brown double-rig cartridge-black', gloves: 'riding-black -' },
  ],
  gambler: [
    { hat: 'gambler-black gambler-wine bowler-brown', shirt: 'ruffle-white stripe-town', vest: 'brocade-wine brocade-teal stripe-grey', coat: 'frock-wine frock-grey', neck: 'cravat-silk string-black tie-town', pants: 'stripe-town black-fine', boots: 'twotone-tan riding-black silver-toe', belt: 'sash-madder cartridge-black', chest: 'watch-chain -', mouth: 'cigarillo-thin cigar-fat -' },
    { hat: 'gambler-black bowler-black', shirt: 'stripe-town black-silk', vest: 'stripe-grey brocade-teal corset-laced leather-black', neck: 'string-black tie-town pearls-choker', pants: 'skirt-ruffled black-fine stripe-town work-grey', boots: 'riding-black laced-tall silver-toe', belt: 'studded-dark cartridge-black', eyewear: 'round-dark monocle-gold -', gloves: 'riding-black stud-silver -', strap: '- shoulder-rig' },
    { hat: 'sombrero-ochre sombrero-silver plainsman-tan', shirt: 'ruffle-white stripe-town', vest: 'plain-brown brocade-wine', coat: 'bolero-red -', neck: 'bolo-silver bolo-turquoise string-black', pants: 'work-grey stripe-town', boots: 'spurred-brown twotone-tan', belt: 'sash-madder cartridge-brown', mouth: 'cigarillo-thin' },
  ],
  preacher: [
    { hat: 'preacher-black', shirt: 'stripe-town', vest: 'plain-black', coat: 'frock-grey duster-black', neck: 'cross-iron string-black', pants: 'stripe-town black-fine work-grey', boots: 'laced-tall riding-black', belt: 'cartridge-black cartridge-brown', eyewear: '- spectacles-wire round-dark' },
    { hat: 'preacher-black stovepipe-worn', shirt: 'work-blue black-silk', vest: 'plain-black stripe-grey', neck: 'cross-iron bones-string', coat: '- caped-navy', pants: 'work-grey black-fine', boots: 'riding-black laced-tall', belt: 'cartridge-black', gloves: 'riding-black -' },
  ],
  veteran: [
    { hat: 'slouch-grey slouch-blue kepi-grey', shirt: 'bib-navy work-blue', coat: 'caped-navy jacket-denim duster-tan', pants: 'cavalry-blue work-grey', boots: 'riding-black spurred-brown', belt: 'cartridge-black cartridge-brown double-rig', gloves: 'riding-black gauntlet-fringe -', eyewear: '- patch-leather' },
    { hat: 'kepi-grey slouch-grey campaign-olive', shirt: 'work-rust check-pine union-red', vest: 'plain-brown leather-black', bandana: 'scarf-wool kerchief-mustard', pants: 'cavalry-blue canvas-tan', boots: 'laced-tall spurred-brown', belt: 'cartridge-brown double-rig', strap: 'satchel-worn bandolier-single bandolier-crossed', mouth: 'pipe-corncob cigarillo-thin -' },
  ],
  duelist: [
    { hat: 'gambler-black plainsman-slate cattleman-cream', shirt: 'ruffle-white stripe-town black-silk', vest: 'stripe-grey brocade-teal', coat: 'frock-grey frock-wine', neck: 'cravat-silk tie-town', pants: 'black-fine stripe-town', boots: 'riding-black laced-tall silver-toe', belt: 'cartridge-black cartridge-brown', gloves: 'riding-black stud-silver' },
    { hat: 'bowler-black stovepipe-worn bowler-brown', shirt: 'stripe-town ruffle-white', vest: 'plain-black brocade-wine', neck: 'string-black cravat-silk', pants: 'stripe-town work-grey', boots: 'laced-tall riding-black', belt: 'sash-madder cartridge-brown', chest: 'watch-chain rose-lapel', eyewear: 'monocle-gold spectacles-wire -' },
  ],
  marksman: [
    { hat: 'campaign-olive plainsman-tan plainsman-slate', shirt: 'check-pine buckskin-tan work-blue', coat: 'fringe-tan jacket-canvas serape-green', pants: 'buckskin-fringe canvas-tan', boots: 'moccasin-tall laced-tall spurred-brown', belt: 'cartridge-brown double-rig', strap: 'satchel-worn bandolier-single', eyewear: 'spectacles-wire goggles-dust -', gloves: 'fingerless-grey' },
    { hat: 'fur-trapper straw-field', shirt: 'buckskin-tan check-red', vest: 'hide-cow fringe-suede plain-brown', bandana: 'scarf-wool kerchief-mustard', pants: 'canvas-tan buckskin-fringe', boots: 'moccasin-tall spurred-brown', belt: 'cartridge-brown snake-skin', neck: '- bones-string', mouth: 'pipe-corncob wheat-stalk -' },
    { hat: 'sombrero-ochre cattleman-trail', shirt: 'work-rust', coat: 'duster-tan serape-striped', bandana: 'kerchief-brick kerchief-black', eyewear: 'goggles-dust round-dark -', pants: 'denim-blue canvas-tan', boots: 'spurred-brown twotone-tan', belt: 'cartridge-brown cartridge-black', strap: 'bandolier-single -' },
  ],
};
/**
 * People who can afford to look like trouble: dark, dusty leather in layers, and one thing on them with a colour. Better folk of the
 * rougher trades wear these more often than the cuts above.
 */
const DARK: Cut[] = [
  { hat: 'cattleman-black plainsman-slate slouch-grey', shirt: 'black-silk bib-navy work-blue', vest: 'leather-black corset-laced plain-black', coat: 'mantle-ash duster-black', bandana: 'scarf-crimson mask-paisley kerchief-brick', pants: 'straps-thigh chaps-leather', boots: 'cuffed-tall riding-black', belt: 'double-rig cartridge-black studded-dark', strap: 'bandolier-crossed bandolier-single', gloves: 'riding-black stud-silver' },
  { hat: 'cattleman-black preacher-black', shirt: 'black-silk check-pine', coat: 'bounty-long duster-black duster-tan', bandana: 'skull-bone mask-black kerchief-black', pants: 'straps-thigh work-grey', boots: 'cuffed-tall snake-skin riding-black', belt: 'sash-madder', strap: 'bandolier-crossed rope-coil', gloves: 'gauntlet-fringe riding-black' },
  { hat: 'gambler-black slouch-blue cattleman-black', shirt: 'black-silk stripe-town', vest: 'brocade-wine corset-laced leather-black', coat: 'mantle-ash caped-navy -', neck: 'bones-string bolo-turquoise bolo-silver', pants: 'straps-thigh skirt-ruffled black-fine', boots: 'cuffed-tall silver-toe laced-tall', belt: 'double-rig snake-skin cartridge-black', gloves: 'stud-silver riding-black', strap: '- shoulder-rig' },
];
const ROUGH: Partial<Record<ArchetypeId, number>> = { outlaw: 0.7, gunslinger: 0.6, bountyhunter: 0.65, veteran: 0.45, heavy: 0.5, marksman: 0.4, duelist: 0.4, trickshooter: 0.35, showman: 0.25, gambler: 0.3, kid: 0.35 };
/** What people put on because of where they live. */
const LOCAL: Record<TerritoryId, string> = {
  'dustwater': 'hat.straw-field hat.cattleman-trail hat.bonnet-prairie bandana.kerchief-brick coat.jacket-canvas mouth.match-chewed',
  'broken-bit': 'vest.hide-cow pants.chaps-leather pants.chaps-woolly hat.straw-field hat.bonnet-prairie mouth.wheat-stalk buckle.steer-skull buckle.horseshoe-lucky strap.rope-coil hat.tengallon-tall',
  'cinder-gorge': 'eyewear.goggles-dust bandana.mask-black bandana.mask-paisley pants.straps-thigh hat.sombrero-ochre coat.serape-striped trinket.rattle-snake belt.snake-skin boots.snake-skin buckle.scorpion-black',
  'crooked-ace': 'hat.gambler-black hat.gambler-wine vest.brocade-wine vest.brocade-teal trinket.card-ace buckle.flush-royal mouth.cigar-fat neck.pearls-choker belt.sash-madder',
  'perdition-line': 'hat.engineer-striped trinket.goggles-brass coat.caped-navy chest.badge-deputy chest.watch-chain hat.bowler-brown shirt.stripe-town strap.satchel-worn',
  'black-vein': 'hat.miner-candle trinket.goggles-brass shirt.union-red strap.rope-coil strap.suspenders-plain gloves.work-tan boots.laced-tall eyewear.patch-leather',
  'hangmans-timber': 'coat.fur-buffalo hat.fur-trapper shirt.check-pine bandana.scarf-wool boots.moccasin-tall trinket.feather-eagle pants.chaps-woolly strap.rope-coil',
  'hollow-creek': 'hat.preacher-black hat.stovepipe-worn trinket.feather-crow trinket.skull-crow coat.duster-black neck.bones-string trinket.rose-dried chest.rose-lapel shirt.black-silk coat.mantle-ash bandana.skull-bone',
  'last-mile': 'coat.bounty-long bandana.scarf-crimson boots.silver-toe gloves.stud-silver trinket.skull-crow buckle.eagle-gold coat.duster-black hat.sombrero-silver neck.cross-iron',
};
/** Small things for whoever can afford one more. */
const EXTRAS = 'buckle.oval-silver buckle.star-iron buckle.horseshoe-lucky buckle.steer-skull buckle.scorpion-black buckle.eagle-gold buckle.flush-royal trinket.feather-eagle trinket.feather-crow trinket.bullets-brass trinket.rattle-snake trinket.card-ace trinket.rose-dried trinket.goggles-brass trinket.skull-crow chest.watch-chain chest.rose-lapel mouth.toothpick-plain mouth.cigarillo-thin mouth.cigar-fat gloves.riding-black gloves.stud-silver gloves.gauntlet-fringe'.split(' ');
const PLAIN: Partial<Record<Slot, string>> = { shirt: 'work-blue work-rust stripe-town check-red', pants: 'work-grey denim-blue canvas-tan', boots: 'spurred-brown', belt: 'cartridge-brown' };

/** How likely somebody of this class (row) wears something of that rarity (column: common, uncommon, rare, epic). */
const MEANS: Record<Class, Partial<Record<Rarity, number>>> = {
  common: { common: 7, uncommon: 1.3 }, uncommon: { common: 2, uncommon: 5, rare: 0.35 }, rare: { common: 0.6, uncommon: 3, rare: 6 }, epic: { common: 0.2, uncommon: 1.5, rare: 5, epic: 8 },
};
/** Fewest things of his own rarity somebody must have on to deserve it. */
const PROOF: Record<Class, number> = { common: 0, uncommon: 2, rare: 2, epic: 1 };

const HAIR: Record<BodyType, [string, number, number, number][]> = {
  // weight when young, weathered, old
  male: [['short-plain', 4, 4, 2], ['side-part', 3, 3, 1], ['slick-back', 2, 3, 1], ['shaggy-loose', 4, 3, 1], ['long-straight', 1.5, 1.5, 1], ['tail-low', 1.5, 1.5, 1], ['braid-long', 0.8, 0.8, 0.6], ['curls-loose', 2, 1, 0.4], ['wild-grey', 0, 0.4, 4], ['balding-ring', 0, 1.6, 4], ['bald-clean', 0.3, 1.2, 1.5], ['crest-cut', 0.8, 0.5, 0]],
  female: [['bun-pinned', 2, 4, 5], ['long-straight', 3, 2, 1], ['braid-long', 3, 3, 2], ['twin-braids', 3, 1, 0.5], ['curls-loose', 3, 2, 1], ['tail-low', 3, 3, 1.5], ['short-plain', 1.5, 1.5, 1], ['shaggy-loose', 1.5, 1.5, 0.5], ['wild-grey', 0, 0.2, 2.5], ['crest-cut', 0.6, 0.4, 0]],
};
const BEARD: [string, number, number, number][] = [['-', 9, 4, 2], ['stubble-day', 5, 5, 1], ['moustache-plain', 1.5, 4, 2], ['handlebar-waxed', 0.6, 2.5, 1.5], ['walrus-full', 0, 2, 3], ['goatee-sharp', 1.2, 2, 1], ['beard-full', 0.4, 3, 3], ['beard-long', 0, 0.5, 2.5], ['chops-mutton', 0.3, 1.4, 2], ['vandyke-fine', 0.3, 1, 1]];

export const DRESSED: readonly string[] = ['hat.fur-trapper', 'hat.miner-candle', 'hat.bonnet-prairie', 'hat.kepi-grey'];
/** Things that cannot be worn at once. Returns the slot that has to go, or null. */
export function clash(items: Appearance['items']): Slot | null {
  for (const id of Object.values(items)) for (const slot of itemById(id)?.hides ?? []) if (items[slot]) return slot;
  const has = (slot: Slot, start: string): boolean => Boolean(items[slot]?.startsWith(`${slot}.${start}`));
  const masked = has('bandana', 'mask') || has('bandana', 'skull');
  if (masked && items.mouth) return 'mouth';
  if (masked && (has('facialHair', 'beard') || has('facialHair', 'walrus'))) return 'facialHair';
  if (items.bandana && items.neck) return 'neck';
  if (has('shirt', 'union') && items.neck) return 'neck';
  if (items.trinket && (!items.hat || DRESSED.includes(items.hat))) return 'trinket';
  if (has('trinket', 'goggles') && items.eyewear) return 'trinket';
  if (has('hair', 'crest') && items.hat) return 'hair';
  if (has('belt', 'sash') && items.buckle) return 'buckle';
  if (has('strap', 'suspenders') && items.coat) return 'strap';
  return null;
}
export const wearable = (item: CosmeticItem | undefined, body: BodyType): item is CosmeticItem => {
  if (!item || (item.fits && !item.fits.includes(body))) return false;
  if (item.source === 'start') return item.slot === 'hair' || item.slot === 'facialHair';
  return item.source === 'loot' || item.source === 'shop';
};

export interface Dress { archetype: ArchetypeId; territory: TerritoryId; rarity: Class; body: BodyType; age: 0 | 1 | 2; /** What has already been seen in this town. */ taken?: ReadonlySet<string> }

function once(rng: Rng, d: Dress): Appearance['items'] {
  const means = MEANS[d.rarity];
  const choose = (slot: Slot, options: string[], none: boolean): string | null => {
    const open = options.map((o) => itemById(`${slot}.${o}`)).filter((i): i is CosmeticItem => wearable(i, d.body) && (means[i.rarity] ?? 0) > 0);
    if (!open.length || (none && rng.chance(1 / (open.length + 1)))) return null;
    return rng.weighted(open, (i) => (means[i.rarity] ?? 0) * (d.taken?.has(i.id) ? (slot === 'hat' || slot === 'coat' ? 0.06 : 0.3) : 1)).id;
  };
  const items: Appearance['items'] = {};
  const better = { common: 0, uncommon: 0.4, rare: 1, epic: 1.15 }[d.rarity];
  const cut = rng.pick(rng.chance((ROUGH[d.archetype] ?? 0) * better) ? DARK : CUTS[d.archetype]);
  for (const slot of SLOTS) {
    const all = cut[slot]?.split(' ');
    const id = all ? choose(slot, all.filter((o) => o !== '-'), all.includes('-')) : null;
    if (id) items[slot] = id;
  }
  // One or two habits of the place.
  const local = LOCAL[d.territory].split(' ').map(itemById).filter((i): i is CosmeticItem => wearable(i, d.body) && (means[i.rarity] ?? 0) > 0);
  for (let i = rng.chance(0.35) ? 2 : rng.chance(0.6) ? 1 : 0; i > 0 && local.length; i--) { const it = rng.weighted(local, (x) => (means[x.rarity] ?? 0) * (d.taken?.has(x.id) ? 0.1 : 1)); items[it.slot] = it.id; }
  const extras = EXTRAS.map(itemById).filter((i): i is CosmeticItem => wearable(i, d.body) && (means[i.rarity] ?? 0) > 0);
  for (let i = { common: rng.chance(0.3) ? 1 : 0, uncommon: 1, rare: 2, epic: 2 }[d.rarity]; i > 0; i--) { const it = rng.weighted(extras, (x) => means[x.rarity] ?? 0); items[it.slot] ??= it.id; }
  for (const slot of REQUIRED_SLOTS) items[slot] ??= choose(slot, PLAIN[slot]!.split(' '), false)!;
  const grown = ([, ...w]: [string, number, number, number], rare: string | undefined): number => w[d.age]! * (rare === 'rare' && (d.rarity === 'common' || d.rarity === 'uncommon') ? 0 : 1);
  items.hair = `hair.${rng.weighted(HAIR[d.body], (h) => grown(h, itemById(`hair.${h[0]}`)?.rarity) * (h[0] === 'crest-cut' && items.hat ? 0 : 1))[0]}`;
  if (d.body === 'male') { const f = rng.weighted(BEARD, (b) => grown(b, itemById(`facialHair.${b[0]}`)?.rarity))[0]; if (f !== '-') items.facialHair = `facialHair.${f}`; }
  // Three pieces of buckskin are a costume.
  if (Object.values(items).filter((id) => /buckskin|\.fringe/.test(id)).length > 2 && items.pants === 'pants.buckskin-fringe') items.pants = rng.pick(['pants.work-grey', 'pants.denim-blue', 'pants.canvas-tan']);
  // A bare head is rare out here, and usually on purpose.
  if (items.hat && rng.chance(0.06)) { delete items.hat; if (d.age < 2 && (d.rarity === 'rare' || d.rarity === 'epic') && rng.chance(0.6)) items.hair = 'hair.crest-cut'; }
  for (let slot = clash(items); slot; slot = clash(items)) delete items[slot];
  return items;
}
const worth = (items: Appearance['items'], r: Rarity): number => Object.values(items).filter((id) => itemById(id)?.rarity === r && !id.startsWith('hair.')).length;

/** Dresses somebody. Tries again until the clothes are as good as the person. */
export function dress(rng: Rng, d: Dress): Appearance['items'] {
  let best = once(rng.fork('0'), d);
  for (let i = 1; i < 24 && worth(best, d.rarity) < PROOF[d.rarity]; i++) { const next = once(rng.fork(String(i)), d); if (worth(next, d.rarity) > worth(best, d.rarity)) best = next; }
  return best;
}
