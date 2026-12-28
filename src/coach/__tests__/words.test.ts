import type { PieceSymbol, Square } from 'chess.js';
import type { MoveReport } from '../../engine/types';
import { CHEERS, REMARKS, cheer, cheersFor, remark, remarksFor, type CheerKind, type RemarkKind } from '../words/praise';
import { readMove, sayEnemyMove } from '../words/notation';
import { roast, roastsFor } from '../words/roast';

type Kind = MoveReport['kind'];

const PIECES: (PieceSymbol | undefined)[] = [undefined, 'p', 'n', 'b', 'r', 'q', 'k'];
const SQUARES: (Square | undefined)[] = [undefined, 'e4', 'h8'];
/** Every shape of SAN, including the longest things a reply can say out loud. */
const SANS = ['e4', 'exd5', 'Nf3', 'Nbxd7+', 'R1e4', 'Qh4e1+', 'Qh4#', 'Bxf7+', 'Kxe4', 'O-O', 'O-O-O+', 'e8=Q', 'exd8=N+', 'gxh1=Q#', 'Qxh8'];
const REPLIES = [undefined, ...SANS];

const WITH_REPLY: Kind[] = ['allows-mate', 'hangs-queen', 'hangs-piece', 'bad-trade', 'allows-promotion'];
const WITHOUT_REPLY: Kind[] = ['missed-mate', 'stalemate', 'missed-win', 'harmless'];
const KINDS: Kind[] = [...WITH_REPLY, ...WITHOUT_REPLY];

const every = (kind: Kind): MoveReport[] =>
  SANS.flatMap((san) => PIECES.flatMap((piece) => SQUARES.flatMap((square) => REPLIES.flatMap((reply) => [undefined, true as const].map((later) => ({
    kind, san,
    ...(piece && { piece }), ...(square && { square }), ...(reply && { reply }), ...(later && { later }),
  }))))));

const all = (report: MoveReport) => {
  const { pointed, general } = roastsFor(report);
  return [...pointed, ...general].map(([, text]) => text);
};

