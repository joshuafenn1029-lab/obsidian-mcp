#!/usr/bin/env node
// A chess board for people who cannot see one. Run `node scripts/chess-lab.mjs help`.
import { Chess, kpkResult, rules } from './lib/rules.mjs';

const { bestLine, PIECE_NAMES, POINTS, achievesGoal, canWin, fenProblems, matingMoves, movesAchieving, opposite, piecesOf, playUci, pointsFor, rankMoves, shortestRoute, tapAnswer, withTurn } = rules;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const HELP = `Every FEN goes in quotes. "start" means the starting position.

  show "<FEN>"                    board, turn, checks, legal moves (SAN and UCI), loose and hanging pieces
  play "<FEN>" Nf7+ Kg8 Nxd8      walk a line; prints it ready to paste as a puzzle "line"
  find "<FEN>" fork               every move that achieves a goal, with the goal written out for you
                                  kinds: checkmate check double-check fork pin skewer discovered-attack trap
                                  capture castle en-passant promote develop center opposition passed-pawn
                                  escape-check stalemate
  goal "<FEN>" '{"kind":"fork","targets":["e8","a8"]}'   every move that achieves exactly this goal
  mate "<FEN>" 2                  first moves that force mate in 1, 2 or 3 against every defence
  best "<FEN>"                    the strongest moves and what they win or lose, in points
  why "<FEN>" Qd8                 what really happens after a move: the best reply, and who gained what.
                                  Use it for every wrong move before you write its reply
  tap "<FEN>" '{"kind":"moves-from","square":"d4"}'      the answer to a tap step
  route "<FEN>" d4 a7,h8 [--sneak]                        shortest route for a collect step
  ending "<FEN>"                  king and pawn against king: the exact result, and what each move does to it`;

const [command, fenArg, ...rest] = process.argv.slice(2);
const fen = fenArg === 'start' ? START : fenArg;
const say = console.log;
const side = (c) => (c === 'w' ? 'White' : 'Black');

function load(text) {
  const problems = fenProblems(text ?? '');
  if (problems.length) { say(`ILLEGAL POSITION: ${problems.join('; ')}`); process.exit(1); }
  return new Chess(text);
}
function draw(chess) {
  const rows = chess.board().map((row, i) => `  ${8 - i}  ${row.map((p) => (p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.')).join(' ')}`);
  say([...rows, '', '     a b c d e f g h     (CAPITALS are White)'].join('\n'));
}
function describe(chess) {
  const us = chess.turn();
  for (const c of ['w', 'b']) say(`${side(c)}: ${piecesOf(chess).filter((p) => p.color === c).sort((a, b) => POINTS[b.type] - POINTS[a.type]).map((p) => `${PIECE_NAMES[p.type]} ${p.square}`).join(', ')}`);
  const diff = pointsFor(chess, 'w') - pointsFor(chess, 'b');
  say(`Points: White ${pointsFor(chess, 'w')}, Black ${pointsFor(chess, 'b')}${diff ? ` (${side(diff > 0 ? 'w' : 'b')} is ahead by ${Math.abs(diff)})` : ' (even)'}`);
  if (chess.isCheckmate()) return say(`${side(us)} is CHECKMATED.`);
  if (chess.isStalemate()) return say(`STALEMATE: ${side(us)} has no legal move and is not in check.`);
  say(`${side(us)} to move${chess.inCheck() ? ', IN CHECK' : ''}.`);
}
const goalText = (goal) => JSON.stringify(goal);

