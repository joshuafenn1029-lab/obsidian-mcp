// CONTRACT: the places of the frontier, and who rules them.
import type { BossId, EnvironmentId, SignalId, TerritoryId } from '../types/common';
import type { EnvironmentDef, TerritoryDef } from '../types/world';

export const ENVIRONMENTS: Record<EnvironmentId, EnvironmentDef> = {
  town: { id: 'town', name: 'Main Street', times: ['dusk', 'day', 'night'], signal: 'bell', ambience: 'town', weather: { day: ['dust', 'tumbleweed'], dusk: ['dust', 'tumbleweed', 'rays'], night: ['dust', 'moths'] } },
  saloon: { id: 'saloon', name: 'The Saloon', times: ['night', 'day'], signal: 'glass', ambience: 'saloon', indoors: true, weather: { night: ['smoke', 'moths'], day: ['smoke', 'rays'] } },
  badlands: { id: 'badlands', name: 'The Badlands', times: ['day', 'dusk', 'night'], signal: 'crow', ambience: 'desert', weather: { day: ['dust', 'tumbleweed'], dusk: ['dust', 'crows'], night: ['dust'] } },
  wilderness: { id: 'wilderness', name: 'The High Pines', times: ['day', 'dusk', 'night'], signal: 'thunder', ambience: 'forest', weather: { day: ['leaves', 'rays'], dusk: ['snow'], night: ['snow', 'fog'] } },
  ghosttown: { id: 'ghosttown', name: 'The Ghost Town', times: ['night', 'dusk'], signal: 'shutter', ambience: 'ghost', weather: { night: ['fog', 'crows'], dusk: ['dust', 'tumbleweed'] } },
  railroad: { id: 'railroad', name: 'The Railroad', times: ['day', 'dusk', 'night'], signal: 'whistle', ambience: 'railroad', weather: { day: ['steam', 'dust'], dusk: ['steam', 'embers'], night: ['steam', 'rain'] } },
  ranch: { id: 'ranch', name: 'The Ranch', times: ['day', 'dusk'], signal: 'anvil', ambience: 'ranch', weather: { day: ['leaves', 'dust'], dusk: ['dust', 'moths'] } },
  mine: { id: 'mine', name: 'The Mining Camp', times: ['dusk', 'day', 'night'], signal: 'steam', ambience: 'mine', weather: { day: ['dust'], dusk: ['dust', 'embers'], night: ['embers', 'smoke'] } },
  boothill: { id: 'boothill', name: 'Boot Hill', times: ['night', 'dusk'], signal: 'toll', ambience: 'grave', weather: { night: ['fog', 'crows'], dusk: ['embers', 'crows'] } },
};

/** What the player hears and reads when it is time. The word is always DRAW; this is the sound and the small print. */
export const SIGNALS: Record<SignalId, string> = {
  bell: 'The church bell', glass: 'A dropped glass', whistle: 'The noon train', crow: 'A startled crow', thunder: 'Thunder', coin: 'A tossed coin',
  anvil: 'The smith’s anvil', toll: 'The funeral bell', shutter: 'A slammed shutter', steam: 'The pit whistle',
};

