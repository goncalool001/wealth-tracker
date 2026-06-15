import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/constants/finance';
import type { Goal } from '@/types/goal';
import type { CreateInput } from '@/types/common';

interface GoalFormProps {
  initial?: Goal;
  submitting: boolean;
  onSubmit: (data: CreateInput<Goal>) => void;
  onCancel: () => void;
}

interface FormErrors {
  name?: string;
  targetAmount?: string;
  currentAmount?: string;
}

export function GoalForm({ initial, submitting, onSubmit, onCancel }: GoalFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(initial ? String(initial.targetAmount) : '');
  const [currentAmount, setCurrentAmount] = useState(
    initial ? String(initial.currentAmount) : '0',
  );
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!name.trim()) next.name = t('validation.required');
    const target = Number(targetAmount);
    if (targetAmount.trim() === '' || Number.isNaN(target) || target <= 0) {
      next.targetAmount = t('validation.positive');
    }
    const current = Number(currentAmount);
    if (currentAmount.trim() === '' || Number.isNaN(current) || current < 0) {
      next.currentAmount = t('validation.nonNegative');
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit({
      name: name.trim(),
      targetAmount: target,
      currentAmount: current,
      currency,
      ...(targetDate ? { targetDate } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        id="goal-name"
        label={t('goals.fields.name')}
        value={name}
        onChange={setName}
        placeholder={t('goals.namePlaceholder')}
        error={errors.name}
        required
        autoFocus
      />

      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="goal-target"
          label={t('goals.fields.targetAmount')}
          value={targetAmount}
          onChange={setTargetAmount}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.targetAmount}
          required
        />
        <TextField
          id="goal-current"
          label={t('goals.fields.currentAmount')}
          value={currentAmount}
          onChange={setCurrentAmount}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.currentAmount}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <SelectField
          id="goal-currency"
          label={t('goals.fields.currency')}
          value={currency}
          onChange={(v) => setCurrency(v as CurrencyCode)}
          options={currencyOptions}
          required
        />
        <TextField
          id="goal-date"
          label={t('goals.fields.targetDate')}
          value={targetDate}
          onChange={setTargetDate}
          type="date"
        />
      </div>

      <TextAreaField
        id="goal-notes"
        label={t('goals.fields.notes')}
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
