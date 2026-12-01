import { useState, type FormEvent } from 'react';
import { LineChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import {
  ACCOUNT_TYPES,
  INVESTED_ACCOUNT_TYPES,
  SUPPORTED_CURRENCIES,
  type AccountType,
  type CurrencyCode,
} from '@/constants/finance';
import type { Account } from '@/types/account';
import type { CreateInput } from '@/types/common';

interface AccountFormProps {
  initial?: Account;
  submitting: boolean;
  onSubmit: (data: CreateInput<Account>) => void;
  onCancel: () => void;
}

interface FormErrors {
  name?: string;
  balance?: string;
}

export function AccountForm({ initial, submitting, onSubmit, onCancel }: AccountFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<AccountType>(initial?.type ?? 'bank');
  const [balance, setBalance] = useState(initial ? String(initial.balance) : '');
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const isInvestment = INVESTED_ACCOUNT_TYPES.includes(type);

  const typeOptions: SelectOption[] = ACCOUNT_TYPES.map((value) => ({
    value,
    label: t(`accountTypes.${value}`),
  }));
  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = t('validation.required');
    const parsedBalance = Number(balance);
    if (!isInvestment && (balance.trim() === '' || Number.isNaN(parsedBalance))) {
      nextErrors.balance = t('validation.number');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit({
      name: name.trim(),
      type,
      // Investment balances are derived from the portfolio — never user-entered.
      balance: isInvestment ? (initial?.balance ?? 0) : parsedBalance,
      currency,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        id="account-name"
        label={t('accounts.fields.name')}
        value={name}
        onChange={setName}
        placeholder={t('accounts.namePlaceholder')}
        error={errors.name}
        required
        autoFocus
      />

      <div className="grid grid-cols-2 gap-4">
        <SelectField
          id="account-type"
          label={t('accounts.fields.type')}
          value={type}
          onChange={(v) => setType(v as AccountType)}
          options={typeOptions}
          required
        />
        <SelectField
          id="account-currency"
          label={t('accounts.fields.currency')}
          value={currency}
          onChange={(v) => setCurrency(v as CurrencyCode)}
          options={currencyOptions}
          required
        />
      </div>

      {isInvestment ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-2 p-3 text-sm text-content-muted">
          <LineChart className="mt-0.5 h-4 w-4 shrink-0 text-content-subtle" aria-hidden />
          <p>{t('accounts.derivedBalanceHint')}</p>
        </div>
      ) : (
        <TextField
          id="account-balance"
          label={t('accounts.fields.balance')}
          value={balance}
          onChange={setBalance}
          type="number"
          inputMode="decimal"
          step="0.01"
          placeholder="0.00"
          error={errors.balance}
          required
        />
      )}

      <TextAreaField
        id="account-notes"
        label={t('accounts.fields.notes')}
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
