// Every rule a lesson must meet beyond its types. Positions are judged by src/rules, never by eye.
import { Chess, kpkResult, lessonId, rules, tierOf, worldOf } from './rules.mjs';

const { achievesGoal, fenProblems, matingMoves, movesAchieving, opposite, piecesOf, playUci, pointsFor, rankMoves, routeProblem, shortestRoute, tapAnswer, withTurn, PIECE_NAMES } = rules;

const TIERS = {
  mini: { rounds: 3, windup: [35, 60] },
  elite: { rounds: 5, windup: [30, 50] },
  world: { rounds: 7, windup: [25, 45] },
};
const EMOJI = /\p{Extended_Pictographic}/u;
const MARKDOWN = /\*\*|__|`|^#|\]\(/;
const PLACEHOLDER = /\b(todo|tbd|lorem|placeholder|xxx)\b/i;
const NUMBER_WORDS = { one: 1, two: 2, three: 3, 1: 1, 2: 2, 3: 3 };
const LETTER = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
const side = (c) => (c === 'w' ? 'White' : 'Black');
const list = (items) => items.join(', ');

/** @returns {{ errors: object[], warnings: object[] }} */
export function checkLesson(lesson, brief) {
  const errors = [];
  const warnings = [];
  const error = (where, message, extra = {}) => errors.push({ where, message, ...extra });
  const warn = (where, message, extra = {}) => warnings.push({ where, message, ...extra });

  /** Length, tone and layout rules for one piece of text. */
  const text = (where, value, max) => {
    if (!value.trim()) return error(where, 'empty text');
    if (value.length > max) error(where, `${value.length} characters, the limit is ${max}: "${value.slice(0, 50)}..."`);
    if (EMOJI.test(value)) error(where, `no emoji in text: "${value}"`);
    if (MARKDOWN.test(value)) error(where, `no markdown in text: "${value}"`);
    if (PLACEHOLDER.test(value)) error(where, `placeholder text: "${value}"`);
  };
  const texts = (where, values, [min, max], limit) => {
    if (values.length < min || values.length > max) error(where, `needs ${min}-${max} entries, has ${values.length}`);
    values.forEach((v, i) => text(`${where}[${i}]`, v, limit));
    if (new Set(values).size !== values.length) error(where, 'repeats the same line');
  };

  /** Claims like "the knight on f6" and moves like "Nf7+" must be true somewhere in the positions shown. */
  const claims = (where, value, fens) => {
    if (!fens.length) return;
    const boards = fens.map((f) => new Chess(f));
    const onBoard = (type, square, color) => boards.some((b) => { const p = b.get(square); return p && p.type === type && (!color || p.color === color); });
    const found = [
      ...[...value.matchAll(/\b(white|black)?(?:'s)?\s*(king|queen|rook|bishop|knight|pawn)s?\s+(?:on|at)\s+([a-h][1-8])\b/gi)].map((m) => [m[0], m[2], m[3], m[1]]),
      ...[...value.matchAll(/\b([a-h][1-8])[- ](king|queen|rook|bishop|knight|pawn)\b/gi)].map((m) => [m[0], m[2], m[1], null]),
    ];
    for (const [phrase, piece, square, color] of found) {
      if (!onBoard(LETTER[piece.toLowerCase()], square.toLowerCase(), color ? color[0].toLowerCase() : null)) warn(where, `says "${phrase.trim()}", but no such piece stands there: "${value}"`);
    }
    for (const [san] of value.matchAll(/\b(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|O-O(?:-O)?)(?:=[QRBN])?[+#]?(?![\w-])/g)) {
      const bare = san.replace(/[+#]/g, '');
      const legal = fens.some((f) => ['w', 'b'].some((c) => { try { return new Chess(withTurn(f, c)).moves().some((m) => m.replace(/[+#]/g, '') === bare); } catch { return false; } }));
      if (!legal) warn(where, `mentions ${san}, which is not a legal move in this position: "${value}"`);
    }
  };

  const turnAndMate = (where, value, fen, mateIn) => {
    const turn = value.match(/\b(white|black) to (?:move|play)\b/i);
    if (turn && turn[1][0].toLowerCase() !== fen.split(' ')[1]) error(where, `says "${turn[0]}" but it is ${side(fen.split(' ')[1])}'s move`);
    const mate = value.match(/\bmate in (one|two|three|[123])\b/i);
    if (mate && mateIn && NUMBER_WORDS[mate[1].toLowerCase()] !== mateIn) error(where, `says "${mate[0]}" but the goal is mate in ${mateIn}`);
  };

  const position = (where, fen) => {
    const problems = fenProblems(fen);
    problems.forEach((p) => error(where, `illegal position: ${p}`, { fen }));
    return problems.length === 0;
  };

  const scene = (where, board) => {
    if (!position(where, board.fen)) return false;
    for (const a of board.arrows ?? []) if (a.from === a.to) error(where, `arrow from ${a.from} to itself`);
    return true;
  };

  const challenge = (where, step, fens) => {
    text(`${where}.prompt`, step.prompt, 120);
    texts(`${where}.hints`, step.hints, [2, 3], 120);
    if (/^\W*chalk/i.test(step.hints[0] ?? '')) error(`${where}.hints[0]`, 'write only the note; the app already draws it as chalk on a wall');
    text(`${where}.success`, step.success, 140);
    texts(`${where}.oops`, step.oops, [2, 4], 140);
    if (fens.length) {
      for (const [k, v] of [['prompt', step.prompt], ['success', step.success], ...step.hints.map((h, i) => [`hints[${i}]`, h]), ...step.oops.map((o, i) => [`oops[${i}]`, o])]) {
        claims(`${where}.${k}`, v, fens);
        turnAndMate(`${where}.${k}`, v, fens[0], step.goal?.kind === 'checkmate' ? step.goal.in : undefined);
      }
    }
  };

  // ---------------------------------------------------------------- puzzles

  /** Points for `us` minus points for the other side, after best play from `fen`. */
  const balanceAfter = (fen, us, depth) => {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) return chess.turn() === us ? -1000 : 1000;
    if (chess.isDraw()) return 0;
    const best = rankMoves(fen, { depth, maxNodes: 400_000 })[0];
    const score = Math.max(-1000, Math.min(1000, best.score / 100));
    return chess.turn() === us ? score : -score;
  };

  const puzzle = (where, step) => {
    const { fen } = step.board;
    if (!scene(where, step.board)) return;
    const start = new Chess(fen);
    const us = start.turn();
    if (start.isGameOver()) return error(where, 'the game is already over in this position', { fen });
    const { line, goal } = step;
    if (line.length % 2 === 0) return error(where, 'the line must start and end with a player move');

    const fens = [fen];
    const chess = new Chess(fen);
    for (const [i, move] of line.entries()) {
      const at = `${where}.line[${i}]`;
      const expected = i % 2 === 0 ? 'player' : 'opponent';
      if (move.by !== expected) error(at, `should be by "${expected}"`);
      const from = chess.fen();
      const played = playUci(chess, move.uci);
      if (!played) return error(at, `${move.uci} (${move.san}) is illegal here`, { fen: from, move: move.san });
      if (played.lan !== move.uci) return error(at, `write the UCI as ${played.lan}`, { fen: from, move: move.uci });
      if (played.san !== move.san) error(at, `${move.uci} is written "${played.san}", not "${move.san}"`, { fen: from, move: move.san });
      fens.push(chess.fen());
      if (move.ask) text(`${at}.ask`, move.ask, 120);
      if (move.say) text(`${at}.say`, move.say, 140);
      if (i > 0 && i % 2 === 0 && goal.kind === 'line' && !move.ask) error(at, 'a later player move in a named line needs an "ask" that points to it');
      if (chess.isGameOver() && i < line.length - 1) return error(at, 'the game ends before the line does', { fen: chess.fen() });
    }
    challenge(where, step, fens);
    line.forEach((m, i) => [m.ask, m.say].filter(Boolean).forEach((v) => claims(`${where}.line[${i}]`, v, fens)));

    const first = line[0];
    const last = line.at(-1);
    const beforeLast = fens.at(-2);
    const single = line.length === 1;
    const legal = new Chess(fen).moves({ verbose: true });
    const sanOf = (uci) => legal.find((m) => m.lan === uci)?.san ?? uci;
    const listed = new Set([first.uci, ...(step.alsoGood ?? [])]);
    /** First moves the app will accept, whether listed or not. */
    let accepted = new Set(listed);

    for (const uci of step.alsoGood ?? []) {
      if (!legal.some((m) => m.lan === uci)) error(`${where}.alsoGood`, `${uci} is not a legal first move`, { fen });
      if (uci === first.uci) error(`${where}.alsoGood`, `${uci} is already the main line`);
    }

    if (goal.kind === 'checkmate') {
      const n = (line.length + 1) / 2;
      if (goal.in !== n) error(where, `goal says mate in ${goal.in} but the line has ${n} player move(s)`);
      if (!new Chess(fens.at(-1)).isCheckmate()) error(where, `the line does not end in checkmate`, { fen: fens.at(-1), move: last.san });
      if (n > 1 && matingMoves(fen, n - 1).moves.length) error(where, `there is a faster mate: ${list(matingMoves(fen, n - 1).moves.map(sanOf))}`, { fen });
      const { moves, complete } = matingMoves(fen, n);
      if (!complete) error(where, 'too many possibilities to prove this mate; use fewer pieces', { fen });
      else if (!moves.includes(first.uci)) error(where, `${first.san} does not force mate in ${n}; the defender has a way out`, { fen, move: first.san });
      const missing = moves.filter((m) => !listed.has(m));
      if (single) accepted = new Set([...accepted, ...moves]);
      else if (complete && missing.length) error(where, `${list(missing.map(sanOf))} also force(s) mate in ${n}; add to alsoGood or change the position`, { fen });
      for (const m of step.alsoGood ?? []) if (complete && !moves.includes(m)) error(`${where}.alsoGood`, `${sanOf(m)} does not force mate in ${n}`, { fen });
      for (let i = 2; i < line.length - 1; i += 2) {
        const later = matingMoves(fens[i], n - i / 2).moves;
        if (later.length > 1) error(`${where}.line[${i}]`, `more than one move works here (${list(later)}); the app would reject the others`, { fen: fens[i] });
      }
      if (single && moves.length > 2) warn(where, `${moves.length} different moves give mate; is this really a puzzle?`, { fen });
    } else if (goal.kind === 'win-material') {
      const depth = Math.min(6, Math.max(4, line.length + 1));
      const before = pointsFor(start, us) - pointsFor(start, opposite(us));
      const gain = balanceAfter(fens.at(-1), us, 3) - before;
      if (gain < goal.atLeast) error(where, `after the best reply the line wins ${gain.toFixed(0)} point(s), not ${goal.atLeast}`, { fen: fens.at(-1), move: last.san });
      const ranked = rankMoves(fen, { depth, maxNodes: 900_000 });
      const mine = ranked.find((m) => m.uci === first.uci);
      const won = (m) => Math.round(Math.min(m.score, 100_000) / 100 - before);
      const missing = ranked.filter((m) => !listed.has(m.uci) && won(m) >= goal.atLeast);
      if (missing.length) error(where, `${list(missing.map((m) => `${sanOf(m.uci)} (wins ${won(m) > 99 ? 'by mate' : won(m)})`))} also win(s) at least ${goal.atLeast}; your answer wins ${won(mine) > 99 ? 'by mate' : won(mine)}. Raise atLeast, add to alsoGood, or change the position`, { fen });
      for (const m of step.alsoGood ?? []) { const r = ranked.find((x) => x.uci === m); if (r && won(r) < goal.atLeast) error(`${where}.alsoGood`, `${sanOf(m)} only wins ${won(r)}, not ${goal.atLeast}`, { fen }); }
    } else if (goal.kind === 'hold') {
      if (!single) error(where, 'a "hold" puzzle is one move');
      const result = (uci) => { const c = new Chess(fen); playUci(c, uci); return kpkResult(c.fen()); };
      if (kpkResult(fen) === null) error(where, '"hold" only works with king and pawn against king', { fen });
      else {
        const wanted = goal.result === 'win' ? us : 'draw';
        const good = legal.map((m) => m.lan).filter((uci) => result(uci) === wanted);
        if (!good.includes(first.uci)) error(where, `${first.san} does not keep the ${goal.result}`, { fen, move: first.san });
        const missing = good.filter((m) => !listed.has(m));
        if (missing.length) error(where, `${list(missing.map(sanOf))} also keep(s) the ${goal.result}; add to alsoGood or change the position`, { fen });
        if (good.length > 3) warn(where, `${good.length} moves keep the ${goal.result}; this is too easy to teach much`, { fen });
      }
    } else if (goal.kind !== 'line') {
      const verdict = achievesGoal(beforeLast, last.uci, goal);
      if (!verdict.ok) error(where, `${last.san} does not achieve "${goal.kind}": ${verdict.why}`, { fen: beforeLast, move: last.san });
      // The app looks two half-moves ahead when it judges a tactic. Here there is time to look further for a hidden defence.
      if (verdict.ok && ['fork', 'skewer', 'discovered-attack', 'trap'].includes(goal.kind)) {
        const net = balanceAfter(fens.at(-1), us, 4) - (pointsFor(start, us) - pointsFor(start, opposite(us)));
        if (net < 1) error(where, `${last.san} looks like a ${goal.kind}, but the best defence leaves you with ${net > 0 ? `only ${net}` : 'nothing'} (chess-lab why)`, { fen: fens.at(-1), move: last.san });
      }
      const instant = movesAchieving(fen, goal);
      if (single) {
        accepted = new Set([...accepted, ...instant]);
        for (const m of step.alsoGood ?? []) if (!instant.includes(m)) error(`${where}.alsoGood`, `${sanOf(m)} does not achieve the goal: ${achievesGoal(fen, m, goal).why}`, { fen });
        if (instant.length > 4 && !['check', 'escape-check', 'develop', 'center', 'capture'].includes(goal.kind)) warn(where, `${instant.length} moves achieve this; the puzzle may be too loose`, { fen });
      } else if (instant.length) error(where, `${list(instant.map(sanOf))} achieve(s) the goal at once, so the longer line is not needed`, { fen });
    }

    // Is the answer good chess, and is nothing far better being ignored?
    if (!['checkmate', 'stalemate', 'hold'].includes(goal.kind)) {
      const mates = matingMoves(fen, 1).moves.filter((m) => !accepted.has(m));
      if (mates.length) error(where, `${list(mates.map(sanOf))} is checkmate on the spot, and the app would call it wrong`, { fen });
      if (goal.kind !== 'line') {
        const ranked = rankMoves(fen, { depth: 3, maxNodes: 400_000 });
        const mine = ranked.find((m) => m.uci === first.uci);
        const top = ranked[0];
        const behind = Math.min(top.score, 100_000) / 100 - Math.min(mine.score, 100_000) / 100;
        const drop = pointsFor(start, us) - pointsFor(start, opposite(us)) - mine.score / 100;
        if (drop >= 2) error(where, `${first.san} loses about ${drop.toFixed(0)} points after the best reply`, { fen, move: first.san });
        else if (behind >= 3 && !accepted.has(top.uci)) error(where, `${sanOf(top.uci)} is about ${behind.toFixed(0)} points better than the answer, and the app would call it wrong`, { fen });
      } else {
        for (let i = 0; i < line.length; i += 2) {
          const ranked = rankMoves(fens[i], { depth: 3, maxNodes: 200_000 });
          const mine = ranked.find((m) => m.uci === line[i].uci);
          if (ranked[0].score - mine.score >= 300 && Math.abs(ranked[0].score) < 100_000) warn(`${where}.line[${i}]`, `${line[i].san} looks about ${((ranked[0].score - mine.score) / 100).toFixed(0)} points worse than the best move; fine only if this is a real sacrifice`, { fen: fens[i] });
        }
      }
    }
    if (!['checkmate', 'line'].includes(goal.kind)) {
      for (let i = 1; i < line.length; i += 2) {
        const ranked = rankMoves(fens[i], { depth: 3, maxNodes: 300_000 });
        const reply = ranked.find((m) => m.uci === line[i].uci);
        const better = ranked[0];
        if (better.score - reply.score >= 150) error(`${where}.line[${i}]`, `the opponent's ${line[i].san} is a blunder; ${new Chess(fens[i]).moves({ verbose: true }).find((m) => m.lan === better.uci).san} is much better, so this only works against a helpful opponent`, { fen: fens[i] });
      }
    }

    if (step.wrongMoves.length < 2 || step.wrongMoves.length > 4) error(`${where}.wrongMoves`, `needs 2-4 entries, has ${step.wrongMoves.length}`);
    for (const [i, wrong] of step.wrongMoves.entries()) {
      const at = `${where}.wrongMoves[${i}]`;
      const c = new Chess(fen);
      const played = playUci(c, wrong.uci);
      text(at, wrong.text, 160);
      if (!played) { error(at, `${wrong.uci} is not a legal move here`, { fen, move: wrong.san }); continue; }
      if (played.san !== wrong.san) error(at, `${wrong.uci} is written "${played.san}", not "${wrong.san}"`, { fen });
      if (accepted.has(played.lan)) error(at, `${played.san} is a correct answer, so it cannot be a wrong move`, { fen });
      claims(at, wrong.text, [...fens, c.fen(), ...new Chess(c.fen()).moves({ verbose: true }).map((m) => m.after)]);
    }
    if (new Set(step.wrongMoves.map((w) => w.uci)).size !== step.wrongMoves.length) error(`${where}.wrongMoves`, 'lists the same move twice');
  };

  // ---------------------------------------------------------------- other step kinds

  const tap = (where, step) => {
    if (!scene(where, step.board)) return;
    const { fen } = step.board;
    challenge(where, step, [fen]);
    if (!step.answer.length) return error(where, 'nothing to tap');
    if (new Set(step.answer).size !== step.answer.length) error(where, 'the answer repeats a square');
    let truth;
    try { truth = tapAnswer(fen, step.rule); } catch (e) { return error(where, e.message, { fen }); }
    if (truth === null) {
      const named = new Set(step.prompt.match(/\b[a-h][1-8]\b/g) ?? []);
      for (const s of step.answer) if (!named.has(s)) error(where, `the prompt must name ${s}, or the player cannot know to tap it`);
    } else {
      const missing = truth.filter((s) => !step.answer.includes(s));
      const extra = step.answer.filter((s) => !truth.includes(s));
      if (missing.length || extra.length) error(where, `the answer should be [${list(truth)}]${missing.length ? `; missing ${list(missing)}` : ''}${extra.length ? `; wrongly includes ${list(extra)}` : ''}`, { fen });
      if (truth.length > 14) warn(where, `${truth.length} squares is a lot of tapping on a phone`, { fen });
    }
    for (const [i, w] of (step.wrongSquares ?? []).entries()) {
      text(`${where}.wrongSquares[${i}]`, w.text, 140);
      claims(`${where}.wrongSquares[${i}]`, w.text, [fen]);
      if (step.answer.includes(w.square)) error(`${where}.wrongSquares[${i}]`, `${w.square} is part of the answer`);
    }
  };

  const collect = (where, step) => {
    if (!scene(where, step.board)) return;
    const { fen } = step.board;
    challenge(where, step, [fen]);
    const chess = new Chess(fen);
    const mover = chess.get(step.piece);
    if (!mover) return error(where, `there is no piece on ${step.piece}`, { fen });
    if (mover.color !== chess.turn()) return error(where, `the piece on ${step.piece} does not belong to the side to move`, { fen });
    if (chess.inCheck()) error(where, 'the player is in check, which makes no sense in a collect step', { fen });
    for (const star of step.stars) {
      const there = chess.get(star);
      if (there?.color === mover.color) error(where, `the star on ${star} is under your own piece`, { fen });
      if (there?.type === 'k') error(where, `the star on ${star} is on a king`, { fen });
    }
    const task = { fen, piece: step.piece, stars: step.stars, sneak: step.sneak };
    const problem = routeProblem(task, step.route);
    if (problem) error(where, problem, { fen });
    const best = shortestRoute(task);
    if (!best) return error(where, 'no route collects every star', { fen });
    if (step.maxMoves < best.length) error(where, `it takes at least ${best.length} moves (${list(best)}), but maxMoves is ${step.maxMoves}`, { fen });
    if (step.maxMoves > best.length + 3) error(where, `the shortest route is ${best.length} moves, so maxMoves ${step.maxMoves} is too generous`, { fen });
    if (step.route.length > step.maxMoves) error(where, 'the route is longer than maxMoves');
    if (best.length < 2) error(where, 'one move is not a hunt; place the stars further apart', { fen });
  };

  const quiz = (where, step) => {
    if (step.board && !scene(where, step.board)) return;
    const fen = step.board?.fen;
    challenge(where, step, fen ? [fen] : []);
    if (step.options.length < 2 || step.options.length > 4) error(where, `needs 2-4 options, has ${step.options.length}`);
    const right = step.options.filter((o) => o.correct);
    if (right.length !== 1) return error(where, `exactly one option must be correct, found ${right.length}`);
    step.options.forEach((o, i) => {
      text(`${where}.options[${i}].text`, o.text, 60);
      text(`${where}.options[${i}].reply`, o.reply, 140);
      if (fen) claims(`${where}.options[${i}].reply`, o.reply, [fen, ...new Chess(fen).moves({ verbose: true }).map((m) => m.after)]);
    });
    const { claim } = step;
    if (claim.kind === 'fact') return text(`${where}.claim.source`, claim.source, 200);
    if (!fen) return error(where, `a "${claim.kind}" claim needs a board`);
    const chess = new Chess(fen);
    const mismatch = (is, says) => { if (is !== says) error(where, `the claim says ${JSON.stringify(says)} but the board says ${JSON.stringify(is)}`, { fen }); };
    if (claim.kind === 'status') {
      mismatch(chess.isCheckmate() ? 'checkmate' : chess.isStalemate() ? 'stalemate' : chess.inCheck() ? 'check' : 'none', claim.is);
      const wording = { checkmate: /checkmate|\bmate\b/i, stalemate: /stalemate|draw/i, check: /check(?!mate)/i, none: /./ }[claim.is];
      if (!wording.test(right[0].text)) warn(where, `the correct option "${right[0].text}" does not mention ${claim.is}`);
    } else if (claim.kind === 'material') {
      const diff = pointsFor(chess, 'w') - pointsFor(chess, 'b');
      mismatch(diff > 0 ? 'w' : diff < 0 ? 'b' : 'even', claim.leader);
    } else if (claim.kind === 'legal') mismatch(chess.moves({ verbose: true }).some((m) => m.lan === claim.uci), claim.is);
    else if (claim.kind === 'defended') {
      const p = chess.get(claim.square);
      if (!p) error(where, `there is no piece on ${claim.square}`, { fen });
      else mismatch(chess.attackers(claim.square, p.color).length > 0, claim.is);
    } else if (claim.kind === 'outcome') {
      const truth = kpkResult(fen);
      if (truth === null) error(where, 'an "outcome" claim needs king and pawn against king', { fen });
      else mismatch(truth, claim.is);
    }
  };

  const duel = (where, step) => {
    if (!scene(where, step.board)) return;
    challenge(where, step, [step.board.fen]);
    const given = brief?.duel;
    if (!given) return error(where, 'the brief for this lesson has no duel, so leave this step out');
    if (step.board.fen !== given.fen) error(where, `use the duel position from the brief: ${given.fen}`);
    for (const key of ['objective', 'maxMoves', 'botLevel']) if (step[key] !== given[key]) error(where, `${key} should be ${JSON.stringify(given[key])}, as in the brief`);
  };

  const story = (where, step) => {
    if (step.lines.length < 1 || step.lines.length > 5) error(where, `needs 1-5 bubbles, has ${step.lines.length}`);
    if (step.board) scene(where, step.board);
    dialogue(where, step.lines, step.board ? [step.board.fen] : []);
  };
  const dialogue = (where, lines, fens = []) => lines.forEach((l, i) => {
    text(`${where}.lines[${i}]`, l.text, 140);
    if (fens.length) claims(`${where}.lines[${i}]`, l.text, [...fens, ...new Chess(fens[0]).moves({ verbose: true }).map((m) => m.after)]);
  });

  const kinds = { story, puzzle, tap, collect, quiz, duel };

  // ---------------------------------------------------------------- the lesson as a whole

  const n = lesson.number;
  if (lesson.id !== lessonId(n)) error('id', `should be "${lessonId(n)}"`);
  if (lesson.world !== worldOf(n)) error('world', `should be "${worldOf(n)}"`);
  if (brief && lesson.title !== brief.title) error('title', `should be "${brief.title}", as in the brief`);
  text('title', lesson.title, 34);
  text('subtitle', lesson.subtitle, 60);
  texts('objectives', lesson.objectives, [2, 3], 70);
  texts('recap', lesson.recap, [2, 4], 110);

  if (lesson.steps.length < 7 || lesson.steps.length > 11) error('steps', `needs 7-11 steps, has ${lesson.steps.length}`);
  if (lesson.steps[0]?.type !== 'story') error('steps', 'the first step must be a story');
  const interactive = lesson.steps.filter((s) => s.type !== 'story');
  if (interactive.length < 5) error('steps', `needs at least 5 interactive steps, has ${interactive.length}`);
  if (new Set(interactive.map((s) => s.type)).size < 2) error('steps', 'needs at least 2 kinds of interactive step');
  if (interactive[0] && interactive[0].difficulty !== 1) warn(interactive[0].id, 'the first interactive step should be difficulty 1');
  if (interactive.filter((s) => s.type === 'quiz' && s.claim.kind === 'fact').length > 2) error('steps', 'at most 2 quiz steps may rest on a "fact" claim');
  if (brief?.duel && !lesson.steps.some((s) => s.type === 'duel')) error('steps', 'the brief asks for a duel step');
  for (const step of lesson.steps) {
    kinds[step.type](step.id, step);
    if (step.type === 'story' && step.lines.some((l) => l.speaker === 'boss')) error(step.id, 'the boss only speaks inside "boss"');
  }

  const { boss } = lesson;
  const tier = TIERS[tierOf(n)];
  if (boss.tier !== tierOf(n)) error('boss.tier', `should be "${tierOf(n)}"`);
  if (brief) {
    for (const key of ['name', 'title', 'trait']) if (boss[key] !== brief.boss[key]) error(`boss.${key}`, `should be ${JSON.stringify(brief.boss[key])}, as in the brief`);
    if (JSON.stringify(Object.entries(boss.look).sort()) !== JSON.stringify(Object.entries(brief.boss.look).sort())) error('boss.look', `should be ${JSON.stringify(brief.boss.look)}, as in the brief`);
  }
  if (boss.rounds.length !== tier.rounds) error('boss.rounds', `a ${tierOf(n)} boss has ${tier.rounds} rounds, this has ${boss.rounds.length}`);
  if (boss.windup < tier.windup[0] || boss.windup > tier.windup[1]) error('boss.windup', `should be ${tier.windup.join('-')} seconds`);
  if (tierOf(n) === 'mini' ? boss.secondPhase : !boss.secondPhase) error('boss.secondPhase', tierOf(n) === 'mini' ? 'mini bosses have no second phase' : 'required for elite and world bosses');
  if (boss.secondPhase) { dialogue('boss.secondPhase', boss.secondPhase.lines); text('boss.secondPhase.title', boss.secondPhase.title, 50); }
  const bubbles = (where, lines, [min, max]) => { if (lines.length < min || lines.length > max) error(where, `needs ${min}-${max} bubbles, has ${lines.length}`); dialogue(where, lines); };
  bubbles('boss.intro', boss.intro, [2, 4]);
  bubbles('boss.victory', boss.victory, [1, 3]);
  bubbles('boss.defeat', boss.defeat, [1, 3]);
  if (!boss.intro.some((l) => l.speaker === 'boss')) error('boss.intro', 'the boss should speak at its own door');
  texts('boss.taunts', boss.taunts, [4, 6], 100);
  texts('boss.ouches', boss.ouches, [3, 5], 100);
  for (const round of boss.rounds) {
    kinds[round.type](round.id, round);
    if (round.difficulty === 1) error(round.id, 'boss rounds start at difficulty 2');
  }
  if (tierOf(n) !== 'mini' && !boss.rounds.some((r) => r.difficulty === 3)) error('boss.rounds', 'needs at least one round at difficulty 3');

  const all = [...lesson.steps, ...boss.rounds];
  const ids = all.map((s) => s.id);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) error(id, 'this id is used twice');
  const seen = new Map();
  for (const s of all) {
    if (s.type === 'story' || !s.board) continue;
    // Looking at one board in two ways is good teaching: count attackers, then defenders, then play. Asking the same thing twice is not.
    const key = [...s.board.fen.split(' ').slice(0, 2), s.type, JSON.stringify(s.goal ?? s.rule ?? s.claim)].join(' ');
    if (seen.has(key) && !/^rnbqkbnr\/pppppppp/.test(key)) error(s.id, `asks the same thing about the same position as ${seen.get(key)}`);
    seen.set(key, s.id);
  }
  return { errors, warnings };
}

