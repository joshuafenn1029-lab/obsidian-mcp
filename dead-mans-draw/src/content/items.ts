// CONTRACT: every wearable thing in the game. Ids are forever: they are in people's saves. Add freely, never rename or remove.
// The shape (between the dot and the dash) names a painter in src/character. Enemies wear these too, and what they wear is what they drop.
import type { CosmeticItem, ItemSource, Slot } from '../types/appearance';
import type { Rarity } from '../types/common';

/** The dyes of the frontier. Nothing here is as red as blood. */
export const DYE = {
  bone: '#e6dcc4', cream: '#efe4cb', linen: '#d9c9a5', straw: '#d2ab5c', dust: '#b89a6b', ochre: '#c08a3a', mustard: '#b8862f',
  saddle: '#8a5a34', umber: '#5b3d27', coffee: '#3d2a20', soot: '#2b2426', coal: '#1f1b20', ash: '#a39d92', grey: '#77726c', iron: '#585c60',
  slate: '#4a5560', denim: '#3f5670', navy: '#2a3550', teal: '#3d6763', moss: '#5a6340', sage: '#8a9270', pine: '#33493c',
  madder: '#7d2f28', brick: '#9c4a34', rust: '#a45a2c', plum: '#4f2c40', wine: '#5e2230', rose: '#b0706a',
  brass: '#c39a4a', gold: '#d9ae4e', silver: '#b9bcbd', copper: '#b06a3f', white: '#f2ece0',
} as const;
const D = DYE;

type Extra = Partial<Pick<CosmeticItem, 'fits' | 'hides' | 'price'>>;
const it = (id: string, name: string, rarity: Rarity, source: ItemSource, colors: string[], blurb: string, extra: Extra = {}): CosmeticItem => {
  const [slot, rest] = id.split('.') as [Slot, string];
  return { id, slot, shape: rest.split('-')[0] as string, name, rarity, source, colors, blurb, ...extra };
};
const F: Extra = { fits: ['female'] };
const M: Extra = { fits: ['male'] };

