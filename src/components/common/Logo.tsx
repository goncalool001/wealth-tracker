import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  /** Show the wordmark next to the glyph. */
  withText?: boolean;
}

export function Logo({ className, withText = true }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-primary-ink">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
          <path
            d="M4 15.5 9 10l3.5 3.5L20 6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="6" r="2" fill="currentColor" />
        </svg>
      </span>
      {withText && (
        <span className="text-[15px] font-bold tracking-tight text-content">Wealth Tracker</span>
      )}
    </div>
  );
}
