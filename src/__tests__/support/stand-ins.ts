/** Lessons for the screens to play until the real ones are written: the sample, under another square's number and names. */
import sample from '../../data/fixtures/sample-lesson.json';
import { lessonMeta } from '../../data/curriculum';
import type { Lesson, QuizStep } from '../../types/lesson';

const SAMPLE = sample as unknown as Lesson;
const QUIZ = SAMPLE.steps.find((step): step is QuizStep => step.type === 'quiz')!;

export function standIn(number: number): Lesson {
  const square = lessonMeta(number)!;
  return {
    ...SAMPLE,
    id: `lesson-${String(number).padStart(3, '0')}`,
    number,
    world: square.world,
    title: square.title,
    boss: { ...SAMPLE.boss, name: square.boss, title: square.bossTitle },
    // The second lesson is over quickly, for tests about what comes after.
    steps: number === 2 ? SAMPLE.steps.slice(0, 2) : SAMPLE.steps,
  };
}

/** The end of the first world: seven quick rounds, and another face from the fifth. */
export function worldBoss(): Lesson {
  const lesson = standIn(25);
  return {
    ...lesson,
    boss: {
      ...lesson.boss,
      tier: 'world',
      rounds: Array.from({ length: 7 }, (_, i) => ({ ...QUIZ, id: `boss-${i + 1}`, prompt: `Question ${i + 1} of the seven.` })),
      secondPhase: { name: 'The Other Face', title: 'Second and Last', lines: [{ speaker: 'boss', mood: 'determined', text: 'You have only met the front of me.' }] },
    },
  };
}

/** Takes the place of the generated registry. Lesson 3 is still missing. */
export const LESSON_FILES: Record<number, () => unknown> = {
  1: () => standIn(1),
  2: () => standIn(2),
  25: worldBoss,
};
