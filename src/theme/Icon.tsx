/**
 * Every icon the app uses. Lucide icons are imported one by one because its root module pulls in thousands.
 * 'lantern' and 'tempi' are our own. Need another? Ask the Lead.
 */
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Bird from 'lucide-react-native/icons/bird';
import BookOpen from 'lucide-react-native/icons/book-open';
import Castle from 'lucide-react-native/icons/castle';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import Coffee from 'lucide-react-native/icons/coffee';
import Compass from 'lucide-react-native/icons/compass';
import Crosshair from 'lucide-react-native/icons/crosshair';
import Crown from 'lucide-react-native/icons/crown';
import Droplet from 'lucide-react-native/icons/droplet';
import Eye from 'lucide-react-native/icons/eye';
import Feather from 'lucide-react-native/icons/feather';
import Flag from 'lucide-react-native/icons/flag';
import Footprints from 'lucide-react-native/icons/footprints';
import Ghost from 'lucide-react-native/icons/ghost';
import GitFork from 'lucide-react-native/icons/git-fork';
import Grid3x3 from 'lucide-react-native/icons/grid-3x3';
import Heart from 'lucide-react-native/icons/heart';
import HeartCrack from 'lucide-react-native/icons/heart-crack';
import Info from 'lucide-react-native/icons/info';
import KeyRound from 'lucide-react-native/icons/key-round';
import Layers from 'lucide-react-native/icons/layers';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import Link from 'lucide-react-native/icons/link';
import Lock from 'lucide-react-native/icons/lock';
import MailOpen from 'lucide-react-native/icons/mail-open';
import Map from 'lucide-react-native/icons/map';
import Move from 'lucide-react-native/icons/move';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Puzzle from 'lucide-react-native/icons/puzzle';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import ScrollText from 'lucide-react-native/icons/scroll-text';
import Settings from 'lucide-react-native/icons/settings';
import Shield from 'lucide-react-native/icons/shield';
import Shuffle from 'lucide-react-native/icons/shuffle';
import Skull from 'lucide-react-native/icons/skull';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Split from 'lucide-react-native/icons/split';
import Star from 'lucide-react-native/icons/star';
import Store from 'lucide-react-native/icons/store';
import Swords from 'lucide-react-native/icons/swords';
import Target from 'lucide-react-native/icons/target';
import Timer from 'lucide-react-native/icons/timer';
import TimerOff from 'lucide-react-native/icons/timer-off';
import Trophy from 'lucide-react-native/icons/trophy';
import Undo2 from 'lucide-react-native/icons/undo-2';
import UserRound from 'lucide-react-native/icons/user-round';
import Vibrate from 'lucide-react-native/icons/vibrate';
import Volume2 from 'lucide-react-native/icons/volume-2';
import VolumeX from 'lucide-react-native/icons/volume-x';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';
import ChessPawn from 'lucide-react-native/icons/chess-pawn';
import ChessKnight from 'lucide-react-native/icons/chess-knight';
import ChessBishop from 'lucide-react-native/icons/chess-bishop';
import ChessRook from 'lucide-react-native/icons/chess-rook';
import ChessQueen from 'lucide-react-native/icons/chess-queen';
import ChessKing from 'lucide-react-native/icons/chess-king';
import type { ComponentType } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { color as palette } from './tokens';

const LUCIDE = {
  'arrow-up': ArrowUp,
  'badge-check': BadgeCheck,
  bird: Bird,
  'book-open': BookOpen,
  castle: Castle,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'circle-question-mark': CircleQuestionMark,
  coffee: Coffee,
  compass: Compass,
  crosshair: Crosshair,
  crown: Crown,
  droplet: Droplet,
  eye: Eye,
  feather: Feather,
  flag: Flag,
  footprints: Footprints,
  ghost: Ghost,
  'git-fork': GitFork,
  'grid-3x3': Grid3x3,
  heart: Heart,
  'heart-crack': HeartCrack,
  info: Info,
  'key-round': KeyRound,
  layers: Layers,
  lightbulb: Lightbulb,
  link: Link,
  lock: Lock,
  'mail-open': MailOpen,
  map: Map,
  move: Move,
  pause: Pause,
  play: Play,
  puzzle: Puzzle,
  'rotate-ccw': RotateCcw,
  'scroll-text': ScrollText,
  settings: Settings,
  shield: Shield,
  shuffle: Shuffle,
  skull: Skull,
  sparkles: Sparkles,
  split: Split,
  star: Star,
  store: Store,
  swords: Swords,
  target: Target,
  timer: Timer,
  'timer-off': TimerOff,
  trophy: Trophy,
  'undo-2': Undo2,
  'user-round': UserRound,
  vibrate: Vibrate,
  'volume-2': Volume2,
  'volume-x': VolumeX,
  x: X,
  zap: Zap,
  'chess-pawn': ChessPawn,
  'chess-knight': ChessKnight,
  'chess-bishop': ChessBishop,
  'chess-rook': ChessRook,
  'chess-queen': ChessQueen,
  'chess-king': ChessKing,
};

export type IconName = keyof typeof LUCIDE | 'lantern' | 'tempi';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  /** Fills the shape as well as outlining it. */
  filled?: boolean;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, color = palette.bone, filled = false, strokeWidth = 2 }: IconProps) {
  if (name === 'lantern') return <Lantern size={size} color={color} filled={filled} strokeWidth={strokeWidth} />;
  if (name === 'tempi') return <Tempi size={size} color={color} filled={filled} strokeWidth={strokeWidth} />;
  const Glyph = LUCIDE[name] as ComponentType<{ size: number; color: string; fill: string; strokeWidth: number }>;
  return <Glyph size={size} color={color} fill={filled ? color : 'none'} strokeWidth={strokeWidth} />;
}

type OwnGlyph = Required<Omit<IconProps, 'name'>>;

/** A hand lantern. Filled means lit. */
function Lantern({ size, color, filled, strokeWidth }: OwnGlyph) {
  const line = { stroke: color, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M8.5 6.5a3.5 3.5 0 0 1 7 0" {...line} />
      <Path d="M6.5 7h11M7.5 7l-1 11h11l-1-11M6 21h12M8 18v3M16 18v3" {...line} />
      <Path d="M12 10c1.6 1.7 2.1 2.7 2.1 3.7a2.1 2.1 0 0 1-4.2 0c0-1 .5-2 2.1-3.7z" {...line} strokeWidth={strokeWidth * 0.8} fill={filled ? color : 'none'} />
    </Svg>
  );
}

/** The coin of the realm. A tempo is one step forward, so that is what is stamped on it. */
function Tempi({ size, color, filled, strokeWidth }: OwnGlyph) {
  const stamp = filled ? palette.lampblack : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={strokeWidth} fill={filled ? color : 'none'} />
      <Path d="M8 11.500l4-4 4 4M8 16.500l4-4 4 4" stroke={stamp} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
