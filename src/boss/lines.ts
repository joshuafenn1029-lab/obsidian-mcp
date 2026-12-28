import type { DialogueLine } from '../types/lesson';

/** What a newcomer has to know. Said once, in front of the real thing. */
export const primer = (timers: boolean): DialogueLine[] => [
  timers
    ? { speaker: 'coach', mood: 'determined', text: 'One thing first. The bar above the board is the next blow, on its way. Solve the round before it is full.' }
    : { speaker: 'coach', mood: 'happy', text: 'One thing first. There is no hurry in here. Nothing swings at you until you answer.' },
  { speaker: 'coach', mood: 'smug', text: `Right at the first try${timers ? ', and quickly,' : ''} is a critical hit. A wrong answer, and the blow lands at once.` },
  { speaker: 'coach', mood: 'happy', text: 'The tea is yours, and it helps. Your hearts are safe outside: this fight has a health of its own.' },
];

/** Deals lines like cards: shuffled, every one once before any comes back, and never the same one twice in a row. */
export function dealer(lines: readonly string[], random: () => number = Math.random): () => string {
  let deck: string[] = [];
  let last = '';
  return () => {
    if (!deck.length) {
      deck = [...lines];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      }
      if (deck.length > 1 && deck[deck.length - 1] === last) deck.unshift(deck.pop()!);
    }
    last = deck.pop() ?? '';
    return last;
  };
}
