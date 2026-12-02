import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/utils/cn';

interface TrendBadgeProps {
  /** Signed percentage change (e.g. `5.2` renders as +5.2%). */
  pct: number;
  /** Optional muted trailing caption, e.g. "vs. 30 days ago". */
  label?: string;
  className?: string;
  /** For a figure that is better when it falls (debt): a fall is green, a rise red. */
  goodWhenDown?: boolean;
}

// Below this magnitude the change reads as flat (avoids a "+0.0%" up-arrow).
const FLAT_EPS = 0.05;

/** A coloured arrow + signed percentage: green when it moved the good way, red otherwise, muted flat. */
export function TrendBadge({ pct, label, className, goodWhenDown = false }: TrendBadgeProps) {
  const flat = Math.abs(pct) < FLAT_EPS;
  const up = pct > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const good = goodWhenDown ? !up : up;
  const tone = flat ? 'text-content-muted' : good ? 'text-positive' : 'text-negative';
  const sign = pct > 0 ? '+' : ''; // negatives already carry '-'

  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', className)}>
      <span className={cn('inline-flex items-center gap-0.5 tabular-nums', tone)}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {sign}
        {pct.toFixed(1)}%
      </span>
      {label && <span className="text-content-subtle">{label}</span>}
    </span>
  );
}
