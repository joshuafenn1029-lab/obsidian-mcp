import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Portrait, Speech, remark } from '../../coach';
import { Button, HeartCount, Sheet, clockText, useHearts } from '../../components';
import { lessonMeta } from '../../data/curriculum';
import { loadLesson } from '../../data/lessons';
import { HEARTS_PRICE, currentLesson, isOpen, useProgress } from '../../progression';
import { Icon, Txt, color, space } from '../../theme';
import { bestPractice } from '../lesson/NoHearts';
import { WaxSeal } from '../../components/kit/WaxSeal';
import { EMBLEMS } from './fixtures';

export interface SquareSheetProps {
  /** The square that was tapped, or null when the sheet is down. */
  lesson: number | null;
  onClose: () => void;
  onOpen: (lesson: number) => void;
  onGoTo: (lesson: number) => void;
}

const TIERS = { mini: 'At the door', elite: 'Behind the elite door', world: 'Behind the great door' } as const;

/** What waits on a square, and one clear thing to do about it. */
export function SquareSheet({ lesson, onClose, onOpen, onGoTo }: SquareSheetProps) {
  const lessons = useProgress((s) => s.lessons);
  const dropped = useProgress((s) => s.dropped);
  const meta = lesson === null ? undefined : lessonMeta(lesson);
  return (
    <Sheet open={meta !== undefined} onClose={onClose} label={meta?.title ?? 'Square'} bottomInset={false}>
      {meta ? (
        <Body
          lesson={meta.number}
          open={isOpen(lessons, meta.number)}
          here={currentLesson(lessons)}
          dropped={dropped?.lesson === meta.number ? dropped.amount : 0}
          onOpen={onOpen}
          onGoTo={onGoTo}
        />
      ) : null}
    </Sheet>
  );
}

interface BodyProps {
  lesson: number;
  open: boolean;
  here: number;
  dropped: number;
  onOpen: (lesson: number) => void;
  onGoTo: (lesson: number) => void;
}

