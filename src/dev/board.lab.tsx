/**
 * Development only: open http://localhost:8081/?lab=board
 * Add &only=play (or any other name below) to see one board on its own, and &size=264 to resize it.
 */
import type { Color, PieceSymbol, Square } from 'chess.js';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ChessBoard, PieceArt, type BoardMove, type ChessBoardProps } from '../components/board';
import { BOTS, useGame, type BotLevel } from '../engine';
import { collectMove } from '../rules';
import { Txt, color } from '../theme';
import type { BoardTheme, PieceSet } from '../types/cosmetics';
import { Chess } from 'chess.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location?.search);
const SIZE = Number(query.get('size') ?? 358);

function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 6, backgroundColor: on ? color.lanternDeep : color.ash }}>
      <Txt variant="small">{label}</Txt>
    </Pressable>
  );
}
const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

/** Two people at one phone: every legal move is accepted. */
function Free({ fen: start, accept = true, ...rest }: Partial<ChessBoardProps> & { fen: string; accept?: boolean }) {
  const [fen, setFen] = useState(start);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const play = (move: BoardMove) => {
    setLog((moves) => [...moves, accept ? move.san : `${move.san} refused`]);
    if (!accept) return false;
    const chess = new Chess(fen);
    chess.move(move.san);
    setFen(chess.fen());
    setLast({ from: move.from, to: move.to });
    return true;
  };
  return (
    <>
      <ChessBoard orientation="w" size={SIZE} mode="move" lastMove={last} {...rest} fen={fen} onMove={play} />
      <Txt variant="small" testID="log">{log.join(' ') || 'No moves yet'}</Txt>
      <Row><Chip label="Reset" onPress={() => { setFen(start); setLast(null); setLog([]); }} /></Row>
    </>
  );
}

function TapLab() {
  const answer: Square[] = ['f6', 'g8'];
  const [on, setOn] = useState<Square[]>([]);
  const [checked, setChecked] = useState(false);
  const verdicts: ChessBoardProps['verdicts'] = {};
  if (checked) for (const square of new Set([...on, ...answer])) verdicts[square] = !on.includes(square) ? 'missed' : answer.includes(square) ? 'right' : 'wrong';
  return (
    <>
      <ChessBoard
        fen="5rk1/5p1p/5np1/8/8/3Q4/2B2PPP/6K1 w - - 0 1" size={SIZE} mode="tap" selected={on} disabled={checked}
        verdicts={checked ? verdicts : undefined}
        onSquarePress={(square) => setOn((now) => (now.includes(square) ? now.filter((s) => s !== square) : [...now, square]))}
      />
      <Txt variant="small" testID="log">{on.join(' ') || 'Nothing selected'}</Txt>
      <Row><Chip label={checked ? 'Again' : 'Check'} onPress={() => { setChecked(!checked); if (checked) setOn([]); }} /></Row>
    </>
  );
}

function CollectLab() {
  const [state, setState] = useState<{ fen: string; at: Square; stars: Square[] }>({ fen: '6k1/8/3p4/8/8/8/8/2B3K1 w - - 0 1', at: 'c1', stars: ['a3', 'd6', 'h6'] });
  return (
    <ChessBoard
      {...state} orientation="w" size={SIZE} mode="move" onlyPiece={state.at}
      onMove={(move) => {
        const next = collectMove(state.fen, move.uci);
        if (!next) return false;
        setState({ fen: next.fen, at: move.to, stars: state.stars.filter((star) => star !== move.to) });
        return true;
      }}
    />
  );
}

function BotLab() {
  const [level, setLevel] = useState<BotLevel>(1);
  const [player, setPlayer] = useState<Color>('w');
  const game = useGame({ level, player });
  const bot = BOTS.find((b) => b.level === level);
  return (
    <>
      <Row>
        {([1, 2, 3, 4, 5] as const).map((n) => <Chip key={n} label={String(n)} on={n === level} onPress={() => setLevel(n)} />)}
        <Chip label={player === 'w' ? 'White' : 'Black'} onPress={() => setPlayer(player === 'w' ? 'b' : 'w')} />
      </Row>
      <Txt variant="name">{bot?.name}</Txt>
      <Txt variant="small" tint={color.boneDim}>{bot?.title}</Txt>
      <Txt variant="body">{game.status === 'lost' ? bot?.gloat : game.status === 'won' ? bot?.concede : bot?.hello}</Txt>
      <ChessBoard
        fen={game.fen} size={SIZE} orientation={player} mode="move" lastMove={game.lastMove} onMove={(move) => game.play(move.uci)}
        disabled={game.status !== 'playing' || game.turn !== game.player}
      />
      <Txt variant="small" testID="log">{game.reason || (game.thinking ? 'Thinking' : 'Your move')} {game.history.join(' ')}</Txt>
      <Row><Chip label="Undo" onPress={game.undo} /><Chip label="New game" onPress={game.reset} /></Row>
    </>
  );
}

