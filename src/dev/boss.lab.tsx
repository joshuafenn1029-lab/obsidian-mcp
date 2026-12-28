/** Development only: open http://localhost:8081/?lab=boss, or one scene directly with &scene=murrow-late */
import { useState, type ReactNode } from 'react';
import { Modal, View } from 'react-native';
import { BossFlow } from '../boss/BossFlow';
import { Door } from '../boss/Door';
import { Fallen } from '../boss/Fallen';
import { fightReducer, startFight, type Fight } from '../boss/fight';
import { BossFigure } from '../coach';
import { Button } from '../components';
import { loadLesson } from '../data/lessons';
import { bossRules, useProgress } from '../progression';
import { Txt } from '../theme';
import type { BossBattle, BossPortraitId, BossRound, BossTier, BossTrait, Lesson, WorldId } from '../types/lesson';

const sample = loadLesson(0)!;
const isRound = (step: Lesson['steps'][number]): step is BossRound => step.type === 'puzzle' || step.type === 'tap' || step.type === 'quiz';
const pool: BossRound[] = [...sample.boss.rounds, ...sample.steps.filter(isRound)];
const quiz = pool.find((round) => round.type === 'quiz')!;

/** Rounds that ask more of the layout than any lesson should. */
const wordy: BossRound = { ...quiz, id: 'wordy', prompt: 'She has landed on h7 and he has nowhere to look. Read the board again, slowly this time, and say what this is called.' };
const crowded: BossRound = { ...quiz, id: 'crowded', options: [...quiz.options, { text: 'A misunderstanding between neighbours', correct: false, reply: 'It is that as well. But the bishop on c2 guards h7, he cannot run, nobody can step in between, and so there is a better word.' }] };

interface Change extends Partial<BossBattle> {
  tier: BossTier;
}
function battle({ tier, ...change }: Change): BossBattle {
  const { rounds } = bossRules(tier);
  return { ...sample.boss, tier, secondPhase: undefined, rounds: Array.from({ length: rounds }, (_, i) => ({ ...pool[i % pool.length]!, id: `round-${i}` })), ...change };
}
const second = (title: string, name?: string): BossBattle['secondPhase'] => ({
  name, title,
  lines: [
    { speaker: 'boss', mood: 'determined', text: 'Enough. I have been patient for a thousand years, and it did nothing for me.' },
    { speaker: 'coach', mood: 'shocked', text: 'He was holding back. I had assumed that was simply his face.' },
  ],
});

const WORLD_BOSSES: Record<BossPortraitId, [name: string, title: string, world: WorldId, trait: BossTrait, late: string | undefined, look: BossBattle['look']]> = {
  murrow: ['Murrow', 'The Walled-In', 'beginner-dungeon', 'mends', 'Murrow, Unwalled', { piece: 'r', skin: 'stone', hat: 'none', portrait: 'murrow' }],
  oktavia: ['Oktavia', 'Of the Eight Steps', 'tactical-arena', 'hastens', undefined, { piece: 'n', skin: 'bone', hat: 'none', portrait: 'oktavia' }],
  incipit: ['Magister Incipit', 'The Opening Wizard', 'opening-wizard', 'dims', undefined, { piece: 'b', skin: 'ink', hat: 'pointed-hat', portrait: 'incipit' }],
  king: ['The King Who Adjourned', 'He Knew the Move', 'grandmaster-citadel', 'hastens', 'Zeitnot', { piece: 'k', skin: 'moonlit', hat: 'crown', portrait: 'king' }],
};
const world = (id: BossPortraitId): Lesson => {
  const [name, title, place, trait, late, look] = WORLD_BOSSES[id];
  return { ...sample, world: place, boss: battle({ tier: 'world', name, title, trait, look, secondPhase: second('Out of time', late) }) };
};
const elite = (change: Partial<BossBattle> = {}): Lesson => ({
  ...sample, world: 'tactical-arena',
  boss: battle({ tier: 'elite', name: 'The Bodyguard\'s Bodyguard', title: 'It Goes Up Quite High', trait: 'mends', look: { piece: 'p', skin: 'bone', hat: 'eyepatch' }, secondPhase: second('Off duty'), ...change }),
});

