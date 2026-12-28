/**
 * The contract between lesson JSON, the app and `scripts/validate-lessons.mjs`.
 * One lesson file is one `Lesson`. The validator type-checks every file against
 * this module and enforces the limits written in the comments.
 */
import type { Color, PieceSymbol, Square } from 'chess.js';

export type WorldId = 'beginner-dungeon' | 'tactical-arena' | 'opening-wizard' | 'grandmaster-citadel';
export type Mood = 'happy' | 'excited' | 'thinking' | 'smug' | 'shocked' | 'sad' | 'proud' | 'determined';
/** 'coach' is Sir Pawnsalot. 'boss' may only speak inside `boss`. The rest are guests; see docs/world.md. */
export type Speaker = 'coach' | 'boss' | 'arbiter' | 'hobble' | 'swindle' | 'nona';
/** 1 = nearly impossible to miss, 2 = needs a real look, 3 = needs calculation. */
export type Difficulty = 1 | 2 | 3;

export interface Lesson {
  schema: 1;
  /** "lesson-007", same as the file name. */
  id: string;
  number: number;
  world: WorldId;
  /** Copied from the brief. */
  title: string;
  /** One line under the title. Max 60 characters. */
  subtitle: string;
  /** 2-3 things the player will be able to do. Start with a verb. Max 70 characters each. */
  objectives: string[];
  /** 7-11 steps. The first is a story. At least 5 interactive steps of at least 2 kinds. */
  steps: LessonStep[];
  boss: BossBattle;
  /** 2-4 takeaways for the victory screen: the chess, stated plainly. Max 110 characters each. */
  recap: string[];
}

/** One speech bubble. Max 140 characters. */
export interface DialogueLine {
  speaker: Speaker;
  mood: Mood;
  text: string;
}

export type MarkColor = 'gold' | 'green' | 'red' | 'blue';

export interface BoardScene {
  /** A complete, legal FEN with both kings. */
  fen: string;
  /** Which side sits at the bottom. Defaults to the side to move, which is the player. */
  orientation?: Color;
  marks?: { square: Square; color: MarkColor }[];
  arrows?: { from: Square; to: Square; color: MarkColor }[];
}

export type LessonStep = StoryStep | PuzzleStep | TapStep | CollectStep | QuizStep | DuelStep;
export type BossRound = PuzzleStep | TapStep | QuizStep;

/** 1-5 bubbles, with an optional board to point at. */
export interface StoryStep {
  type: 'story';
  id: string;
  lines: DialogueLine[];
  board?: BoardScene;
}

/** Shared by everything the player has to solve. */
export interface Challenge {
  /** Unique inside the lesson, e.g. "p1" or "boss-2". */
  id: string;
  difficulty: Difficulty;
  /** What to do, in one line. Max 120 characters. */
  prompt: string;
  /**
   * 2-3 hints that escalate. The first is a note an earlier pawn chalked on the wall: write only the
   * note, the app draws the chalk. It nudges towards the idea. The last nearly gives it away.
   * Max 120 characters each.
   */
  hints: string[];
  /** Shown when solved: what was good about it. Max 140 characters. */
  success: string;
  /** 2-4 funny, still truthful lines for mistakes that have no specific reply. Max 140 characters each. */
  oops: string[];
}

/** Play the right move, or a line of moves. */
export interface PuzzleStep extends Challenge {
  type: 'puzzle';
  /** The side to move is the player. */
  board: BoardScene;
  goal: PuzzleGoal;
  /** Starts and ends with a player move and alternates. The opponent's replies play themselves. */
  line: LineMove[];
  /** UCI of other first moves that are just as strong. The validator tells you when one is missing. */
  alsoGood?: string[];
  /** 2-4 legal, tempting mistakes, each with a reply saying what is wrong with it. Max 160 characters each. */
  wrongMoves: { uci: string; san: string; text: string }[];
}

export interface LineMove {
  by: 'player' | 'opponent';
  /** Exactly as chess.js prints it, e.g. "Nxf7+". */
  san: string;
  /** e.g. "g5f7", or "a7a8q" for a promotion. */
  uci: string;
  /** Prompt for a player move after the first one. Max 120 characters. */
  ask?: string;
  /** Coach reaction once this move is on the board. Max 140 characters. */
  say?: string;
}