const INKWELL: BoardTheme = { id: 'x', name: '', pitch: '', unlock: { kind: 'start' }, light: '#6E7FA8', dark: '#28305A', frame: '#10142B', onLight: '#28305A', onDark: '#9DB7FF' };
const BONE: BoardTheme = { id: 'y', name: '', pitch: '', unlock: { kind: 'start' }, light: '#EFE6D2', dark: '#B99B74', frame: '#4B3640', onLight: '#8A6C49', onDark: '#FFF6E2' };
const EMBER: PieceSet = {
  id: 'z', name: '', pitch: '', unlock: { kind: 'start' },
  white: { fill: '#FFD58A', stroke: '#5A2E08', detail: '#9C6010' }, black: { fill: '#6B161D', stroke: '#2A060A', detail: '#F08A5B' },
};

function PieceLab() {
  const types: PieceSymbol[] = ['k', 'q', 'r', 'b', 'n', 'p'];
  return (
    <>
      {([[80, undefined], [48, undefined], [80, EMBER]] as const).map(([size, set], i) => (
        <View key={i} style={{ backgroundColor: i === 2 ? '#28305A' : '#8FA58B', alignSelf: 'flex-start' }}>
          {(['w', 'b'] as const).map((side) => (
            <View key={side} style={{ flexDirection: 'row' }}>{types.map((type) => <PieceArt key={type} type={type} color={side} size={size * 0.7} pieces={set} />)}</View>
          ))}
        </View>
      ))}
    </>
  );
}

const SECTIONS: Record<string, () => ReactNode> = {
  play: () => <Free fen={START} />,
  busy: () => <Free fen="r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1" />,
  passant: () => <Free fen="4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1" />,
  refuse: () => <Free fen="6k1/5ppp/8/8/8/3Q4/2B2PPP/6K1 w - - 0 1" accept={false} />,
  promote: () => <Free fen="1n5k/P6p/8/8/8/8/6pP/K6N w - - 0 1" />,
  tap: () => <TapLab />,
  collect: () => <CollectLab />,
  dim: () => <Free fen={START} showLegal={false} showCoordinates={false} />,
  check: () => <ChessBoard fen="4k3/8/8/8/7b/8/8/4K3 w - - 0 1" size={SIZE} mode="move" lastMove={{ from: 'd8', to: 'h4' }} glow={['f1', 'd2']} />,
  scene: () => (
    <ChessBoard
      fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" size={SIZE} mode="view" orientation="w"
      marks={[{ square: 'e5', color: 'red' }, { square: 'd5', color: 'gold' }, { square: 'c4', color: 'blue' }, { square: 'd4', color: 'green' }]}
      arrows={[{ from: 'f3', to: 'e5', color: 'gold' }, { from: 'c4', to: 'f7', color: 'red' }, { from: 'c6', to: 'd4', color: 'blue' }, { from: 'h2', to: 'h4', color: 'green' }]}
    />
  ),
  black: () => <Free fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1" orientation="b" />,
  inkwell: () => <Free fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" theme={INKWELL} pieces={EMBER} />,
  bone: () => <Free fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" theme={BONE} />,
  bot: () => <BotLab />,
  pieces: () => <PieceLab />,
};

export default function BoardLab() {
  const only = query.get('only');
  return Object.entries(SECTIONS)
    .filter(([name]) => !only || only.split(',').includes(name))
    .map(([name, Section]) => (
      <View key={name} style={{ gap: 8 }}>
        <Txt variant="name">{name}</Txt>
        <Section />
      </View>
    ));
}