export const ITEMS: CosmeticItem[] = [
  /* -------------------------------------------------------------- hats: [felt, band, accent] */
  it('hat.straw-worn', 'Worn straw hat', 'common', 'start', [D.straw, '#6b4a2b', D.dust], 'Keeps off the sun, and most of the respect.'),
  it('hat.straw-field', 'Field straw', 'common', 'loot', ['#c49a4e', D.madder, D.dust], 'Still smells of somebody else’s harvest.'),
  it('hat.cattleman-trail', 'Trail cattleman', 'common', 'loot', ['#7a5230', '#3a261b', D.brass], 'Creased by rain, dust and one mule.'),
  it('hat.cattleman-black', 'Black cattleman', 'uncommon', 'loot', [D.soot, '#5a2a22', D.silver], 'The bad ones wear black. So do the ones who want you to think it.'),
  it('hat.cattleman-cream', 'Cream cattleman', 'rare', 'loot', [D.cream, D.umber, D.gold], 'Takes nerve to keep a hat this clean.'),
  it('hat.plainsman-tan', 'Plainsman', 'common', 'shop', [D.dust, '#4b3322', D.brass], 'Round crown, flat brim, no opinions.', { price: 120 }),
  it('hat.plainsman-slate', 'Slate plainsman', 'uncommon', 'loot', [D.slate, D.soot, D.silver], 'For people who count exits.'),
  it('hat.gambler-black', 'Riverboat gambler', 'uncommon', 'loot', [D.coal, D.madder, D.gold], 'Won in a game nobody else remembers agreeing to.'),
  it('hat.gambler-wine', 'Wine gambler', 'rare', 'loot', [D.wine, D.coal, D.gold], 'The brim is steam-curled. So was its owner.'),
  it('hat.bowler-brown', 'Brown bowler', 'common', 'loot', ['#54392a', D.soot, D.brass], 'City hat. Dents easily, apologises never.'),
  it('hat.bowler-black', 'Undented bowler', 'uncommon', 'shop', [D.coal, '#3a2a35', D.silver], 'Undented so far.', { price: 380 }),
  it('hat.stovepipe-worn', 'Tired stovepipe', 'uncommon', 'loot', ['#36302f', D.umber, D.brass], 'Adds eight inches and a target.'),
  it('hat.sombrero-ochre', 'Ochre sombrero', 'uncommon', 'loot', [D.ochre, D.madder, D.cream], 'Shade enough for two, if you got along.'),
  it('hat.sombrero-silver', 'Silver-thread sombrero', 'epic', 'loot', [D.coal, D.silver, D.silver], 'Every stitch was paid for by somebody slower.'),
  it('hat.slouch-grey', 'Grey slouch hat', 'common', 'loot', ['#7f7d76', D.brass, D.gold], 'From a war its owner was still losing.'),
  it('hat.slouch-blue', 'Blue slouch hat', 'uncommon', 'loot', [D.navy, D.gold, D.gold], 'The cord is real gold thread. The medals were not.'),
  it('hat.preacher-black', 'Preacher’s flat-brim', 'uncommon', 'loot', [D.soot, D.coal, D.bone], 'Casts a shadow shaped like a verdict.'),
  it('hat.campaign-olive', 'Campaign hat', 'common', 'shop', [D.moss, D.umber, D.brass], 'Four dents, precisely placed.', { price: 160 }),
  it('hat.kepi-grey', 'Old kepi', 'uncommon', 'loot', ['#8a8780', D.coal, D.gold], 'Nobody has the heart to tell him it is over.'),
  it('hat.fur-trapper', 'Trapper’s fur cap', 'uncommon', 'loot', ['#6d4c33', '#46301f', D.dust], 'It bit him first.'),
  it('hat.miner-candle', 'Candle cap', 'uncommon', 'loot', [D.umber, D.iron, D.cream], 'Light work, if you do not sneeze.'),
  it('hat.engineer-striped', 'Engineer’s cap', 'common', 'loot', [D.denim, D.bone, D.soot], 'Smells of coal and being late.'),
  it('hat.bonnet-prairie', 'Prairie bonnet', 'common', 'loot', [D.linen, D.teal, D.white], 'Nobody ever expects the bonnet.', F),
  it('hat.tengallon-tall', 'Ten-gallon tall', 'rare', 'loot', ['#a27a4c', D.coffee, D.gold], 'Holds about a quart. Do not test this.'),
  it('hat.jackal-black', 'The Jackal’s hat', 'boss', 'boss', [D.coal, '#8d7f66', D.bone], 'The band is teeth. He said they were a jackal’s.'),
  it('hat.matron-black', 'Ma’s Sunday hat', 'boss', 'boss', ['#2d2530', D.plum, D.rose], 'She wore it to church and to eleven funerals.'),
  it('hat.concho-silver', 'Silver-concho hat', 'boss', 'boss', ['#8f9396', D.coal, '#dfe3e4'], 'Blinds a man at sixty paces, which was the idea.'),
  it('hat.joker-red', 'Red Jack’s gambler', 'boss', 'boss', ['#6f1f24', D.coal, D.cream], 'One card in the band. Do not ask which.'),
  it('hat.marshal-iron', 'The Iron Sheriff’s hat', 'boss', 'boss', ['#5d6165', D.coal, D.silver], 'Heavier than it looks. Everything about him was.'),
  it('hat.veil-black', 'The Widow’s veil', 'boss', 'boss', [D.coal, '#2a2028', '#4b3b48'], 'Lace, so you cannot see whether she is sorry.'),
  it('hat.hangman-hood', 'The Hangman’s wide-brim', 'boss', 'boss', ['#3b322b', '#a58d62', D.coal], 'Banded with thirteen turns of rope.'),
  it('hat.undertaker-tall', 'The Undertaker’s tall hat', 'boss', 'boss', ['#201c22', '#0f0d11', '#6f6a78'], 'Crepe trails from it, for whoever is next.'),
  it('hat.reckoning-bone', 'The Last Reckoning', 'boss', 'boss', ['#d8cfb8', '#1a1216', '#8a1a14'], 'It fits you perfectly. It always did.'),
  it('hat.tengallon-white', 'Bare-wood white', 'legendary', 'milestone', [D.white, D.coal, D.gold], 'There is nobody left to get it dirty.'),

  /* ------------------------------------------------------ hat trinkets: [main, second] */
  it('trinket.feather-eagle', 'Eagle feather', 'uncommon', 'loot', ['#efe6d2', '#4a3527'], 'Dropped, not taken. Ask the eagle.'),
  it('trinket.feather-crow', 'Crow feather', 'common', 'shop', ['#25222b', '#4a4a5c'], 'Crows remember faces. Now it is on yours.', { price: 60 }),
  it('trinket.card-ace', 'Ace in the band', 'rare', 'loot', [D.cream, '#2a2028'], 'It has been up better sleeves.'),
  it('trinket.bullets-brass', 'Spare rounds', 'common', 'loot', [D.brass, D.copper], 'Three. One for luck, two for the other kind.'),
  it('trinket.rattle-snake', 'Snake rattle', 'uncommon', 'loot', ['#b59a6b', '#6f5838'], 'The snake wants it back.'),
  it('trinket.rose-dried', 'Dried rose', 'rare', 'loot', ['#7b3a36', D.moss], 'Somebody waited at a station once.'),
  it('trinket.skull-crow', 'Crow skull', 'epic', 'loot', [D.bone, D.soot], 'Subtle, he said.'),
  it('trinket.goggles-brass', 'Boiler goggles', 'rare', 'loot', [D.brass, '#2f4d4f'], 'For looking straight at things you should not.'),
  it('trinket.star-tin', 'Tin star, bent', 'epic', 'milestone', [D.silver, D.iron], 'Bent by a bullet meant for the man behind it.'),
  it('trinket.horseshoe-luck', 'Lucky shoe nail', 'uncommon', 'contract', [D.iron, D.silver], 'The horse was less lucky.'),

  /* -------------------------------------------- hair: colour comes from the person, not the item */
  it('hair.short-plain', 'Cropped', 'common', 'start', [], 'Cut with whatever was sharp.'),
  it('hair.side-part', 'Side part', 'common', 'start', [], 'Held down with spit and ambition.'),
  it('hair.slick-back', 'Slicked back', 'common', 'shop', [], 'Bear grease. The bear objected.', { price: 40 }),
  it('hair.shaggy-loose', 'Shaggy', 'common', 'start', [], 'Three states since the last barber.'),
  it('hair.long-straight', 'Long and straight', 'uncommon', 'shop', [], 'Catches the wind at the right moment.', { price: 90 }),
  it('hair.tail-low', 'Low tail', 'common', 'start', [], 'Out of the eyes, out of the way.'),
  it('hair.braid-long', 'Long braid', 'uncommon', 'shop', [], 'Plaited on horseback.', { price: 90 }),
  it('hair.twin-braids', 'Twin braids', 'common', 'start', [], 'Twice the braid.'),
  it('hair.bun-pinned', 'Pinned up', 'common', 'start', [], 'Four pins. One is a lockpick.', F),
  it('hair.curls-loose', 'Loose curls', 'uncommon', 'shop', [], 'Natural. Mostly.', { price: 90 }),
  it('hair.wild-grey', 'Prospector’s wild', 'uncommon', 'loot', [], 'He heard a comb once.'),
  it('hair.balding-ring', 'Receding', 'common', 'shop', [], 'The hat is doing all the work.', { price: 10, fits: ['male'] }),
  it('hair.bald-clean', 'Bald', 'common', 'start', [], 'Aerodynamic.'),
  it('hair.crest-cut', 'High crest', 'rare', 'loot', [], 'Cut for a fight and kept for the next one.'),

  /* ------------------------------------------------------------------ facial hair */
  it('facialHair.stubble-day', 'Three-day stubble', 'common', 'start', [], 'It has been nine days.', M),
  it('facialHair.moustache-plain', 'Plain moustache', 'common', 'start', [], 'Standard issue.', M),
  it('facialHair.handlebar-waxed', 'Waxed handlebar', 'uncommon', 'shop', [], 'Points at both exits.', { ...M, price: 110 }),
  it('facialHair.walrus-full', 'Walrus', 'uncommon', 'loot', [], 'Strains the soup.', M),
  it('facialHair.goatee-sharp', 'Sharp goatee', 'common', 'shop', [], 'Suggests a scheme.', { ...M, price: 50 }),
  it('facialHair.beard-full', 'Full beard', 'common', 'start', [], 'Warm in winter. Warm in summer.', M),
  it('facialHair.beard-long', 'Prophet’s beard', 'rare', 'loot', [], 'Something lives in it. They have an understanding.', M),
  it('facialHair.chops-mutton', 'Mutton chops', 'uncommon', 'loot', [], 'A beard with the middle paid off.', M),
  it('facialHair.vandyke-fine', 'Fine vandyke', 'rare', 'loot', [], 'Trimmed daily, even on the run.', M),

  /* --------------------------------------------------------------- eyewear: [frame, glass] */
  it('eyewear.round-dark', 'Dark round glasses', 'rare', 'loot', [D.iron, '#181820'], 'Nobody can see you blink.'),
  it('eyewear.spectacles-wire', 'Wire spectacles', 'common', 'shop', [D.brass, '#cfd8d2'], 'For reading the small print on your own poster.', { price: 80 }),
  it('eyewear.patch-leather', 'Eyepatch', 'uncommon', 'loot', [D.coffee, D.soot], 'The other one is the good one.'),
  it('eyewear.monocle-gold', 'Gold monocle', 'epic', 'loot', [D.gold, '#d9e2dc'], 'Pops out at the worst moment, magnificently.'),
  it('eyewear.goggles-dust', 'Dust goggles', 'uncommon', 'loot', [D.saddle, '#4a4a3a'], 'Sand-proof. Bring two pairs to Cinder Gorge.'),
  it('eyewear.spectacles-gold', 'Gold-rimmed spectacles', 'epic', 'milestone', [D.gold, '#dfe6df'], 'For seeing who it was, afterwards.'),

  /* ------------------------------------------------------------------ mouth: [main, tip] */
  it('mouth.cigar-fat', 'Fat cigar', 'uncommon', 'loot', ['#5a3a22', '#e8884a'], 'Lit by the last man who lost.'),
  it('mouth.cigarillo-thin', 'Thin cigarillo', 'common', 'loot', ['#6b4a2c', '#e8884a'], 'Two for a nickel, both terrible.'),
  it('mouth.toothpick-plain', 'Toothpick', 'common', 'shop', [D.linen], 'Moves when you think.', { price: 15 }),
  it('mouth.wheat-stalk', 'Wheat stalk', 'common', 'loot', [D.straw, D.ochre], 'Says you have all day.'),
  it('mouth.pipe-corncob', 'Corncob pipe', 'uncommon', 'loot', [D.ochre, D.coffee], 'Draws better than its owner did.'),
  it('mouth.match-chewed', 'Chewed match', 'common', 'loot', [D.dust, '#8d3a28'], 'Striking.'),
  it('mouth.cigar-legend', 'The Outlaw’s last cigar', 'legendary', 'legendary', ['#3b2417', '#ffb25a'], 'It has never gone out. Nobody discusses it.'),
  it('mouth.cigar-banded', 'Banker’s cigar', 'epic', 'milestone', ['#4a2e1a', '#ffb25a'], 'The band costs more than the leaf. That is banking.'),

  /* -------------------------------------------------------------- bandanas: [cloth, pattern] */
  it('bandana.kerchief-brick', 'Brick kerchief', 'common', 'loot', [D.brick, D.cream], 'Napkin, tourniquet, flag of truce.'),
  it('bandana.kerchief-navy', 'Navy kerchief', 'common', 'shop', [D.navy, D.bone], 'Hides soup better than the brick one.', { price: 70 }),
  it('bandana.kerchief-mustard', 'Mustard kerchief', 'common', 'loot', [D.mustard, D.umber], 'Matches the mustard.'),
  it('bandana.kerchief-black', 'Black kerchief', 'uncommon', 'loot', [D.soot, D.grey], 'For formal robberies.'),
  it('bandana.mask-black', 'Road agent’s mask', 'uncommon', 'loot', [D.soot, D.iron], 'Everyone knows it is you. It is the hat.'),
  it('bandana.mask-paisley', 'Paisley mask', 'rare', 'loot', [D.madder, D.cream], 'Stolen from a bank, along with the bank.'),
  it('bandana.scarf-wool', 'Trail scarf', 'common', 'loot', [D.sage, D.pine], 'Somebody’s grandmother is looking for you.'),
  it('bandana.scarf-crimson', 'Long crimson scarf', 'epic', 'loot', ['#7c2320', '#4d1516'], 'Arrives a second after you do.'),
  it('bandana.scarf-white', 'Unspotted scarf', 'epic', 'milestone', [D.white, D.ash], 'White on purpose.'),
  it('bandana.skull-bone', 'Bone-jaw mask', 'epic', 'loot', ['#cfc4a8', '#8a2f28'], 'Carved from something that did not need it any more.'),

  /* --------------------------------------------------------------------- neck: [main, second] */
  it('neck.string-black', 'String tie', 'common', 'loot', [D.coal], 'Black ribbon. Doubles as a fuse.'),
  it('neck.bolo-silver', 'Silver bolo', 'uncommon', 'loot', [D.coffee, D.silver], 'The slide is a flattened dollar.'),
  it('neck.bolo-turquoise', 'Turquoise bolo', 'rare', 'loot', [D.coffee, '#4f9a94'], 'The colour of water, out here. A rumour.'),
  it('neck.cravat-silk', 'Silk cravat', 'rare', 'loot', [D.cream, D.gold], 'Tied by a man who owned a mirror.'),
  it('neck.tie-town', 'Town tie', 'common', 'shop', [D.plum, D.coal], 'For the bank. Either reason.', { price: 85 }),
  it('neck.cross-iron', 'Iron cross', 'uncommon', 'loot', [D.iron, D.coffee], 'Stopped a bullet once. Not for him.'),
  it('neck.bones-string', 'Bone string', 'rare', 'loot', [D.bone, D.coffee], 'Chicken. Probably.'),
  it('neck.pearls-choker', 'Pearl choker', 'epic', 'loot', [D.white, D.coal], 'A gift from three husbands.', F),
  it('neck.noose-cut', 'The rope that broke', 'legendary', 'legendary', ['#a58d62', '#6f5a38'], 'They tried. It was a very good rope, too.'),
  it('neck.string-red', 'Sunset ribbon', 'rare', 'milestone', [D.madder], 'One for every fifty. Laundry not included.'),

  /* ------------------------------------------------------------------ shirts: [cloth, trim, buttons] */
  it('shirt.work-white', 'Worn white shirt', 'common', 'start', [D.bone, '#c9bb9a', D.umber], 'White, historically.'),
  it('shirt.work-blue', 'Faded work shirt', 'common', 'loot', ['#71869a', '#566a7d', D.bone], 'Faded evenly, which takes years.'),
  it('shirt.work-rust', 'Rust work shirt', 'common', 'shop', [D.rust, '#7d4322', D.bone], 'Will not show the rust.', { price: 60 }),
  it('shirt.check-red', 'Madder flannel', 'common', 'loot', [D.madder, D.coal, D.bone], 'Itches. Builds character.'),
  it('shirt.check-pine', 'Pine flannel', 'uncommon', 'loot', [D.pine, D.dust, D.bone], 'Smells of resin and solitude.'),
  it('shirt.stripe-town', 'Striped town shirt', 'common', 'loot', [D.cream, D.slate, D.iron], 'Sleeve garters not included.'),
  it('shirt.bib-navy', 'Bib-front shirt', 'uncommon', 'loot', [D.navy, D.brass, D.brass], 'Twelve buttons more than required.'),
  it('shirt.union-red', 'Red union suit', 'common', 'loot', ['#93453a', '#6e2f28', D.bone], 'Technically underwear. Technically.'),
  it('shirt.ruffle-white', 'Ruffled dress shirt', 'rare', 'loot', [D.white, D.linen, D.gold], 'For losing money in.'),
  it('shirt.buckskin-tan', 'Buckskin shirt', 'uncommon', 'loot', ['#b98a55', '#8d6337', D.umber], 'Softer than the man who made it.'),
  it('shirt.blouse-cream', 'Cream blouse', 'common', 'start', [D.cream, D.linen, D.umber], 'Sleeves enough to hide an ace.', F),
  it('shirt.black-silk', 'Black silk shirt', 'epic', 'loot', ['#27232c', '#3d3744', D.silver], 'Cool to the touch. So is he, now.'),
  it('shirt.bib-black', 'Buttoned black', 'epic', 'milestone', [D.coal, D.silver, D.silver], 'All fourteen buttons. Not one replaced.'),

  /* ------------------------------------------------------------------- vests: [front, trim, buttons] */
  it('vest.plain-brown', 'Plain vest', 'common', 'loot', ['#6b4a30', '#4b3322', D.brass], 'Pockets. Four. The height of luxury.'),
  it('vest.plain-black', 'Lawman’s vest', 'uncommon', 'loot', [D.soot, D.coal, D.silver], 'The pin holes are where the badge was.'),
  it('vest.stripe-grey', 'Pinstripe vest', 'uncommon', 'loot', ['#4d4a50', '#807a80', D.silver], 'Banker’s cut. The banker was, too.'),
  it('vest.brocade-wine', 'Wine brocade', 'rare', 'loot', [D.wine, D.gold, D.gold], 'Loud enough to cover a shuffle.'),
  it('vest.brocade-teal', 'Teal brocade', 'rare', 'loot', ['#2f5753', D.gold, D.gold], 'From a dealer who folded.'),
  it('vest.hide-cow', 'Cowhide vest', 'uncommon', 'loot', [D.bone, '#4a3324', D.umber], 'Still has the brand. Not your brand.'),
  it('vest.fringe-suede', 'Fringed suede', 'uncommon', 'shop', ['#a8763f', '#7d5227', D.umber], 'Arrives, then arrives again.', { price: 420 }),
  it('vest.leather-black', 'Oiled leather vest', 'rare', 'loot', ['#2e2624', '#4d3b32', D.iron], 'Creaks at exactly the wrong moments.'),
  it('vest.silver-thread', 'Silver-thread vest', 'legendary', 'legendary', ['#3a3f4a', D.silver, D.silver], 'Moonlight, tailored.'),
  it('vest.brocade-black', 'Four-wall brocade', 'epic', 'milestone', ['#29252c', D.gold, D.gold], 'Cut from a curtain in a town that no longer needs one.'),
  it('vest.corset-laced', 'Laced leather bodice', 'uncommon', 'loot', ['#5a3d29', '#3a261a', D.brass], 'Two buckles, eleven eyelets, one hidden knife.', F),

  /* -------------------------------------------------------------------- coats: [cloth, lining, trim] */
  it('coat.duster-tan', 'Trail duster', 'uncommon', 'loot', ['#a98a5c', '#7a6040', D.umber], 'Ankle-length, for people who like entrances.'),
  it('coat.duster-black', 'Black duster', 'rare', 'loot', ['#2c272b', '#5a2a26', D.iron], 'Undertakers have asked for the pattern.'),
  it('coat.frock-grey', 'Grey frock coat', 'uncommon', 'loot', ['#5b5a5e', '#3c3a40', D.silver], 'Respectable from the front.'),
  it('coat.frock-wine', 'Gambler’s frock', 'rare', 'loot', ['#4a2230', D.gold, D.gold], 'Six inside pockets, all of them empty, he swore.'),
  it('coat.jacket-canvas', 'Canvas jacket', 'common', 'loot', ['#8f7447', '#5f4a2b', D.brass], 'Stands up by itself.'),
  it('coat.jacket-denim', 'Denim jacket', 'common', 'shop', [D.denim, '#2c3d52', D.copper], 'Riveted, like a boiler.', { price: 260 }),
  it('coat.fur-buffalo', 'Buffalo coat', 'rare', 'loot', ['#5a4030', '#3a281d', D.dust], 'Forty pounds of warm opinion.'),
  it('coat.serape-striped', 'Striped serape', 'uncommon', 'loot', ['#9c6a35', D.madder, D.cream], 'Hides a hand. Which hand?', { hides: ['vest', 'strap', 'chest'] }),
  it('coat.serape-green', 'Moss serape', 'rare', 'loot', [D.moss, D.pine, D.ochre], 'He never said his name.', { hides: ['vest', 'strap', 'chest'] }),
  it('coat.caped-navy', 'Caped greatcoat', 'rare', 'loot', [D.navy, D.gold, D.gold], 'Cavalry issue. The cavalry would like a word.'),
  it('coat.fringe-tan', 'Fringed buckskin', 'uncommon', 'loot', ['#b5864e', '#86592e', D.umber], 'A hundred little farewells.'),
  it('coat.bolero-red', 'Bolero jacket', 'uncommon', 'loot', ['#6e2b2a', D.gold, D.gold], 'Short, sharp, and embroidered with intent.', F),
  it('coat.bounty-long', 'Bounty hunter’s coat', 'epic', 'loot', ['#4a4436', '#2f2b24', D.brass], 'Every tear is a story. Every patch is an ending.'),
  it('coat.jackal-hide', 'Jackal-collar coat', 'boss', 'boss', ['#3a312c', '#8d7f66', D.bone], 'The collar still bristles.'),
  it('coat.undertaker-tails', 'Mourning tailcoat', 'boss', 'boss', ['#211d25', '#4b4658', '#7d788a'], 'Measured for a taller man. They all were.'),
  it('coat.reckoning-ash', 'Coat of ash', 'boss', 'boss', ['#8d877b', '#2a2023', '#a3120f'], 'Leaves no footprints, only a chill.'),
  it('coat.duster-bone', 'Bone duster', 'epic', 'milestone', ['#d6c8a8', '#7a6040', D.umber], 'Pale enough to be seen coming. They still did not leave.'),
  it('coat.caped-campfire', 'Campfire greatcoat', 'legendary', 'milestone', ['#4b3a3a', '#c08a3a', D.gold], 'Smells of twelve stories, all of them yours now.'),
  it('coat.mantle-ash', 'Drifter’s half-cape', 'rare', 'loot', ['#4b4440', '#2f2a2b', D.copper], 'Hangs off one shoulder and hides the other hand.'),

  /* ------------------------------------------------------------------- straps: [leather, metal] */
  it('strap.bandolier-single', 'Bandolier', 'uncommon', 'loot', [D.umber, D.brass], 'Thirty rounds. You get three.'),
  it('strap.bandolier-crossed', 'Crossed bandoliers', 'rare', 'loot', [D.coffee, D.brass], 'Overprepared looks good on you.'),
  it('strap.suspenders-plain', 'Suspenders', 'common', 'shop', [D.saddle, D.brass], 'Twang.', { price: 45 }),
  it('strap.satchel-worn', 'Post satchel', 'common', 'loot', ['#7d5633', D.brass], 'Eleven undelivered letters.'),
  it('strap.rope-coil', 'Coil of rope', 'uncommon', 'loot', ['#b79c6d', D.umber], 'Forty feet. Never asked what for.'),
  it('strap.shoulder-rig', 'Shoulder rig', 'rare', 'loot', [D.coffee, D.iron], 'The empty holster is the worrying part.'),
  it('strap.bandolier-odd', 'One of each', 'epic', 'milestone', ['#6a4a34', D.silver], 'No two rounds alike. Neither were they.'),

  /* --------------------------------------------------------------------- chest: [main, second] */
  it('chest.star-sheriff', 'Sheriff’s star', 'rare', 'loot', [D.silver, D.iron], 'Worn by better men and worse ones.'),
  it('chest.badge-deputy', 'Deputy’s badge', 'uncommon', 'loot', [D.brass, D.umber], 'Comes with half the pay and all the bullets.'),
  it('chest.watch-chain', 'Watch and chain', 'uncommon', 'loot', [D.gold, D.umber], 'Stopped at the exact time he did.'),
  it('chest.rose-lapel', 'Lapel rose', 'rare', 'loot', [D.rose, D.moss], 'Pinned on by somebody who meant it.'),
  it('chest.medal-valor', 'Valor medal', 'epic', 'achievement', [D.gold, D.navy], 'For conspicuous stubbornness.'),
  it('chest.star-shot', 'Star with a hole in it', 'legendary', 'legendary', [D.silver, D.coal], 'It almost worked.'),
  it('chest.badge-marshal', 'Honorary marshal', 'rare', 'milestone', [D.gold, D.iron], 'Honorary means unpaid.'),

  /* -------------------------------------------------------------------- gloves: [leather, trim] */
  it('gloves.work-tan', 'Work gloves', 'common', 'loot', [D.saddle, D.umber], 'Honest gloves. Third owner.'),
  it('gloves.riding-black', 'Black riding gloves', 'uncommon', 'loot', [D.soot, D.iron], 'Leaves no prints. Nobody checks yet.'),
  it('gloves.fingerless-grey', 'Fingerless gloves', 'common', 'shop', ['#5e564c', D.soot], 'All of the grip, half of the glove.', { price: 75 }),
  it('gloves.gauntlet-fringe', 'Fringed gauntlets', 'rare', 'loot', ['#a8763f', D.umber], 'Wave slowly for full effect.'),
  it('gloves.lace-black', 'Black lace gloves', 'boss', 'boss', ['#231d26', '#4b3b48'], 'She never took them off. Not even to shoot.'),
  it('gloves.stud-silver', 'Studded gloves', 'epic', 'loot', [D.coal, D.silver], 'Shake hands once.'),
  it('gloves.riding-white', 'Clean hands', 'epic', 'milestone', [D.white, D.linen], 'The judge asked to shake one.'),

  /* --------------------------------------------------------------------- belts: [leather, metal] */
  it('belt.plain-leather', 'Basic belt', 'common', 'start', ['#5f4028', D.brass], 'Holds up the trousers. That is the whole pitch.'),
  it('belt.cartridge-brown', 'Cartridge belt', 'common', 'loot', ['#6b4427', D.brass], 'Jingles at dinner.'),
  it('belt.cartridge-black', 'Black cartridge belt', 'uncommon', 'loot', [D.soot, D.silver], 'Loops for forty, silence for one.'),
  it('belt.double-rig', 'Double rig', 'rare', 'loot', [D.umber, D.brass], 'Two belts. One for each kind of trouble.'),
  it('belt.studded-dark', 'Studded belt', 'uncommon', 'shop', [D.coffee, D.silver], 'Weighs as much as a small regret.', { price: 340 }),
  it('belt.sash-madder', 'Madder sash', 'uncommon', 'loot', ['#80332b', '#5b221f'], 'Silk, wound twice, for luck and lumbago.'),
  it('belt.snake-skin', 'Rattler belt', 'rare', 'loot', ['#a08b5c', D.brass], 'He was longer in person.'),
  it('belt.cartridge-notched', 'Notched cartridge belt', 'epic', 'milestone', ['#4e3422', D.gold], 'Thirty notches. It holds up trousers with difficulty.'),

  /* ----------------------------------------------------------------------- buckles: [metal, detail] */
  it('buckle.square-brass', 'Square brass buckle', 'common', 'start', [D.brass, D.umber], 'Square. Brass. A buckle.'),
  it('buckle.oval-silver', 'Oval silver buckle', 'uncommon', 'loot', [D.silver, D.iron], 'Polished on somebody else’s sleeve.'),
  it('buckle.star-iron', 'Lone star buckle', 'uncommon', 'loot', [D.iron, D.silver], 'One star. Would wear again.'),
  it('buckle.horseshoe-lucky', 'Horseshoe buckle', 'uncommon', 'loot', [D.copper, D.umber], 'Points up, or the luck runs into your boots.'),
  it('buckle.steer-skull', 'Steer skull buckle', 'rare', 'loot', [D.bone, D.umber], 'Heavier than the trousers.'),
  it('buckle.eagle-gold', 'Gilded eagle', 'epic', 'loot', [D.gold, D.umber], 'Decorated by a wealthy man. Relieved of by you.'),
  it('buckle.flush-royal', 'Royal flush buckle', 'epic', 'loot', [D.gold, D.madder], 'Unbeatable, at cards.'),
  it('buckle.scorpion-black', 'Scorpion buckle', 'rare', 'loot', [D.coal, D.brass], 'Stings when you sit.'),
  it('buckle.jackal-head', 'Jackal-head buckle', 'boss', 'boss', ['#a38f68', '#1a1216'], 'It is not smiling. That is just its mouth.'),
  it('buckle.shield-iron', 'The Iron Sheriff’s shield', 'boss', 'boss', ['#70767a', D.silver], 'Dented twice. Not by you, he said, wrongly.'),
  it('buckle.coffin-lead', 'Coffin buckle', 'boss', 'boss', ['#6f6a78', '#2a2530'], 'Opens. Do not.'),

  /* ----------------------------------------------------------------------- trousers: [cloth, trim, detail] */
  it('pants.work-brown', 'Dirty brown trousers', 'common', 'start', ['#6a4c33', '#4a3422', D.umber], 'Brown when bought. Browner since.'),
  it('pants.work-grey', 'Grey work trousers', 'common', 'loot', ['#6b6761', '#4a4744', D.soot], 'Knees by a previous owner.'),
  it('pants.denim-blue', 'Riveted denims', 'common', 'loot', [D.denim, '#2c3d52', D.copper], 'They will never catch on.'),
  it('pants.canvas-tan', 'Canvas trousers', 'common', 'shop', ['#b59a68', '#8a7146', D.umber], 'Tent-grade.', { price: 90 }),
  it('pants.stripe-town', 'Striped trousers', 'uncommon', 'loot', ['#4a464c', '#8a8288', D.coal], 'Pressed. In this heat.'),
  it('pants.cavalry-blue', 'Cavalry trousers', 'uncommon', 'loot', ['#4f6480', D.gold, D.navy], 'The stripe makes you run faster. He did not run.'),
  it('pants.chaps-leather', 'Leather chaps', 'uncommon', 'loot', ['#5d4c3c', '#8a5a34', D.brass], 'For brush, thorns and swagger.'),
  it('pants.chaps-woolly', 'Woolly chaps', 'rare', 'loot', ['#4d4136', '#d8cbb0', D.umber], 'Half man, half sheep, all business.'),
  it('pants.buckskin-fringe', 'Fringed buckskins', 'uncommon', 'loot', ['#a97b48', '#7f5630', D.umber], 'The fringe sheds rain. Also dignity.'),
  it('pants.riding-split', 'Split riding skirt', 'common', 'start', ['#6f5138', '#4d3726', D.umber], 'Scandalous in four counties. Practical in all of them.', F),
  it('pants.black-fine', 'Fine black trousers', 'rare', 'loot', ['#2a262b', '#474149', D.silver], 'Bury me in them, he said.'),
  it('pants.straps-thigh', 'Strapped riding trousers', 'uncommon', 'loot', ['#756b5b', '#3a2a24', D.brass], 'Five buckles. Getting dressed takes a plan.'),
  it('pants.skirt-ruffled', 'Hitched-up skirt', 'uncommon', 'loot', [D.mustard, '#8a6524', D.coffee], 'Pinned high on one side, for stairs, stirrups and shooting.', F),

  /* --------------------------------------------------------------------------- boots: [leather, shaft, metal] */
  it('boots.plain-brown', 'Simple boots', 'common', 'start', ['#5a3e29', '#4a3222', D.iron], 'Resoled twice. The left one squeaks.'),
  it('boots.riding-black', 'Black riding boots', 'uncommon', 'loot', [D.soot, '#38302f', D.silver], 'Polished. In a desert. That is commitment.'),
  it('boots.twotone-tan', 'Two-tone boots', 'uncommon', 'loot', ['#7a4a2a', '#c39a62', D.brass], 'Hand-stitched by a man with steady hands.'),
  it('boots.spurred-brown', 'Spurred boots', 'common', 'shop', ['#6a452b', '#543520', D.silver], 'They will hear you coming. Good.', { price: 190 }),
  it('boots.snake-skin', 'Rattler boots', 'rare', 'loot', ['#a08b5c', '#6d5a38', D.brass], 'Matching belt sold separately, and violently.'),
  it('boots.moccasin-tall', 'Tall moccasins', 'uncommon', 'loot', ['#a87a4a', '#8a5e36', D.bone], 'Not a sound. Check behind you.'),
  it('boots.laced-tall', 'Tall laced boots', 'uncommon', 'loot', ['#4a352a', '#3a2920', D.brass], 'Nineteen eyelets. Leave early.'),
  it('boots.silver-toe', 'Silver-toed boots', 'epic', 'loot', [D.coal, '#2e282e', '#cfd3d4'], 'The last thing several people saw.'),
  it('boots.spurred-gold', 'Gold spurs', 'epic', 'milestone', ['#3a2920', '#2e2119', D.gold], 'They hear you coming and start packing.'),
  it('boots.cuffed-tall', 'Cuffed tall boots', 'rare', 'loot', ['#4a382b', '#5f4836', D.silver], 'Folded down at the knee. Room for a flask in the left one.'),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string): CosmeticItem | undefined => byId.get(id);
export const itemsIn = (slot: Slot): CosmeticItem[] => ITEMS.filter((i) => i.slot === slot);