/** A fight with some rounds won and some blows taken. */
function midway(lesson: Lesson, won: number, struck = 0): Fight {
  let fight = startFight(lesson.boss);
  for (let i = 0; i < won; i++) {
    fight = fightReducer(fightReducer(fight, { type: 'solve', firstTry: true, windup: 0.2 }), { type: 'next' });
    if (fight.stage === 'phase' && i < won - 1) fight = fightReducer(fight, { type: 'next' });
  }
  if (fight.stage === 'phase') fight = fightReducer(fight, { type: 'next' });
  for (let i = 0; i < struck; i++) fight = fightReducer(fight, { type: 'mistake', windup: 0.2 });
  return fight;
}

const quiet = () => {};
const door = ({ boss, world: place }: Lesson, falls = 0, carried = 0, lying = 0) => (
  <Door battle={boss} world={place} falls={falls} carried={carried} lying={lying} timers onOpen={quiet} onLeave={quiet}>{(size) => <BossFigure look={boss.look} size={size} />}</Door>
);
const fallen = ({ boss, world: place }: Lesson, dropped: number, lost: number, falls: number, late = false) => (
  <Fallen battle={boss} bossName={(late && boss.secondPhase?.name) || boss.name} world={place} secondPhase={late} toll={{ dropped, lost, falls }} shown onRetry={quiet} onLeave={quiet} />
);
const only = (round: BossRound): Lesson => ({ ...sample, boss: { ...sample.boss, rounds: [round, round, round] } });

export default function BossLab() {
  const [scene, setScene] = useState(() => new URLSearchParams(window.location.search).get('scene'));
  const close = () => setScene(null);
  const flow = (lesson: Lesson, start?: Fight) => <BossFlow lesson={lesson} start={start} onWon={close} onLeave={close} />;

  const scenes: Record<string, () => ReactNode> = {
    'door-mini': () => door(sample),
    'door-elite': () => door(elite(), 3, 120),
    'door-wizard': () => door(world('incipit'), 7, 0, 45),
    'door-king': () => door(world('king'), 1, 310),
    'whole-fight': () => flow(sample),
    elite: () => flow(elite(), startFight(elite().boss)),
    'elite-before-phase': () => flow(elite(), midway(elite(), 2)),
    'elite-late': () => flow(elite(), midway(elite(), 3, 1)),
    ...Object.fromEntries((Object.keys(WORLD_BOSSES) as BossPortraitId[]).flatMap((id) => [
      [id, () => flow(world(id))],
      [`${id}-fight`, () => flow(world(id), startFight(world(id).boss))],
      [`${id}-before-phase`, () => flow(world(id), midway(world(id), 3))],
      [`${id}-late`, () => flow(world(id), midway(world(id), 4, 1))],
      [`${id}-last-round`, () => flow(world(id), midway(world(id), 6))],
    ])),
    'quick-windup': () => flow({ ...sample, boss: { ...sample.boss, windup: 4 } }, startFight(sample.boss)),
    'quiz-wordy': () => flow(only(wordy), startFight(sample.boss)),
    'quiz-crowded': () => flow(only(crowded), startFight(sample.boss)),
    'quiz-both': () => flow(only({ ...crowded, prompt: wordy.prompt }), startFight(sample.boss)),
    'fallen-first': () => fallen(sample, 45, 0, 1),
    'fallen-third': () => fallen(elite(), 0, 60, 3),
    'fallen-late': () => fallen(world('king'), 120, 80, 6, true),
  };
  const show = scene ? scenes[scene] : undefined;
  const store = useProgress.getState;

  return (
    <View style={{ gap: 12 }}>
      <Txt variant="title">boss lab</Txt>
      <Button kind="plain" small label="Timers on or off" onPress={() => store().set('timers', !store().settings.timers)} />
      <Button kind="plain" small label="Calm on or off" onPress={() => store().set('calm', !store().settings.calm)} />
      {Object.keys(scenes).map((name) => <Button key={name} kind="plain" small label={name} onPress={() => setScene(name)} />)}
      {show ? <Modal visible animationType="none" onRequestClose={close}>{show()}</Modal> : null}
    </View>
  );
}
