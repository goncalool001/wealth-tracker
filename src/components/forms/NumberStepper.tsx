import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { FieldShell } from '@/components/forms/fields';

interface NumberStepperProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Unit shown after the value, e.g. '%', 'y', '€'. */
  suffix?: string;
  hint?: string;
  disabled?: boolean;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const round = (v: number, step: number): number => {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number(v.toFixed(decimals));
};

/**
 * Numeric field with −/+ steppers and a unit suffix. Keeps a local text buffer so
 * decimals type smoothly, commits clamped numbers to the parent, and normalises
 * on blur. Native ↑/↓ keys also step the value.
 */
export function NumberStepper({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  hint,
  disabled,
}: NumberStepperProps) {
  const [text, setText] = useState(String(value));

  // Re-sync the buffer when the value changes from outside (steppers, reset, solve).
  useEffect(() => {
    if (Number(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() !== '' && !Number.isNaN(n)) onChange(clamp(n, min, max));
  };

  const nudge = (dir: 1 | -1) => onChange(clamp(round(value + dir * step, step), min, max));

  return (
    <FieldShell label={label} htmlFor={id} hint={hint}>
      <div
        className={`flex items-stretch overflow-hidden rounded-xl border border-border bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25 ${
          disabled ? 'opacity-60' : ''
        }`}
      >
        <button
          type="button"
          aria-label={`${label} −`}
          onClick={() => nudge(-1)}
          disabled={disabled || value <= min}
          className="grid w-10 shrink-0 place-items-center border-r border-border text-content-muted transition hover:bg-surface-2 hover:text-content disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="flex flex-1 items-center justify-center gap-1 px-2">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            step={step}
            min={min}
            max={max}
            disabled={disabled}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              commit(e.target.value);
            }}
            onBlur={() => setText(String(value))}
            className="w-full bg-transparent py-2.5 text-center text-sm font-semibold tabular-nums text-content outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {suffix && <span className="text-sm font-medium text-content-muted">{suffix}</span>}
        </div>
        <button
          type="button"
          aria-label={`${label} +`}
          onClick={() => nudge(1)}
          disabled={disabled || value >= max}
          className="grid w-10 shrink-0 place-items-center border-l border-border text-content-muted transition hover:bg-surface-2 hover:text-content disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </FieldShell>
  );
}
