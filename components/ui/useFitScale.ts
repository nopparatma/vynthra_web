'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Flutter FittedBox(BoxFit.contain): the scale that fits a boxW x boxH design box into the element
 * behind `ref`. null until the element has been measured.
 */
export function useFitScale(boxW: number, boxH: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) setScale(Math.min(width / boxW, height / boxH));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [boxW, boxH]);
  return { ref, scale };
}