/** Tap every square that fits the rule. */
export interface TapStep extends Challenge {
  type: 'tap';
  board: BoardScene;
  rule: TapRule;
  /** Must equal exactly what the rule gives on this board. */
  answer: Square[];
  /** Up to 4 tempting wrong squares with a specific reply. Max 140 characters each. */
  wrongSquares?: { square: Square; text: string }[];
}

/** Steer one piece to every star. The enemy does not move. A star may sit on an enemy piece: capture it. */
export interface CollectStep extends Challenge {
  type: 'collect';
  /** The side to move owns `piece`, and keeps the move throughout. */
  board: BoardScene;
  piece: Square;
  stars: Square[];
  /** Between the shortest possible route and three more. */
  maxMoves: number;
  /** One valid solution as UCI moves of that piece. */
  route: string[];
  /** Landing on a square the enemy attacks gets the piece caught. */
  sneak?: boolean;
}

export interface QuizStep extends Challenge {
  type: 'quiz';
  board?: BoardScene;
  /** 2-4 options, exactly one correct. Text max 60 characters, reply max 140. */
  options: { text: string; correct: boolean; reply: string }[];
  /** What the correct option asserts, so the validator can check it on the board. */
  claim: QuizClaim;
}

/** Play it out against the bot. Only when the brief supplies the position; copy it exactly. */
export interface DuelStep extends Challenge {
  type: 'duel';
  board: BoardScene;
  objective: 'checkmate' | 'promote';
  /** Player moves allowed. */
  maxMoves: number;
  botLevel: 1 | 2 | 3 | 4 | 5;
}

/**
 * What the player must achieve, proved on the board. For a one-move puzzle the app accepts any
 * move that achieves the goal. For a longer line the goal must hold after the last player move.
 */
export type PuzzleGoal =
  /** `in` counts player moves. Must be forced against every defence. */
  | { kind: 'checkmate'; in: 1 | 2 | 3 }
  /** Give check without losing the checking piece. */
  | { kind: 'check' }
  | { kind: 'double-check' }
  /** Save the game: the position is stalemate, or every legal reply makes it stalemate. */
  | { kind: 'stalemate' }
  /** Capture the piece on `target` without losing more than you win. */
  | { kind: 'capture'; target: Square }
  /**
   * Come out ahead by this many points (P1 N3 B3 R5 Q9) after the opponent's best reply. Set it to what your answer really
   * wins: every first move that wins at least this much must be accepted.
   */
  | { kind: 'win-material'; atLeast: number }
  /** One piece attacks all targets at once and cannot simply be taken. Each target is a king, worth more than the forker, or undefended. */
  | { kind: 'fork'; targets: Square[] }
  /** The moved piece pins the piece on `pinned` to a more valuable one (or the king) on `behind`. */
  | { kind: 'pin'; pinned: Square; behind: Square }
  /** The moved piece attacks `front`, and `behind` falls when it steps aside. */
  | { kind: 'skewer'; front: Square; behind: Square }
  /** Moving away uncovers an attack by the piece on `attacker` against `target`. */
  | { kind: 'discovered-attack'; attacker: Square; target: Square }
  /** The enemy piece on `target` is attacked and has nowhere safe to go. */
  | { kind: 'trap'; target: Square }
  | { kind: 'escape-check'; how?: 'move' | 'block' | 'capture' }
  /**
   * Your piece on `piece` was about to be lost and no longer is. 'move': it moved itself. 'capture': its attacker was
   * taken. 'block': something stepped into the line. 'defend': anything else, including a piece that moved so as to guard it.
   */
  | { kind: 'rescue'; piece: Square; how?: 'move' | 'defend' | 'block' | 'capture' }
  | { kind: 'castle'; side: 'king' | 'queen' }
  | { kind: 'en-passant' }
  | { kind: 'promote'; to: 'q' | 'r' | 'b' | 'n' }
  /** A knight or bishop leaves its starting square for a safe one off the back rank. */
  | { kind: 'develop' }
  /** A pawn lands safely on d4, e4, d5 or e5. */
  | { kind: 'center' }
  | { kind: 'reach'; piece: PieceSymbol; square: Square }
  /** Kings face each other with one empty square between and the opponent to move. `distant`: three or five squares. */
  | { kind: 'opposition'; distant?: boolean }
  /** The move creates a passed pawn. */
  | { kind: 'passed-pawn' }
  /** King and pawn against king only: the move keeps the win, or keeps the draw, with perfect play. */
  | { kind: 'hold'; result: 'win' | 'draw' }
  /** A named opening, trap or technique played exactly as listed. Each later player move needs an `ask`. */
  | { kind: 'line'; name: string };

