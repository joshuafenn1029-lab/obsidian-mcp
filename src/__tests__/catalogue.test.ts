/** Lists kept by one module and leaned on by the others: trophies, sparring partners, boss rules, and the judge of the lesson puzzles. */
import { CURRICULUM, tierOfLesson } from '../data/curriculum';
import { hasLesson, loadLesson } from '../data/lessons';
import { BOTS, judgeMove } from '../engine';
import { BOARD_THEMES, NEW_GAME, PIECE_SETS, bossRules } from '../progression';
import type { Unlock } from '../types/cosmetics';
import type { Lesson, PuzzleStep } from '../types/lesson';

const wares: { id: string; name: string; pitch: string; unlock: Unlock }[] = [...BOARD_THEMES, ...PIECE_SETS];
const idsWhere = (test: (unlock: Unlock) => boolean) => wares.filter((ware) => test(ware.unlock)).map((ware) => ware.id);

describe('board themes and piece sets', () => {
  test('never share an id, because the shop buys and equips by id alone', () => {
    expect(new Set(wares.map((ware) => ware.id)).size).toBe(wares.length);
    expect(wares.filter((ware) => !ware.name.trim() || !ware.pitch.trim())).toEqual([]);
  });

  test('a new game owns what is free, and wears something it owns', () => {
    expect([...NEW_GAME.unlocked].sort()).toEqual(idsWhere((unlock) => unlock.kind === 'start').sort());
    expect(BOARD_THEMES.map((theme) => theme.id)).toContain(NEW_GAME.boardTheme);
    expect(PIECE_SETS.map((set) => set.id)).toContain(NEW_GAME.pieceSet);
    expect(NEW_GAME.unlocked).toEqual(expect.arrayContaining([NEW_GAME.boardTheme, NEW_GAME.pieceSet]));
  });

  test('only world bosses guard them, and each guards one of both', () => {
    const guarded = (items: { unlock: Unlock }[]) => items.flatMap(({ unlock }) => (unlock.kind === 'boss' ? [unlock.lesson] : [])).sort((a, b) => a - b);
    expect(guarded(BOARD_THEMES)).toEqual([25, 50, 75, 100]);
    expect(guarded(PIECE_SETS)).toEqual([25, 50, 75, 100]);
  });

  test('some can simply be bought', () => {
    expect(wares.some(({ unlock }) => unlock.kind === 'price')).toBe(true);
    expect(wares.filter(({ unlock }) => unlock.kind === 'price' && unlock.tempi <= 0)).toEqual([]);
  });
});

describe('sparring partners', () => {
  test('there is one for every level, each with its own id and something to say', () => {
    expect([...new Set(BOTS.map((bot) => bot.level))].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(BOTS.map((bot) => bot.id)).size).toBe(BOTS.length);
    expect(BOTS.filter((bot) => ![bot.name, bot.title, bot.hello, bot.gloat, bot.concede].every((line) => line.trim()))).toEqual([]);
  });
});

describe('boss rules', () => {
  test('match the table in docs/game-loop.md', () => {
    expect(bossRules('mini')).toEqual({ rounds: 3, health: 5, hits: [2, 2], tea: 1, teaHeals: 2, secondPhaseAt: null });
    expect(bossRules('elite')).toEqual({ rounds: 5, health: 5, hits: [2, 2], tea: 2, teaHeals: 2, secondPhaseAt: 3 });
    expect(bossRules('world')).toEqual({ rounds: 7, health: 5, hits: [2, 3], tea: 3, teaHeals: 2, secondPhaseAt: 4 });
  });

  test('expect as many rounds as every lesson has', () => {
    const lessons = CURRICULUM.filter((square) => hasLesson(square.number)).map((square) => loadLesson(square.number)!);
    const wrong = lessons.filter((lesson) => lesson.boss.rounds.length !== bossRules(tierOfLesson(lesson.number)).rounds);
    expect(wrong.map((lesson) => lesson.id)).toEqual([]);
  });
});

describe('the judge', () => {
  const puzzles = (lesson: Lesson) => [...lesson.steps, ...lesson.boss.rounds].filter((step): step is PuzzleStep => step.type === 'puzzle');
  const blank: Omit<PuzzleStep, 'board' | 'goal' | 'line'> = { type: 'puzzle', id: 'p', difficulty: 1, prompt: '', hints: [], success: '', oops: [], wrongMoves: [] };
  /** Queen and bishop line up at h7. */
  const mateInOne: PuzzleStep = {
    ...blank, goal: { kind: 'checkmate', in: 1 },
    board: { fen: '5rk1/5ppp/8/8/8/3Q4/2B2PPP/6K1 w - - 0 1' }, line: [{ by: 'player', san: 'Qxh7#', uci: 'd3h7' }],
  };
  /** Two rooks against one guard on the d-file. */
  const mateInTwo: PuzzleStep = {
    ...blank, goal: { kind: 'checkmate', in: 2 },
    board: { fen: '2rr2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1' },
    line: [{ by: 'player', san: 'Rxd8+', uci: 'd2d8' }, { by: 'opponent', san: 'Rxd8', uci: 'c8d8' }, { by: 'player', san: 'Rxd8#', uci: 'd1d8' }],
  };

  test('accepts every answer written in a lesson', () => {
    const refused = [0, ...CURRICULUM.map((square) => square.number)].filter(hasLesson).map(loadLesson).flatMap((lesson) =>
      puzzles(lesson!).flatMap((step) => {
        const answers = [...step.line.map((move, ply) => ({ ply, uci: move.uci, by: move.by })), ...(step.alsoGood ?? []).map((uci) => ({ ply: 0, uci, by: 'player' }))];
        return answers.filter(({ ply, uci, by }) => by === 'player' && !judgeMove(step, ply, uci).ok).map(({ uci }) => `${lesson!.id} ${step.id}: ${uci}`);
      }),
    );
    expect(refused).toEqual([]);
  });

  test('refuses the written mistakes, with the written reply', () => {
    const replies = puzzles(loadLesson(0)!).flatMap((step) => step.wrongMoves.map((wrong) => ({ verdict: judgeMove(step, 0, wrong.uci), wrong })));
    expect(replies.length).toBeGreaterThan(0);
    for (const { verdict, wrong } of replies) expect(verdict).toMatchObject({ ok: false, text: wrong.text, report: { san: wrong.san } });
  });

  test('knows what an unwritten mistake did', () => {
    expect(judgeMove(mateInOne, 0, 'd3h3')).toMatchObject({ ok: false, report: { kind: 'missed-mate', san: 'Qh3' } });
    expect(judgeMove(mateInTwo, 0, 'd2b2')).toMatchObject({ ok: false, report: { kind: 'allows-mate', san: 'Rb2', reply: 'Rxd1#' } });
  });

  test('takes any move that reaches the goal of a one-move puzzle, and only the line in a longer one', () => {
    const eitherRook: PuzzleStep = { ...mateInOne, board: { fen: '6k1/5ppp/8/8/8/8/8/R3R1K1 w - - 0 1' }, line: [{ by: 'player', san: 'Ra8#', uci: 'a1a8' }] };
    expect(judgeMove(eitherRook, 0, 'e1e8')).toEqual({ ok: true, via: 'goal' });
    expect(judgeMove(mateInTwo, 2, 'd1d8')).toMatchObject({ ok: true });
    expect(judgeMove(mateInTwo, 2, 'd1d7').ok).toBe(false);
  });
});
