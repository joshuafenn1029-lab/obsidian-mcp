/** The rules of a game against a bot, with a bot that plays from a script. */
import type { chooseBotMove } from '../choose';
import { Match, REASONS } from '../match';
import type { GameOptions } from '../types';

type Choose = typeof chooseBotMove;

/** Answers with the given moves, one by one. */
const scripted = (...moves: string[]): jest.MockedFunction<Choose> => jest.fn<ReturnType<Choose>, Parameters<Choose>>(async () => {
  const uci = moves.shift();
  return uci ? { uci, san: '' } : null;
});
const settle = () => new Promise((resolve) => setImmediate(resolve));

function start(options: Partial<GameOptions>, choose: Choose): Match {
  const match = new Match({ level: 1, ...options }, choose);
  match.resume();
  return match;
}
async function play(match: Match, ...moves: string[]): Promise<void> {
  for (const move of moves) {
    expect([move, match.play(move)]).toEqual([move, true]);
    await settle();
  }
}

describe('an ordinary game', () => {
  test('the bot answers, and everything a screen needs is there', async () => {
    const match = start({}, scripted('e7e5'));
    expect(match.snapshot()).toMatchObject({ turn: 'w', player: 'w', status: 'playing', reason: '', thinking: false, lastMove: null, movesLeft: null, history: [] });
    expect(match.play('e2e4')).toBe(true);
    expect(match.snapshot()).toMatchObject({ turn: 'b', thinking: true, history: ['e4'], lastMove: { from: 'e2', to: 'e4' } });
    await settle();
    expect(match.snapshot()).toMatchObject({ turn: 'w', thinking: false, history: ['e4', 'e5'], lastMove: { from: 'e7', to: 'e5' } });
  });

  test('refuses illegal moves, and any move out of turn', async () => {
    const match = start({}, scripted());
    expect(match.play('e2e5')).toBe(false);
    expect(match.play('e7e5')).toBe(false);
    expect(match.play('nonsense')).toBe(false);
    match.play('e2e4');
    expect(match.play('d2d4')).toBe(false);
    expect(match.snapshot().history).toEqual(['e4']);
  });

  test('a player with the black pieces waits for the first move', async () => {
    const match = start({ player: 'b' }, scripted('d2d4', 'c2c4'));
    expect(match.snapshot().thinking).toBe(true);
    await settle();
    await play(match, 'd7d5');
    expect(match.snapshot().history).toEqual(['d4', 'd5', 'c4']);
  });

  test('without a side the player gets the side to move', () => {
    expect(start({ fen: '4k3/p7/8/8/8/8/8/4K3 b - - 0 1' }, scripted()).player).toBe('b');
  });

  test('tells the bot every position so far, so that it need not repeat them', async () => {
    const choose = scripted('g8f6', 'f6g8');
    await play(start({}, choose), 'g1f3', 'f3g1');
    expect(choose.mock.calls[1]![2]!.seen).toHaveLength(4);
  });
});

