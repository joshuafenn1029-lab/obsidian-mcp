/** Which squares, themes and sets are open. All of it is worked out from the saved game, so a lost unlock heals itself. */
import { LAST_LESSON } from '../data/curriculum';
import type { Unlock } from '../types/cosmetics';
import type { LessonRecord, SavedGame } from '../types/progress';
import { BOARD_THEMES, PIECE_SETS } from './cosmetics';

type Lessons = Record<number, LessonRecord>;

const finished = (lessons: Lessons, lesson: number): boolean => (lessons[lesson]?.stars ?? 0) > 0;

/** Is this square open to play? */
export function isOpen(lessons: Lessons, lesson: number): boolean {
  return lesson === 1 || finished(lessons, lesson) || finished(lessons, lesson - 1);
}

/** The square the pawn stands on: the first one not finished, or the last one when all are. */
export function currentLesson(lessons: Lessons): number {
  let lesson = 1;
  while (lesson < LAST_LESSON && finished(lessons, lesson)) lesson++;
  return lesson;
}

const GOODS = [...BOARD_THEMES, ...PIECE_SETS];

export const findGoods = (id: string) => GOODS.find((item) => item.id === id);

function isEarned(unlock: Unlock, game: Pick<SavedGame, 'lessons' | 'streak'>): boolean {
  switch (unlock.kind) {
    case 'start': return true;
    case 'boss': return finished(game.lessons, unlock.lesson);
    case 'streak': return game.streak.best >= unlock.nights;
    case 'price': return false;
  }
}

/** Ids the player has earned but does not have yet. */
export function newlyEarned(game: Pick<SavedGame, 'lessons' | 'streak' | 'unlocked'>): string[] {
  return GOODS.filter((item) => !game.unlocked.includes(item.id) && isEarned(item.unlock, game)).map((item) => item.id);
}
