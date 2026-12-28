/** What Sir Pawnsalot says when it goes well, and about the road so far. `{n}` is the count, when there is one. */
import { draw, fill } from './draw';

export type CheerKind = 'correct' | 'first-try' | 'combo' | 'after-struggle' | 'flawless' | 'perfect-boss';
export type RemarkKind = 'greeting' | 'fell' | 'fell-often' | 'won-after-falls' | 'no-hearts' | 'streak' | 'streak-lost' | 'locked' | 'level-up' | 'finale';

export const CHEERS: Record<CheerKind, readonly string[]> = {
  correct: [
    'That is the one.',
    'Yes. Exactly that.',
    'Correct. My plume stood up before I did.',
    'There it is. I was about to say so. Ask anyone.',
    'Good. The board agrees, and the board is never just being nice.',
    'That is how it is done. I took notes. They say "do that".',
    'Solved. The dark takes one step back.',
    'Right. Doom approves, and Doom is a very critical butter knife.',
    'Precisely. I would have done it with more shouting.',
    'That works. I felt it in my rivets.',
    'Done, and done properly.',
    'Yes. Write that one on the wall for whoever comes next.',
  ],
  'first-try': [
    'First try. I blinked and missed it.',
    'Straight to it. No wandering, no regrets.',
    'First go. The chalk on the wall did not even get to speak.',
    'One look, one answer. I felt the breeze.',
    'First try. I told everyone you would. There is nobody here, but I told them.',
    'At once. I would have paced about first, for effect.',
    'No warm-up, no second thoughts. I am taking credit for this.',
    'Right away. My knife is still on its way up to salute.',
    'First time. Try to look surprised, it is more charming.',
    'That fast? I had a hint ready. It rhymed.',
  ],
  combo: [
    '{n} in a row. The plume cannot go any higher. I have asked it.',
    '{n} in a row. Even the statues are watching now.',
    '{n} without a slip. Keep walking. Do not look down.',
    'That makes {n}. I have started counting out loud.',
    '{n} in a row. Somewhere above us, a boss just felt a draught.',
    '{n} straight. I am running out of eyebrows to raise.',
    '{n}. I would say something clever, but I do not want to break it.',
    'Another one, and another. Nobody mention it. It is shy.',
    'You are on a run. I am jogging beside you, in full armour.',
    'This is going very well. I am suspicious and delighted.',
    'The lanterns are leaning in to look.',
  ],
  'after-struggle': [
    'There. It fought back and you stayed. That is the whole trick.',
    'Got it. The hard ones stay with you. I still have all of mine.',
    'That took a few tries. So did my knighthood.',
    'You did not give up on it. I noticed. I notice things.',
    'Stubborn. That is the highest praise a pawn can give.',
    'And there it opens. The heavy doors are always worth it.',
    'Now you own that one. Nobody can take it back.',
    'I knew it was in there somewhere. So did you, or you would have left.',
    'Good. That was the difficult kind of good.',
    'You kept looking until it gave up. I would not want to be a puzzle near you.',
  ],
  flawless: [
    'Not one mistake. I checked the floor, the ceiling and under the board.',
    'Flawless. I would kneel, but I would never get up again.',
    'The whole way without a slip. Even my knife looks sharper.',
    'Not a single wrong step. I am going to need a larger plume.',
    'Perfect. I had prepared some comforting words. I will save them for myself.',
    'No mistakes. I am telling the others. They will say "what others". Ignore them.',
    'Clean from start to finish. I have polished helmets that were worse.',
    'Nothing to correct. I feel slightly unemployed.',
  ],
  'perfect-boss': [
    'Perfect. They will be whispering about that one down in the cellars.',
    'That was perfect. I have no notes. I always have notes.',
    'A perfect fight. I held your coat and looked dangerous.',
    'Perfect. The door had not even finished creaking.',
    'Not one mistake against that. I am standing behind you from now on.',
    'Perfect. I drew Doom at the start and never found a use for him.',
    'Flawless, and with a boss breathing on you. I would have sneezed.',
  ],
};

