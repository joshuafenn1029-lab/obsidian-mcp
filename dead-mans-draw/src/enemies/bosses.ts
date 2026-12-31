/** The nine who run the frontier. Every one has a habit that can be learned and beaten, and changes it when the fight does. */
import { clamp } from '../core/math';
import type { BossId } from '../types/common';
import { cheat, feint, press, type Act, type Mind, type Moment } from './mind';
import { wear, type Part } from './script';

const bleeding = (m: Moment): boolean => m.v.own.trauma >= 15;
/** A false signal. It never comes in the quiet just before the real one: that is how to tell. */
const ring = (m: Moment, a: Act, times: number): void => { for (let i = 0; i < times; i++) feint(m, a, 'signal', m.rng.range(0.22 + i * 0.2, 0.4 + i * 0.2)); };

const jackal: Mind = (m, a) => {
  if (m.v.exchange === 2 || (m.last && bleeding(m))) cheat(m, a, 0.45, 0.75);
  else { a.tricks.push('sand'); if (m.last) { feint(m, a, 'reach'); press(a, 0.96, 0.95); } }
};
const ma: Mind = (m, a) => {
  if (bleeding(m)) { press(a, 0.9, 0.85); a.aims = { chest: 1 }; return; } // “Boys. Hush.”
  ring(m, a, Math.min(3, m.v.exchange + (m.v.playerFouls > 0 ? 1 : 0)));
  a.aims = m.first ? { gunArm: 3, stomach: 2, chest: 1 } : m.last ? { chest: 1 } : { stomach: 2, gunArm: 1, chest: 3 };
  press(a, 1.03 - m.v.exchange * 0.03, 1);
};
const silver: Mind = (m, a) => {
  if (bleeding(m)) press(a, 0.88, 1.1); // no more polishing: he has blood on it
  else a.tricks.push('glint');
};
type JackCard = 'ace' | 'king' | 'queen' | 'jack' | 'two';
const jack: Mind = (m, a) => {
  const deck = m.luck.shuffle<JackCard>(['ace', 'king', 'queen', 'jack', 'two']);
  // The last card comes from the bottom of the deck, where he keeps the good ones.
  const good = deck.filter((c) => (c === 'ace' || c === 'king') && !deck.slice(0, m.v.exchange - 1).includes(c));
  const card = m.last && good.length ? good[0]! : deck[m.v.exchange - 1]!;
  m.traits.secondGun = card === 'queen' ? 1 : 0;
  a.tricks.push('card');
  if (card === 'ace') { a.aims = { head: 1 }; a.error *= 0.8; a.banner = 'The ace of spades. He wants your head.'; }
  else if (card === 'king') { press(a, 0.8, 1); a.banner = 'The king of clubs. He is in a hurry.'; }
  else if (card === 'queen') a.banner = 'The queen of hearts. She shoots twice.';
  else if (card === 'jack') { ring(m, a, 2); feint(m, a, 'reach'); a.banner = 'The jack of diamonds. Believe nothing.'; }
  else { a.misfire = true; a.banner = 'The two of clubs. An empty chamber.'; }
};
const iron: Mind = (m, a) => {
  // Two rounds have rung off the plate: he stops arresting and starts sentencing. The time never changes.
  if (m.v.own.trauma >= 15 || !m.first) { a.aims = { chest: 4, stomach: 1 }; a.error *= 0.85; }
};
const widow: Mind = (m, a) => {
  if (bleeding(m)) { m.traits.secondGun = 0; press(a, 0.88, 0.8); a.aims = { chest: 3, head: 1 }; return; } // the veil goes up, and so does a lamp
  m.traits.secondGun = 1;
  a.tricks.push('dark');
  if (m.first) a.aims = { stomach: 2, gunArm: 2, chest: 2 };
};
const hangman: Mind = (m, a) => {
  if (m.last || m.v.own.trauma >= 40) { press(a, 0.86, 0.9); a.aims = { chest: 3, head: 1 }; } // no more rope, only the drop
  else a.tricks.push('rope');
};
const undertaker: Mind = (m, a) => {
  if (m.v.own.chest > 0 || m.v.own.trauma >= 45) { press(a, 0.87, 0.8); return; } // he has been dead once now and did not care for it
  ring(m, a, 1);
  if (m.last) press(a, 0.95, 0.9);
};
const LOANS: [string, (m: Moment, a: Act) => void][] = [
  ['The Jackal’s sand.', (_m, a) => a.tricks.push('sand')],
  ['Ma’s supper bell.', (m, a) => ring(m, a, 2)],
  ['The Silver Bullet’s sun.', (_m, a) => a.tricks.push('glint')],
  ['Red Jack’s king.', (_m, a) => { a.tricks.push('card'); press(a, 0.9, 1.15); }],
  ['The Widow’s dark, and her second pistol.', (m, a) => { a.tricks.push('dark'); m.traits.secondGun = 1; }],
  ['The Hangman’s rope.', (_m, a) => a.tricks.push('rope')],
];
const reckoning: Mind = (m, a) => {
  m.traits.secondGun = 0;
  const [says, trick] = m.luck.shuffle(LOANS)[m.v.exchange - 1]!;
  trick(m, a);
  a.banner = says;
  a.tricks.push('mirror');
  press(a, 1.05 - m.v.exchange * 0.03, 1);
};

