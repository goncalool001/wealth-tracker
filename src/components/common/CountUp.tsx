import { useCountUp } from '@/hooks/useCountUp';

interface CountUpProps {
  value: number;
  format: (n: number) => string;
  duration?: number;
}

/** Renders a number that animates toward `value`, formatted via `format`. */
export function CountUp({ value, format, duration }: CountUpProps) {
  const animated = useCountUp(value, duration);
  return <>{format(animated)}</>;
}
