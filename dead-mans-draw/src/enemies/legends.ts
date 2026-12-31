/**
 * Twelve people out of campfire stories. Each has a rule nobody else has, and leaves one thing behind.
 * When they turn up is decided in src/systems/legends.ts; the hint here is the riddle on the blank poster and names the same condition.
 */
import type { Zone } from '../types/duel';
import { feint, press, type Mind } from './mind';
import { wear, type Part } from './script';

export interface LegendCard { key: string; name: string; /** Shown on the blank poster. */ hint: string; reward: string }

const ash: Mind = (m, a) => {
  const [says, time] = ([['An inch of ash.', 1.08], ['Half an inch.', 0.96], ['The ash is falling.', 0.82]] as const)[Math.min(2, m.v.exchange - 1)]!;
  a.banner = says; a.pace *= time;
};
const bride: Mind = (m, a) => { if (m.v.own.trauma > 20) press(a, 0.93, 0.9); };
/** Stitch for stitch: you get back what you gave him, exactly where you gave it. */
const tailor: Mind = (m, a) => {
  const given = m.v.lastEnemyZone;
  if (m.first || !given) { a.aims = { hat: 1 }; a.banner = 'He is only measuring.'; return; }
  if (given === 'miss' || given === 'hat') { a.aims = { hat: 1 }; a.banner = 'Nothing given, nothing owed.'; return; }
  a.aims = { [given]: 1 }; press(a, 0.93, 0.75);
  a.banner = 'Stitch for stitch.';
};
const river: Mind = (m, a) => {
  const high = (m.v.exchange + (m.luck.chance(0.5) ? 1 : 0)) % 2 === 0;
  a.banner = high ? 'The river is high.' : 'The river is low.';
  if (high) press(a, 0.88, 0.85); else press(a, 1.18, 1.5);
};
const dawn: Mind = (m, a) => {
  a.banner = ['First light.', 'Sunrise.', 'Full sun.'][Math.min(2, m.v.exchange - 1)]!;
  if (m.first) press(a, 1.12, 1.2); else a.tricks.push('glint');
  if (m.v.exchange >= 3) press(a, 0.82, 0.8);
};
const hanged: Mind = (m, a) => { a.tricks.push('heartbeat'); if (!m.first) press(a, 0.96, 0.95); };
/** Down he takes you, a foot at a time. */
const sexton: Mind = (m, a) => {
  a.banner = ['To the knee.', 'To the belt.', 'Six feet.'][Math.min(2, m.v.exchange - 1)]!;
  a.aims = ([{ leg: 1 }, { stomach: 1 }, { head: 1 }] as Partial<Record<Zone, number>>[])[Math.min(2, m.v.exchange - 1)]!;
  if (!m.first) press(a, m.last ? 0.9 : 0.96, 0.9);
};
const marshal: Mind = (m, a) => { a.banner = m.first ? 'After you.' : 'Still after you.'; a.aims = m.first ? { stomach: 2, gunArm: 1, chest: 2 } : { chest: 1 }; };
const NAMES: Partial<Record<Zone, string>> = { chest: 'the third button', gunArm: 'the gun arm', stomach: 'the belt', head: 'the forehead' };
const skulls: Mind = (m, a) => {
  const mild = m.luck.shuffle<Zone>(['gunArm', 'gunArm', 'stomach', 'chest']);
  const zone: Zone = m.last ? 'head' : mild[m.v.exchange - 1]!;
  a.aims = { [zone]: 1 };
  a.banner = `She names ${NAMES[zone]}.`;
};
const crow: Mind = (m, a) => { for (let i = 0; i < 2 + (m.v.playerFouls > 0 ? 1 : 0); i++) feint(m, a, 'signal', m.rng.range(0.2 + i * 0.22, 0.38 + i * 0.22)); a.banner = m.first ? 'The crow calls first. The crow is a liar.' : 'She has another crow.'; };
const courier: Mind = (m, a) => { a.aims = m.last ? { chest: 1 } : { gun: 1 }; a.banner = m.last ? 'Special delivery.' : 'She only wants the gun.'; };
const dancer: Mind = (m, a) => {
  const dance = m.luck.shuffle(['waltz', 'polka', 'reel'] as const)[(m.v.exchange - 1) % 3]!;
  a.banner = { waltz: 'A waltz. Take your time.', polka: 'A polka. He does not.', reel: 'A reel. Mind the feet.' }[dance];
  if (dance === 'waltz') press(a, 1.15, 0.8);
  else if (dance === 'polka') press(a, 0.86, 1.15);
  else for (let i = 0; i < 3; i++) feint(m, a, 'step', 0.3 + i * 0.22);
};

