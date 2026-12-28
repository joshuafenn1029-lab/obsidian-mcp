/**
 * Roasts for mistakes nobody wrote a reply for. The player is looking at the board, so every line has to be
 * true for every report it can be drawn for. What each report promises is documented in src/engine/types.ts.
 *
 * Slots: {san} the move played, {moved} the piece that made it, {piece} and {square} what is lost and where,
 * {reply} the enemy's answer in words, {Reply} the same at the start of a sentence, {taker} the piece that
 * makes it. A line is only used when all its slots can be filled.
 */
import type { MoveReport } from '../../engine';
import { draw, fill } from './draw';
import { PIECE_WORDS, readMove, sayEnemyMove } from './notation';

interface Pool {
  /** `reply` is the capture, the mate or the promotion itself. */
  now?: readonly string[];
  /** `reply` only starts it; the damage lands later. */
  later?: readonly string[];
  /** The lost piece is the one that just moved, and `reply` takes it. */
  walked?: readonly string[];
  /** The lost piece was standing there already, and `reply` takes it. */
  stayed?: readonly string[];
  /** Only for a lost pawn. He takes pawns personally. */
  pawn?: readonly string[];
  /** True whatever is known. */
  always: readonly string[];
}

const POOLS: Record<MoveReport['kind'], Pool> = {
  'allows-mate': {
    now: [
      '{Reply}, and that is checkmate. The move was legal. So are most cliffs.',
      '{Reply}. Checkmate. I looked twice, once through my fingers.',
      'After that, {reply}, and your king has run out of squares.',
      '{Reply}, and it is mate. Everyone goes back in the box. I hate the box.',
      'That leaves the door open for the enemy {taker}. One step inside, and it is mate.',
      '{Reply}. Mate. My plume has gone limp. Look at it.',
      'That move and your king cannot both stay. {Reply}, checkmate.',
      'Kings first, cleverness second. {Reply}, and it is mate.',
      '{Reply}, checkmate. Doom and I had no time to look brave.',
      'The enemy {taker} needs one move to end the game, and that hands it over.',
      '{Reply}. Your king looks left, looks right, looks at us. Mate.',
    ],
    later: [
      '{Reply}, and from there your king is mated. It is only a matter of when.',
      'It takes them more than one move, but it is mate. It starts when {reply}.',
      '{Reply}. After that there is no saving the king, and I did look.',
      'Not mate yet. But {reply}, and every road after that ends in one.',
      'The king can feel a draught. {Reply}, and mate cannot be stopped.',
      'First {reply}. Then the walls close in. Then it is mate.',
      '{Reply}, and the king starts writing his farewell letter. He has time for a short one.',
      'Look past the next move. {Reply}, and your king never gets out.',
      'After {reply}, the king is only choosing where to be mated.',
      'It is a slow door, but it is closing. {Reply}, and mate follows.',
    ],
    always: [
      'That move ends in checkmate, and not the kind we give.',
      'Your king had one request. It was not that.',
      'Before every move, ask what they do to your king next. This time the answer is mate.',
      'The enemy can force mate after that. I counted the exits. It was a quick count.',
      'That lets them finish the game. We were going to do that. It was on my list.',
      'A king is worth everything, and that move spends him.',
      'I have seen kings in rooms like that. They did not come out.',
      'That is mate for them. My visor just closed by itself.',
      'Whatever that move was for, it forgot the king.',
      'They get to say checkmate after that. I had been saving that word for us.',
    ],
  },
  'missed-mate': {
    always: [
      'There was a forced mate on the board. It has left. It did not leave a note.',
      'That lets their king live. He is as surprised as I am.',
      'Mate could have been forced there. Put it back and look again.',
      'I had already started the victory speech. It was long. Go back.',
      'Before every move, ask: can I finish him? This time the answer was yes.',
      'There was no way out for their king. Now there is one.',
      'Their king was one good idea from the end. That was a different idea.',
      'A mate got away. They are quicker than they look.',
      'The game was ready to end. That move asked it to stay for tea.',
      'Their king is still breathing, and he knows exactly how lucky that is.',
      'You had him. I will not say how. My eyebrows are saying it for me.',
      'Somewhere in there was a mate. My plume stood up, and now it has sat down again.',
    ],
  },
  stalemate: {
    always: [
      'Stalemate. He is not in check and he cannot move, so it is a draw. He looks delighted.',
      'No legal moves, no check, no winner. That is a draw, wrapped as a present.',
      'We took away every move they had and forgot to give check. Draw.',
      'That is not mate. It is the dull cousin who comes to dinner. Stalemate, a draw.',
      'Stalemate. Half a point each, and now I have to shake his hand.',
      'He has nowhere to go and nothing to fear. The rules call that a draw. I call it rude.',
      'Every exit is shut, but nobody is knocking. Without check, that is only a draw.',
      'He ran out of moves before he ran out of luck. Stalemate.',
      'Drawn, on the spot. Leave them one legal move, so there is still a game to win.',
      'That squeezed them so tightly that the game stopped. Stalemate, and nobody wins.',
      'They cannot move, and that saves them. Chess has a cruel sense of humour. Draw.',
      'Stalemate. Even the Arbiter sighed, which is hard to do without a face.',
    ],
  },
  'hangs-queen': {
    now: [
      '{Reply}. That was the queen. She was nine points and most of the conversation.',
      'The enemy {taker} takes her on {square} and will talk about it for years.',
      '{Reply}, and she is gone. Lovely crown. Terrible square.',
      'The queen on {square} is a gift. The enemy {taker} does not even unwrap her.',
      '{Reply}. I knelt to that queen once, and I do not have knees.',
      'She can go almost anywhere. From {square}, the enemy {taker} decides where. Off the board.',
      'Nine points, one crown, no escort. {Reply}.',
      '{Reply}, queen and all. My plume has started to droop.',
      'The enemy {taker} takes the queen on {square} and asks if we have any more.',
      'On {square} the queen can be taken by the enemy {taker}. So she is.',
    ],
    walked: [
      'Of all the squares she could visit, {square} is the one the enemy {taker} was watching.',
      'She arrived on {square} with great style and left with the enemy {taker}.',
      'The queen went to {square} to make an impression. {Reply}. Impression made.',
    ],
    stayed: [
      '{san}, says the board. The queen on {square} says something I will not repeat.',
      'While we were busy with {san}, the enemy {taker} found our queen.',
      '{san} leaves the queen on {square} in danger, and does not even mention it.',
    ],
    later: [
      'After {reply}, there is no saving the queen. She can see it coming, which is worse.',
      'Nobody takes her yet. But {reply}, and then somebody will.',
      'It holds for exactly one move. Then {reply}, and the queen is lost.',
      '{Reply}. That is how it starts. It ends with us having no queen.',
      'Look one move further. {Reply}, and the queen cannot be saved.',
      'First {reply}. Then the queen goes. I did not enjoy the preview.',
      '{Reply}, and suddenly it is all about the queen, who would rather it was not.',
      'The trouble is polite. It knocks first. {Reply}, and then it comes for the queen.',
      'Quiet move, loud ending. {Reply}, and the queen is on borrowed time.',
      '{Reply}. The queen has asked for her coat.',
    ],
    always: [
      'That move costs us the queen. She was doing most of the work.',
      'The queen does not survive that. I looked for a version where she does.',
      'Whatever that move buys, the price is the queen.',
      'Queens are hard to replace. Ask any pawn how long the walk is.',
      'If I may speak for the queen: no.',
      'A kingdom can lose its queen like that, and it just did.',
      'That one costs nine points and all the good manners in the room.',
      'The queen would like to be consulted before the next one.',
      'We had a queen. It was a good time. I would like to go back to it.',
      'The queen is lost after that, and the other pieces are pretending not to look.',
    ],
  },
  'hangs-piece': {
    now: [
      '{Reply}, and that is one {piece} fewer. I knew that {piece}.',
      'The {piece} on {square} is free, and the enemy {taker} has noticed.',
      'The enemy {taker} takes the {piece} and does not even say thank you.',
      'Somebody left a {piece} lying about on {square}. {Reply}.',
      'That {piece} is a souvenir now. The enemy {taker} is choosing a shelf.',
      '{Reply}. The {piece} had plans, you know. Small ones.',
      'Nobody pays for that {piece}. The enemy {taker} simply takes it.',
      '{Reply}. Goodbye, {piece}. You were on {square} and you were ours.',
      'The {piece} on {square} needed a friend. It got the enemy {taker} instead.',
      'One {piece} on {square}, going for nothing. The enemy {taker} cannot resist a bargain.',
    ],
    walked: [
      'The {piece} went to {square}. The enemy {taker} had been hoping it would.',
      '{square} looked like a nice square for a {piece}. The enemy {taker} thought so too.',
      'The {piece} lands on {square} and stays for exactly one move. {Reply}.',
    ],
    stayed: [
      'While {san} was happening, the {piece} on {square} was waving both arms.',
      '{san} leaves the {piece} on {square} in danger, and does not even mention it.',
      '{san}, and the {piece} on {square} is still standing in the road. {Reply}.',
    ],
    pawn: [
      'It was only a pawn, people will say. I will remember who said it.',
      'That costs a pawn. I take pawns personally, for reasons I will not go into.',
      'We lose a pawn there. I would like a moment. Thank you. Go again.',
      'A pawn is one point and one dream. Both are lost after that.',
    ],
    later: [
      'After {reply}, there is no saving the {piece}.',
      'It holds for one move. Then {reply}, and the {piece} is lost.',
      '{Reply}, and the {piece} can start packing.',
      'Nothing is taken yet. That is the sneaky part. {Reply}, and then the {piece} goes.',
      '{Reply}, and the {piece} is doomed. No relation to my knife.',
      '{Reply}. That is a question, and our {piece} is the answer.',
      'First {reply}. Then the {piece} goes. Trouble likes to take turns.',
      'The {piece} on {square} looks well. Then {reply}, and it stops looking well.',
      'They do not grab. They knock first. {Reply}, and then the {piece} falls.',
      'Nobody is missing yet. A little further on, after {reply}, we are one {piece} short.',
    ],
    always: [
      'That move loses the {piece}. It was having such a quiet day.',
      'The {piece} does not come home from that one.',
      'We end up one {piece} short, with nothing much to show for it.',
      'That costs us, and we get next to nothing for it.',
      'Something of ours is about to become something of theirs.',
      'Someone on our side does not come back from that.',
      'There is a small hole in that plan, shaped like one of ours.',
      'Count who comes home after that move. We are one short.',
      'We give, they take, and nobody gives back. Try another.',
      'The box is open and one of ours is going in. Not me. Still.',
      'Check who is standing alone before you let go. After that, somebody is.',
      'Doom cannot be everywhere. After that, one of ours is lost.',
      'That is generous. The enemy does not deserve generous.',
    ],
  },
  'bad-trade': {
    now: [
      '{Reply}. We do get something for the {piece}. It is worth less.',
      'That is a trade, technically. The {piece} was worth more than what we get.',
      'The enemy {taker} takes the {piece} on {square} and keeps the change.',
      'One {piece} out, something cheaper in. I have had fairer deals from a magpie.',
      '{Reply}. I counted the points on my fingers. I have no fingers, and it is still bad.',
      'We sold a {piece} on {square} and forgot to haggle.',
      '{Reply}. A swap, yes. Fair, no.',
      'The {piece} goes and we get a little something. A very little something.',
      '{Reply}. Something leaves on both sides, and only one side is smiling.',
      'A {piece} is worth more than that. The one on {square} heard the offer and is hurt.',
    ],
    later: [
      'First {reply}. Then the {piece} goes, for less than it is worth.',
      'The bill comes later. {Reply}, and then the {piece} goes too cheaply.',
      'After {reply}, we can still get something for the {piece}. Not enough.',
      '{Reply}, and then we are swapping the {piece} for something smaller.',
      '{Reply}. From there, the best offer for the {piece} is an insult.',
      'It looks like a fair market. Then {reply}, and the price of a {piece} collapses.',
      'They take their time to cheat us. {Reply}, and then the {piece} is sold short.',
      '{Reply}, and we have to let the {piece} go at a discount.',
      'After {reply}, we cannot keep the {piece}. We can only complain about the price.',
      'That turns into a bad swap. It starts when {reply}.',
    ],
    always: [
      'That is a swap, and we are on the wrong side of it.',
      'We get something for that. Just not as much as we pay.',
      'Swindle has a word for that kind of deal. The word is "sold".',
      'Count the points on both sides of that trade. Slowly. Yes. That is my face too.',
      'A trade is only good when the other side is the one sighing.',
      'We come out of that with less than we brought.',
      'Before you swap, ask who is happier afterwards. Here, it is them.',
      'That price is too high. Keep your purse shut and look again.',
      'It is a real trade and a poor one. I have made both kinds. I prefer the other.',
      'They would shake hands on that deal at once. That is how you know.',
    ],
  },
  'allows-promotion': {
    now: [
      '{Reply}. I would like to be angry. I am also a little proud. Tell no one.',
      '{Reply}. Every pawn dreams of it. That one was meant to be ours.',
      '{Reply}, and I clapped. Once. By accident. Stop that pawn.',
      '{Reply}. As a knight, I object. As a pawn, I need a moment.',
      'It had one square left to walk, and that move lets it. {Reply}.',
      '{Reply}. I have practised that step in front of a mirror. For our side.',
      '{Reply}. Beautiful. Dreadful. Mostly dreadful.',
      'Someone small just made it. {Reply}. Wrong side. Lovely form.',
      '{Reply}. I must boo. Boo. It is harder than it looks.',
      'Never let a pawn have the last square. {Reply}. I say this as a pawn.',
      '{Reply}. They get the parade. We hold the ladder.',
    ],
    later: [
      '{Reply}, and after that nobody can stop their pawn. I am torn. I am also worried.',
      '{Reply}, and the road to the last rank is open. For the wrong pawn.',
      '{Reply}. From there that pawn gets all the way. I should boo. Give me a second.',
      'It starts when {reply}. It ends with one of their pawns wearing a crown.',
      '{Reply}, and the rest is just walking. I think about that walk a lot.',
      'After {reply}, their pawn cannot be caught. I counted its steps. I count everyone\'s.',
      'Their pawn has a dream. {Reply}, and the dream is on schedule.',
      'First {reply}. Then the long walk. Then a new queen, and not one of ours.',
      '{Reply}, and we can only wave as it goes by. I may wave too warmly.',
      'Catch it now or not at all. {Reply}, and it is not at all.',
    ],
    always: [
      'That lets an enemy pawn go all the way. My heart and my helmet disagree about it.',
      'There is an enemy pawn nobody can stop now. I am against it. Mostly.',
      'An enemy pawn reaches the last rank after that. I am not crying. It is the visor.',
      'That pawn is going to make it. Wrong side, right attitude.',
      'Never let an enemy pawn walk home alone. It comes back as a queen.',
      'Their pawn cannot be stopped any more. I know that look. I invented that look.',
      'Small, stubborn, and past everyone. I would cheer if it were ours.',
      'That move waves an enemy pawn through. I waved too. We both have to stop.',
      'Count a runaway pawn\'s steps before you make other plans. That one gets there.',
      'One of theirs is about to become something enormous. I have mixed feelings and one knife.',
    ],
  },
  'missed-win': {
    always: [
      'Nothing lost. But there was something to be won, and nobody won it.',
      'We kept everything we had. We could have had more.',
      'A quiet move, on a board that was shouting.',
      'There were points on the table. That move walked politely around the table.',
      'Sensible. Slightly tragic. There was more to be had.',
      'Swindle would have found the bargain in this position. She would never let us forget it.',
      'Nothing went wrong. Something else could have gone very right.',
      'At least two points were ours for the asking. We asked about the weather.',
      'That move minds its own business. This was a moment to mind theirs.',
      'My plume says there was something to win here. It always knows, a second too late.',
      'Safe. But the enemy just breathed out, and I would like to know why.',
      'No harm done, and no profit either. Look for the profit.',
    ],
  },
  harmless: {
    always: [
      'Legal. I checked. It is just not what was asked for.',
      'That is a move. It is not the move.',
      '{san} may be many things. What we were asked for is not one of them.',
      'The question was one thing. That was an answer to another.',
      'Read the task again. I did, twice, and I moved my lips.',
      'Not that one. I say so with one hand on my knife and the other on my toast.',
      'I nodded, but only out of politeness. That is not it.',
      'The job is still standing there, waiting to be done.',
      'There is always another move. A wise pawn told me that. It was me.',
      'That did not do what we came for. The task has not moved an inch.',
      'I looked at {san} from both sides. It is not the answer from either of them.',
      'We asked for one thing and the {moved} did another. Pieces are like that.',
      'The board heard you. It is still waiting for the other thing.',
    ],
  },
};

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Every line that fits a report, filled in. The first list knows the enemy's reply; the second is true regardless. */
export function roastsFor(report: MoveReport): { pointed: [line: string, text: string][]; general: [line: string, text: string][] } {
  const pool = POOLS[report.kind];
  const played = readMove(report.san);
  const reply = report.reply ? readMove(report.reply) : null;
  const slots: Partial<Record<string, string>> = {
    san: report.san,
    moved: played ? PIECE_WORDS[played.piece] : undefined,
    piece: report.piece && PIECE_WORDS[report.piece],
    square: report.square,
    reply: reply ? sayEnemyMove(reply) : undefined,
    Reply: reply ? capital(sayEnemyMove(reply)) : undefined,
    taker: reply ? PIECE_WORDS[reply.piece] : undefined,
  };
  const filled = (lines: readonly string[] = []) => lines.flatMap((line): [string, string][] => {
    const text = fill(line, slots);
    return text ? [[line, text]] : [];
  });

  if (!reply) return { pointed: [], general: [...filled(pool.always), ...(report.piece === 'p' ? filled(pool.pawn) : [])] };
  if (report.later) return { pointed: filled(pool.later), general: [...filled(pool.always), ...(report.piece === 'p' ? filled(pool.pawn) : [])] };
  const moved = played?.to && report.square ? (played.to === report.square ? pool.walked : pool.stayed) : undefined;
  return { pointed: [...filled(pool.now), ...filled(moved)], general: [...filled(pool.always), ...(report.piece === 'p' ? filled(pool.pawn) : [])] };
}

/** How often a line about the actual reply is preferred to a general one, when both fit. */
const POINTED = 0.75;

export function roast(report: MoveReport): string {
  const { pointed, general } = roastsFor(report);
  const from = pointed.length && (!general.length || Math.random() < POINTED) ? pointed : general;
  const texts = new Map(from);
  return texts.get(draw(report.kind, [...texts.keys()])) ?? 'Not that one. Look again.';
}
