import { useState, type FormEvent } from 'react';
import { LineChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import { recordBalance } from '@/services/calc/cashBalances';
import {
  ACCOUNT_TYPES,
  CASH_ACCOUNT_TYPES,
  DEFAULT_INTEREST_TAX_PCT,
  INVESTED_ACCOUNT_TYPES,
  SUPPORTED_CURRENCIES,
  type AccountType,
  type CurrencyCode,
} from '@/constants/finance';
import { todayIso } from '@/utils/date';
import type { Account, LoanTerms, PrepaymentMode } from '@/types/account';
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
  ratePct?: string;
  interestTaxPct?: string;
  instalment?: string;
  paymentDay?: string;
  originalAmount?: string;
  startDate?: string;
}

const isNumber = (value: string) => value.trim() !== '' && !Number.isNaN(Number(value));

export function AccountForm({ initial, submitting, onSubmit, onCancel }: AccountFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<AccountType>(initial?.type ?? 'bank');
  const [balance, setBalance] = useState(initial ? String(initial.balance) : '');
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  // Loan terms (only used when the type is Loan).
  const loan = initial?.loan;
  const [balanceDate, setBalanceDate] = useState(loan?.balanceDate ?? todayIso());
  const [ratePct, setRatePct] = useState(loan ? String(loan.ratePct) : '');
  const [interestTaxPct, setInterestTaxPct] = useState(
    String(loan?.interestTaxPct ?? DEFAULT_INTEREST_TAX_PCT),
  );
  const [instalment, setInstalment] = useState(loan?.instalment ? String(loan.instalment) : '');
  const [paymentDay, setPaymentDay] = useState(loan?.instalment ? String(loan.paymentDay) : '');
  const [prepaymentMode, setPrepaymentMode] = useState<PrepaymentMode>(
    loan?.prepaymentMode ?? 'instalment',
  );
  const [originalAmount, setOriginalAmount] = useState(
    loan?.originalAmount ? String(loan.originalAmount) : '',
  );
  const [startDate, setStartDate] = useState(loan?.startDate ?? '');

  const isInvestment = INVESTED_ACCOUNT_TYPES.includes(type);
  const isLoan = type === 'loan';
  // Without an instalment the loan has no schedule (e.g. money owed to family).
  const hasInstalment = instalment.trim() !== '';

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
    if (isLoan) {
      if (!isNumber(ratePct) || Number(ratePct) < 0) nextErrors.ratePct = t('validation.number');
      if (!isNumber(interestTaxPct) || Number(interestTaxPct) < 0) {
        nextErrors.interestTaxPct = t('validation.number');
      }
      if (hasInstalment) {
        if (!isNumber(instalment) || Number(instalment) <= 0) {
          nextErrors.instalment = t('validation.number');
        }
        const day = Number(paymentDay);
        if (!Number.isInteger(day) || day < 1 || day > 31) {
          nextErrors.paymentDay = t('validation.number');
        }
      }
      if (originalAmount.trim() !== '' && (!isNumber(originalAmount) || Number(originalAmount) <= 0)) {
        nextErrors.originalAmount = t('validation.number');
      }
      if (startDate && startDate > balanceDate) nextErrors.startDate = t('accounts.loan.startAfterBalance');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const trimmedNotes = notes.trim();
    const loanTerms: LoanTerms | undefined = isLoan
      ? {
          ratePct: Number(ratePct),
          interestTaxPct: Number(interestTaxPct),
          instalment: hasInstalment ? Number(instalment) : 0,
          // Kept even without an instalment, so adding one later keeps the day.
          paymentDay:
            Number.isInteger(Number(paymentDay)) && Number(paymentDay) >= 1 && Number(paymentDay) <= 31
              ? Number(paymentDay)
              : 1,
          prepaymentMode,
          ...(originalAmount.trim() !== '' ? { originalAmount: Number(originalAmount) } : {}),
          ...(startDate ? { startDate } : {}),
          balanceDate,
          // Logged repayments and statement balances are kept across edits.
          events: loan?.events ?? [],
        }
      : undefined;
    // A cash balance typed here is recorded like "Update balance" (dated today).
    const isCashType = CASH_ACCOUNT_TYPES.includes(type);
    const history = !isCashType
      ? {}
      : !initial
        ? { balanceHistory: [{ date: todayIso(), balance: parsedBalance }] }
        : parsedBalance !== initial.balance
          ? recordBalance(initial, todayIso(), parsedBalance)
          : {};
    onSubmit({
      name: name.trim(),
      type,
      // Investment balances are derived from the portfolio — never user-entered.
      // A loan's balance is what is owed, kept positive.
      balance: isInvestment ? (initial?.balance ?? 0) : isLoan ? Math.abs(parsedBalance) : parsedBalance,
      currency,
      ...(loanTerms ? { loan: loanTerms } : {}),
      ...history,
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
      ) : isLoan ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="loan-owed"
              label={t('accounts.loan.owed')}
              value={balance}
              onChange={setBalance}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              error={errors.balance}
              required
            />
            <TextField
              id="loan-balance-date"
              label={t('accounts.loan.balanceDate')}
              value={balanceDate}
              onChange={setBalanceDate}
              type="date"
              required
            />
          </div>
          <p className="-mt-2 text-xs text-content-subtle">{t('accounts.loan.balanceHint')}</p>
          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="loan-rate"
              label={t('accounts.loan.rate')}
              value={ratePct}
              onChange={setRatePct}
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0"
              error={errors.ratePct}
              required
            />
            <TextField
              id="loan-tax"
              label={t('accounts.loan.tax')}
              value={interestTaxPct}
              onChange={setInterestTaxPct}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              error={errors.interestTaxPct}
              hint={t('accounts.loan.taxHint')}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="loan-instalment"
              label={t('accounts.loan.instalment')}
              value={instalment}
              onChange={setInstalment}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              error={errors.instalment}
            />
            <TextField
              id="loan-day"
              label={t('accounts.loan.paymentDay')}
              value={paymentDay}
              onChange={setPaymentDay}
              type="number"
              inputMode="numeric"
              step="1"
              min="1"
              placeholder="1–31"
              error={errors.paymentDay}
              required={hasInstalment}
            />
          </div>
          <p className="-mt-2 text-xs text-content-subtle">{t('accounts.loan.instalmentHint')}</p>
          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="loan-original"
              label={t('accounts.loan.originalAmount')}
              value={originalAmount}
              onChange={setOriginalAmount}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              error={errors.originalAmount}
            />
            <TextField
              id="loan-start"
              label={t('accounts.loan.startDate')}
              value={startDate}
              onChange={setStartDate}
              type="date"
              max={balanceDate}
              error={errors.startDate}
            />
          </div>
          <p className="-mt-2 text-xs text-content-subtle">{t('accounts.loan.startHint')}</p>
          {hasInstalment && (
            <SelectField
              id="loan-mode"
              label={t('accounts.loan.prepaymentMode')}
              value={prepaymentMode}
              onChange={(v) => setPrepaymentMode(v as PrepaymentMode)}
              options={[
                { value: 'instalment', label: t('accounts.loan.modeInstalment') },
                { value: 'term', label: t('accounts.loan.modeTerm') },
              ]}
            />
          )}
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