export const TERRITORIES: TerritoryDef[] = [
  { id: 'dustwater', order: 1, name: 'Dustwater', boss: 'black-jackal', levels: [1, 6], posters: 8, toBoss: 4, distance: [14, 20],
    tagline: 'One street, two saloons, no water.', story: 'You came in on the noon coach with one shirt and somebody else’s revolver. By supper a man had called you out over a chair.',
    places: [{ env: 'town', time: 'dusk', weight: 4 }, { env: 'town', time: 'day', weight: 3 }, { env: 'saloon', time: 'day', weight: 2 }], bossPlace: { env: 'town', time: 'night', distance: 18 },
    archetypes: { drunk: 4, kid: 4, outlaw: 3, gunslinger: 1 } },
  { id: 'broken-bit', order: 2, name: 'The Broken Bit', boss: 'ma-calloway', levels: [5, 11], posters: 8, toBoss: 5, distance: [14, 24],
    tagline: 'Ma’s land, Ma’s cattle, Ma’s rules.', story: 'The Calloways have eleven sons, nine brands and no receipts. Ma would like a word about the Jackal, who owed her money.',
    places: [{ env: 'ranch', time: 'day', weight: 4 }, { env: 'ranch', time: 'dusk', weight: 3 }, { env: 'town', time: 'day', weight: 1 }], bossPlace: { env: 'ranch', time: 'dusk', distance: 16 },
    archetypes: { outlaw: 4, heavy: 3, kid: 2, gunslinger: 2, drunk: 1 } },
  { id: 'cinder-gorge', order: 3, name: 'Cinder Gorge', boss: 'silver-bullet', levels: [10, 17], posters: 8, toBoss: 5, distance: [24, 42],
    tagline: 'Where the heat does half the work.', story: 'Nobody gets close to anybody in the Gorge. They say a man in silver has never needed to.',
    places: [{ env: 'badlands', time: 'day', weight: 4 }, { env: 'badlands', time: 'dusk', weight: 4 }], bossPlace: { env: 'badlands', time: 'day', distance: 46 },
    archetypes: { marksman: 4, trickshooter: 2, bountyhunter: 2, outlaw: 2, gunslinger: 2 } },
  { id: 'crooked-ace', order: 4, name: 'The Crooked Ace', boss: 'red-jack', levels: [15, 22], posters: 8, toBoss: 5, distance: [8, 16],
    tagline: 'The house always wins. Burn the house.', story: 'A river town that runs on cards. Red Jack deals, and he has dealt you in without asking.',
    places: [{ env: 'saloon', time: 'night', weight: 5 }, { env: 'town', time: 'night', weight: 3 }], bossPlace: { env: 'saloon', time: 'night', distance: 12 },
    archetypes: { gambler: 4, showman: 4, duelist: 2, drunk: 2, trickshooter: 1 } },
  { id: 'perdition-line', order: 5, name: 'Perdition Line', boss: 'iron-sheriff', levels: [20, 28], posters: 8, toBoss: 6, distance: [16, 28],
    tagline: 'The law rides the 4:15.', story: 'There is a price on you now. The man coming to collect it steps off trains the way other men step off porches.',
    places: [{ env: 'railroad', time: 'day', weight: 4 }, { env: 'railroad', time: 'dusk', weight: 3 }, { env: 'badlands', time: 'night', weight: 1 }], bossPlace: { env: 'railroad', time: 'dusk', distance: 20 },
    archetypes: { sheriff: 4, bountyhunter: 4, veteran: 2, gunslinger: 2, heavy: 1 } },
  { id: 'black-vein', order: 6, name: 'Black Vein', boss: 'widow', levels: [26, 33], posters: 8, toBoss: 6, distance: [10, 20],
    tagline: 'It took her husband. She took the mine.', story: 'Every man in camp works for the Widow, and none of them will say how many times she has earned the name.',
    places: [{ env: 'mine', time: 'dusk', weight: 4 }, { env: 'mine', time: 'day', weight: 3 }, { env: 'mine', time: 'night', weight: 2 }], bossPlace: { env: 'mine', time: 'night', distance: 14 },
    archetypes: { heavy: 4, duelist: 3, showman: 2, veteran: 2, drunk: 1 } },
  { id: 'hangmans-timber', order: 7, name: 'Hangman’s Timber', boss: 'hangman', levels: [31, 39], posters: 8, toBoss: 6, distance: [18, 34],
    tagline: 'Good strong branches.', story: 'Up in the pines the snow keeps no footprints and the trees keep everything else. He is patient. He brought rope.',
    places: [{ env: 'wilderness', time: 'day', weight: 3 }, { env: 'wilderness', time: 'dusk', weight: 4 }, { env: 'wilderness', time: 'night', weight: 2 }], bossPlace: { env: 'wilderness', time: 'night', distance: 20 },
    archetypes: { bountyhunter: 4, marksman: 3, veteran: 3, trickshooter: 2, preacher: 1 } },
  { id: 'hollow-creek', order: 8, name: 'Hollow Creek', boss: 'undertaker', levels: [37, 45], posters: 8, toBoss: 6, distance: [14, 26],
    tagline: 'Population: ask him.', story: 'The town emptied in one night. One shop stayed open, and it measures you as you walk past.',
    places: [{ env: 'ghosttown', time: 'night', weight: 5 }, { env: 'ghosttown', time: 'dusk', weight: 3 }, { env: 'boothill', time: 'dusk', weight: 1 }], bossPlace: { env: 'boothill', time: 'night', distance: 18 },
    archetypes: { preacher: 4, veteran: 4, duelist: 2, showman: 2, sheriff: 1 } },
  { id: 'last-mile', order: 9, name: 'The Last Mile', boss: 'last-reckoning', levels: [43, 50], posters: 8, toBoss: 6, distance: [10, 40],
    tagline: 'You have been here before.', story: 'The road ends at a hill you know. Somebody is standing on it, in your coat, waiting for you to be fast enough.',
    places: [{ env: 'boothill', time: 'dusk', weight: 4 }, { env: 'boothill', time: 'night', weight: 2 }, { env: 'town', time: 'night', weight: 1 }, { env: 'badlands', time: 'night', weight: 1 }, { env: 'ghosttown', time: 'dusk', weight: 1 }], bossPlace: { env: 'boothill', time: 'dusk', distance: 20 },
    archetypes: { veteran: 4, preacher: 3, marksman: 2, duelist: 3, gunslinger: 2, trickshooter: 2, sheriff: 1 } },
];
export const territoryById = (id: TerritoryId): TerritoryDef => TERRITORIES.find((t) => t.id === id) as TerritoryDef;

