/**
 * Nicknames, crimes and lives. {he} {him} {his} {He} {His} become whoever it is.
 * Nothing in here knows or hints at where somebody's people come from.
 */
import type { ArchetypeId } from '../types/common';
import type { Quirk } from './mind';

const cut = (s: string): string[] => s.split('|').map((x) => x.trim()).filter(Boolean);

/* ------------------------------------------------------------------- nicknames */

export const NICK_TRADE: Record<ArchetypeId, string[]> = {
  drunk: cut('Last Call | Corkscrew | Half-Pint | The Leaner | Sundown | Barrel | Wobbly | One More | The Spill | Closing Time'),
  kid: cut('The Kid | Two-Bits | Peaches | The Sprout | Early | Buttons | Quick-Quick | Short Trousers | Almost | The Pup'),
  outlaw: cut('Bad News | The Rattler | No Change | Back Door | Quarter-Moon | Nails | The Weasel | Sorry | Tin Cup | Mudfoot'),
  gunslinger: cut('Fast Supper | Short Goodbye | Plain | Snap | The Wire | Second Sunday | Nothing Doing | Cool Water | The Thimble | Thursday'),
  showman: cut('The Marvellous | Fanfare | Matinee | The Sensation | Sawdust | Curtain | Fireworks | The Whole Show | Encore | Greasepaint'),
  heavy: cut('The Door | Small | Anvil | Half a Horse | Porch | The Bull | Timber | The Wardrobe | Dumpling | Bricks'),
  bountyhunter: cut('Paid-in-Full | The Ledger | The Hound | Rent | Collect | Footprints | The Invoice | By-the-Pound | Long Walk | The Shadow'),
  trickshooter: cut('Buttonhole | Thread-the-Needle | Penny | The Corker | Ricochet | Two Holes | Tin Can | The Nickel | Apple | Card-Edge'),
  sheriff: cut('Honest | Paragraph | The Statute | Straight-Up | By-the-Book | Eight O’Clock | The Fine | Good Morning | Cell Four | The Warrant'),
  gambler: cut('Slow Deal | The River | Pair of Threes | Tuesday Luck | The Cut | Ante | Double-or | The House | Deuces | Fold'),
  preacher: cut('Verse | The Reverend | Short Sermon | Hallelujah | The Deacon | Long Sunday | Brimstone | Evensong | The Collection | Psalm'),
  veteran: cut('Old Campaign | The Sergeant | Twice-Buried | Reveille | Dry Powder | Still-Here | The Colonel | Gravel | Lights-Out | Last Post'),
  duelist: cut('Once | The Etiquette | After-You | White Glove | Ten Paces | The Gentle | First Light Only | Punctual | The Point | Satisfaction'),
  marksman: cut('Over There | The Speck | Far-Off | Windage | Hilltop | The Surveyor | Half-a-Mile | The Horizon | Spyglass | Long Look'),
};
/** Things people are called after what they wear. Keyed by item id or by its shape. */
export const NICK_WORN: Record<string, string[]> = {
  'hat.stovepipe': cut('Chimney | Nine Foot'), 'hat.bowler': cut('City | The Bowler'), 'hat.sombrero': cut('Shade | Wide Load'), 'hat.fur': cut('The Badger | Winter'), 'hat.miner': cut('Candle | The Wick'),
  'hat.engineer': cut('The 4:15 | Coal Smoke'), 'hat.bonnet': cut('Sunday School | The Bonnet'), 'hat.tengallon': cut('Eleven Gallon | Big Hat'), 'hat.kepi': cut('The Bugle'), 'hat.slouch': cut('Low Brim'), 'hat.gambler': cut('Curly Brim'), 'hat.cattleman-cream': cut('Spotless'),
  'trinket.feather': cut('Feather | The Crow'), 'trinket.rattle': cut('Rattles'), 'trinket.skull': cut('Bird Bones'), 'trinket.rose': cut('Dry Rose'), 'trinket.card': cut('Hatband Ace'), 'trinket.goggles': cut('Four Eyes'),
  'eyewear.patch': cut('One-Eye | The Good Eye'), 'eyewear.spectacles': cut('The Librarian | Specs'), 'eyewear.round': cut('Midnight | Dark Glass'), 'eyewear.monocle': cut('The Baron | Looking-Glass'), 'eyewear.goggles': cut('Dust Devil'),
  'mouth.cigar': cut('Smoke | Chimney Fire'), 'mouth.pipe': cut('Corncob'), 'mouth.toothpick': cut('Toothpick'), 'mouth.match': cut('Matches'), 'mouth.wheat': cut('Hayseed'),
  'facialHair.walrus': cut('Soup | The Walrus'), 'facialHair.handlebar': cut('Handlebars'), 'facialHair.beard-long': cut('Moss | The Prophet'), 'facialHair.chops': cut('Chops'),
  'bandana.scarf-crimson': cut('The Red Flag'), 'bandana.mask': cut('Nobody You Know | Sniffles'), 'bandana.skull': cut('Grin | The Jaw'), 'coat.mantle': cut('One Shoulder'), 'vest.corset': cut('Eleven Eyelets'), 'pants.straps': cut('Five Buckles'), 'boots.cuffed': cut('The Flask'), 'neck.bones': cut('Wishbone'), 'neck.cross': cut('The Pilgrim'), 'neck.pearls': cut('Pearls'), 'neck.bolo': cut('Dollar'),
  'vest.brocade': cut('Curtains | Wallpaper'), 'vest.hide': cut('The Cow'), 'vest.leather': cut('Creak'), 'shirt.union': cut('Longjohns'), 'shirt.ruffle': cut('Ruffles'), 'shirt.black': cut('Silk'), 'coat.fur': cut('The Bear | Rug'), 'coat.serape': cut('Blanket'), 'coat.duster-black': cut('The Undertaker’s Friend'), 'coat.bolero': cut('Sparks'),
  'strap.bandolier': cut('Jingles | Spare Rounds'), 'strap.rope': cut('Forty Foot'), 'strap.satchel': cut('The Postmaster'), 'strap.shoulder': cut('Empty Holster'), 'chest.watch': cut('Ten Past Four'), 'chest.rose': cut('Buttonhole Rose'), 'gloves.gauntlet': cut('Waves'), 'gloves.stud': cut('Handshake'),
  'belt.snake': cut('Diamondback'), 'buckle.steer': cut('Cow Skull'), 'buckle.scorpion': cut('The Scorpion'), 'buckle.eagle': cut('Gold Eagle'), 'buckle.flush': cut('Royal'), 'boots.snake': cut('Slither'), 'boots.silver': cut('Silver Toes'), 'boots.moccasin': cut('Quiet'), 'boots.laced': cut('Nineteen Eyelets'), 'pants.chaps-woolly': cut('The Sheep'),
};
export const NICK_LOOK = {
  heavy: cut('Biscuit | Slim | The Barn'), lean: cut('Fence Post | Bones | Two Sticks'), old: cut('Grandad’s Clock | Methuselah | Old Almanac | Ancient'), young: cut('Fresh Paint | New Boots'),
  ginger: cut('Copper | Rusty | Carrots'), bald: cut('Curly | The Egg'), female: cut('The Duchess | Auntie | Her Ladyship | Mother’s Pride | Miss Manners'), male: cut('The Bachelor | Uncle | His Lordship'),
};
/** For when everybody else has taken everything else. */
export const NICK_ANY = cut('Nobody’s Friend | Two-Tooth | The Draught | Kettle | Thirteen | Bad Penny | Same Again | Long Story | Turnip | The Sigh | Pockets | Splinters | Crumbs | The Whistler | Gravy | Left-at-the-Altar | Ditch | Hiccup | No Relation | Half-Past | Overcoat | Bent Nail | The Rumour | Squint | Saddle Sore');