const expectReadable = (text: string) => {
  if (text.length > 140) throw new Error(`${text.length} characters: ${text}`);
  if (/[{}]|undefined|null|NaN|\[object| {2}| [.,!?]|\.\.|,,/.test(text)) throw new Error(`Broken line: ${text}`);
  if (!/^([A-Z0-9]|[a-h][1-8]\b|[a-h]x[a-h][1-8]|[a-h][18]=)/.test(text)) throw new Error(`Starts oddly: ${text}`);
  if (!/[.!?]$/.test(text)) throw new Error(`Does not end: ${text}`);
};

describe('moves in words', () => {
  it.each([
    ['Nxe4', 'the enemy knight takes on e4'],
    ['Qh4#', 'the enemy queen sweeps to h4'],
    ['Bb4+', 'the enemy bishop slides to b4, with check'],
    ['exd8=N+', 'an enemy pawn takes on d8 and becomes a knight, with check'],
    ['e1=Q', 'an enemy pawn reaches e1 and becomes a queen'],
    ['O-O-O+', 'the enemy king castles, with check'],
    ['Nbd7', 'the enemy knight jumps to d7'],
    ['R1xe4', 'the enemy rook takes on e4'],
  ])('%s', (san, words) => {
    expect(sayEnemyMove(readMove(san)!)).toBe(words);
  });

  it('gives up quietly on nonsense', () => {
    expect(readMove('d2e2')).toBeNull();
    expect(roast({ kind: 'hangs-queen', san: 'd2e2', piece: 'q', square: 'e2', reply: 'e7e2' })).toBeTruthy();
  });
});

describe('roast', () => {
  it.each(KINDS)('%s: every line reads well for every combination of fields', (kind) => {
    const seen = new Set(every(kind).flatMap(all));
    expect(seen.size).toBeGreaterThanOrEqual(10);
    seen.forEach(expectReadable);
  });

  it.each(WITH_REPLY)('%s: at least ten lines now, later, and with nothing known', (kind) => {
    const known = { kind, san: 'Qd8', piece: 'n', square: 'e4', reply: 'Bxe4' } satisfies MoveReport;
    expect(roastsFor(known).pointed.length).toBeGreaterThanOrEqual(10);
    expect(roastsFor({ ...known, later: true }).pointed.length).toBeGreaterThanOrEqual(10);
    expect(all({ kind, san: 'Qd8' }).length).toBeGreaterThanOrEqual(10);
  });

  it.each(WITHOUT_REPLY)('%s: at least ten lines', (kind) => {
    expect(all({ kind, san: 'Qd8' }).length).toBeGreaterThanOrEqual(10);
  });

  it.each(WITH_REPLY)('%s: a reply that only starts the trouble never borrows a line that says it is over', (kind) => {
    for (const reply of SANS) {
      const report = { kind, san: 'Qd8', piece: 'n', square: 'e4', reply } satisfies MoveReport;
      const now = new Set(roastsFor(report).pointed.map(([line]) => line));
      const later = roastsFor({ ...report, later: true }).pointed.map(([line]) => line);
      expect(later.length).toBeGreaterThan(0);
      expect(later.filter((line) => now.has(line))).toEqual([]);
      later.forEach((line) => expect(line).not.toMatch(/\{taker\}|\{Reply\}[^.]* (checkmate|gone)/));
    }
  });

  it('never says what was missed, or where', () => {
    for (const kind of ['missed-mate', 'missed-win'] as const) {
      for (const text of new Set(every(kind).flatMap(all))) {
        expect(text).not.toMatch(/\b[a-h][1-8]\b/);
        expect(text).not.toMatch(/\b(pawn|knight|bishop|rook|queen|fork|pin|skewer|check|back rank)\b/i);
      }
    }
  });

  it('claims nothing about a harmless move except that it was not the answer', () => {
    for (const text of all({ kind: 'harmless', san: 'Qd8' })) {
      expect(text).not.toMatch(/\b(safe|fine|good|solid|sound|no harm|harmless|nothing lost|win|lose|lost)\b/i);
    }
  });

  it('keeps grand words for pieces that deserve them: a pawn hangs too', () => {
    for (const later of [undefined, true as const]) {
      for (const text of all({ kind: 'hangs-piece', san: 'Kd2', piece: 'p', square: 'e4', reply: 'Bxe4', ...(later && { later }) })) {
        expect(text).not.toMatch(/\b(knight|bishop's|rook|queen|nine|kingdom|crown)\b/i);
      }
    }
  });

  it('talks about where a piece went only if it is the piece that went there', () => {
    const lost = { kind: 'hangs-piece', piece: 'n', square: 'e4', reply: 'Bxe4' } as const;
    const lines = (san: string) => roastsFor({ ...lost, san }).pointed.map(([line]) => line);
    expect(lines('Ne4')).toContain('The {piece} went to {square}. The enemy {taker} had been hoping it would.');
    expect(lines('Kd2')).not.toContain('The {piece} went to {square}. The enemy {taker} had been hoping it would.');
    expect(lines('Kd2').join()).toContain('While {san} was happening');
    expect(lines('Ne4').join()).not.toContain('While {san} was happening');
  });

  it.each(KINDS)('%s: does not repeat itself until it has to', (kind) => {
    const report = { kind, san: 'Qd8', piece: 'n', square: 'e4', reply: 'Bxe4' } satisfies MoveReport;
    const said = Array.from({ length: 8 }, () => roast(report));
    expect(new Set(said).size).toBe(8);
    let last = said.at(-1);
    for (let i = 0; i < 200; i++) {
      const next = roast(report);
      expect(next).not.toBe(last);
      last = next;
    }
  });
});

describe('cheers and remarks', () => {
  const counts = [undefined, 0, 1, 2, 3, 7, 10, 365];

  it.each(Object.keys(CHEERS) as CheerKind[])('cheer %s', (kind) => {
    for (const count of counts) {
      const lines = cheersFor(kind, count);
      expect(lines.length).toBeGreaterThanOrEqual(3);
      lines.forEach(expectReadable);
    }
    let last = '';
    for (let i = 0; i < 100; i++) {
      const next = cheer(kind, i % 12);
      expectReadable(next);
      expect(next).not.toBe(last);
      last = next;
    }
  });

  it.each(Object.keys(REMARKS) as RemarkKind[])('remark %s', (kind) => {
    for (const count of counts) {
      const lines = remarksFor(kind, count);
      expect(lines.length).toBeGreaterThanOrEqual(3);
      lines.forEach(expectReadable);
    }
    let last = '';
    for (let i = 0; i < 100; i++) {
      const next = remark(kind, i % 12);
      expectReadable(next);
      expect(next).not.toBe(last);
      last = next;
    }
  });

  it('never counts to one', () => {
    for (const kind of Object.keys(REMARKS) as RemarkKind[]) remarksFor(kind, 1).forEach((line) => expect(line).not.toMatch(/\b1\b/));
  });

  it('has a great many different things to say', () => {
    const lines = [...Object.values(CHEERS), ...Object.values(REMARKS)].flat();
    expect(new Set(lines).size).toBe(lines.length);
  });
});