/** Positions and lines that turn up in more than one lesson. */
export function checkAcross(lessons) {
  const findings = [];
  const positions = new Map();
  const lines = new Map();
  const add = (map, key, id) => map.set(key, (map.get(key) ?? new Set()).add(id));
  const walk = (value, id) => {
    if (typeof value === 'string') { if (value.length >= 30 && !/^[\w/-]+ [wb] /.test(value)) add(lines, value.toLowerCase().replace(/[^a-z0-9 ]/g, ''), id); }
    else if (value && typeof value === 'object') Object.values(value).forEach((v) => walk(v, id));
  };
  for (const lesson of lessons) {
    for (const s of [...lesson.steps, ...lesson.boss.rounds]) if (s.type !== 'story' && s.type !== 'duel' && s.board) add(positions, s.board.fen.split(' ').slice(0, 2).join(' '), lesson.id);
    walk(lesson, lesson.id);
  }
  for (const [key, ids] of positions) if (ids.size > 1 && !/^rnbqkbnr\/pppppppp\/8\/8\/8\/8/.test(key)) findings.push(`same position in ${[...ids].join(', ')}: ${key}`);
  for (const [key, ids] of lines) if (ids.size > 1) findings.push(`same line in ${[...ids].join(', ')}: "${key.slice(0, 90)}"`);
  return findings;
}