/* ---------------------------------------------------------------------- crimes */

export interface Crime { text: string; nick?: string; note?: string }
const crimes = (s: string): Crime[] => s.trim().split('\n').map((l) => { const [text, nick, note] = l.split('|').map((x) => x.trim()); return { text: text!, ...(nick ? { nick } : {}), ...(note ? { note } : {}) }; });

/** The ones a judge has a stamp for. */
export const GRAVE = cut(`cattle rustling | horse theft | bank robbery | stagecoach robbery | train robbery | arson | murder | highway robbery | manslaughter in a saloon | jailbreak | claim jumping | counterfeiting | smuggling | kidnapping a judge |
  extortion | bribery | mail robbery | burning a courthouse | selling stolen horses back to their owners | assaulting a marshal | assault with a chair | safe-breaking | gun-running | repeated perjury | desertion | blackmail | grave robbing | forgery | ambush | theft of a payroll`);
/** And the ones he has to write out by hand. */
export const ODD = crimes(`
  one count of piano theft | Upright | The piano was never found. It has been heard, once, in a canyon.
  impersonating a bishop | The Bishop | Married eleven couples as a bishop. Nine of them are still together.
  stealing the same mule nine times | Nine Mule | That mule has stopped looking surprised.
  selling a river | Dry River | Sold one river to four ranchers. It was dry then and it is dry now.
  cheating at a church raffle | The Ham | Won the ham. Kept the ham.
  theft of a church bell | Ding-Dong | Stole a church bell and was caught by ear.
  shooting the town clock | Quarter Past | It has been a quarter past nine in that town ever since.
  armed robbery of a picnic | Potato Salad | The picnic turned out to be a wedding.
  bigamy in two counties | Twice-Wed | Forgot to mention the first wedding at the second.
  stealing a jury | The Foreman | The jury was returned unharmed and has asked not to be returned again.
  selling snake oil without a snake | Doc | Nobody was cured, but several people became determined.
  burning down the wrong barn | Wrong Barn | Apologised, and then burned down the right one.
  biting a deputy | The Biter | The deputy kept one of the teeth.
  robbing a funeral | The Mourner | Cried through the whole service first, and meant it.
  theft of four hundred eggs | Eggs | Nobody has worked out how the eggs left. Not one egg was broken.
  possession of a judge’s trousers | Trousers | The judge has declined to say how.
  threatening a photographer | Blurred | That is why every photograph of {him} is blurred.
  robbing the same stage twice in one day | Return Ticket | The driver had started keeping a box ready.
  stealing a saloon door, both halves | Swinging Door | The saloon said it had never been so easy to leave.
  poisoning a well with molasses | Molasses | The town complained until it ran out.
  voting thirty-one times | The Majority | Voted thirty-one times in one afternoon, and still lost.
  attending a wake as the deceased | The Late | The widow said {he} was an improvement.
  theft of a locomotive, briefly | The Express | Had the locomotive for eleven minutes. It only went the one way.
  holding up a bank with a candlestick | Candlestick | The teller asked if he could keep it.
  stealing a hearse, occupied | The Passenger | Brought the hearse back on noticing.
  card-sharping in a convent | Vespers | The sisters won sixty dollars.
  finishing a horse race on a different horse | The Swap | The second horse has filed a complaint, in its way.
  setting fire to {his} own poster | Poor Likeness | Said the likeness was the real crime.
  tunnelling into the bakery next to the bank | Hot Rolls | Left with nineteen dollars and a tray of rolls.
  selling shares in a ghost town | The Broker | The shares have done better than the town.
  shooting at the moon within town limits | Moonshot | The moon was not hit.
  stealing a preacher’s horse during the sermon | Commandment | The sermon was about stealing.
  a disagreement about a pie | Pie | Nobody who was there will discuss the pie.
  impersonating {his} own twin | The Other One | There was never a twin.
  theft of two left boots | Left Boot | Went back for the two right boots, which is how it ended.
  unlicensed dentistry | The Dentist | Never took a tooth {he} was not paid for.
  kicking a senator | The Constituent | Four strangers offered to pay the fine.
  robbing a bank and opening an account in it | The Depositor | Put half the money straight back in. It was a good rate.
  abducting a prize pig | Blue Ribbon | The pig was found fatter, and would not go home.
  digging up the wrong grave | Shovel | Filled the grave in again, with an apology.
  stealing fence, four miles of it | Four Mile | The cattle stayed where they were, out of habit.
  shooting a mirror in self-defence | Looking Glass | Still says the other one drew first.
  leaving by a second-floor window | Second Floor | The bail bondsman was standing under it.
  loitering with a cannon | The Gunner | Has never said where the cannon is now.
  sending an alarming telegram | Full Stop | The telegram went to every town on the line and said “run”.
  stealing a glass eye | Wink | The owner watched {him} do it.
`);
/** What only this sort of person gets up to. */
export const TRADE_CRIMES: Record<ArchetypeId, Crime[]> = {
  drunk: crimes('drunk in charge of a funeral | Hiccups | The deceased was the only one who arrived on time.\nmistaking the jail for a hotel, twice | Room Two | Complained about the jail’s breakfast, both times.\nsinging | The Tenor | There were witnesses. There were too many witnesses.'),
  kid: crimes('stealing {his} first horse, and then {his} second | The Colt | The first horse threw {him}.\ntruancy | Inkwell | The schoolteacher is offering two dollars of her own.\nshooting a scarecrow | Scarecrow | The scarecrow was not armed.'),
  outlaw: crimes('everything on the last poster, again | Again | Has been arrested in four towns and has the soup ranked.\nmaking off with the evidence | Exhibit | The trial was very short.'),
  gunslinger: crimes('eleven fair fights | Eleven | Every one of them was fair. That is what worries people.\ndisturbing a Sunday | Sunday | The Sunday fight was over before the hymn was.'),
  showman: crimes('sawing a mayor in half, nearly | The Saw | The mayor was a volunteer, up to a point.\nselling tickets to a hanging that was not {his} to sell | Front Row | Refunds were not offered.'),
  heavy: crimes('carrying off a safe without opening it | The Safe | The safe is still not open. {He} uses it as a chair.\nbreaking a jail, not out of it | Loose Bricks | Says {he} only leaned on the jail.'),
  bountyhunter: crimes('collecting on one corpse in three counties | Three Times Dead | The corpse was his cousin, and got a share.\nhanding in the wrong brother | Near Enough | Kept the reward, on principle.'),
  trickshooter: crimes('shooting the buttons off an alderman | Alderman | The alderman was wearing them.\nendangering an apple | Cider | The boy under it has forgiven {him}.'),
  sheriff: crimes('taking fees from both sides | Both Sides | Gave receipts to both sides.\nrenting out the cells by the night | The Innkeeper | The food was better than at the hotel.\narresting a bank | The Bank | The bank was let off with a caution.'),
  gambler: crimes('dealing from a deck of fifty-six | Fifty-Six | Says four extra cards are only generous.\nrunning a lottery without a prize | Next Time | People kept buying tickets.'),
  preacher: crimes('passing the plate and leaving with it | The Plate | Left the hymn books.\nbaptising a man who could not swim | Deep Water | He is said to have been very sorry for his sins, towards the end.'),
  veteran: crimes('refusing to surrender, eleven years late | Holdout | Nobody had told {him}. Then somebody did, and {he} did not care for it.\nstealing back {his} own medal | Tin Hero | The medal was in a pawnshop, next to several others.'),
  duelist: crimes('duelling before breakfast | Before Breakfast | {He} finds it helps the appetite.\nchallenging an entire orchestra | The Baton | Got as far as the violas before supper.'),
  marksman: crimes('trespassing with a bullet | The Trespasser | {He} was not in the county at the time. Only the bullet was.\nshooting across a state line | State Line | Two judges are still arguing over whose it is.'),
};