export type TapRule =
  /** Every square the piece on `square` may legally move to. */
  | { kind: 'moves-from'; square: Square }
  /** Every enemy piece the piece on `square` may legally capture. */
  | { kind: 'captures-from'; square: Square }
  /** Every square the piece on `square` attacks or guards. */
  | { kind: 'attacked-by'; square: Square }
  /** Friendly pieces guarding the piece on `square`. */
  | { kind: 'defenders-of'; square: Square }
  /** The key squares of the pawn on `square` in a king and pawn ending. */
  | { kind: 'key-squares'; square: Square }
  /** Pieces of colour `by` attacking `square`. */
  | { kind: 'attackers-of'; square: Square; by: Color }
  | { kind: 'pieces'; color?: Color; piece?: PieceSymbol }
  /** Pieces nobody guards. Kings do not count. */
  | { kind: 'loose-pieces'; color: Color }
  /** Pieces the other side could win right now. */
  | { kind: 'hanging-pieces'; color: Color }
  /** Pieces pinned to their own king. */
  | { kind: 'pinned-pieces'; color: Color }
  /** Every square the king of the side to move may legally step to. Castling is not included; use `moves-from` for that. */
  | { kind: 'king-escapes' }
  /** Squares named in the prompt, e.g. "Tap e4 and d5". */
  | { kind: 'squares' };

export type QuizClaim =
  /** The state of the side to move. */
  | { kind: 'status'; is: 'check' | 'checkmate' | 'stalemate' | 'none' }
  | { kind: 'material'; leader: Color | 'even' }
  | { kind: 'legal'; uci: string; is: boolean }
  /** Is the piece on `square` guarded by its own side? */
  | { kind: 'defended'; square: Square; is: boolean }
  /** King and pawn against king, with perfect play. */
  | { kind: 'outcome'; is: Color | 'draw' }
  /** Not about a board. `source` is one line saying why it is true. At most 2 per lesson. */
  | { kind: 'fact'; source: string };

export type BossTier = 'mini' | 'elite' | 'world';
export type BossTrait = 'mends' | 'hastens' | 'dims';
export type BossSkin = 'stone' | 'rust' | 'wax' | 'bone' | 'verdigris' | 'ink' | 'ember' | 'moonlit';
export type BossHat =
  | 'none' | 'horns' | 'crown' | 'pointed-hat' | 'bandana' | 'eyepatch' | 'monocle'
  | 'bucket-helm' | 'top-hat' | 'jester-cap' | 'hood' | 'laurel' | 'moustache' | 'candles';
export type BossPortraitId = 'murrow' | 'oktavia' | 'incipit' | 'king';

export interface BossLook {
  piece: PieceSymbol;
  skin: BossSkin;
  hat: BossHat;
  /** World bosses only. */
  portrait?: BossPortraitId;
}

/** name, title, tier, look and trait are copied from the brief. */
export interface BossBattle {
  name: string;
  title: string;
  tier: BossTier;
  look: BossLook;
  trait?: BossTrait;
  /** Seconds before its attack lands each round. mini 35-60, elite 30-50, world 25-45. */
  windup: number;
  /** 2-4 bubbles at the door. */
  intro: DialogueLine[];
  /** 4-6 lines after a mistake. Max 100 characters each. */
  taunts: string[];
  /** 3-5 lines after it is hit. Max 100 characters each. */
  ouches: string[];
  /** mini 3, elite 5, world 7. A step harder than the lesson: nothing at difficulty 1. */
  rounds: BossRound[];
  /** Elite and world only, and required for them. `name` changes for world bosses. */
  secondPhase?: { name?: string; title: string; lines: DialogueLine[] };
  /** 1-3 bubbles each. */
  victory: DialogueLine[];
  defeat: DialogueLine[];
}
