import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/utils/cn';

interface TrendBadgeProps {
  /** Signed percentage change (e.g. `5.2` renders as +5.2%). */
  pct: number;
  /** Optional muted trailing caption, e.g. "vs. 30 days ago". */
  label?: string;
  className?: string;
}

// Below this magnitude the change reads as flat (avoids a "+0.0%" up-arrow).
const FLAT_EPS = 0.05;

/** A coloured arrow + signed percentage — green up, red down, muted flat. */
export function TrendBadge({ pct, label, className }: TrendBadgeProps) {
  const flat = Math.abs(pct) < FLAT_EPS;
  const up = pct > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat
    ? 'text-content-muted'
    : up
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-red-600 dark:text-red-400';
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