function Body({ lesson, open, here, dropped, onOpen, onGoTo }: BodyProps) {
  const meta = lessonMeta(lesson)!;
  const record = useProgress((s) => s.lessons[lesson]);
  const { hearts, nextIn } = useHearts();
  const stars = record?.stars ?? 0;
  const done = stars > 0;
  const falls = record?.falls ?? 0;
  const [locked] = useState(() => remark('locked'));
  const goals = open ? loadLesson(lesson)?.objectives : undefined;
  const tired = open && !done && !record?.atDoor && hearts === 0;

  return (
    <>
      <View style={styles.head}>
        <View style={styles.words}>
          <Txt variant="title">{meta.title}</Txt>
          <View style={styles.line}>
            <Icon name={meta.icon} size={18} color={color.lanternGlow} />
            <Txt variant="body" tint={color.boneDim} style={styles.grow}>
              {meta.skill}
            </Txt>
          </View>
        </View>
        {done ? (
          <View accessible accessibilityLabel={`${stars} of 3 stars`} style={styles.stars}>
            {[1, 2, 3].map((n) => (
              <Icon key={n} name="star" size={22} color={n <= stars ? color.lantern : color.hairline} filled={n <= stars} />
            ))}
          </View>
        ) : null}
      </View>

      {goals ? (
        <View style={styles.goals}>
          {goals.map((goal) => (
            <View key={goal} style={styles.line}>
              <View style={styles.dot} />
              <Txt variant="body" style={styles.grow}>
                {goal}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.boss}>
        <WaxSeal size={46} emblem={EMBLEMS[Math.floor((lesson - 1) / 25)]!} cracked={done} />
        <View style={styles.words}>
          <Txt variant="small" tint={color.boneDim}>
            {done ? 'Toppled' : TIERS[meta.tier]}
          </Txt>
          <Txt variant="name">{meta.boss}</Txt>
          <Txt variant="small" tint={color.boneDim}>
            {meta.bossTitle}
          </Txt>
          {!done && falls > 0 ? <Txt variant="small" tint={color.waxBright}>{`Has toppled you ${falls === 1 ? 'once' : falls === 2 ? 'twice' : `${falls} times`}`}</Txt> : null}
        </View>
      </View>

      {dropped > 0 ? (
        <View style={styles.line}>
          <Icon name="tempi" size={20} color={color.lanternGlow} />
          <Txt variant="body" tint={color.lanternGlow} style={styles.grow}>{`${dropped} tempi of yours are lying at this door.`}</Txt>
        </View>
      ) : null}

      {tired ? (
        <>
          <View style={styles.line}>
            <HeartCount count={0} />
            <Txt variant="body" style={styles.grow}>{`No hearts left.${nextIn === null ? '' : ` The next one is back in ${clockText(nextIn)}.`}`}</Txt>
          </View>
          <HeartOffers onRefilled={() => onOpen(lesson)} onPractise={onOpen} />
        </>
      ) : open ? (
        <Button label={done ? 'Practise' : record?.atDoor ? 'To the door' : 'Start'} onPress={() => onOpen(lesson)} />
      ) : (
        <>
          <Speech text={locked} who="coach" mood="thinking" portrait={false} typed={false} />
          <View style={styles.line}>
            <Icon name="lock" size={18} color={color.boneDim} />
            <Txt variant="body" tint={color.boneDim} style={styles.grow}>{`Finish square ${here} first: ${lessonMeta(here)?.title ?? ''}.`}</Txt>
          </View>
          <Button label={`Go to square ${here}`} kind="plain" icon="chess-pawn" onPress={() => onGoTo(here)} />
        </>
      )}
    </>
  );
}

/** The hearts in the HUD, explained, with the refill beside them. */
export function HeartsSheet({ open, onClose, onPractise }: { open: boolean; onClose: () => void; onPractise: (lesson: number) => void }) {
  const { hearts, nextIn } = useHearts();
  const full = nextIn === null;
  return (
    <Sheet open={open} onClose={onClose} label="Hearts" bottomInset={false}>
      <View style={styles.head}>
        <View style={styles.words}>
          <Txt variant="title">{full ? 'All five hearts' : `${hearts} of 5 hearts`}</Txt>
          <Txt variant="body" tint={color.boneDim}>
            {full ? 'A mistake in a lesson costs one. Boss fights never touch them.' : `The next one is back in ${clockText(nextIn)}. A mistake in a lesson costs one.`}
          </Txt>
        </View>
        <Portrait who="coach" mood={hearts === 0 ? 'sad' : 'happy'} size={84} />
      </View>
      {full ? <Button label="Good" kind="plain" onPress={onClose} /> : <HeartOffers onRefilled={onClose} onPractise={onPractise} />}
    </Sheet>
  );
}

/** Refill or practise, whichever is possible. */
function HeartOffers({ onRefilled, onPractise }: { onRefilled: () => void; onPractise: (lesson: number) => void }) {
  const tempi = useProgress((s) => s.tempi);
  const lessons = useProgress((s) => s.lessons);
  const buyHearts = useProgress((s) => s.buyHearts);
  const practice = bestPractice(lessons);
  const rich = tempi >= HEARTS_PRICE;
  return (
    <>
      <Button
        label={rich ? `Refill for ${HEARTS_PRICE} tempi` : `Refill costs ${HEARTS_PRICE} tempi, you have ${tempi}`}
        icon="tempi"
        disabled={!rich}
        onPress={() => buyHearts() && onRefilled()}
      />
      {practice === null ? null : <Button label={`Practise square ${practice} for a heart`} kind={rich ? 'plain' : 'main'} icon="rotate-ccw" onPress={() => onPractise(practice)} />}
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: space.m, justifyContent: 'space-between' },
  words: { flex: 1, gap: 2 },
  grow: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  stars: { flexDirection: 'row', gap: 2, paddingTop: 6 },
  goals: { gap: space.xs },
  dot: { width: 6, height: 6, marginHorizontal: 6, backgroundColor: color.lantern, transform: [{ rotate: '45deg' }] },
  boss: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.s,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairline,
  },
});
