// Breaks the sample lesson in many ways and expects the validator to notice each one.
// Run with: node --test "scripts/tests/*.test.mjs"
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { briefFor } from '../lib/briefs.mjs';
import { checkAcross, checkLesson } from '../lib/check-lesson.mjs';
import { ROOT } from '../lib/rules.mjs';
import { typeErrors } from '../lib/type-check.mjs';

const text = fs.readFileSync(path.join(ROOT, 'src/data/fixtures/sample-lesson.json'), 'utf8');
const fresh = () => JSON.parse(text);
const step = (l, id) => [...l.steps, ...l.boss.rounds].find((s) => s.id === id);
const problems = (change) => { const l = fresh(); change(l); return checkLesson(l, briefFor(0)); };
const messages = (list) => list.map((e) => `${e.where}: ${e.message}`).join('\n');

test('the sample lesson is clean', () => {
  const { errors, warnings } = checkLesson(fresh(), briefFor(0));
  assert.equal(messages([...errors, ...warnings]), '');
});

const mustObject = {
  'an illegal FEN': [(l) => { step(l, 'p1').board.fen = '5rk1/5ppp/8/8/8/3Q4/2B2PPP/8 w - - 0 1'; }, /missing white king/],
  'a side already in check on the wrong turn': [(l) => { step(l, 't1').board.fen = '5rk1/5p2/5n2/8/8/3Q4/2B2PPP/6K1 w - - 0 1'.replace('5p2', '5p1Q'); }, /already in check/],
  'an illegal move': [(l) => { step(l, 'p1').line[0].uci = 'd3h8'; }, /is illegal here/],
  'SAN that does not match the UCI': [(l) => { step(l, 'p1').line[0].san = 'Qh7#'; }, /is written "Qxh7#"/],
  'a mate that is not mate': [(l) => { step(l, 'p1').board.fen = '5rk1/5ppp/8/8/8/3Q4/5PPP/6K1 w - - 0 1'; step(l, 'p1').wrongMoves[1] = { uci: 'g1h1', san: 'Kh1', text: 'No.' }; }, /not checkmate|does not end in checkmate|written "Qxh7\+"/],
  'the wrong number of moves to mate': [(l) => { step(l, 'p2').goal.in = 3; }, /goal says mate in 3/],
  'a prompt that promises the wrong mate': [(l) => { step(l, 'p2').prompt = 'Crash through: mate in one.'; }, /goal is mate in 2/],
  'the wrong side to move in the prompt': [(l) => { step(l, 'boss-1').prompt = 'White to move. Mate in one.'; }, /it is Black's move/],
  'an unlisted second solution': [(l) => { const p = step(l, 'p2'); p.board.fen = '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1'; p.line = [{ by: 'player', san: 'Rb7', uci: 'b1b7' }, { by: 'opponent', san: 'Kg8', uci: 'h8g8' }, { by: 'player', san: 'Ra8#', uci: 'a2a8' }]; p.wrongMoves = [{ uci: 'g1f1', san: 'Kf1', text: 'No.' }, { uci: 'g1h1', san: 'Kh1', text: 'No.' }]; }, /Ra7 also force/],
  'a wrong move that is actually right': [(l) => { step(l, 'p1').wrongMoves[0] = { uci: 'd3h7', san: 'Qxh7#', text: 'No.' }; }, /is a correct answer/],
  'an illegal wrong move': [(l) => { step(l, 'p1').wrongMoves[0].uci = 'd3a8'; }, /not a legal move here/],
  'a fork where the forker just gets taken': [(l) => { const p = step(l, 'p1'); p.board.fen = 'r3k3/pp1b1ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1'.replace('pp1b1ppp', 'ppkb1ppp').replace('r3k3', 'r7').replace('ppkb1ppp', 'pp1b1ppp').replace('r7/', 'r1q1k3/'); p.goal = { kind: 'fork', targets: ['a8', 'e8'] }; p.line = [{ by: 'player', san: 'Nc7+', uci: 'd5c7' }]; p.wrongMoves = [{ uci: 'e1d2', san: 'Kd2', text: 'No.' }, { uci: 'e1f1', san: 'Kf1', text: 'No.' }]; }, /can simply be taken/],
  'a skewer with a hidden defence': [(l) => { const p = step(l, 'p1'); p.board.fen = '8/1kb2pn1/8/4r3/7P/8/6K1/4B3 w - - 0 1'; p.goal = { kind: 'skewer', front: 'e5', behind: 'g7' }; p.line = [{ by: 'player', san: 'Bc3', uci: 'e1c3' }]; p.wrongMoves = [{ uci: 'g2f1', san: 'Kf1', text: 'No.' }, { uci: 'g2h1', san: 'Kh1', text: 'No.' }]; }, /best defence leaves you with nothing/],
  'a win of material that is not there': [(l) => { const p = step(l, 'p1'); p.board.fen = '3r2k1/3q1ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1'; p.goal = { kind: 'win-material', atLeast: 9 }; p.line = [{ by: 'player', san: 'Qxd7', uci: 'd2d7' }]; p.wrongMoves = [{ uci: 'g1f1', san: 'Kf1', text: 'No.' }, { uci: 'g1h1', san: 'Kh1', text: 'No.' }]; }, /wins 5 point/],
  'a mate on the board while asking for something else': [(l) => { const p = step(l, 'p1'); p.goal = { kind: 'reach', piece: 'b', square: 'b3' }; p.line = [{ by: 'player', san: 'Bb3', uci: 'c2b3' }]; p.wrongMoves = [{ uci: 'd3d8', san: 'Qd8', text: 'No.' }, { uci: 'g1h1', san: 'Kh1', text: 'No.' }]; }, /checkmate on the spot/],
  'a tap answer with a missing square': [(l) => { step(l, 'boss-2').answer.pop(); }, /missing f7/],
  'a tap answer with an extra square': [(l) => { step(l, 't1').answer.push('f7'); }, /wrongly includes f7/],
  'a route that misses a star': [(l) => { step(l, 'c1').route.pop(); }, /misses at least one star/],
  'too few moves for the stars': [(l) => { step(l, 'c1').maxMoves = 3; }, /at least 4 moves/],
  'a quiz with a false claim': [(l) => { step(l, 'q1').claim.is = 'stalemate'; }, /the board says "checkmate"/],
  'a quiz with two right answers': [(l) => { step(l, 'q1').options[1].correct = true; }, /exactly one option/],
  'a duel the brief never asked for': [(l) => { step(l, 'd1').board.fen = '4k3/8/8/8/8/8/8/R2QK2R w - - 0 1'; }, /use the duel position from the brief/],
  'a line that is too long for a phone': [(l) => { l.steps[0].lines[0].text = 'x'.repeat(141); }, /the limit is 140/],
  'emoji': [(l) => { l.boss.taunts[0] = 'Too slow! \u{1F525}'; }, /no emoji/],
  'a renamed boss': [(l) => { l.boss.name = 'Steve'; }, /as in the brief/],
  'too few boss rounds': [(l) => { l.boss.rounds.pop(); }, /3 rounds/],
  'the same position twice': [(l) => { step(l, 'boss-3').board.fen = step(l, 'p2').board.fen; }, /same position as p2/],
  'a repeated id': [(l) => { step(l, 'p2').id = 'p1'; }, /used twice/],
};
for (const [name, [change, expected]] of Object.entries(mustObject)) {
  test(`rejects ${name}`, () => assert.match(messages(problems(change).errors), expected));
}

const mustWarn = {
  'a piece that is not where the text says': [(l) => { step(l, 'p1').success = 'The rook on a1 did all the work.'; }, /no such piece stands there/],
  'a move that is not possible': [(l) => { step(l, 'p1').hints[1] = 'Have you considered Nf6 here?'; }, /not a legal move in this position/],
};
for (const [name, [change, expected]] of Object.entries(mustWarn)) {
  test(`warns about ${name}`, () => assert.match(messages(problems(change).warnings), expected));
}

test('type errors point at the line', () => {
  const broken = fresh();
  broken.boss.look.skin = 'plaid';
  broken.steps[2].colour = 'teal';
  const found = typeErrors([{ file: 'x.json', text: JSON.stringify(broken, null, 2) }]).get('x.json');
  assert.ok(found.length > 0);
  assert.match(found.join('\n'), /plaid|colour/);
});

test('notices positions and jokes shared between lessons', () => {
  const twin = { ...fresh(), id: 'lesson-001' };
  const found = checkAcross([fresh(), twin]);
  assert.ok(found.some((f) => f.startsWith('same position in lesson-000, lesson-001')));
  assert.ok(found.some((f) => f.startsWith('same line in lesson-000, lesson-001')));
});
