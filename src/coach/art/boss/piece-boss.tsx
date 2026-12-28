/** Any piece, any material, any hat. */
import { memo, useMemo } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, Ellipse, Path } from 'react-native-svg';
import type { BossHat, BossLook, BossSkin, Mood } from '../../../types/lesson';
import { Brows, Eyes, Mouth, Pupils, type EyeSpot } from '../face';
import { Fade, Glow, Ink, Rig, SPRY, Solid, blink, chatter, glance, useCanvas, useInkId, useKick, usePulse, useTalk, wave, type Frame } from '../kit';
import type { Blows } from './blows';
import { Arm, BODIES, BehindHead, HeadDetail, TorsoDetail, type Body } from './bodies';
import { BladeHalo } from './blades';
import { Finial, Flames, HatBack, HatFront, HatMask, covers, topOf } from './hats';
import { Drips, Marks, SKINS, Shed, roused, type Skin } from './skins';

const FLASH = '#FFF3DC';

interface PartProps {
  look: BossLook;
  skin: Skin;
}

const outline = (look: BossLook, body: Body) => (covers(look.hat, look.piece) && body.under ? body.under : body.head);

const TORSO_FRAME: Frame = [10, 56, 180, 150];
const HEAD_FRAME: Frame = [8, 8, 158, 122];
/** Room for the tallest hat without a canvas that is mostly air. */
const dressedFrame = (look: BossLook): Frame => {
  const top = Math.min(-4, topOf(BODIES[look.piece], look.hat, look.piece) - 14);
  return [-20, top, 240, 170 - top];
};

const Torso = memo(function Torso({ look, skin }: PartProps) {
  const id = useInkId();
  const body = BODIES[look.piece];
  const fill = `url(#${id})`;
  return (
    <Ink frame={TORSO_FRAME}>
      <Defs><Fade id={id} tone={skin} from={24} to={196} /></Defs>
      {body.behind && <Solid d={body.behind} fill={skin.deep} rim={skin.rim} light={2.2} />}
      <Solid d={body.torso} fill={fill} rim={skin.rim} light={2.4} />
      <Solid d={body.foot} fill={fill} rim={skin.rim} light={2.4} />
      <Marks skin={look.skin} inside={`${body.torso}${body.foot}`} />
      <TorsoDetail piece={look.piece} skin={skin} fill={fill} />
      <Drips skin={look.skin} />
    </Ink>
  );
});

const Head = memo(function Head({ look, skin }: PartProps) {
  const id = useInkId();
  const body = BODIES[look.piece];
  const fill = `url(#${id})`;
  const head = outline(look, body);
  const hat = { hat: look.hat, body, piece: look.piece, skin: look.skin } as const;
  return (
    <Ink frame={dressedFrame(look)}>
      <Defs><Fade id={id} tone={skin} from={20} to={170} /></Defs>
      <HatBack {...hat} />
      <BehindHead piece={look.piece} skin={skin} fill={fill} covered={covers(look.hat, look.piece)} />
      <Solid d={head} fill={fill} rim={skin.rim} light={2.6} />
      <Marks skin={look.skin} inside={head} />
      <HeadDetail piece={look.piece} skin={skin} />
      <Finial {...hat} />
      <HatMask {...hat} />
    </Ink>
  );
});

const Litter = memo(function Litter({ skin }: { skin: BossSkin }) {
  return <Ink frame={[0, 0, 200, 206]}><Shed skin={skin} /></Ink>;
});

const Hat = memo(function Hat({ look }: { look: BossLook }) {
  return <Ink frame={dressedFrame(look)}><HatFront hat={look.hat} body={BODIES[look.piece]} piece={look.piece} skin={look.skin} /></Ink>;
});

const Lit = memo(function Lit({ look }: { look: BossLook }) {
  return <Ink frame={dressedFrame(look)}><Flames body={BODIES[look.piece]} /></Ink>;
});

const Limb = memo(function Limb({ look, skin }: PartProps) {
  const id = useInkId();
  return (
    <Ink frame={BODIES[look.piece].arm.frame}>
      <Defs><Fade id={id} tone={skin} from={90} to={190} /></Defs>
      <Arm piece={look.piece} skin={skin} fill={`url(#${id})`} />
    </Ink>
  );
});

const Blank = memo(function Blank({ d, frame }: { d: string; frame: Frame }) {
  return <Ink frame={frame}><Path d={d} fill={FLASH} /></Ink>;
});

