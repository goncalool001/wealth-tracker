import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import { useAccounts } from '@/hooks/useAccounts';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/constants/finance';
import { cn } from '@/utils/cn';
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
  manualCurrentAmount?: string;
}

export function GoalForm({ initial, submitting, onSubmit, onCancel }: GoalFormProps) {
  const { t } = useTranslation();
  const { data: accountsData } = useAccounts();
  const accounts = accountsData ?? [];

  const [name, setName] = useState(initial?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(initial ? String(initial.targetAmount) : '');
  const [manualCurrentAmount, setManualCurrentAmount] = useState(
    initial ? String(initial.manualCurrentAmount ?? 0) : '0',
  );
  const [linkedAccountIds, setLinkedAccountIds] = useState<string[]>(
    initial?.linkedAccountIds ?? [],
  );
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const linked = linkedAccountIds.length > 0;

  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));

  const toggleAccount = (id: string) => {
    setLinkedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!name.trim()) next.name = t('validation.required');
    const target = Number(targetAmount);
    if (targetAmount.trim() === '' || Number.isNaN(target) || target <= 0) {
      next.targetAmount = t('validation.positive');
    }
    const manual = Number(manualCurrentAmount);
    if (!linked && (manualCurrentAmount.trim() === '' || Number.isNaN(manual) || manual < 0)) {
      next.manualCurrentAmount = t('validation.nonNegative');
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit({
      name: name.trim(),
      targetAmount: target,
      currency,
      linkedAccountIds,
      // Keep the manual amount as a fallback even while accounts are linked.
      manualCurrentAmount: linked ? (initial?.manualCurrentAmount ?? 0) : manual,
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
        <SelectField
          id="goal-currency"
          label={t('goals.fields.currency')}
          value={currency}
          onChange={(v) => setCurrency(v as CurrencyCode)}
          options={currencyOptions}
          required
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-content">
          {t('goals.fields.fundedBy')}
        </span>
        {accounts.length === 0 ? (
          <p className="text-xs text-content-subtle">{t('goals.noAccounts')}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {accounts.map((account) => {
              const selected = linkedAccountIds.includes(account.id);
              return (
                <button
                  key={account.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleAccount(account.id)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-sm transition',
                    selected
                      ? 'border-primary bg-primary/10 font-medium text-primary'
                      : 'border-border text-content-muted hover:border-content-subtle/40',
                  )}
                >
                  {account.name}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-xs text-content-subtle">
          {linked ? t('goals.fundedByHint') : t('goals.fundedByEmptyHint')}
        </p>
      </div>

      {!linked && (
        <TextField
          id="goal-current"
          label={t('goals.fields.currentAmount')}
          value={manualCurrentAmount}
          onChange={setManualCurrentAmount}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.manualCurrentAmount}
          required
        />
      )}

      <TextField
        id="goal-date"
        label={t('goals.fields.targetDate')}
        value={targetDate}
        onChange={setTargetDate}
        type="date"
      />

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
