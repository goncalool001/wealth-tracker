import { type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface FieldShellProps {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export function FieldShell({ label, htmlFor, error, required, hint, children }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-content">
        {label}
        {required && <span className="text-negative"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-negative">{error}</p>
      ) : hint ? (
        <p className="text-xs text-content-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

const errorRing = 'border-negative focus:border-negative focus:ring-negative/25';

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'number' | 'date' | 'month';
  placeholder?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  inputMode?: 'text' | 'decimal' | 'numeric';
  step?: string;
  min?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  required,
  hint,
  inputMode,
  step,
  min,
  autoFocus,
  disabled,
}: TextFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} error={error} required={required} hint={hint}>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        step={step}
        min={min}
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn('input-base', error && errorRing)}
      />
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  error?: string;
  required?: boolean;
  hint?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required,
  hint,
}: SelectFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} error={error} required={required} hint={hint}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn('input-base cursor-pointer appearance-none pr-9', error && errorRing)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%239ca4b2' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.625rem center',
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Formatted current value shown beside the slider. Defaults to the raw value. */
  display?: string;
  hint?: string;
  disabled?: boolean;
}

export function SliderField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  display,
  hint,
  disabled,
}: SliderFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} hint={hint}>
      <div className={cn('flex items-center gap-3', disabled && 'opacity-60')}>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-surface-2 accent-primary disabled:cursor-not-allowed"
        />
        <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums text-content">
          {display ?? value}
        </span>
      </div>
    </FieldShell>
  );
}

interface TextAreaFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  rows?: number;
  hint?: string;
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  error,
  rows = 3,
  hint,
}: TextAreaFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} error={error} hint={hint}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn('input-base resize-none', error && errorRing)}
      />
    </FieldShell>
  );
}