switch (command) {
  case 'show': {
    const chess = load(fen);
    draw(chess);
    say('');
    describe(chess);
    const moves = chess.moves({ verbose: true });
    const byPiece = new Map();
    for (const m of moves) byPiece.set(m.from, [...(byPiece.get(m.from) ?? []), `${m.san} (${m.lan})`]);
    say(`\nLegal moves (${moves.length}):`);
    for (const [from, sans] of byPiece) say(`  ${PIECE_NAMES[chess.get(from).type]} ${from}: ${sans.join(', ')}`);
    const mates = chess.isGameOver() ? [] : matingMoves(fen, 1).moves;
    if (mates.length) say(`\nMate in one: ${mates.map((m) => moves.find((x) => x.lan === m).san).join(', ')}`);
    say('');
    for (const c of ['w', 'b']) {
      const loose = tapAnswer(fen, { kind: 'loose-pieces', color: c });
      const hanging = tapAnswer(fen, { kind: 'hanging-pieces', color: c });
      say(`${side(c)} pieces nobody guards: ${loose.join(', ') || 'none'}. ${side(c)} pieces that could be won right now: ${hanging.join(', ') || 'none'}.`);
    }
    break;
  }
  case 'play': {
    const chess = load(fen);
    const line = [];
    for (const text of rest) {
      const legal = chess.moves({ verbose: true });
      const m = legal.find((x) => x.san === text || x.lan === text || x.san.replace(/[+#]/g, '') === text.replace(/[+#]/g, ''));
      if (!m) { say(`${text} is ILLEGAL for ${side(chess.turn())} here: ${chess.fen()}\nLegal: ${legal.map((x) => x.san).join(', ')}`); process.exit(1); }
      chess.move(m.san);
      line.push({ by: line.length % 2 ? 'opponent' : 'player', san: m.san, uci: m.lan });
      say(`${m.san.padEnd(8)} ${m.lan.padEnd(6)} ${chess.fen()}`);
    }
    say('');
    draw(chess);
    say('');
    describe(chess);
    if (line.length) say(`\n"line": ${JSON.stringify(line)}`);
    break;
  }
  case 'goal': {
    load(fen);
    const goal = JSON.parse(rest[0]);
    const chess = new Chess(fen);
    const us = chess.turn();
    const sanOf = (u) => chess.moves({ verbose: true }).find((m) => m.lan === u).san;
    if (goal.kind === 'win-material') {
      const now = pointsFor(chess, us) - pointsFor(chess, opposite(us));
      const good = rankMoves(fen, { depth: 4, maxNodes: 900_000 }).map((m) => [m.uci, m.mate > 0 ? 'mate' : Math.round(m.score / 100 - now)]).filter(([, w]) => w === 'mate' || w >= goal.atLeast);
      say(good.length ? `First moves that win at least ${goal.atLeast}: ${good.map(([u, w]) => `${sanOf(u)} (${w})`).join(', ')}\nAll of them must be accepted: the answer plus alsoGood.` : `Nothing here wins ${goal.atLeast}. Try: chess-lab best`);
      break;
    }
    if (goal.kind === 'hold') { say('Use: chess-lab ending "<FEN>". It shows what every move does to the result.'); break; }
    if (goal.kind === 'line') { say('A "line" goal has no test of its own: the listed moves are the answer. Check them with: chess-lab play'); break; }
    const found = movesAchieving(fen, goal);
    say(found.length ? `Moves that achieve it: ${found.map((u) => `${chess.moves({ verbose: true }).find((m) => m.lan === u).san} (${u})`).join(', ')}` : 'No legal move achieves this goal. Reasons, move by move:');
    if (!found.length) for (const m of chess.moves({ verbose: true }).slice(0, 40)) say(`  ${m.san}: ${achievesGoal(fen, m.lan, goal).why}`);
    break;
  }
  case 'find': {
    const chess = load(fen);
    const kind = { mate: 'checkmate', castling: 'castle', promotion: 'promote', centre: 'center', discovered: 'discovered-attack' }[rest[0]] ?? rest[0];
    const KINDS = ['checkmate', 'check', 'double-check', 'fork', 'pin', 'skewer', 'discovered-attack', 'trap', 'capture', 'castle', 'en-passant', 'promote', 'develop', 'center', 'opposition', 'passed-pawn', 'escape-check', 'stalemate'];
    if (!KINDS.includes(kind)) { say(`"${rest[0] ?? ''}" is not something I can find. Try one of: ${KINDS.join(', ')}. For a square or a win of material, use "goal" or "best".`); process.exit(1); }
    const us = chess.turn();
    let count = 0;
    for (const m of chess.moves({ verbose: true })) {
      const after = new Chess(m.after);
      const enemies = piecesOf(after).filter((p) => p.color !== us);
      const own = piecesOf(after).filter((p) => p.color === us);
      const tries = {
        fork: () => {
          const hit = enemies.filter((e) => after.attackers(e.square, us).includes(m.to)).map((e) => e.square);
          const worthy = hit.filter((t) => after.get(t).type === 'k' || canWin(withTurn(m.after, us), t) > 0);
          return worthy.length >= 2 ? [{ kind, targets: worthy }] : [];
        },
        pin: () => enemies.flatMap((a) => enemies.filter((b) => b !== a).map((b) => ({ kind, pinned: a.square, behind: b.square }))),
        skewer: () => enemies.flatMap((a) => enemies.filter((b) => b !== a).map((b) => ({ kind, front: a.square, behind: b.square }))),
        'discovered-attack': () => own.filter((o) => 'brq'.includes(o.type)).flatMap((o) => enemies.map((e) => ({ kind, attacker: o.square, target: e.square }))),
        trap: () => enemies.filter((e) => e.type !== 'k').map((e) => ({ kind, target: e.square })),
        capture: () => (m.captured ? [{ kind, target: m.to }] : []),
        checkmate: () => [{ kind, in: 1 }],
        promote: () => (m.promotion ? [{ kind, to: m.promotion }] : []),
        castle: () => [{ kind, side: 'king' }, { kind, side: 'queen' }],
        'escape-check': () => ['move', 'block', 'capture'].map((how) => ({ kind, how })),
      }[kind] ?? (() => [{ kind }]);
      for (const goal of tries()) {
        const verdict = achievesGoal(fen, m.lan, goal);
        if (!verdict.ok) continue;
        count++;
        say(`  ${m.san.padEnd(8)} ${m.lan.padEnd(6)} ${goalText(goal)}   ${verdict.why}`);
      }
    }
    if (!count) say(`No move achieves "${kind}" here.`);
    break;
  }
  case 'mate': {
    const chess = load(fen);
    const n = Number(rest[0] ?? 1);
    const { moves, complete } = matingMoves(fen, n);
    const san = (u) => chess.moves({ verbose: true }).find((m) => m.lan === u).san;
    say(moves.length ? `Forces mate in ${n}: ${moves.map((u) => `${san(u)} (${u})`).join(', ')}` : `Nothing forces mate in ${n}.`);
    if (!complete) say('Warning: too many pieces to search everything. Simplify the position.');
    break;
  }
  case 'best': {
    const chess = load(fen);
    const us = chess.turn();
    const now = pointsFor(chess, us) - pointsFor(chess, opposite(us));
    const legal = chess.moves({ verbose: true });
    for (const m of rankMoves(fen, { depth: 4, maxNodes: 1_500_000 }).slice(0, 6)) {
      const change = m.score / 100 - now;
      const verdict = m.mate ? (m.mate > 0 ? `mates in ${Math.ceil(m.mate / 2)}` : `gets mated in ${Math.ceil(-m.mate / 2)}`) : change > 0 ? `wins ${change}` : change < 0 ? `loses ${-change}` : 'keeps material level';
      say(`  ${legal.find((x) => x.lan === m.uci).san.padEnd(8)} ${m.uci.padEnd(6)} ${verdict}`);
    }
    say('\nPoints after best play a few moves deep. It counts material and mates only, not positional niceties.');
    break;
  }
  case 'why': {
    const chess = load(fen);
    const us = chess.turn();
    const them = opposite(us);
    const now = pointsFor(chess, us) - pointsFor(chess, them);
    const text = rest[0] ?? '';
    const m = chess.moves({ verbose: true }).find((x) => x.san === text || x.lan === text || x.san.replace(/[+#]/g, '') === text.replace(/[+#]/g, ''));
    if (!m) { say(`${text} is ILLEGAL for ${side(us)} here.`); process.exit(1); }
    const best = rankMoves(fen, { depth: 4, maxNodes: 800_000 })[0];
    say(`${side(us)} plays ${m.san}.`);
    chess.move(m.san);
    if (chess.isCheckmate()) { say('That is checkmate.'); break; }
    if (chess.isStalemate()) { say(`That is STALEMATE. ${side(them)} has no legal move, so the game is drawn.`); break; }
    const mates = matingMoves(chess.fen(), 1).moves;
    if (mates.length) { say(`${side(them)} then has mate in one: ${mates.map((u) => chess.moves({ verbose: true }).find((x) => x.lan === u).san).join(', ')}`); break; }
    const line = [];
    for (const uci of bestLine(chess.fen(), { depth: 4, maxNodes: 600_000 })) {
      const r = playUci(chess, uci);
      if (!r) break;
      line.push(r);
      if (chess.isGameOver()) break;
    }
    const noisy = line.findLastIndex((r) => r.captured || r.promotion || /[+#]/.test(r.san));
    const shown = line.slice(0, Math.max(1, noisy + 1));
    say(`Best play then: ${shown.map((r) => `${side(r.color)} ${r.san}${r.captured ? ` (takes the ${PIECE_NAMES[r.captured]})` : ''}`).join(', ')}`);
    const end = new Chess(shown.at(-1).after);
    if (end.isCheckmate()) { say(`That ends in checkmate for ${side(opposite(end.turn()))}.`); break; }
    const change = pointsFor(end, us) - pointsFor(end, them) - now;
    say(change < 0 ? `${side(us)} ends up ${-change} point(s) worse off.` : change > 0 ? `${side(us)} still gains ${change} point(s). Is this really a mistake?` : `No material changes hands. The mistake is only what was missed${best.mate > 0 ? ': a forced mate' : best.score / 100 - now > 0 ? `: a chance to win ${best.score / 100 - now} point(s)` : ''}.`);
    break;
  }
  case 'tap': {
    load(fen);
    const answer = tapAnswer(fen, JSON.parse(rest[0]));
    say(answer ? `"answer": ${JSON.stringify(answer)}` : 'The "squares" rule takes its answer from the prompt.');
    break;
  }
  case 'route': {
    load(fen);
    const stars = rest[1].split(',');
    const route = shortestRoute({ fen, piece: rest[0], stars, sneak: rest.includes('--sneak') });
    say(route ? `Shortest: ${route.length} moves\n"route": ${JSON.stringify(route)}` : 'No route collects every star.');
    break;
  }
  case 'ending': {
    const chess = load(fen);
    const word = (r) => (r === 'draw' ? 'draw' : `${side(r)} wins`);
    const now = kpkResult(fen);
    if (now === null) { say('This only works with king and pawn against king.'); process.exit(1); }
    say(`${side(chess.turn())} to move: ${word(now)} with perfect play.`);
    for (const m of chess.moves({ verbose: true })) say(`  ${m.san.padEnd(8)} ${m.lan.padEnd(6)} ${m.promotion ? 'promotes' : (() => { const r = kpkResult(m.after); return r === null ? 'pawn lost: draw' : word(r); })()}`);
    break;
  }
  default:
    say(HELP);
}