interface Legend extends Part { card: LegendCard; nickname: string; first: string; last: string; weapon: string; skin?: string; archetype: 'gunslinger' | 'duelist' | 'gambler' | 'veteran' | 'heavy' | 'sheriff' | 'marksman' | 'showman' | 'trickshooter' | 'preacher' }
const legend = (key: string, first: string, last: string, nickname: string, reward: string, hint: string, rest: Omit<Legend, 'card' | 'first' | 'last' | 'nickname'>): Legend => ({ card: { key, name: `${first} ${last}`, hint, reward }, first, last, nickname, ...rest });

export const LEGEND_PARTS: Legend[] = [
  legend('gideon-ash', 'Gideon', 'Ash', 'The Long Ash', 'mouth.cigar-legend', 'Win ten without stopping. He will come over to ask for a light.', { archetype: 'gunslinger', weapon: 'river-queen', style: 'swaggering', mind: ash, pace: 1.09, spread: 0.11, split: [0.3, 0.3], error: 9, aims: { chest: 4, head: 1 }, traits: { composure: 0.9 }, tricks: [], skill: [0.85, 0.85, 0.85, 0.9, 1, 0.5],
    look: wear('male', 'average', 5, 7, 6, 'hat.gambler-wine mouth.cigar-legend neck.string-black shirt.stripe-town vest.leather-black coat.duster-black belt.studded-dark buckle.eagle-gold pants.black-fine boots.riding-black hair.short-plain facialHair.moustache-plain'),
    crime: 'Lighting a cigar in 1861 and refusing to put it out', bio: 'The cigar was lit by the last man who beat him, and it is still going. He shoots when the ash falls, and it is a shorter ash each time. You can see exactly how long you have. It has not helped anybody yet.',
    lines: { intro: 'Ten in a row, they tell me. That’s a good cigar’s worth. Watch the ash, friend. When it drops, I’ll be done, and there’s no hurry at all until then.', win: 'Still lit.', lose: 'Here. You hold it. Don’t let it go out, I never found out what happens.' } }),
  legend('dorothea-vance', 'Dorothea', 'Vance', 'The Left-Hand Bride', 'gloves.stud-silver', 'Win one with the wrong hand. She will want to shake it.', { archetype: 'duelist', weapon: 'sidewinder', style: 'upright', mind: bride, pace: 1, spread: 0.12, split: [0.28, 0.26], error: 6, aims: { chest: 4, gunArm: 2, stomach: 1 }, traits: { composure: 0.9 }, tricks: [], skill: [0.8, 0.6, 0.85, 0.7, 0.95, 0.6], wounds: { armN: 1 },
    look: wear('female', 'average', 1, 4, 3, 'hat.cattleman-cream trinket.rose-dried bandana.scarf-crimson shirt.ruffle-white vest.stripe-grey gloves.stud-silver belt.cartridge-black buckle.oval-silver pants.black-fine boots.twotone-tan hair.braid-long'),
    crime: 'Breach of promise, with a revolver', bio: 'She gave her hand in marriage. He kept it. The other one she trained for eleven years, against a barn with his name on it. It is the only good arm she has, and she knows that you know.',
    lines: { intro: 'You’ve been shooting with the wrong hand. It’s a lonely business, isn’t it, the first year. Let me see yours. No, dear. The other one.', win: 'You favour the shoulder. I did too, at first.', lose: 'Well, there goes the pair. Take the glove, I only ever needed the one.' } }),
  legend('cornelius-selvage', 'Cornelius', 'Selvage', 'The Midnight Tailor', 'vest.silver-thread', 'He only takes measurements around midnight. Bring your own clock.', { archetype: 'trickshooter', weapon: 'eagle', style: 'stiff', mind: tailor, pace: 1.29, spread: 0.12, split: [0.28, 0.32], error: 9, aims: { hat: 1 }, traits: { armor: { chest: 1 }, composure: 1 }, tricks: [], skill: [0.75, 0.75, 1, 0.95, 0.9, 0.85],
    look: wear('male', 'lean', 2, 8, 7, 'hat.bowler-black eyewear.spectacles-wire neck.cravat-silk shirt.stripe-town vest.silver-thread chest.watch-chain belt.cartridge-black buckle.oval-silver pants.stripe-town boots.laced-tall hair.balding-ring facialHair.vandyke-fine'),
    crime: 'Alterations', bio: 'He sews by moonlight and the thread is real silver, so the first one in the chest only spoils the stitching. After that he returns things exactly where he got them. Shoot his hat and he will shoot yours. Think about what you would like back.',
    lines: { intro: 'Arms out, please. Thirty-eight, and one shoulder lower than the other: that will be the gun. I never charge for the measuring. I only ever give back what I’m given.', win: 'It fits. They all say it can’t, and it always fits.', lose: 'Ah. That one I can’t mend. Mind the hem.' } }),
  legend('odalie-broussard', 'Odalie', 'Broussard', 'The Fifth Captain', 'river-queen', 'Empty a town of its posters, all eight, and listen for the paddle wheel.', { archetype: 'gambler', weapon: 'river-queen', style: 'swaggering', mind: river, pace: 1.05, spread: 0.11, split: [0.28, 0.32], error: 9, aims: { chest: 4, stomach: 2 }, traits: { composure: 0.8 }, tricks: [], skill: [0.8, 0.8, 0.85, 0.75, 0.85, 0.8],
    look: wear('female', 'average', 6, 5, 0, 'hat.slouch-blue neck.pearls-choker shirt.bib-navy coat.caped-navy gloves.riding-black belt.sash-madder pants.cavalry-blue boots.riding-black hair.curls-loose'),
    crime: 'Four mutinies, all of them successful', bio: 'The River Queen has outlived four captains and Odalie means to be the one who breaks the habit. The boat went down in ’71. She still collects the fares. When the river is high there is no arguing with her; wait until it is low.',
    lines: { intro: 'That was a whole town you emptied, sugar. Somebody has to take them down river, and somebody has to pay. It’s one fare or eight. I’m not particular who gets on.', win: 'All aboard.', lose: 'Five. Lord. She got five. Take her, then, and don’t turn your back on her in the fog.' } }),
  legend('domingo-alba', 'Domingo', 'Alba', 'First Light', 'skin.dawn', 'Be up before the rooster. He always was.', { archetype: 'gunslinger', weapon: 'peacekeeper', skin: 'skin.dawn', style: 'upright', mind: dawn, pace: 0.98, spread: 0.1, split: [0.28, 0.34], error: 9, aims: { chest: 4, stomach: 1, gunArm: 1 }, traits: { composure: 0.85 }, tricks: ['glint'], skill: [0.9, 0.85, 0.8, 0.85, 0.85, 0.3],
    look: wear('male', 'average', 4, 6, 0, 'hat.plainsman-tan bandana.scarf-wool shirt.work-blue vest.plain-brown belt.double-rig buckle.star-iron pants.denim-blue boots.spurred-brown gloves.work-tan hair.tail-low facialHair.handlebar-waxed'),
    crime: 'None that anybody was awake for', bio: 'He bakes. By the time a town gets up he has fought, washed and put the loaves out. He is slow while it is still dark and terrible once the sun clears the roofs, so do it early or not at all.',
    lines: { intro: 'Good morning. You’re up early, or late. It’s the same street either way. I have bread in the oven, so we have about as long as it takes to get light.', win: 'Good night.', lose: 'Look at that. I never once stopped to look at it. Take the loaves out at six.' } }),
  legend('tobias-noon', 'Tobias', 'Noon', 'Hanged Twice', 'neck.noose-cut', 'Fall in the same moment as the other fellow. Three times. He likes the company.', { archetype: 'veteran', weapon: 'mule-kick', style: 'slouched', mind: hanged, pace: 1.02, spread: 0.14, split: [0.3, 0.36], error: 15.5, aims: { chest: 4, stomach: 2 }, traits: { composure: 1, lastBreath: 1 }, tricks: ['heartbeat'], skill: [0.6, 0.6, 0.6, 0.9, 1, 0.4],
    look: wear('male', 'lean', 1, 8, 5, 'neck.noose-cut shirt.work-blue vest.plain-black coat.jacket-canvas belt.cartridge-brown pants.work-grey boots.spurred-brown mouth.match-chewed hair.shaggy-loose facialHair.beard-full'),
    crime: 'Horse theft, for which he has been hanged', bio: 'They hanged him on a Tuesday and the rope broke, and on the Wednesday the tree did. He has stopped taking death personally. Shoot him in the heart and he will still finish what he was doing. Be there before the gun is up, or put it higher.',
    lines: { intro: 'You’ve been where I’ve been. I can see it on you: round the eyes, like somebody who’s heard the bell from underneath. Go on and kill me. Then hold still a moment, because I’ll be along.', win: 'You get used to it.', lose: 'Is that it? That’s all it was? All this time I’ve been leaning on the door.' } }),
  legend('enoch-loam', 'Enoch', 'Loam', 'The Sexton', 'undertaker', 'Forty graves on your account, and not one of them paid for. He keeps a ledger.', { archetype: 'preacher', weapon: 'undertaker', style: 'slouched', mind: sexton, pace: 1.2, spread: 0.12, split: [0.32, 0.34], error: 6, aims: { leg: 1 }, traits: { armor: { chest: 1 }, composure: 0.95 }, tricks: [], skill: [0.6, 0.55, 0.95, 0.95, 0.95, 0.4],
    look: wear('male', 'heavy', 7, 9, 7, 'hat.slouch-grey trinket.feather-crow neck.cross-iron shirt.work-rust strap.suspenders-plain gloves.work-tan belt.studded-dark buckle.steer-skull pants.canvas-tan boots.laced-tall hair.bald-clean facialHair.beard-long'),
    crime: 'Forty holes, dug on credit', bio: 'He has dug for you all this way, one behind the other, and nobody asked how his back was. He takes people down a foot at a time: the knee, the belt, and then the rest. There is a shovel blade under the shirt, so the heart takes two. Do not let him get to the third exchange.',
    lines: { intro: 'Forty. I don’t mind the digging. I mind that you never stayed for one of them. I’ve got two open tonight, and I’ll be honest with you, I’m too old to fill in both.', win: 'Mind your head. It’s deeper than it looks.', lose: 'Leave the shovel standing. Whoever comes next will want it. And say something, this time.' } }),
  legend('josiah-freeland', 'Josiah', 'Freeland', 'The Late Marshal', 'chest.star-shot', 'Twenty-five brought in breathing. He would like to shake your hand, or arrest it.', { archetype: 'sheriff', weapon: 'peacekeeper', style: 'upright', mind: marshal, pace: 1.4, spread: 0.06, split: [0.42, 0.26], error: 5, aims: { chest: 1 }, traits: { armor: { chest: 1 }, composure: 1 }, tricks: [], skill: [0.3, 0.5, 1, 1, 1, 0],
    look: wear('male', 'average', 6, 5, 6, 'hat.cattleman-black neck.string-black shirt.stripe-town vest.plain-black coat.frock-grey chest.star-shot gloves.riding-black belt.cartridge-black buckle.star-iron pants.work-grey boots.riding-black hair.short-plain facialHair.chops-mutton'),
    crime: 'Continuing in office', bio: 'He was shot through the star in ’66 and nobody has had the heart to tell him. He always lets the other party go first, and then he does not miss. So go first, and make it count. Not the star: somebody has tried the star.',
    lines: { intro: 'Twenty-five, alive. You don’t know what that means to an old lawman. I ought to pin something on you. There’s only the matter of the others. After you. I insist. I always have.', win: 'I did say after you.', lose: 'There’s a draught in this coat. There’s been a draught for years. Oh. Oh, I see.' } }),
  legend('ottilie-krantz', 'Ottilie', 'Krantz', 'The Professor', 'eyewear.monocle-gold', 'Send her twenty-five skulls with one hole each. She is collecting.', { archetype: 'marksman', weapon: 'eagle', style: 'stiff', mind: skulls, pace: 0.99, spread: 0.11, split: [0.28, 0.32], error: 6, aims: { head: 1 }, traits: { composure: 0.85 }, tricks: [], skill: [0.7, 0.7, 1, 0.9, 0.85, 0.7],
    look: wear('female', 'lean', 0, 9, 6, 'hat.stovepipe-worn eyewear.monocle-gold neck.tie-town shirt.ruffle-white vest.brocade-teal coat.frock-grey gloves.riding-black belt.cartridge-black pants.stripe-town boots.laced-tall hair.bun-pinned'),
    crime: 'Lecturing without a licence. Also the specimens', bio: 'Four universities have asked her to stop writing to them. She reads character from the bumps on a skull, and then adds one. She names the spot before she shoots, for the notes. She has never had to correct the notes.',
    lines: { intro: 'Such a tidy hand. Twenty-five, and hardly any of them chipped. Turn a little to the light. Yes: vanity, patience, no ear for music. I shall name each place beforehand. It is the only honest way to do science.', win: 'As predicted. Do write that down, somebody.', lose: 'Fascinating. No, don’t help me up. What did you see? Quickly, what did it look like from there?' } }),
  legend('mag-pye', 'Mag', 'Pye', 'One for Sorrow', 'trinket.skull-crow', 'She follows whoever falls down most. Fifteen times should do it.', { archetype: 'showman', weapon: 'showstopper', style: 'slouched', mind: crow, pace: 1.06, spread: 0.15, split: [0.28, 0.32], error: 11, aims: { chest: 3, stomach: 2, head: 1 }, traits: { composure: 0.7 }, tricks: ['fake-signal'], skill: [0.7, 0.7, 0.75, 0.7, 0.8, 1],
    look: wear('female', 'lean', 2, 8, 7, 'hat.preacher-black trinket.skull-crow bandana.kerchief-black shirt.black-silk coat.serape-green belt.snake-skin buckle.scorpion-black pants.buckskin-fringe boots.moccasin-tall gloves.fingerless-grey hair.wild-grey'),
    crime: 'Vagrancy, and whatever it is she does with the crows', bio: 'She walks behind people who are having a bad year and picks up what they drop. The crows call before the signal does, and they are always wrong. The street goes quiet for a real one. It never goes quiet for a crow.',
    lines: { intro: 'Fifteen times I’ve watched you go down, my love, and fifteen times you’ve got up again and spoiled my morning. The birds are hungry. They get excited. You mustn’t mind if they call early.', win: 'Sixteen. Come along, my loves. Eyes first.', lose: 'So you can do it. All that falling down, and you could do it all along. Take old Tom off my hat. He likes you. He never liked me.' } }),
  legend('mei-yuen', 'Mei', 'Yuen', 'The Night Mail', 'bandana.scarf-crimson', 'Fire inside three quarters of a second, just once, and you may see a scarf go by.', { archetype: 'trickshooter', weapon: 'sidewinder', style: 'coiled', mind: courier, pace: 0.76, spread: 0.1, split: [0.26, 0.36], error: 4.6, aims: { gun: 1 }, traits: { composure: 0.6 }, tricks: [], skill: [1, 1, 0.7, 0.6, 0.7, 0.4],
    look: wear('female', 'lean', 2, 1, 0, 'hat.campaign-olive bandana.scarf-crimson shirt.work-rust vest.fringe-suede strap.satchel-worn gloves.fingerless-grey belt.cartridge-brown buckle.horseshoe-lucky pants.chaps-leather boots.twotone-tan hair.braid-long'),
    crime: 'Overtaking a train', bio: 'She rode the night mail for nine years and the only complaint was that people were not up yet. She does not want you dead, she wants a race: twice she will go for the gun and not for you. The third time she has other letters to deliver.',
    lines: { intro: 'Three quarters of a second. I heard about it four towns away, and I was there before the man had finished telling it. Nobody’s made me hurry since I was fourteen. Please. Make me hurry.', win: 'Sign here. No, I’ll wait.', lose: 'Oh, that was fast. Oh, that was lovely. Do it again, some time, for somebody who can see it.' } }),
  legend('auguste-pettibone', 'Auguste', 'Pettibone', 'The Dancing Master', 'boots.silver-toe', 'Twenty duels without a mark on you. Then he will ask you to dance.', { archetype: 'heavy', weapon: 'showstopper', style: 'swaggering', mind: dancer, pace: 1.05, spread: 0.1, split: [0.26, 0.32], error: 10, aims: { chest: 4, stomach: 1, leg: 1 }, traits: { composure: 0.8, sway: 22 }, tricks: [], skill: [0.8, 0.75, 0.8, 0.6, 0.85, 0.75],
    look: wear('male', 'heavy', 3, 6, 1, 'hat.gambler-black neck.cravat-silk shirt.ruffle-white vest.brocade-wine coat.frock-wine chest.rose-lapel gloves.riding-black belt.sash-madder pants.black-fine boots.silver-toe hair.slick-back facialHair.handlebar-waxed'),
    crime: 'Three hundred pounds, on his toes, in a town with a noise ordinance', bio: 'He taught half the territory to waltz and buried some of the other half. He never stands still and he never misses a beat, and he calls the dance before he starts. If you know a waltz from a polka you know when he will fire.',
    lines: { intro: 'Not a mark on you. Twenty evenings and not a mark. You are light on your feet, or everybody else is heavy on theirs. I am going to call the dance, and you are going to try to keep up. Heels together.', win: 'And bow.', lose: 'You led. All my life I have waited for somebody to lead. Take the boots. They know the way.' } }),
];
export const LEGENDS: LegendCard[] = LEGEND_PARTS.map((l) => l.card);
