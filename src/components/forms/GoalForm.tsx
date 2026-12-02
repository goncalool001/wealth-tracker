import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import {
  TextField,
  SelectField,
  TextAreaField,
  type SelectOption,
} from '@/components/forms/fields';
import { useAccounts } from '@/hooks/useAccounts';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import {
  LIABILITY_ACCOUNT_TYPES,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
} from '@/constants/finance';
import { cn } from '@/utils/cn';
import type { Goal, GoalKind } from '@/types/goal';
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
  annualReturnPct?: string;
  loan?: string;
}

const GOAL_KINDS: GoalKind[] = ['save', 'invest', 'payoff'];

export function GoalForm({ initial, submitting, onSubmit, onCancel }: GoalFormProps) {
  const { t } = useTranslation();
  const { data: accountsData } = useAccounts();
  const { finance } = useDerivedFinance();
  const accounts = accountsData ?? [];
  // Loans can only be paid off, not fund a savings goal.
  const fundingAccounts = accounts.filter((a) => !LIABILITY_ACCOUNT_TYPES.includes(a.type));
  const loans = finance.loans;

  const [kind, setKind] = useState<GoalKind>(initial?.kind ?? 'save');
  const [name, setName] = useState(initial?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(initial ? String(initial.targetAmount) : '');
  const [manualCurrentAmount, setManualCurrentAmount] = useState(
    initial ? String(initial.manualCurrentAmount ?? 0) : '0',
  );
  const [linkedAccountIds, setLinkedAccountIds] = useState<string[]>(
    initial?.linkedAccountIds ?? [],
  );
  const [annualReturnPct, setAnnualReturnPct] = useState(
    initial?.annualReturnPct ? String(initial.annualReturnPct) : '',
  );
  const [loanAccountId, setLoanAccountId] = useState(initial?.loanAccountId ?? '');
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const isPayoff = kind === 'payoff';
  const linked = linkedAccountIds.length > 0;

  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));
  const loanOptions: SelectOption[] = loans.map((row) => ({
    value: row.account.id,
    label: row.account.name,
  }));

  const toggleAccount = (id: string) => {
    setLinkedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Picking a loan fills in what is owed today, its currency and a name.
  const chooseLoan = (id: string) => {
    setLoanAccountId(id);
    const row = loans.find((l) => l.account.id === id);
    if (!row) return;
    // Progress counts from what was borrowed, so repayments already made count.
    setTargetAmount(String(row.start.terms.originalAmount ?? row.summary.balance));
    setCurrency(row.account.currency);
    if (!name.trim()) setName(row.account.name);
  };

  const chooseKind = (next: GoalKind) => {
    setKind(next);
    if (next === 'payoff' && !loanAccountId && loans.length === 1) chooseLoan(loans[0].account.id);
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
    if (
      !isPayoff &&
      !linked &&
      (manualCurrentAmount.trim() === '' || Number.isNaN(manual) || manual < 0)
    ) {
      next.manualCurrentAmount = t('validation.nonNegative');
    }
    const returnPct = annualReturnPct.trim() === '' ? undefined : Number(annualReturnPct);
    if (
      !isPayoff &&
      returnPct !== undefined &&
      (!Number.isFinite(returnPct) || returnPct < -50 || returnPct > 100)
    ) {
      next.annualReturnPct = t('validation.number');
    }
    if (isPayoff && !loanAccountId) next.loan = t('validation.required');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const trimmedNotes = notes.trim();
    onSubmit({
      kind,
      name: name.trim(),
      targetAmount: target,
      currency,
      // A payoff goal follows its loan, not funding accounts.
      linkedAccountIds: isPayoff ? [] : linkedAccountIds,
      // Keep the manual amount as a fallback even while accounts are linked.
      manualCurrentAmount: isPayoff || linked ? (initial?.manualCurrentAmount ?? 0) : manual,
      ...(isPayoff ? { loanAccountId } : {}),
      // Always written (0 = none): an edit merges fields, so clearing it must overwrite.
      ...(!isPayoff ? { annualReturnPct: returnPct ?? 0 } : {}),
      ...(targetDate ? { targetDate } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-content">{t('goals.fields.kind')}</span>
        <SegmentedControl
          options={GOAL_KINDS.map((value) => ({ value, label: t(`goalKinds.${value}`) }))}
          value={kind}
          onChange={chooseKind}
          ariaLabel={t('goals.fields.kind')}
        />
      </div>

      {isPayoff &&
        (loans.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-3 text-sm text-content-muted">
            {t('goals.noLoans')}
          </p>
        ) : (
          <SelectField
            id="goal-loan"
            label={t('goals.fields.loan')}
            value={loanAccountId}
            onChange={chooseLoan}
            options={[{ value: '', label: '—' }, ...loanOptions]}
            error={errors.loan}
            required
          />
        ))}

      <TextField
        id="goal-name"
        label={t('goals.fields.name')}
        value={name}
        onChange={setName}
        placeholder={t('goals.namePlaceholder')}
        error={errors.name}
        required
        autoFocus={!initial}
      />

      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="goal-target"
          label={isPayoff ? t('goals.fields.toRepay') : t('goals.fields.targetAmount')}
          value={targetAmount}
          onChange={setTargetAmount}
          type="number"
          inputMode="decimal"
          step="0.01"
          error={errors.targetAmount}
          hint={
            isPayoff && loanAccountId
              ? loans.find((l) => l.account.id === loanAccountId)?.start.terms.originalAmount
                ? t('goals.loanTargetHintOriginal')
                : t('goals.loanTargetHint')
              : undefined
          }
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

      {!isPayoff && (
        <>
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-content">
              {t('goals.fields.fundedBy')}
            </span>
            {fundingAccounts.length === 0 ? (
              <p className="text-xs text-content-subtle">{t('goals.noAccounts')}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {fundingAccounts.map((account) => {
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
            id="goal-return"
            label={t('goals.fields.annualReturn')}
            value={annualReturnPct}
            onChange={setAnnualReturnPct}
            type="number"
            inputMode="decimal"
            step="0.1"
            placeholder={kind === 'invest' ? '7' : '2'}
            error={errors.annualReturnPct}
            hint={t('goals.annualReturnHint')}
          />
        </>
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