/* ----------------------------------------------------------------------- lives */

/** How they came to this. Each stands on its own. */
export const PAST: Record<ArchetypeId, string[]> = {
  drunk: cut(`Was the best farrier in three counties, until the fourth county opened a saloon. | Came to town to sell a horse and has been celebrating the sale for six years. | Used to be a surveyor. The town is not quite straight, and that is why. | Taught school for ten years and has been recovering for twelve. |
    Inherited a brewery and took the responsibility seriously. | Says {he} can stop at any time, and has shown several people the exact time.`),
  kid: cut(`Left the farm with a borrowed horse and a gun that belonged to an uncle. | Has read every dime novel there is, some of them twice, and believes all of them. | Swept a gunsmith’s floor for two years and left with more than wages. | The youngest of nine. The other eight are farmers and write regularly. |
    Won a turkey shoot at twelve and has been difficult since. | Told the stage driver {he} was twenty. The driver has a daughter that age and turned round twice.`),
  outlaw: cut(`Robbed a bank by accident, liked it, and did the next one on purpose. | Rode with a gang until the gang asked for the money back. | Has a mother who thinks {he} is in railways. In a way {he} is. | Started with chickens. | Was an honest drover for one whole season and still talks about it. | Knows every back door between here and the river.`),
  gunslinger: cut(`Hired out to both sides of a range war and was civil to each. | Learned to draw from a barber, which explains the wrists. | Never says how many. People who ask are counted. | Used to mend clocks. The hands are the same, the hours are worse. | Arrived with a saddle and a reputation, and sold the saddle. | Has turned down two ranches, a wife and a badge, and could not tell you why.`),
  showman: cut(`Eleven years with a travelling show, the last three as the reason it travelled. | Was fired from a circus for upstaging a fire. | Performed for a duke once. He was not a duke, but it was not that kind of show. | Can play four instruments, none of them for long. | Took over the act when the man with the knives sneezed. | Has a poster of {his} own. {He} paid for it.`),
  heavy: cut(`Carried a stove up a mountain for a bet and kept the door. | Was the strongest hand on the levee until the levee gave way. | Worked as a gate. | Unloaded ships until a ship complained. | Has never been thrown out of a saloon, though several have tried it as a group. | Sings in a choir, bass, and is much missed when away on business.`),
  bountyhunter: cut(`Was a clerk in a land office and still thinks of people as entries. | Hunted wolves until the wolves ran out, and then read the notice board. | Brought in a brother once. He had it coming, and it was four hundred dollars. | Keeps a cart, a mule and very clean books. | Used to serve court papers. This is the same work with less talking. | Has never raised {his} voice or lost a trail.`),
  trickshooter: cut(`Shot the wick off a candle at nine years old and has been looking for a harder one since. | Won a county fair so often that they asked {him} to judge it. | Once wrote {his} name in a barn door from forty paces. The barn’s owner sends {him} the bill every year. | Practises on falling leaves, which is why {he} is unbearable in autumn. | Was engaged to a knife thrower. They parted over who should stand still.`),
  sheriff: cut(`Elected by eleven votes in a town of nine. | Kept the peace for fourteen years and then kept the evidence. | Took the badge because nobody else would, and the bribes because everybody else did. | Has a clean street, a full cell and a second bank account. | Believes in the law the way other people believe in the weather. | Arrested {his} predecessor, and expects the same.`),
  gambler: cut(`Lost a farm at cards, won a hotel, lost the hotel, and says it was a good week. | Learned to count from a riverboat dealer and to run from the same man. | Dealt for the house until {he} noticed the house was not looking. | Has been thrown off nine boats, twice while they were moving. | Never gambles with money {he} cannot take from somebody else. | Studied for the bar and stayed there.`),
  preacher: cut(`Built a church, filled it, and buried most of it. | Found religion in a jail cell. Somebody had left it there. | Rode a circuit of eleven towns, of which nine are glad. | Was thrown out of the seminary for asking what comes after. | Preached to an empty valley for a year and says it listened better than some. | Does christenings, weddings and the other thing.`),
  veteran: cut(`Enlisted at sixteen and was never told it was over. | Has outlived three regiments and a good many officers. | Carries a list of names. {His} own is on it, crossed out twice. | Held a bridge for a day and a night. Nobody ever came to use it. | Came home to a house with somebody else in it, wished them well and kept walking. | Sleeps sitting up, with one boot on.`),
  duelist: cut(`Was sent to a fencing master at ten and to a doctor at eleven. | Comes from a good family that prefers to hear about it by letter. | Has fought over a hat, a waltz and the correct fork. | Took lessons from a famous man, who died during the examination. | Owns one good suit and has never been hit in it. | Left the East after an argument about a dog. The dog was in the right.`),
  marksman: cut(`Hunted for the railroad and was asked to leave some buffalo. | Grew up on a mountain with nobody nearer than the next one. | Used to be a lighthouse keeper, and still sits up at night looking for something small. | Can tell you the wind at your end of the street. | Was a mapmaker. Everything on the map was a range to somebody. | Shy, by all accounts. It is why {he} prefers to do it from over there.`),
};
/** Small things people remember. Keyed like NICK_WORN. */
export const KEEPSAKES: Record<string, string> = {
  'chest.watch': 'The watch has said ten past four for as long as anybody has known {him}.', 'eyewear.patch': 'The eye was lost at cards. {He} is hoping to win it back.', 'trinket.rose': 'Will not say who gave {him} the rose.', 'chest.rose': 'Wears a fresh rose when there is one, and a cloth one when there is not.',
  'coat.fur': 'Slept in that coat for a winter and has not entirely come out of it.', 'neck.cross': 'The cross belonged to somebody better.', 'strap.satchel': 'The letters in that satchel are not addressed to {him}.', 'trinket.skull': 'Talks to the skull. It is said to give good advice.',
  'facialHair.beard-long': 'Has not shaved since a promise {he} no longer remembers.', 'mouth.pipe': 'The pipe is not lit. It has not been lit for years.', 'belt.snake': 'The snake was longer, and so is the story.', 'boots.snake': 'The snake was longer, and so is the story.', 'hat.stovepipe': 'Keeps {his} lunch in the hat.',
  'eyewear.monocle': 'The monocle is window glass.', 'gloves.stud': 'Shakes hands harder than {he} needs to.', 'coat.serape': 'Nobody has ever seen what {he} does with the other hand.', 'hat.kepi': 'The cap is from the losing side. {He} does not say which one that was.', 'hat.slouch': 'The hat has been to more battles than {he} has.',
  'neck.pearls': 'The pearls are real. The husbands were not.', 'shirt.black': 'Spends more on silk than on bullets, and says that is the point of aiming.', 'bandana.scarf-crimson': 'You see the scarf first. People have found that unhelpful.', 'coat.bounty': 'Every patch on that coat was somebody’s last idea.', 'buckle.eagle': 'The buckle is worth more than the horse, and the horse knows it.',
  'buckle.flush': 'Won the buckle with a pair of sixes.', 'boots.silver': 'You hear the silver first.', 'chest.star': 'The star is genuine. Nobody has asked where the sheriff went.', 'hat.sombrero-silver': 'Won the hat from a man who said it could not be won.', 'bandana.mask': 'Wears the mask to church.', 'bandana.skull': 'Eats alone, on account of the jaw.', 'coat.mantle': 'Nobody has seen the hand under the cape and nobody has asked twice.', 'boots.cuffed': 'There is a flask in the left boot. There is something else in the right.', 'strap.rope': 'Has never been heard to explain the rope.',
};
/** What anybody who has watched him fight will tell you, for the price of a drink. All of it is true. */
export const WITNESS = {
  fake: { twitch: 'Watch the shoulder: it jumps once for nothing.', reach: '{He} always reaches once before {he} means it.', step: 'Shuffles {his} feet when there is nothing to shuffle for.', shout: 'Will say something at the worst moment. Let {him}.' } as Partial<Record<Quirk['fake'], string>>,
  cheat: '{He} moves {his} feet just before {he} cheats.',
  hurt: { hurries: 'A wound makes {him} faster and worse.', steadies: 'Hit {him} once and {he} only settles down to it.', cheats: 'Do not wound {him} and then wait politely.', folds: 'Goes to pieces at the first scratch.' } satisfies Record<Quirk['hurt'], string>,
  temper: { hasty: 'Never lets a clock finish striking.', even: '', patient: 'In no hurry. That is the unpleasant part.' } satisfies Record<Quirk['temper'], string>,
};
