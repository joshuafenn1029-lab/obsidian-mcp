import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

type Box = React.ComponentRef<typeof View>;

/** The height of a view, known before the first paint, so nothing jumps. */
export function useMeasured(guess: number) {
  const ref = useRef<Box>(null);
  const [height, setHeight] = useState(guess);
  useLayoutEffect(() => {
    const now = ref.current?.getBoundingClientRect?.().height ?? 0;
    if (now > 0) setHeight(now);
  }, []);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const now = event.nativeEvent.layout.height;
    if (now > 0) setHeight(now);
  }, []);
  return { ref, height, onLayout };
}
