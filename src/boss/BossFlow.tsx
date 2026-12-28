import { useEffect, useState } from 'react';
import { BossFigure } from '../coach';
import { useProgress } from '../progression';
import type { Lesson } from '../types/lesson';
import { Door } from './Door';
import { FightScene } from './FightScene';
import type { Fight } from './fight';

export interface BossFlowProps {
  lesson: Lesson;
  /** Skips the door and starts here. Only the lab uses it. */
  start?: Fight;
  onWon: () => void;
  onLeave: () => void;
}

/** The door, and what is behind it. */
export function BossFlow({ lesson: { number, world, boss: battle }, start, onWon, onLeave }: BossFlowProps) {
  const [inside, setInside] = useState(start !== undefined);
  const timers = useProgress((s) => s.settings.timers);
  const tempi = useProgress((s) => s.tempi);
  const dropped = useProgress((s) => s.dropped);
  const falls = useProgress((s) => s.lessons[number]?.falls ?? 0);
  const newcomer = useProgress((s) => s.totalFalls === 0 && !Object.values(s.lessons).some((record) => record.clears > 0));

  useEffect(() => {
    useProgress.getState().begin(number);
    // However the screen closes, the visit is over.
    return () => useProgress.getState().leave();
  }, [number]);

  if (inside) {
    // Whoever comes back to try again has heard the speech.
    return <FightScene battle={battle} world={world} timers={timers} greeting={!start && falls === 0} newcomer={!start && newcomer} start={start} onWon={onWon} onLeave={onLeave} />;
  }
  return (
    <Door battle={battle} world={world} falls={falls} carried={tempi} lying={dropped?.lesson === number ? dropped.amount : 0} timers={timers} onOpen={() => setInside(true)} onLeave={onLeave}>
      {(size) => <BossFigure look={battle.look} size={size} />}
    </Door>
  );
}
