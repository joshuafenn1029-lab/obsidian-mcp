/** Runs a fight: times the blows, tells the store what they cost, and keeps track of what is on stage. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { juice } from '../audio';
import { useCalm, useProgress } from '../progression';
import type { BossBattle, BossRound } from '../types/lesson';
import type { Force } from './Impact';
import { damageOf, fightReducer, roundOf, speedOf, startFight, windupScale, type Fight, type FightEvent } from './fight';
import { dealer } from './lines';
import { useForeground } from './useForeground';
import { useWindup, type Windup } from './useWindup';

/** From the first twitch of the boss's arm to the moment it lands. */
export const LUNGE = 230;
/** From the player's last move to the boss feeling it, so the piece is seen to land first. */
export const LANDING = 260;
/** A moment to watch the health go before anybody speaks. */
export const AFTERMATH = 480;
const GOING_DOWN = 900;
const CRUMBLING = 2100;
/** When a falling boss hits the floor. */
const FLOOR = 1180;
const FALLS_BEFORE_CHALK = 3;

export type Act =
  /** The boss says its piece, and before anyone's first fight ever the coach explains how this works. */
  | 'greeting' | 'primer'
  | 'fight'
  /** The second phase announces itself, then speaks. */
  | 'phase' | 'phase-talk'
  /** The last blow has landed; the big moment; and what it cost. */
  | 'going-down' | 'toppled' | 'fallen'
  /** The boss falls, has its last words, and the big moment. */
  | 'crumbling' | 'last-words' | 'victory'
  /** The player walked out. */
  | 'left';

/** What is said after a blow. */
export interface Note {
  id: number;
  /** One line from the boss. */
  bark: string;
  /** Why the answer was right or wrong. Without one there is nothing to read, so the note leaves by itself. */
  text?: string;
  good: boolean;
  xp?: number;
  critical?: boolean;
  /** The boss healed, and a round comes back for it. */
  mended?: boolean;
}

export interface Toll {
  dropped: number;
  lost: number;
  falls: number;
}

export interface FightProps {
  battle: BossBattle;
  timers: boolean;
  /** What comes before the first round. */
  greeting: boolean;
  primer: boolean;
  /** How things stand when the curtain rises. Only the lab and the tests use it. */
  start?: Fight;
  /** A blow lands: shake the screen. */
  onImpact: (force: Force) => void;
  /** The boss is down and everything has been said. */
  onWon: () => void;
  onLeave: () => void;
}

export interface FightRun {
  fight: Fight;
  act: Act;
  round: BossRound;
  bossName: string;
  /** One more hit and the player is down. */
  danger: boolean;
  /** The first hint lies on the floor this time. */
  chalk: boolean;
  /** Strikes begun, which is a moment before they land. */
  lunges: number;
  windup: Windup;
  /** The player may touch the board. */
  thinking: boolean;
  note: Note | null;
  /** A word from the coach in the middle of a line. */
  aside: string | null;
  toll: Toll;
  /** There is a fight to leave. */
  fighting: boolean;
  asking: boolean;

  mistake: (text: string) => void;
  solved: (info: { firstTry: boolean; text: string }) => void;
  say: (text: string) => void;
  drink: () => void;
  /** Done reading the note. */
  goOn: () => void;
  /** The big moment or the talk on stage is over. */
  nextAct: () => void;
  retry: () => void;
  ask: (asking: boolean) => void;
  /** Walks out in the middle, which counts as a fall. */
  flee: () => void;
}