/** The green baize on the bottom, which nobody sees until he is lying down. */
const Felt = memo(function Felt() {
  return <Ink frame={[20, 184, 160, 26]}><Ellipse cx={100} cy={197} rx={65} ry={9} fill="#2F6A4F" stroke="#8FD0B0" strokeWidth={1.4} /></Ink>;
});

const Aura = memo(function Aura({ color }: { color: string }) {
  const id = useInkId();
  return (
    <Ink frame={[-40, -40, 280, 280]}>
      <Defs><Glow id={id} at={[100, 100]} r={136} color={color} strength={0.6} /></Defs>
      <Circle cx={100} cy={100} r={136} fill={`url(#${id})`} />
    </Ink>
  );
});

const Embers = memo(function Embers() {
  return (
    <Ink frame={[-20, -40, 240, 250]}>
      <Path d="M18 150L22 138L26 150L22 158ZM176 126L180 112L184 126L180 134ZM30 74L33 64L36 74L33 80ZM166 60L169 50L172 60L169 66ZM58 14L61 6L64 14L61 20ZM140 8L143 -2L146 8L143 14Z" fill="#FF8A3D" />
    </Ink>
  );
});

/** Hats that come off when their owner goes over. */
const LOOSE: readonly BossHat[] = ['crown', 'pointed-hat', 'top-hat', 'jester-cap', 'laurel'];

export interface BossArtProps {
  look: BossLook;
  mood: Mood;
  blows: Blows;
  talking?: boolean;
  still?: boolean;
  /** Fight extras: the wind-up dial and the shadow on the floor. */
  arena?: boolean;
}

/** Turning a figure over its lower right corner and sliding it back leaves it lying in the middle of its box. */
export const FALL = { origin: [160, 196], slide: -132, angle: 90 } as const;