/** The spine of the boss roster. Looks, words and behaviour live in src/enemies/bosses.ts. The first reward is guaranteed on the first win. */
export interface BossCard { id: BossId; name: string; epithet: string; territory: TerritoryId; weapon: string; rewards: string[]; hook: string }
export const BOSSES: BossCard[] = [
  { id: 'black-jackal', name: 'The Black Jackal', epithet: 'Terror of Dustwater', territory: 'dustwater', weapon: 'jackals-tooth', rewards: ['hat.jackal-black', 'jackals-tooth', 'buckle.jackal-head', 'coat.jackal-hide', 'skin.jackal'], hook: 'Cheats: throws sand, and goes before the signal in the second exchange.' },
  { id: 'ma-calloway', name: 'Ma Calloway', epithet: 'Mother of eleven, widow of none', territory: 'broken-bit', weapon: 'sunday-best', rewards: ['hat.matron-black', 'sunday-best'], hook: 'Her sons bang the supper bell to make you jump. She never does.' },
  { id: 'silver-bullet', name: 'The Silver Bullet', epithet: 'Has never been closer than forty paces', territory: 'cinder-gorge', weapon: 'quicksilver', rewards: ['hat.concho-silver', 'quicksilver'], hook: 'Long range, and the sun flashes off his gun into your eyes.' },
  { id: 'red-jack', name: 'Red Jack', epithet: 'The house', territory: 'crooked-ace', weapon: 'fifth-ace', rewards: ['hat.joker-red', 'fifth-ace', 'skin.scarlet'], hook: 'Turns a card before every exchange, and the card changes how he shoots.' },
  { id: 'iron-sheriff', name: 'The Iron Sheriff', epithet: 'The law on Perdition Line', territory: 'perdition-line', weapon: 'long-arm', rewards: ['hat.marshal-iron', 'long-arm', 'buckle.shield-iron'], hook: 'Boiler plate under the coat. Chest shots ring like a bell and do nothing.' },
  { id: 'widow', name: 'The Widow', epithet: 'Five times married', territory: 'black-vein', weapon: 'widowmaker', rewards: ['hat.veil-black', 'widowmaker', 'gloves.lace-black', 'skin.mourning'], hook: 'Puts out the lamps, and carries a second pistol for afterwards.' },
  { id: 'hangman', name: 'The Hangman', epithet: 'Thirteen turns, every time', territory: 'hangmans-timber', weapon: 'the-drop', rewards: ['hat.hangman-hood', 'the-drop'], hook: 'Throws a rope over your gun arm while you are still aiming.' },
  { id: 'undertaker', name: 'The Undertaker', epithet: 'Open all hours', territory: 'hollow-creek', weapon: 'last-rites', rewards: ['hat.undertaker-tall', 'last-rites', 'coat.undertaker-tails', 'buckle.coffin-lead'], hook: 'Shoot him in the chest and he stands back up. Aim higher.' },
  { id: 'last-reckoning', name: 'The Last Reckoning', epithet: 'You, if you had been faster', territory: 'last-mile', weapon: 'reckoning', rewards: ['hat.reckoning-bone', 'reckoning', 'coat.reckoning-ash'], hook: 'Wears your clothes and shoots at your speed. Beat your own best.' },
];
export const bossById = (id: BossId): BossCard => BOSSES.find((b) => b.id === id) as BossCard;
