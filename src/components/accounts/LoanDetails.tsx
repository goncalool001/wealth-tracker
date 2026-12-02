import { useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { TextField } from '@/components/forms/fields';
import { useFormatters } from '@/hooks/useFormatters';
import { useUpdateAccount } from '@/hooks/useAccounts';
import { prepaymentEffect } from '@/services/calc/loan';
import { toast } from '@/store/toastStore';
import { todayIso } from '@/utils/date';
import type { LoanRow } from '@/services/derive/types';
import type { LoanEvent } from '@/types/account';

const SCHEDULE_PREVIEW = 6;

/**
 * One loan in full: what is owed, the next payment and how it splits, when it
 * ends and what interest is left; the changes logged against the schedule
 * (partial repayments, balances from a statement); a what-if for an extra
 * repayment; and the upcoming payments.
 */
export function LoanDetails({ row }: { row: LoanRow }) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const updateAccount = useUpdateAccount();
  const { account, start, summary } = row;
  const terms = start.terms;
  const cur = account.currency;
  const money = (n: number) => fmt.currency(n, cur);

  const [kind, setKind] = useState<LoanEvent['kind']>('prepayment');
  const [date, setDate] = useState(todayIso());
  const [amount, setAmount] = useState('');
  const [whatIf, setWhatIf] = useState('');
  const [showAll, setShowAll] = useState(false);

  const saveEvents = async (events: LoanEvent[]) => {
    try {
      await updateAccount.mutateAsync({ id: account.id, patch: { loan: { ...terms, events } } });
      toast.success(t('accounts.loan.saved'));
    } catch {
      toast.error(t('accounts.saveError'));
    }
  };

  const addEvent = async (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!amount.trim() || !Number.isFinite(value) || value < 0 || !date) return;
    const event: LoanEvent = { id: `${Date.now().toString(36)}`, date, kind, amount: value };
    await saveEvents([...terms.events, event]);
    setAmount('');
  };

  const whatIfValue = Number(whatIf);
  const effect = useMemo(
    () => (whatIfValue > 0 ? prepaymentEffect(start, todayIso(), whatIfValue) : null),
    [start, whatIfValue],
  );

  // Upcoming instalments and logged repayments, so the balance never jumps unexplained.
  const upcoming = summary.schedule.filter((s) => s.kind !== 'balance');
  const shown = showAll ? upcoming : upcoming.slice(0, SCHEDULE_PREVIEW);
  const events = [...terms.events].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
        <Fact label={t('accounts.loan.owedToday')} value={money(summary.balance)} />
        <Fact
          label={t('accounts.loan.nextPayment')}
          value={summary.next ? money(summary.next.payment) : '—'}
          hint={summary.next ? fmt.date(summary.next.date) : undefined}
        />
        <Fact
          label={t('accounts.loan.paidOff')}
          value={
            summary.payoffDate
              ? fmt.monthYear(summary.payoffDate)
              : summary.scheduled
                ? t('accounts.loan.never')
                : t('accounts.loan.noSchedule')
          }
          hint={
            Number.isFinite(summary.paymentsLeft)
              ? t('accounts.loan.paymentsLeft', { count: summary.paymentsLeft })
              : undefined
          }
        />
        <Fact label={t('accounts.loan.interestLeft')} value={money(summary.interestLeft)} />
      </dl>

      {summary.next && (
        <p className="-mt-3 text-xs text-content-subtle">
          {t('accounts.loan.split', {
            interest: money(summary.next.interest),
            tax: money(summary.next.tax),
            capital: money(summary.next.capital),
          })}
        </p>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">{t('accounts.loan.logTitle')}</h3>
        <form onSubmit={addEvent} className="space-y-3">
          <SegmentedControl
            options={[
              { value: 'prepayment', label: t('accounts.loan.kindPrepayment') },
              { value: 'balance', label: t('accounts.loan.kindBalance') },
            ]}
            value={kind}
            onChange={setKind}
            ariaLabel={t('accounts.loan.logTitle')}
          />
          <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
            <TextField
              id="loan-event-date"
              label={t('accounts.loan.date')}
              value={date}
              onChange={setDate}
              type="date"
              required
            />
            <TextField
              id="loan-event-amount"
              label={t('accounts.loan.amount')}
              value={amount}
              onChange={setAmount}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              required
            />
            <Button type="submit" variant="outline" loading={updateAccount.isPending}>
              {t('accounts.loan.add')}
            </Button>
          </div>
        </form>

        <h4 className="mb-1 mt-4 text-xs font-medium text-content-muted">
          {t('accounts.loan.events')}
        </h4>
        {events.length === 0 ? (
          <p className="text-sm text-content-subtle">{t('accounts.loan.noEvents')}</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="w-28 shrink-0 tabular-nums text-content-muted">
                  {fmt.date(event.date)}
                </span>
                <span className="flex-1 text-content">
                  {event.kind === 'prepayment'
                    ? t('accounts.loan.kindPrepayment')
                    : t('accounts.loan.kindBalance')}
                </span>
                <span className="font-medium tabular-nums text-content">{money(event.amount)}</span>
                <button
                  type="button"
                  onClick={() => void saveEvents(terms.events.filter((x) => x.id !== event.id))}
                  aria-label={t('accounts.loan.removeEvent')}
                  className="grid h-7 w-7 place-items-center rounded-md text-content-subtle transition hover:bg-surface-2 hover:text-content"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">
          {t('accounts.loan.whatIfTitle')}
        </h3>
        <div className="max-w-[12rem]">
          <TextField
            id="loan-what-if"
            label={t('accounts.loan.whatIfAmount')}
            value={whatIf}
            onChange={setWhatIf}
            type="number"
            inputMode="decimal"
            step="50"
            min="0"
            placeholder="500"
          />
        </div>
        {effect && (
          <p className="mt-2 text-sm text-content">
            {terms.prepaymentMode === 'term'
              ? t('accounts.loan.whatIfTerm', {
                  interest: money(effect.interestSaved),
                  months: effect.monthsSaved,
                  date: effect.newPayoffDate ? fmt.monthYear(effect.newPayoffDate) : '—',
                })
              : t('accounts.loan.whatIfInstalment', {
                  interest: money(effect.interestSaved),
                  instalment: money(effect.newInstalment),
                })}
          </p>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-content">{t('accounts.loan.upcoming')}</h3>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-content-subtle">
                  <th className="px-3 py-2 font-medium">{t('accounts.loan.colDate')}</th>
                  <th className="px-3 py-2 text-right font-medium">
                    {t('accounts.loan.colPayment')}
                  </th>
                  <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                    {t('accounts.loan.colInterest')}
                  </th>
                  <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                    {t('accounts.loan.colCapital')}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {t('accounts.loan.colBalance')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((step) => (
                  <tr
                    key={`${step.date}-${step.kind}`}
                    className="border-b border-border/60 last:border-0 tabular-nums"
                  >
                    <td className="px-3 py-1.5 text-content-muted">
                      {fmt.date(step.date)}
                      {step.kind === 'prepayment' && (
                        <span className="block text-xs text-content-subtle">
                          {t('accounts.loan.kindPrepayment')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right text-content">
                      {money(step.payment)}
                      {/* On a phone the split sits under the payment instead of two more columns. */}
                      {step.kind !== 'prepayment' && (
                        <span className="block text-xs text-content-subtle sm:hidden">
                          {t('accounts.loan.splitShort', {
                            interest: money(step.interest + step.tax),
                            capital: money(step.capital),
                          })}
                        </span>
                      )}
                    </td>
                    <td className="hidden px-3 py-1.5 text-right text-content-muted sm:table-cell">
                      {step.kind === 'prepayment' ? '—' : money(step.interest + step.tax)}
                    </td>
                    <td className="hidden px-3 py-1.5 text-right text-content-muted sm:table-cell">
                      {money(step.capital)}
                    </td>
                    <td className="px-3 py-1.5 text-right text-content">{money(step.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {upcoming.length > SCHEDULE_PREVIEW && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-2 text-xs font-medium text-content-muted transition hover:text-content"
            >
              {showAll ? t('accounts.loan.lessSchedule') : t('accounts.loan.fullSchedule')}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-surface p-3">
      <dt className="text-xs text-content-muted">{label}</dt>
      <dd className="mt-0.5 text-base font-semibold tracking-tight text-content">{value}</dd>
      {hint && <dd className="text-xs text-content-subtle">{hint}</dd>}
    </div>
  );
}
