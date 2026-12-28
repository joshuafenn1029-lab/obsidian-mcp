import { useEffect, useRef, useState } from 'react';
import { useCalm } from '../../progression';
import { Txt, type TxtProps } from '../../theme';

export interface CountUpProps extends Omit<TxtProps, 'children'> {
  to: number;
  from?: number;
  /** Milliseconds. */
  duration?: number;
  /** Turns the number into what is shown. */
  format?: (value: number) => string;
}

/** A number that runs up to its value once, when it appears. */
export function CountUp({ to, from = 0, duration = 800, format = String, ...text }: CountUpProps) {
  const calm = useCalm();
  const [value, setValue] = useState(calm ? to : from);
  const begun = useRef(from);

  useEffect(() => {
    if (calm) {
      setValue(to);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const origin = begun.current;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      setValue(Math.round(origin + (to - origin) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
      else begun.current = to;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, duration, calm]);

  return (
    <Txt accessibilityLabel={format(to)} {...text}>
      {format(value)}
    </Txt>
  );
}