export function useFight({ battle, timers, greeting, primer, start, onImpact, onWon, onLeave }: FightProps): FightRun {
  const calm = useCalm();
  const foreground = useForeground();

  // The rules answer at once, so a handler can see what its own blow did.
  const latest = useRef<Fight | null>(null);
  latest.current ??= start ?? startFight(battle);
  const [fight, setFight] = useState(latest.current);
  const play = useCallback((event: FightEvent): Fight => {
    latest.current = fightReducer(latest.current!, event);
    setFight(latest.current);
    return latest.current;
  }, []);

  const [act, setAct] = useState<Act>(greeting ? 'greeting' : primer ? 'primer' : 'fight');
  const [note, setNote] = useState<Note | null>(null);
  const [aside, setAside] = useState<string | null>(null);
  /** A blow is in the air. Nothing else may happen until it has landed and been talked about. */
  const [holding, setHolding] = useState(false);
  const inAir = useRef(false);
  const hold = (on: boolean) => {
    inAir.current = on;
    setHolding(on);
  };
  const [asking, setAsking] = useState(false);
  /** Won, lost or left. Set at once, so that a second tap cannot lose the same fight twice. */
  const over = useRef(false);
  const [lunges, setLunges] = useState(fight.strikes);
  const [toll, setToll] = useState<Toll>({ dropped: 0, lost: 0, falls: 0 });
  const [chalk, setChalk] = useState(() => fallsSoFar() >= FALLS_BEFORE_CHALK);
  const taunt = useMemo(() => dealer(battle.taunts), [battle]);
  const ouch = useMemo(() => dealer(battle.ouches), [battle]);
  const notes = useRef(0);

  const clocks = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const running = clocks.current;
    return () => running.forEach(clearTimeout);
  }, []);
  const after = (ms: number, run: () => void) => {
    const clock = setTimeout(() => {
      clocks.current.delete(clock);
      run();
    }, ms);
    clocks.current.add(clock);
  };
  /** The same, for things that make no sense any more once the fight is over. */
  const inFight = (ms: number, run: () => void) => after(ms, () => {
    if (!over.current) run();
  });

  const fighting = act === 'fight' || act === 'phase' || act === 'phase-talk';
  const thinking = act === 'fight' && fight.stage === 'round' && !note && !holding && !asking;
  const windup = useWindup({
    id: fight.attempt * 1000 + fight.windup,
    duration: battle.windup * 1000 * windupScale(fight),
    running: timers && thinking && !aside && foreground,
    onFull: () => strike({ type: 'windup-full' }),
  });
  const level = () => (timers ? windup.read() : 0);

  function strike(event: FightEvent, reply?: string) {
    if (inAir.current) return;
    hold(true);
    setAside(null);
    setLunges((n) => n + 1);
    inFight(calm ? 0 : LUNGE, () => {
      const { stage, blow } = play(event);
      juice('boss-strike');
      onImpact('strike');
      if (event.type === 'mistake') useProgress.getState().stumble();
      if (stage === 'fallen') {
        end('going-down');
        setToll(useProgress.getState().fallToBoss());
        after(calm ? 0 : GOING_DOWN, () => setAct('toppled'));
        return;
      }
      speak({ bark: taunt(), text: reply, good: false, mended: blow?.kind === 'strike' && blow.mended });
    });
  }

  const solved = (info: { firstTry: boolean; text: string }) => {
    if (!thinking || inAir.current) return;
    const round = battle.rounds[roundOf(fight)]!;
    const event: FightEvent = { type: 'solve', firstTry: info.firstTry, windup: level() };
    hold(true);
    setAside(null);
    inFight(calm ? 0 : LANDING, () => {
      const next = play(event);
      const critical = next.blow?.kind === 'hit' && next.blow.critical;
      const { xp } = useProgress.getState().solve({ difficulty: round.difficulty, firstTry: info.firstTry, hintsUsed: 0, critical });
      juice(critical ? 'boss-critical' : 'boss-hit');
      onImpact(critical ? 'critical' : 'hit');
      if (next.stage === 'won') {
        // Paid at once, so nothing that happens during the ceremony can take it away.
        useProgress.getState().winBoss(timers ? speedOf(next) : 0);
        end('crumbling');
        after(calm ? 0 : FLOOR, () => {
          juice('capture');
          onImpact('thud');
        });
        after(calm ? 400 : CRUMBLING, () => setAct('last-words'));
        return;
      }
      speak({ bark: ouch(), text: info.text, good: true, xp, critical });
    });
  };

  /** It is over, so there is nothing left to leave either. */
  const end = (how: Act) => {
    over.current = true;
    hold(false);
    setAsking(false);
    setAct(how);
  };

  /** Everything stands still until the note is read. */
  const speak = (words: Omit<Note, 'id'>) => inFight(calm ? 0 : AFTERMATH, () => {
    hold(false);
    setNote({ id: ++notes.current, ...words });
  });

  useEffect(() => {
    if (!aside) return;
    const timer = setTimeout(() => setAside(null), 1400 + aside.length * 24);
    return () => clearTimeout(timer);
  }, [aside]);

  const goOn = () => {
    setNote(null);
    if (latest.current!.stage === 'hit' && play({ type: 'next' }).stage === 'phase') setAct('phase');
  };

  const nextAct = () => {
    switch (act) {
      case 'greeting': setAct(primer ? 'primer' : 'fight'); break;
      case 'primer': setAct('fight'); break;
      case 'phase': setAct('phase-talk'); break;
      case 'phase-talk':
        play({ type: 'next' });
        setAct('fight');
        break;
      case 'toppled': setAct('fallen'); break;
      case 'last-words': setAct('victory'); break;
      case 'victory': onWon(); break;
      default: break;
    }
  };

  return {
    fight, act, chalk, lunges, windup, thinking, note, aside, toll, fighting, asking,
    round: battle.rounds[roundOf(fight)]!,
    bossName: (fight.secondPhase && battle.secondPhase?.name) || battle.name,
    danger: fight.health > 0 && fight.health <= damageOf(fight),
    mistake: (text) => {
      if (thinking) strike({ type: 'mistake', windup: level() }, text);
    },
    solved,
    say: setAside,
    drink: () => {
      const before = latest.current;
      if (play({ type: 'tea' }) !== before) juice('tea');
    },
    goOn,
    nextAct,
    retry: () => {
      over.current = false;
      setLunges(0);
      setChalk(fallsSoFar() >= FALLS_BEFORE_CHALK);
      play({ type: 'retry' });
      setAct('fight');
    },
    ask: (on) => setAsking(on && fighting),
    flee: () => {
      if (over.current) return;
      end('left');
      useProgress.getState().fallToBoss();
      onLeave();
    },
  };
}

function fallsSoFar(): number {
  const { session, lessons } = useProgress.getState();
  return session ? (lessons[session.lesson]?.falls ?? 0) : 0;
}