export const BOSS_PARTS: Record<BossId, Part> = {
  'black-jackal': { style: 'slouched', mind: jackal, pace: 0.96, spread: 0.15, split: [0.27, 0.36], error: 12, aims: { chest: 3, stomach: 2, leg: 1 }, traits: { composure: 0.35 }, tricks: ['sand'], skill: [0.5, 0.6, 0.35, 0.35, 0.4, 0.8],
    look: wear('male', 'lean', 2, 5, 0, 'hat.jackal-black coat.jackal-hide buckle.jackal-head shirt.work-rust bandana.kerchief-black belt.cartridge-black pants.chaps-leather boots.riding-black gloves.fingerless-grey hair.long-straight facialHair.stubble-day'),
    crime: 'Murder, horse theft, and cheating at every single thing he has ever done', bio: 'He was run out of four towns before he found one too tired to try. The teeth on the hat are a jackal’s. He has been asked where he found a jackal. Watch his other hand, and in the second exchange watch his feet.',
    lines: { intro: 'New shirt. That’s a pity. This is my street, and that’s my chair, and in about a minute that’s my shirt. We go on the bell. Well. You go on the bell.', win: 'There’s fair, and there’s standing up. I picked.', lose: 'You waited. I had sand, I had the jump on you, and you just stood there and waited. Who taught you that? Nobody around here.' } },
  'ma-calloway': { style: 'upright', mind: ma, pace: 1, spread: 0.1, split: [0.3, 0.34], error: 11.5, aims: { chest: 1 }, traits: { composure: 0.9 }, tricks: ['fake-signal'], skill: [0.45, 0.45, 0.7, 0.8, 0.95, 0.5],
    look: wear('female', 'heavy', 1, 9, 6, 'hat.matron-black neck.cross-iron shirt.stripe-town vest.plain-black coat.frock-grey chest.watch-chain gloves.riding-black belt.cartridge-brown buckle.horseshoe-lucky pants.stripe-town boots.laced-tall hair.bun-pinned'),
    crime: 'Cattle, mostly. Eleven hundred head, two sheriffs, and a railway surveyor who would not take his hat off indoors', bio: 'Eleven sons, nine brands and no receipts. The boys sit on the fence and beat the supper triangle to make you jump. She has told them it is rude. She has not told them to stop. When she bleeds, they go quiet, and that is worse.',
    lines: { intro: 'Wipe your feet. I knew the man you shot. He owed me four hundred dollars and an apology, and now I’ll have neither. Stand up straight, child. The boys will ring for supper. Don’t mind them. Everybody does, though.', win: 'I’m not angry. I want you to know that. Somebody fetch a sheet, and wash your hands before you sit down.', lose: 'Well. Somebody raised you. You tell the boys the stew wants an hour yet. And you tell them I said it was fair, because they won’t like it, and they’ll listen to me a little longer.' } },
  'silver-bullet': { style: 'upright', mind: silver, pace: 1.08, spread: 0.13, split: [0.28, 0.32], error: 10, aims: { chest: 4, stomach: 1, head: 1 }, traits: { composure: 0.6 }, tricks: ['glint'], skill: [0.5, 0.45, 0.9, 0.8, 0.6, 0.55],
    look: wear('male', 'average', 6, 4, 7, 'hat.concho-silver neck.bolo-silver shirt.stripe-town vest.stripe-grey coat.frock-grey gloves.stud-silver belt.studded-dark buckle.oval-silver pants.black-fine boots.silver-toe hair.short-plain facialHair.vandyke-fine'),
    crime: 'Thirty-one murders, none of them from closer than a decent conversation', bio: 'Nobody has met him, exactly. They have seen something flash on the far side of the Gorge, and then they have not seen anything. He polishes the gun between shots. Get blood on it and he stops, and hurries.',
    lines: { intro: 'That’s near enough. No, further back. There. Forty-six paces: I measured it this morning, it’s a habit. You’ll have the sun in your eyes in a moment. I’m sorry about that. I’m not sorry enough to move.', win: 'I never do learn what they look like.', lose: 'So this is what one of you looks like. Come closer. No, really. Nobody ever has.' } },
  'red-jack': { style: 'swaggering', mind: jack, pace: 1.03, spread: 0.13, split: [0.26, 0.32], error: 11, aims: { chest: 4, stomach: 2 }, traits: { composure: 0.5 }, tricks: ['card'], skill: [0.65, 0.7, 0.6, 0.55, 0.75, 0.95],
    look: wear('male', 'lean', 0, 3, 4, 'hat.joker-red trinket.card-ace neck.cravat-silk shirt.ruffle-white vest.brocade-wine coat.frock-wine gloves.riding-black belt.sash-madder pants.black-fine boots.twotone-tan mouth.cigarillo-thin hair.slick-back facialHair.goatee-sharp'),
    crime: 'Fraud, murder, and owning the only table in town', bio: 'He owns the saloon, the deck and the man who counts the deck. A card before every exchange, face up, because he is a gentleman. The two is an empty chamber. He has never been seen to finish on a two.',
    lines: { intro: 'I dealt you in when you got off the coach. You’ve been playing ever since, and you’re up, a little. It happens. Here’s how we finish: one card, one bullet, and I turn it where you can see it. I’m a gambler, friend, not a liar. That’s a different table.', win: 'The house always wins. It isn’t luck and it isn’t skill. It’s the house.', lose: 'Turn it over. Go on, the next one. I want to know. Ha. It would have been the king. Somebody pay the pianist, and mind the mirror, it was my mother’s.' } },
  'iron-sheriff': { style: 'stiff', mind: iron, pace: 1.14, spread: 0.02, split: [0.32, 0.36], error: 17, aims: { gunArm: 2, leg: 2, chest: 2 }, traits: { armor: { chest: 2 }, composure: 0.9 }, tricks: [], skill: [0.6, 0.6, 0.8, 0.95, 0.95, 0.1],
    look: wear('male', 'heavy', 4, 6, 1, 'hat.marshal-iron neck.string-black shirt.bib-navy vest.plain-black coat.duster-black chest.star-sheriff gloves.riding-black belt.double-rig buckle.shield-iron pants.work-grey boots.riding-black hair.short-plain facialHair.walrus-full'),
    crime: 'None. He checked', bio: 'Boiler plate from a dead locomotive, under the coat, front only. It has stopped two bullets at a time and it has never stopped him sleeping. He draws when the whistle blows, at the same speed, every time, and he always will. That is the good news.',
    lines: { intro: 'You have the right to stand still. You had some others, but the train was late and I’ve read them already. When she blows, I draw. I won’t be early. I have never been late. People say that’s a weakness, and I go to their funerals.', win: 'On time.', lose: 'Forty years, and nobody ever aimed anywhere else. Take the star off me before the 4:15 gets in. I won’t have the passengers see it lying down.' } },
  widow: { style: 'stiff', mind: widow, pace: 1.01, spread: 0.13, split: [0.25, 0.33], error: 11, aims: { chest: 4, stomach: 2 }, traits: { composure: 0.75, secondGun: 1 }, tricks: ['dark'], skill: [0.75, 0.75, 0.75, 0.7, 0.85, 0.8],
    look: wear('female', 'lean', 3, 7, 0, 'hat.veil-black neck.pearls-choker shirt.black-silk vest.leather-black coat.duster-black gloves.lace-black belt.cartridge-black pants.black-fine boots.laced-tall buckle.scorpion-black hair.bun-pinned'),
    crime: 'Five counts of marriage', bio: 'The first husband left her a mine and the other four left her alone. She puts out the lamps because grief is private. There is a second pistol, in the other sleeve, for afterwards. Hurt her and the veil goes up, and then you are dealing with the woman and not the widow.',
    lines: { intro: 'You’ll forgive the dark. I’ve had five funerals from this house and I find the lamps only encourage people. Stand where he stood. No, a little to the left. He leaned. Now, do you hear that? That is the whole camp, not breathing. They do that for me.', win: 'I’ll wear the good gloves for you. It’s the least I can do, and I do like to do the least.', lose: 'Oh. So that is what they were all making such a fuss about. Leave the lamp. No. Light it. I should like to see the end of one of these.' } },
  hangman: { style: 'slouched', mind: hangman, pace: 0.98, spread: 0.13, split: [0.28, 0.34], error: 9, aims: { chest: 3, leg: 2, stomach: 2 }, traits: { composure: 0.85, lastBreath: 0.15 }, tricks: ['rope'], skill: [0.7, 0.7, 0.8, 0.9, 0.95, 0.75],
    look: wear('male', 'average', 1, 8, 5, 'hat.hangman-hood neck.bones-string shirt.check-pine vest.leather-black coat.fur-buffalo strap.rope-coil gloves.work-tan belt.studded-dark buckle.steer-skull pants.work-grey boots.moccasin-tall hair.long-straight facialHair.beard-full'),
    crime: 'One hundred and four hangings, of which the county had asked for nine', bio: 'He used to be paid by the drop and now he does it for the quiet. The rope comes for your gun arm while you are still thinking about where to aim, so do not think for long. The third time he does not bother with the rope.',
    lines: { intro: 'You’re about a hundred and sixty, with the boots. I’d want nine feet for you. People think it’s cruel, asking. It’s the ones who don’t ask that are cruel. Mind the snow, it’s soft here. That’s why I like it. Nobody hears them land.', win: 'Thirteen turns. There. Doesn’t that feel tidy?', lose: 'Cut me down after. Don’t leave a man up overnight, it does things to the trees. Nine feet two inches, if you want to know. I measured myself every New Year. Somebody had to.' } },
  undertaker: { style: 'stiff', mind: undertaker, pace: 1.2, spread: 0.13, split: [0.3, 0.34], error: 18, aims: { chest: 4, stomach: 1, head: 1 }, traits: { undying: 1, composure: 1 }, tricks: ['fake-signal'], skill: [0.65, 0.65, 0.9, 1, 1, 0.6],
    look: wear('male', 'lean', 0, 8, 7, 'hat.undertaker-tall neck.cravat-silk shirt.ruffle-white vest.brocade-teal coat.undertaker-tails chest.watch-chain gloves.riding-black belt.cartridge-black buckle.coffin-lead pants.stripe-town boots.laced-tall eyewear.round-dark hair.long-straight facialHair.chops-mutton'),
    crime: 'Burying people. The complaint concerns the order in which it was done', bio: 'The whole of Hollow Creek is up on the hill, in good pine, with the names spelled right. Somebody shot him in the heart in the spring and he thanked them and got up. It works once a night. The bell you hear first is his. The bell you hear second is yours.',
    lines: { intro: 'Five foot ten. You’ve lost a little weight on the road, they all do. I’ve had yours ready since you got off the coach at Dustwater, with the lid off, for the air. No charge. The first shot is on the house as well. I would aim high. They never do.', win: 'There we are. Snug. I’ll put “beloved” on it. Somebody will have.', lose: 'In the third row, by the fence, there’s one with no name on it. I used to lie down in it, some evenings, to see. It’s comfortable. I made it well. Close the shop, would you. Put the sign to “back soon”.' } },
  'last-reckoning': { style: 'upright', mind: reckoning, pace: 1.03, spread: 0.1, split: [0.28, 0.32], error: 10, aims: { chest: 4, stomach: 1, gunArm: 1, head: 1 }, traits: { composure: 0.9 }, tricks: ['mirror'], skill: [0.95, 0.95, 0.95, 0.95, 0.95, 0.95],
    look: wear('male', 'average', 1, 3, 1, 'hat.reckoning-bone coat.reckoning-ash shirt.work-white vest.plain-black belt.cartridge-black buckle.square-brass pants.work-brown boots.plain-brown hair.shaggy-loose'),
    crime: 'Everything you did', bio: 'You have seen that coat before. You have seen the way the hand hangs. It has your best time, to the hundredth, and it has met everybody you have met and kept something of each. It is not faster than you. It only never has a bad day.',
    lines: { intro: 'You took your time. I had to stand here in your boots, and they pinch. Everybody you put on this hill had a name for me, and it was yours. So. Same coat, same gun, same day. Let’s find out which one of us was there.', win: 'Don’t get up. I’ll take it from here. I always did.', lose: 'There. You were quicker than you. Do you know how few people can say that? Keep the hat. It was always going to fit.' } },
};

/** The last one keeps the player's own pace: the best shot ever fired, or something near it for those who never timed themselves. */
export const shadowPace = (best: number | null | undefined, usual: number): number => (best ? clamp(best * 1.12, usual * 0.93, usual * 1.12) : usual);