export const PieceBoss = memo(function PieceBoss({ look, mood, blows, talking = false, still = false, arena = false }: BossArtProps) {
  const { k } = useCanvas();
  const { hit, flash, strike, wind, rage, down } = blows;
  const body = BODIES[look.piece];
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, SPRY, still);
  const raging = arena && blows.angry;
  const skin = useMemo(() => (raging ? roused(SKINS[look.skin]) : SKINS[look.skin]), [look.skin, raging]);
  const fit = Math.min(1, 190 / (196 - topOf(body, look.hat, look.piece)));
  const helm = look.hat === 'bucket-helm';
  const eyes = useMemo((): readonly EyeSpot[] => {
    if (look.hat === 'bucket-helm') return body.eyes.map((eye) => ({ ...eye, r: eye.r * 0.82 }));
    return look.hat === 'eyepatch' ? body.eyes.slice(0, 1) : body.eyes;
  }, [body, look.hat]);
  const { raise, lift, slam } = body.arm;
  const loose = LOOSE.includes(look.hat);

  const fall = useAnimatedStyle(() => ({ transform: [{ translateX: FALL.slide * down.value * fit * k }, { rotate: `${down.value * FALL.angle}deg` }] }));
  const root = useAnimatedStyle(() => {
    const tremble = Math.max(0, wind.value - 0.62) * 2.6 * wave(pulse, 0.125);
    return {
      transform: [
        { translateX: (hit.value * 9 + tremble * 1.6) * k },
        { translateY: (strike.value * 15 - wind.value * 5) * k },
        { rotate: `${hit.value * 7 - wind.value * 5 + strike.value * 3 + wave(pulse, 8) * 0.7}deg` },
        { scaleX: fit * (1 - hit.value * 0.06 + strike.value * 0.14 + rage.value * 0.03) },
        { scaleY: fit * (1 + wave(pulse, 4) * 0.012 + strike.value * 0.14 + wind.value * 0.03 + rage.value * 0.03) },
      ],
    };
  });
  const head = useAnimatedStyle(() => ({
    transform: [
      { translateY: (wave(pulse, 4, 0.12) * 1.3 - talk.value * chatter(pulse) * 2.6 - wind.value * 2 + strike.value * 5) * k },
      { rotate: `${wave(pulse, 6, 0.2) * 1.4 + talk.value * wave(pulse, 1.5) * 1.8 - hit.value * 10 - kick.value * 7 + down.value * 7}deg` },
    ],
  }));
  const arm = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift * Math.max(wind.value, -strike.value * 1.6) * k },
      { rotate: `${raise * Math.max(wind.value, -strike.value * 1.6) + slam * Math.max(0, strike.value) + wave(pulse, 4, 0.3) * 1.6}deg` },
    ],
  }));
  const hat = useAnimatedStyle(() => {
    const off = loose ? Math.min(1, Math.max(0, down.value - 0.72) * 3.6) : 0;
    return { transform: [{ translateX: (off * 12 - hit.value * 3) * k }, { translateY: (-off * 26 - Math.abs(hit.value) * 7) * k }, { rotate: `${off * 34 - hit.value * 9}deg` }] };
  });
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const gaze = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2 * k }] }));
  const mouth = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + talk.value * (chatter(pulse) * 0.7 - 0.25) }] }));
  const white = useAnimatedStyle(() => ({ opacity: flash.value }));
  const candle = useAnimatedStyle(() => ({ opacity: (1 - down.value) * (0.92 + wave(pulse, 3) * 0.08), transform: [{ rotate: `${wave(pulse, 4, 0.2) * 0.8}deg` }, { scaleY: 1 + wave(pulse, 3, 0.1) * 0.03 }] }));
  const aura = useAnimatedStyle(() => ({ opacity: Math.min(1, rage.value * (0.6 + wave(pulse, 3) * 0.12) + wind.value * wind.value * 0.7) * (1 - down.value), transform: [{ scale: 0.92 + wind.value * 0.12 + rage.value * 0.05 }] }));
  const sparks = useAnimatedStyle(() => ({ opacity: rage.value * (0.55 + wave(pulse, 2) * 0.35) * (1 - down.value), transform: [{ translateY: wave(pulse, 4, 0.1) * 8 * k }] }));
  const felt = useAnimatedStyle(() => ({ opacity: down.value > 0.3 ? 1 : 0 }));
  const shade = useAnimatedStyle(() => ({ opacity: 0.55 + down.value * 0.1, transform: [{ scaleX: 1 + down.value * 0.28 }] }));

  const frontMouth = look.hat !== 'bucket-helm';
  const headArt = outline(look, body);
  return (
    <>
      {arena && <Rig origin={[100, 100]} style={aura}><Aura color={raging ? '#FF4A22' : skin.glow} /></Rig>}
      {arena && <BladeHalo blows={blows} pulse={pulse} />}
      {arena && <Rig origin={[100, 197]} style={shade}><Ink frame={[0, 186, 200, 24]}><Ellipse cx={100} cy={198} rx={84} ry={7} fill="#000000" opacity={0.6} /></Ink></Rig>}
      <Litter skin={look.skin} />
      <Rig origin={FALL.origin} style={fall}>
        <Rig origin={[100, 196]} style={root}>
          <Rig style={felt}><Felt /></Rig>
          {look.piece === 'b' || look.piece === 'k' ? <Rig origin={body.arm.at} style={arm}><Limb look={look} skin={skin} /></Rig> : null}
          <Torso look={look} skin={skin} />
          <Rig style={white}><Blank d={`${body.torso}${body.foot}`} frame={TORSO_FRAME} /></Rig>
          <Rig origin={body.neck} style={head}>
            <Head look={look} skin={skin} />
            <Rig origin={[100, body.eyes[0]!.y]} style={lids}>
              <Eyes mood={mood} eyes={eyes} color={skin.eye} glow={skin.glow} halo={2.3} />
              <Rig style={gaze}><Pupils mood={mood} eyes={eyes} color={skin.pupil} size={0.4} /></Rig>
            </Rig>
            {!helm && <Brows mood={mood} eyes={body.eyes} color={skin.rim} weight={look.hat === 'moustache' ? 0.7 : 0.42} />}
            {frontMouth && <Rig origin={[body.mouth.x, body.mouth.y]} style={mouth}><Mouth mood={mood} at={body.mouth} color={skin.rim} inside={skin.deep} teeth={skin.eye} weight={0.2} /></Rig>}
            <Rig origin={[body.hat.x, body.hat.y]} style={hat}><Hat look={look} /></Rig>
            {look.hat === 'candles' && <Rig origin={[body.hat.x, body.hat.y]} style={candle}><Lit look={look} /></Rig>}
            <Rig style={white}><Blank d={headArt} frame={HEAD_FRAME} /></Rig>
          </Rig>
          {look.piece === 'b' || look.piece === 'k' ? null : <Rig origin={body.arm.at} style={arm}><Limb look={look} skin={skin} /></Rig>}
        </Rig>
      </Rig>
      {arena && <Rig style={sparks}><Embers /></Rig>}
    </>
  );
});