export const REMARKS: Record<RemarkKind, readonly string[]> = {
  greeting: [
    'There you are. I kept the lantern warm.',
    'You came back. I told the stairs you would.',
    'Doom is buttered and ready.',
    'The next square is right where we left it.',
    'I have been practising my heroic stance. Do not ask how it went.',
    'Good evening. Or morning. I have asked the bats and they will not commit.',
    'Ah, company. The echo and I had run out of things to say.',
    'Onwards. Slowly, and one square at a time, but onwards.',
    'I polished my helmet while you were out. The dent stays. It is a memory.',
  ],
  fell: [
    'Toppled is not the same as finished. The difference is getting up.',
    'You fell. I have fallen off much smaller things. Up we get.',
    'Down, yes. Out, no. I checked with the Arbiter.',
    'Everyone on this climb has been flat on their back. The ceiling is lovely.',
    'Dust off. I will hold the door and look brave.',
    'That hurt to watch, and I watched all of it. Again?',
    'It won that one. Let it enjoy the feeling while it has it.',
    'A fall is just a rude way of learning something. What did it teach you?',
  ],
  'fell-often': [
    '{n} times down, {n} times up. Keep those two numbers equal and we win.',
    '{n} falls. The door knows us by name now.',
    'Look for chalk on the floor. Someone who fell here before you left a hint.',
    'You are still here. That is the part I admire. The rest is only chess.',
    'Some doors take a while. This one has my respect, and I am not happy about it.',
    'Take a breath. Nothing up here is in a hurry, least of all me.',
    'I have seen people leave at this point. You keep not being them.',
    'It gets one good look at you every time you come back. Good. Let it worry.',
  ],
  'won-after-falls': [
    '{n} falls, and then that. I saw all of it. The end was my favourite part.',
    'It took {n} falls to get here. Not one of them was wasted.',
    'And down it goes. I never doubted you. I doubted the floor, briefly.',
    'That win weighs more than the easy ones. Go on, feel it.',
    'You got up one more time than you fell. That is all winning is.',
    'I would like it written down that you came back. I will write it down.',
    'It was very sure of itself until just now. I love "until just now".',
  ],
  'no-hearts': [
    'Out of hearts. They grow back. Sit with me a moment.',
    'No hearts left. This is not the end. It is only the bench.',
    'Rest a little. The board has waited a thousand years. It can wait for tea.',
    'That is all of them. You spent them trying, which is what they are for.',
    'Walk an old lesson again if you have one. It costs nothing and gives a heart back.',
    'Hearts come back by themselves. Mine did. Give it a little time.',
    'Enough for now. Even lanterns need filling.',
  ],
  streak: [
    '{n} nights of light. The dark is starting to take it personally.',
    '{n} nights in a row. The lantern has stopped asking if you will come.',
    '{n} nights. I polish the glass. You do the rest.',
    '{n} nights. I have scratched them into the wall. It is a good wall.',
    'Still burning. I moved my chair closer to it.',
    'The lantern is lit for tonight. Sleep well. I will watch it. I like watching it.',
    'Another night kept. The moths are thrilled.',
  ],
  'streak-lost': [
    'The lantern went out. No matter. I have matches and low expectations of matches.',
    'It got dark while you were away. Strike a light. We start counting again.',
    'A lantern can be lit twice. That is the best thing about lanterns.',
    'The streak is gone. The squares you lit are not. Look behind you.',
    'I sat with it until it went out. It asked after you. Light it again.',
    'Nights get missed. Even the moon takes some off.',
  ],
  locked: [
    'That square is still dark. Light the ones before it first.',
    'Not yet. I pulled the handle, I pushed the handle, I apologised to the handle.',
    'One square at a time. Those are pawn rules, and I did not make them.',
    'We cannot jump ahead. Only knights jump, and mine is more of a title.',
    'Patience. It has been locked for a thousand years. It can manage a bit longer.',
    'That one is further up. The way there is the square in front of you.',
  ],
  'level-up': [
    'Level {n}. You look taller. It might be the lighting.',
    'Level {n}. The floor just creaked with respect.',
    'Level {n}. I would knight you, but I am using the knife for toast.',
    'Up you go. I felt it from here, and I was looking the other way.',
    'You have gone up in the world. Do write.',
    'A new level. Same excellent company.',
  ],
  finale: [
    'It was a pawn\'s move. It always was. I would like to sit down now. Do knights sit?',
    'The whole tree is lit. Look at it. I had no idea it went up that far.',
    'I could have become anything. I read the whole list. Then I picked what I had been saying all along.',
    'The sun is up. It goes on for miles. Nobody told me about the miles.',
    'A hundred lanterns, and you lit every one of them. I only carried the knife.',
    'They asked for my name at the eighth rank. I said Sir Pawnsalot, and nobody laughed.',
  ],
};

/** A count of nothing is not worth saying, and "1 nights" is not English. */
const counted = (count: number | undefined, least: number) => (count !== undefined && count >= least ? String(count) : undefined);

/** Every line that fits. */
export function cheersFor(kind: CheerKind, combo?: number): string[] {
  const n = counted(combo, 2);
  return CHEERS[kind].flatMap((line) => fill(line, { n }) ?? []);
}
export function remarksFor(kind: RemarkKind, count?: number): string[] {
  const n = counted(count, 2);
  return REMARKS[kind].flatMap((line) => fill(line, { n }) ?? []);
}

const say = (key: string, lines: readonly string[], n: string | undefined): string => {
  const line = draw(key, lines.filter((candidate) => n !== undefined || !candidate.includes('{n}')));
  return fill(line, { n }) ?? line;
};

export const cheer = (kind: CheerKind, combo?: number): string => say(`cheer ${kind}`, CHEERS[kind], counted(combo, 2));
export const remark = (kind: RemarkKind, count?: number): string => say(`remark ${kind}`, REMARKS[kind], counted(count, 2));
