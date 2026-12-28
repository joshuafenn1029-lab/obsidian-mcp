/**
 * The hundred squares of the climb. The map is drawn from this list, so it works before a lesson file is loaded.
 * Titles and bosses here must match docs/briefs/, which the lesson writers work from.
 */
import type { BossTier, WorldId } from '../types/lesson';
import type { IconName } from '../theme/Icon';
import { worldOfLesson } from '../theme/worlds';

export interface LessonMeta {
  number: number;
  world: WorldId;
  title: string;
  skill: string;
  icon: IconName;
  tier: BossTier;
  boss: string;
  bossTitle: string;
}

/** title, skill, icon, boss, boss title */
const LIST: [string, string, IconName, string, string][] = [
  ['The Board Wakes Up', 'Squares and coordinates', 'grid-3x3', 'The Lost Cartographer', 'Has Never Once Found e4'],
  ['One Small Step', 'How pawns move', 'chess-pawn', 'Corporal Shuffle', 'Marches on the Spot'],
  ['Pawns Bite Sideways', 'How pawns capture', 'swords', 'The Toll Pawn', 'Stands in Every Road'],
  ['Straight Lines Only', 'How rooks move', 'chess-rook', 'The Round Baron', 'Cannot Abide a Corner'],
  ['The Slanted Truth', 'How bishops move', 'chess-bishop', 'Sister Oblique', 'Who Has Only Seen Dark Squares'],
  ['The Queen Does As She Likes', 'How the queen moves', 'chess-queen', 'The Understudy', 'Queen for One Night'],
  ['Jump First, Look Later', 'How knights jump', 'chess-knight', 'Old Lintel', 'The Lowest Doorway in the World'],
  ['The Long Way Round', 'Planning knight routes', 'footprints', 'Postmaster Detour', 'Always Three Moves Late'],
  ['A King Walks Carefully', 'How the king moves', 'chess-king', 'The Tiptoe Regent', 'Afraid of His Own Floor'],
  ['Takers and Keepers', 'Capturing pieces', 'swords', 'The Collector', 'Everything Has a Shelf'],
  ['What Is a Queen Worth?', 'Piece values', 'tempi', 'Honest Abacus', 'The Pawnbroker'],
  ['Nobody Is Watching That One', 'Spotting undefended pieces', 'eye', 'The Napping Sentry', 'On Duty, Technically'],
  ['Stand Behind Me', 'Protecting your pieces', 'shield', 'Sir Solo', 'Needs No One, Apparently'],
  ['Run, But Run Well', 'Moving a piece to safety', 'footprints', 'The Patient Hound', 'Fetches Whatever Runs'],
  ['Count the Swords', 'Counting attackers and defenders', 'scroll-text', 'The Tallyman', 'Who Has Already Counted You'],
  ['Knock, Knock', 'Giving check', 'zap', 'Baron Not-Home', 'Pretends the House Is Empty'],
  ['Three Doors Out', 'Getting out of check', 'key-round', 'The Locksmith', 'Has Already Sealed Two of Them'],
  ['No Door At All', 'What checkmate is', 'lock', 'Lord Loophole', 'Insists There Is a Way Out'],
  ['Mate, Check or Oops', 'Check, checkmate and stalemate', 'circle-question-mark', 'The Undecided Judge', 'Rules Both Ways'],
  ['The Queen Needs a Friend', 'Checkmate with the queen', 'crown', 'Queen Nearly', 'Always One Square Short'],
  ['Rooks Close the Room', 'Checkmate with rooks', 'castle', 'The Draughty Castellan', 'Leaves Every Window Open'],
  ['Small Helpers, Big Finish', 'Checkmate with helpers', 'sparkles', 'The Snob of the Back Row', 'Does Not Speak to Pawns'],
  ['The King Moves House', 'Castling', 'castle', 'The Stubborn Landlord', 'No Moving Out Before Noon'],
  ['Strange Pawn Magic', 'En passant and promotion', 'sparkles', 'The Doubting Scholar', 'That Is Not a Real Move'],
  ['The Walled-In Rook', 'Dungeon final', 'chess-rook', 'Murrow', 'The Walled-In'],
  ['One Hoof, Two Problems', 'Knight forks', 'git-fork', 'Lord Eitheror', 'Cannot Save Both'],
  ['Where Would the Horse Land?', 'Finding fork squares', 'target', 'The Stable Master', 'Locks Up the Good Squares'],
  ['The Smallest Fork', 'Pawn forks', 'chess-pawn', 'The Cutlery Thief', 'Has Every Fork but One'],
  ['Her Majesty Multitasks', 'Queen forks', 'chess-queen', 'The Duchess of Errands', 'Everywhere but Here'],
  ['Everybody Can Fork', 'Rook, bishop and king forks', 'git-fork', 'Tine and Tyne', 'Two Heads, One Appetite'],
  ['Nailed to the King', 'Pins against the king', 'link', 'The Stiff Courtier', 'Has Not Moved Since the Coronation'],
  ['Frozen by Good Manners', 'Pins against the queen', 'link', 'The Polite Knight', 'After You, Your Majesty'],
  ['Kick It While It\'s Stuck', 'Attacking pinned pieces', 'target', 'The Moth Baron', 'Collects Things That Can\'t Move'],
  ['The Guard Who Can\'t', 'Pinned defenders', 'shield', 'The Decorative Guard', 'Strictly Ornamental'],
  ['Pulling Out the Nail', 'Breaking pins', 'key-round', 'The Pinned Duke', 'Held Up by One Long Nail'],
  ['Mind Your Back, King', 'Skewers against the king', 'swords', 'Old Spit-and-Turn', 'The Arena Cook'],
  ['Big Piece, Step Aside', 'Skewers against pieces', 'swords', 'Count Behind-Me', 'Hides Behind Bigger People'],
  ['The Curtain Opens', 'Discovered attacks', 'eye', 'The Stagehand', 'Forgot to Close the Curtain'],
  ['Surprise, It\'s a Check', 'Discovered checks', 'zap', 'The Jumpy Herald', 'Hates Surprises'],
  ['Two Knocks at Once', 'Double check', 'zap', 'Echo', 'Who Strikes, Strikes Twice'],
  ['Trouble on the Back Row', 'Back-rank mates', 'castle', 'The Cosy King', 'Never Opens a Window'],
  ['Lure the Night Watch', 'Back-rank mate in two', 'lantern', 'The Night Watchman', 'Owns Exactly One Lantern'],
  ['Take the Bodyguard First', 'Removing the defender', 'shield', 'The Bodyguard\'s Bodyguard', 'It Goes Up Quite High'],
  ['Look Over There', 'Deflection and decoy', 'shuffle', 'The Gullible Rook', 'Falls for It Every Time'],
  ['Too Many Jobs', 'Overloaded pieces', 'layers', 'The Overworked Steward', 'Seven Jobs, Two Hands'],
  ['Wait, One Thing First', 'In-between moves', 'pause', 'The Interrupter', 'Sorry, Just Quickly'],
  ['Nowhere to Go', 'Trapping pieces', 'lock', 'The Greedy Bishop', 'Ate a Pawn, Regrets It'],
  ['Smothered by Friends', 'Smothered mate', 'chess-knight', 'The Well-Loved King', 'Please, a Little Room'],
  ['An Expensive Gift', 'Sacrifices that mate', 'sparkles', 'The Miser', 'Never Gave Anything Away'],
  ['The Eight-Step Dance', 'Arena final', 'chess-knight', 'Oktavia', 'Of the Eight Steps'],
  ['Stand in the Middle', 'Controlling the centre', 'crosshair', 'The Wallflower', 'Prefers the Edge'],
  ['Knights Out First', 'Developing knights', 'chess-knight', 'The Late Stable Boy', 'Five More Minutes'],
  ['Bishops Need Fresh Air', 'Developing bishops', 'chess-bishop', 'The Shut-In Bishop', 'Lives Behind His Own Pawns'],
  ['Every Move Costs', 'No wasted moves', 'tempi', 'The Dawdler', 'Same Piece, Again'],
  ['Home Before Dark', 'Castling early', 'castle', 'The Shivering King', 'Left the Front Door Open'],
  ['An Open Road for Rooks', 'Rooks on open files', 'chess-rook', 'The Roadblock', 'Closed for Repairs Since Always'],
  ['The Librarian\'s Checklist', 'Choosing an opening move', 'scroll-text', 'Clerk Addendum', 'One More Thing'],
  ['The Four-Move Ambush', 'Scholar\'s mate, and stopping it', 'target', 'The Schoolyard Champion', 'Knows Exactly One Trick'],
  ['The Weakest Square', 'Fool\'s mate and f7', 'crosshair', 'The Fool', 'Fastest Loss in the Kingdom'],
  ['The Quiet Game', 'The Italian Game', 'book-open', 'Maestro Piano', 'Plays Softly, Hits Hard'],
  ['The Spanish Question', 'The Ruy Lopez', 'book-open', 'The Inquisitive Friar', 'Answers Only with Questions'],
  ['Open It With a Bang', 'The Scotch Game', 'book-open', 'The Keeper of Quiet', 'Shhh'],
  ['A Pawn on Loan', 'The Queen\'s Gambit', 'book-open', 'The Loan Officer', 'Reads You the Small Print'],
  ['The Sensible Setup', 'The London System', 'book-open', 'The Overpacker', 'Same Bag, Every Journey'],
  ['The Dragon\'s Spine', 'The Sicilian Defence', 'flag', 'The Paper Dragon', 'Made Entirely of Pawns'],
  ['The Stubborn Wall', 'The French Defence', 'shield', 'The Bad Bishop', 'Not Evil, Just Stuck'],
  ['The Solid One', 'The Caro-Kann', 'shield', 'The Unimpressed Mason', 'Has Seen Worse'],
  ['Lend Them the Centre', 'The King\'s Indian', 'book-open', 'The Smug Landowner', 'All of This Is Mine'],
  ['The Fried Liver', 'The Fried Liver Attack', 'zap', 'The Queasy King', 'Regrets the Menu'],
  ['The Queen\'s Goodbye', 'Legal\'s mate', 'crown', 'The Greedy Regent', 'Takes Queens, Asks Later'],
  ['Shut the Bishop Out', 'The Noah\'s Ark trap', 'lock', 'The Seasick Bishop', 'Boarded the Wrong Boat'],
  ['The Pin That Wasn\'t', 'The Elephant trap', 'feather', 'The Overconfident Pin', 'Quite Sure You\'re Stuck'],
  ['Chase Her Home', 'Punishing the early queen', 'chess-queen', 'The Wandering Queen', 'Left Before Breakfast'],
  ['Stuck in the Doorway', 'King caught in the centre', 'chess-king', 'The King in the Doorway', 'Neither In nor Out'],
  ['The Unfinished Book', 'Library final', 'book-open', 'Magister Incipit', 'The Opening Wizard'],
  ['Nobody Left to Stop You', 'Passed pawns', 'chess-pawn', 'The Last Fence', 'There Used to Be More of Us'],
  ['Will He Catch It?', 'The rule of the square', 'footprints', 'The Breathless King', 'Always One Step Behind'],
  ['The Ladder', 'Ladder mate', 'layers', 'The Cellar King', 'Does Not Care for Stairs'],
  ['Box Him In', 'Queen and king mate', 'chess-queen', 'The Escape Artist', 'Slips Every Box but One'],
  ['The Shrinking Room', 'Rook and king mate', 'chess-rook', 'Lord Elbowroom', 'Of the Shrinking Room'],
  ['Don\'t Spill the Win', 'Avoiding stalemate', 'droplet', 'The Sleeping King', 'Loses Nothing by Lying Still'],
  ['The King Rolls Up His Sleeves', 'The active king', 'chess-king', 'The Armchair King', 'Directs from a Distance'],
  ['Staring Contest', 'The opposition', 'eye', 'The Unblinking King', 'You First'],
  ['Push Past Him', 'Winning with the opposition', 'arrow-up', 'The Doorstop', 'Heavy, Round and in the Way'],
  ['Three Magic Squares', 'Key squares', 'key-round', 'The Key-Warden', 'Every Square but Yours'],
  ['How Not to Lose', 'Holding the draw', 'shield', 'The Impatient Winner', 'Has Already Ordered the Cake'],
  ['The Edge of the World', 'Rook pawns', 'compass', 'The Corner Hermit', 'Cannot Be Evicted'],
  ['Staring From Far Away', 'Distant opposition', 'eye', 'The Faraway King', 'Still Staring'],
  ['Your Turn, Unfortunately', 'Zugzwang', 'timer', 'The Patient Host', 'No, Please, After You'],
  ['Three Against Three', 'Pawn breakthroughs', 'swords', 'The Brothers Palisade', 'Shoulder to Shoulder'],
  ['The Pawn Who Ran Away', 'Outside passed pawns', 'footprints', 'The Torn King', 'Needed in Two Places'],
  ['Hand in Hand', 'Connected passed pawns', 'link', 'The Divider', 'Splits Up Friends'],
  ['Push From Behind', 'Rooks behind passed pawns', 'chess-rook', 'The Backseat Rook', 'Would Have Turned Left'],
  ['The Invisible Fence', 'Cutting off the king', 'split', 'The Pacing King', 'Back and Forth, Back and Forth'],
  ['Building a Bridge', 'The Lucena position', 'castle', 'The Bridgewright', 'Has Never Finished One'],
  ['The Third-Rank Wall', 'The Philidor position', 'shield', 'The Battering Ram', 'Only Knows Forwards'],
  ['Not a Queen, Thank You', 'Underpromotion', 'chess-knight', 'The Hatmaker', 'One Crown Fits All'],
  ['A Draw Stolen at Dawn', 'Stalemate swindles', 'feather', 'The Premature Victor', 'Has Already Written the Speech'],
  ['The Last Pawn Standing', 'Queen against pawn', 'chess-pawn', 'The Cornered Pawn', 'One Step from Glory'],
  ['The Sealed Move', 'The final', 'mail-open', 'The King Who Adjourned', 'He Knew the Move'],
];

export const tierOfLesson = (number: number): BossTier => (number > 0 && number % 25 === 0 ? 'world' : number > 0 && number % 5 === 0 ? 'elite' : 'mini');

export const CURRICULUM: LessonMeta[] = LIST.map(([title, skill, icon, boss, bossTitle], i) => ({
  number: i + 1,
  world: worldOfLesson(i + 1),
  title,
  skill,
  icon,
  tier: tierOfLesson(i + 1),
  boss,
  bossTitle,
}));

export const LAST_LESSON = CURRICULUM.length;

export const lessonMeta = (number: number): LessonMeta | undefined => CURRICULUM[number - 1];
