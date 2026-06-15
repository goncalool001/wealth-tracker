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
  onSubmit: (id: string, data: CreateInput<MonthlyEntry>) => void;
  onCancel: () => void;
}

interface FormErrors {
  month?: string;
  salary?: string;
  expenses?: string;
  saved?: string;
  invested?: string;
}

const numberError = (value: string): boolean =>
  value.trim() === '' || Number.isNaN(Number(value)) || Number(value) < 0;

export function MonthlyForm({ initial, submitting, onSubmit, onCancel }: MonthlyFormProps) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(initial?.month ?? currentMonth());
  const [salary, setSalary] = useState(initial ? String(initial.salary) : '');
  const [expenses, setExpenses] = useState(initial ? String(initial.expenses) : '');
  const [saved, setSaved] = useState(initial ? String(initial.saved) : '');
  const [invested, setInvested] = useState(initial ? String(initial.invested) : '');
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
    if (numberError(salary)) next.salary = t('validation.nonNegative');
    if (numberError(expenses)) next.expenses = t('validation.nonNegative');
    if (numberError(saved)) next.saved = t('validation.nonNegative');
    if (numberError(invested)) next.invested = t('validation.nonNegative');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit(month, {
      month,
      salary: Number(salary),
      expenses: Number(expenses),
      saved: Number(saved),
      invested: Number(invested),
      currency,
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

      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="m-salary"
          label={t('monthly.fields.salary')}
          value={salary}
          onChange={setSalary}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.salary}
          required
        />
        <TextField
          id="m-expenses"
          label={t('monthly.fields.expenses')}
          value={expenses}
          onChange={setExpenses}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.expenses}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="m-saved"
          label={t('monthly.fields.saved')}
          value={saved}
          onChange={setSaved}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.saved}
          required
        />
        <TextField
          id="m-invested"
          label={t('monthly.fields.invested')}
          value={invested}
          onChange={setInvested}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.invested}
          required
        />
      </div>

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
