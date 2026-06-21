import { useEffect, useRef, useState } from 'react';

/**
 * Animates a number toward `target` (easeOutCubic), re-animating from wherever it
 * is when the target changes. Honours prefers-reduced-motion (snaps instantly).
 */
export function useCountUp(target: number, duration = 500): number {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const from = valueRef.current;
    if (reduce || from === target || !Number.isFinite(target) || !Number.isFinite(from)) {
      valueRef.current = target;
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (target - from) * eased;
      valueRef.current = current;
      setValue(current);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        valueRef.current = target;
        setValue(target);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}
