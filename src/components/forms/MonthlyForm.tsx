import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/constants/finance';
import { currentMonth } from '@/utils/date';
import type { MonthlyEntry } from '@/types/monthly';
import type { CreateInput } from '@/types/common';

interface MonthlyFormProps {
  initial?: MonthlyEntry;
  submitting: boolean;
  /** Accounts Total Cash (EUR) used to prefill end cash for a new month. */
  defaultEndCash?: number;
  onSubmit: (id: string, data: CreateInput<MonthlyEntry>) => void;
  onCancel: () => void;
}

interface FormErrors {
  month?: string;
  income?: string;
  endCash?: string;
}

const numberError = (value: string): boolean =>
  value.trim() === '' || Number.isNaN(Number(value)) || Number(value) < 0;

export function MonthlyForm({
  initial,
  submitting,
  defaultEndCash,
  onSubmit,
  onCancel,
}: MonthlyFormProps) {
  const { t } = useTranslation();
  const prefillEndCash =
    defaultEndCash != null && Number.isFinite(defaultEndCash)
      ? String(Math.round(defaultEndCash))
      : '';

  const [month, setMonth] = useState(initial?.month ?? currentMonth());
  const [income, setIncome] = useState(initial ? String(initial.income) : '');
  const [endCash, setEndCash] = useState(() => {
    if (!initial) return prefillEndCash;
    // A month flagged by migration has no real end balance yet — prompt for it.
    return initial.needsEndBalance ? '' : String(initial.endCash);
  });
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!month) next.month = t('validation.required');
    if (numberError(income)) next.income = t('validation.nonNegative');
    if (numberError(endCash)) next.endCash = t('validation.nonNegative');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit(month, {
      month,
      income: Number(income),
      endCash: Number(endCash),
      currency,
      ...(initial?.startCash != null ? { startCash: initial.startCash } : {}),
      ...(initial?.incomeBreakdown ? { incomeBreakdown: initial.incomeBreakdown } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="m-month"
          label={t('monthly.fields.month')}
          value={month}
          onChange={setMonth}
          type="month"
          error={errors.month}
          required
        />
        <SelectField
          id="m-currency"
          label={t('monthly.fields.currency')}
          value={currency}
          onChange={(v) => setCurrency(v as CurrencyCode)}
          options={currencyOptions}
          required
        />
      </div>

      <TextField
        id="m-income"
        label={t('monthly.fields.income')}
        value={income}
        onChange={setIncome}
        type="number"
        inputMode="decimal"
        step="0.01"
        error={errors.income}
        hint={t('monthly.fields.incomeHint')}
        required
      />

      <TextField
        id="m-endcash"
        label={t('monthly.fields.endCash')}
        value={endCash}
        onChange={setEndCash}
        type="number"
        inputMode="decimal"
        step="0.01"
        error={errors.endCash}
        hint={initial ? t('monthly.fields.endCashHint') : t('monthly.fields.endCashPrefillHint')}
        required
      />

      <TextAreaField
        id="m-notes"
        label={t('monthly.fields.notes')}
        value={notes}
        onChange={setNotes}
        placeholder={t('accounts.notesPlaceholder')}
      />

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={submitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