describe('how it ends', () => {
  test('by checkmate, either way', async () => {
    const won = start({ fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' }, scripted());
    await play(won, 'a1a8');
    expect(won.snapshot()).toMatchObject({ status: 'won', reason: REASONS.checkmate, thinking: false });
    expect(won.play('a8a7')).toBe(false);
    const lost = start({ fen: '1r4k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' }, scripted('b8b1'));
    await play(lost, 'a1a7');
    expect(lost.snapshot()).toMatchObject({ status: 'lost', reason: REASONS.checkmate });
  });

  test.each([
    ['stalemate', '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', ['f1f7'], []],
    ['bare', '7k/8/8/8/8/8/1p6/K7 w - - 0 1', ['a1b2'], []],
    ['fifty', '7k/8/8/8/8/8/R7/K7 w - - 99 80', ['a2b2'], []],
    ['repeated', '7k/8/8/8/8/8/R7/K7 w - - 0 1', ['a2b2', 'b2a2', 'a2b2', 'b2a2'], ['h8g8', 'g8h8', 'h8g8', 'g8h8']],
  ] as const)('in a draw, and says why: %s', async (reason, fen, moves, replies) => {
    const match = start({ fen }, scripted(...replies));
    await play(match, ...moves);
    expect(match.snapshot()).toMatchObject({ status: 'drawn', reason: REASONS[reason] });
  });

  test('when the moves run out, without waiting for an answer', async () => {
    const choose = scripted('h8g8');
    const match = start({ fen: '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1', objective: 'checkmate', maxMoves: 2 }, choose);
    expect(match.snapshot().movesLeft).toBe(2);
    await play(match, 'a2a7');
    expect(match.snapshot()).toMatchObject({ status: 'playing', movesLeft: 1 });
    await play(match, 'g1f1');
    expect(match.snapshot()).toMatchObject({ status: 'lost', reason: REASONS.outOfMoves, movesLeft: 0 });
    expect(choose).toHaveBeenCalledTimes(1);
  });

  test('mate with the very last move is still mate', async () => {
    const match = start({ fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', maxMoves: 1 }, scripted());
    await play(match, 'a1a8');
    expect(match.snapshot().status).toBe('won');
  });
});

describe('promoting for the win', () => {
  const objective = 'promote' as const;

  test('counts once the new piece has survived the answer', async () => {
    const match = start({ fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1', objective, maxMoves: 1 }, scripted('h8g7'));
    match.play('a7a8q');
    expect(match.snapshot()).toMatchObject({ status: 'playing', thinking: true });
    await settle();
    expect(match.snapshot()).toMatchObject({ status: 'won', reason: REASONS.promoted });
  });

  test('even the sleepiest bot takes a queen that can be taken, with its cheapest piece', async () => {
    const match = start({ fen: '1r5k/P1n5/8/8/8/8/4P3/K7 w - - 0 1', objective }, scripted('h8g7'));
    await play(match, 'a7a8q');
    expect(match.snapshot()).toMatchObject({ status: 'playing', history: ['a8=Q', 'Nxa8'] });
  });

  test('with the last pawn gone there is nothing left to try', async () => {
    const match = start({ fen: '1r5k/P7/8/8/8/8/8/K7 w - - 0 1', objective }, scripted('h8g7'));
    await play(match, 'a7a8q');
    expect(match.snapshot()).toMatchObject({ status: 'lost', reason: REASONS.noPawns });
    const taken = start({ fen: '7k/8/8/8/3r4/8/3P4/K7 w - - 0 1', objective }, scripted('d4d2'));
    await play(taken, 'a1b1');
    expect(taken.snapshot()).toMatchObject({ status: 'lost', reason: REASONS.noPawns });
  });

  test('promoting with mate wins on the spot, promoting into stalemate does not', async () => {
    const mate = start({ fen: '7k/P5pp/8/8/8/8/8/K7 w - - 0 1', objective }, scripted());
    await play(mate, 'a7a8q');
    expect(mate.snapshot()).toMatchObject({ status: 'won', reason: REASONS.checkmate });
    const cornered = '8/5P1k/8/6K1/8/8/8/8 w - - 0 1';
    const queen = start({ fen: cornered, objective }, scripted());
    await play(queen, 'f7f8q');
    expect(queen.snapshot()).toMatchObject({ status: 'drawn', reason: REASONS.stalemate });
    const rook = start({ fen: cornered, objective }, scripted('h7g7'));
    await play(rook, 'f7f8r');
    expect(rook.snapshot()).toMatchObject({ status: 'won', reason: REASONS.promoted });
  });
});

describe('taking back and starting over', () => {
  test('takes back one move of each side', async () => {
    const match = start({ maxMoves: 5 }, scripted('e7e5', 'b8c6'));
    expect(match.undo()).toBe(false);
    await play(match, 'e2e4', 'g1f3');
    expect(match.undo()).toBe(true);
    expect(match.snapshot()).toMatchObject({ history: ['e4', 'e5'], turn: 'w', movesLeft: 4, lastMove: { from: 'e7', to: 'e5' } });
    expect(match.undo()).toBe(true);
    expect(match.undo()).toBe(false);
    expect(match.snapshot()).toMatchObject({ history: [], movesLeft: 5, lastMove: null });
  });

  test('while the bot is thinking, only the player\'s own move comes back, and the bot forgets its answer', async () => {
    let answer: (move: { uci: string; san: string } | null) => void = () => {};
    const signals: AbortSignal[] = [];
    const match = start({}, (_fen, _level, options) => {
      signals.push(options!.signal!);
      return new Promise((resolve) => (answer = resolve));
    });
    match.play('e2e4');
    expect(match.undo()).toBe(true);
    expect(signals[0]!.aborted).toBe(true);
    answer({ uci: 'e7e5', san: 'e5' });
    await settle();
    expect(match.snapshot()).toMatchObject({ history: [], thinking: false, turn: 'w' });
  });

  test('with the black pieces the bot\'s first move is not the player\'s to take back', async () => {
    const match = start({ player: 'b' }, scripted('e2e4', 'g1f3'));
    await settle();
    expect(match.undo()).toBe(false);
    await play(match, 'e7e5');
    expect(match.undo()).toBe(true);
    expect(match.snapshot().history).toEqual(['e4']);
  });

  test('a lost game can be taken back, and repetition is still counted properly afterwards', async () => {
    const match = start({ fen: '1r4k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' }, scripted('b8b1', 'b8c8'));
    await play(match, 'a1a7');
    expect(match.snapshot().status).toBe('lost');
    expect(match.undo()).toBe(true);
    expect(match.snapshot()).toMatchObject({ status: 'playing', reason: '', history: [] });

    const shuffle = start({ fen: '7k/8/8/8/8/8/R7/K7 w - - 0 1' }, scripted('h8g8', 'g8h8', 'h8g8', 'h8g8', 'g8h8'));
    await play(shuffle, 'a2b2', 'b2a2', 'a2b2');
    shuffle.undo();
    await play(shuffle, 'a2b2', 'b2a2');
    expect(shuffle.snapshot()).toMatchObject({ status: 'drawn', reason: REASONS.repeated });
  });

  test('starts over from the same position, and the bot opens again if it is its turn', async () => {
    const match = start({ player: 'b' }, scripted('e2e4', 'd2d4'));
    await settle();
    match.reset();
    expect(match.snapshot()).toMatchObject({ history: [], thinking: true, status: 'playing' });
    await settle();
    expect(match.snapshot().history).toEqual(['d4']);
  });
});

describe('closing the screen', () => {
  test('stops the thinking, and nothing happens afterwards', async () => {
    let answer: (move: { uci: string; san: string } | null) => void = () => {};
    let signal: AbortSignal | undefined;
    const match = start({}, (_fen, _level, options) => {
      signal = options!.signal;
      return new Promise((resolve) => (answer = resolve));
    });
    match.play('e2e4');
    const listener = jest.fn();
    match.subscribe(listener);
    match.stop();
    expect(signal!.aborted).toBe(true);
    answer({ uci: 'e7e5', san: 'e5' });
    await settle();
    expect(listener).not.toHaveBeenCalled();
    expect(match.snapshot().history).toEqual(['e4']);
  });

  test('opening it again lets the bot finish its move', async () => {
    const match = new Match({ level: 1 }, scripted('e7e5'));
    match.resume();
    match.stop();
    match.resume();
    await play(match, 'e2e4');
    expect(match.snapshot().history).toEqual(['e4', 'e5']);
  });
});
