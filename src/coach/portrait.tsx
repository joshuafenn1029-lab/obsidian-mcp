import { memo, useMemo, type ComponentType } from 'react';
import { View } from 'react-native';
import { LAST_LESSON } from '../data/curriculum';
import { useProgress } from '../progression';
import { color } from '../theme';
import type { BossLook, BossPortraitId, Mood, Speaker } from '../types/lesson';
import { Arbiter } from './art/arbiter';
import { useBlows, type BlowProps } from './art/boss/blows';
import { Incipit } from './art/boss/incipit';
import { King } from './art/boss/king';
import { Murrow } from './art/boss/murrow';
import { Oktavia } from './art/boss/oktavia';
import { PieceBoss, type BossArtProps } from './art/boss/piece-boss';
import { Hobble } from './art/hobble';
import { Rig, Stage, type FigureProps } from './art/kit';
import { Nona } from './art/nona';
import { Pawnsalot } from './art/pawnsalot';
import { Swindle } from './art/swindle';

/** Once the last square is lit he is what he always said he was. */
function Coach(props: FigureProps) {
  const knighted = useProgress((s) => (s.lessons[LAST_LESSON]?.stars ?? 0) > 0);
  return <Pawnsalot {...props} knighted={knighted} />;
}

const CAST: Record<Exclude<Speaker, 'boss'>, ComponentType<FigureProps>> = { coach: Coach, arbiter: Arbiter, hobble: Hobble, swindle: Swindle, nona: Nona };

const WORLD_BOSSES: Record<BossPortraitId, ComponentType<BossArtProps>> = { murrow: Murrow, oktavia: Oktavia, incipit: Incipit, king: King };
const artFor = (look: BossLook) => (look.portrait ? WORLD_BOSSES[look.portrait] : PieceBoss);

/** World bosses are wider than any face, so beside a speech bubble they appear as a bust: middle of the picture, and how much closer. */
const BUSTS: Record<BossPortraitId, readonly [x: number, y: number, zoom: number]> = {
  murrow: [100, 104, 1.22], oktavia: [92, 58, 1.62], incipit: [101, 84, 1.34], king: [100, 86, 1.3],
};

const NOBODY: BossLook = { piece: 'p', skin: 'stone', hat: 'none' };
/** Screen readers hear names and words; the pictures would only get in the way. */
const DECORATION = { 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

export interface PortraitProps {
  who: Speaker;
  mood: Mood;
  /** Height in points. Portraits are as wide as they are tall. */
  size: number;
  talking?: boolean;
  /** Required when `who` is 'boss'. */
  look?: BossLook;
  /** No idle movement at all, for lists with many faces. */
  still?: boolean;
}

function BossPortrait({ look, mood, size, talking, still }: { look: BossLook; mood: Mood; size: number; talking: boolean; still: boolean }) {
  const blows = useBlows({ mood });
  const Art = artFor(look);
  const art = <Art look={look} mood={mood} blows={blows} talking={talking} still={still} />;
  if (!look.portrait) return <Stage size={size}>{art}</Stage>;
  const [x, y, zoom] = BUSTS[look.portrait];
  const k = size / 200;
  return (
    <View style={{ width: size, height: size, overflow: 'hidden', borderTopLeftRadius: size / 2, borderTopRightRadius: size / 2, borderBottomLeftRadius: size / 12, borderBottomRightRadius: size / 12, backgroundColor: color.soot }}>
      <Stage size={size}>
        <Rig style={{ transform: [{ translateX: (100 - x) * zoom * k }, { translateY: (100 - y) * zoom * k }, { scale: zoom }] }}>{art}</Rig>
      </Stage>
    </View>
  );
}

/** A character, alive: breathing, blinking, reacting to `mood`. */
export const Portrait = memo(function Portrait({ who, mood, size, talking = false, look, still = false }: PortraitProps) {
  if (who === 'boss') return <View {...DECORATION}><BossPortrait look={look ?? NOBODY} mood={mood} size={size} talking={talking} still={still} /></View>;
  const Figure = CAST[who];
  return <View {...DECORATION}><Stage size={size}><Figure mood={mood} talking={talking} still={still} /></Stage></View>;
});

export interface BossFigureProps {
  look: BossLook;
  size: number;
  mood?: Mood;
  /** Goes up by one each time it is hit, and each time it strikes. */
  hits?: number;
  strikes?: number;
  secondPhase?: boolean;
  /** 0 to 1: how far its attack has wound up. A shared value works too, and saves a render per tick. */
  windup?: BlowProps['windup'];
  toppled?: boolean;
  /** While its speech bubble is on screen. */
  talking?: boolean;
}

/** The boss at full size, for the fight. Attacks, glows and falls may reach a third of `size` past the box. */
export function BossFigure({ look, size, mood = 'determined', talking = false, ...fight }: BossFigureProps) {
  const blows = useBlows({ mood, ...fight });
  const { piece, skin, hat, portrait } = look;
  const steady = useMemo((): BossLook => ({ piece, skin, hat, portrait }), [piece, skin, hat, portrait]);
  const Art = artFor(look);
  return <View {...DECORATION}><Stage size={size}><Art look={steady} mood={blows.mood} blows={blows} talking={talking} arena /></Stage></View>;
}
