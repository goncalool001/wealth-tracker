import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/forms/fields';
import { useFormatters } from '@/hooks/useFormatters';
import { useUpdateAccount } from '@/hooks/useAccounts';
import { recordBalance, removeBalanceRecord } from '@/services/calc/cashBalances';
import { toast } from '@/store/toastStore';
import { todayIso } from '@/utils/date';
import type { Account } from '@/types/account';

/**
 * Records a cash account's balance on a date. Each record is kept, so Monthly
 * Finance and the cash and net-worth charts know the cash on past dates; the
 * account's balance is always the latest record.
 */
export function BalanceUpdate({ account, onDone }: { account: Account; onDone: () => void }) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const updateAccount = useUpdateAccount();
  const [date, setDate] = useState(todayIso());
  const [balance, setBalance] = useState('');
  const [error, setError] = useState<string | undefined>();

  const history = [...(account.balanceHistory ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const save = async (patch: Pick<Account, 'balance' | 'balanceHistory'>, close: boolean) => {
    try {
      await updateAccount.mutateAsync({ id: account.id, patch });
      toast.success(t('accounts.balance.saved'));
      if (close) onDone();
    } catch {
      toast.error(t('accounts.saveError'));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(balance);
    if (balance.trim() === '' || !Number.isFinite(value) || !date) {
      setError(t('validation.number'));
      return;
    }
    setError(undefined);
    void save(recordBalance(account, date, value), true);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <TextField
            id="balance-amount"
            label={t('accounts.balance.amount')}
            value={balance}
            onChange={setBalance}
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder={String(account.balance)}
            error={error}
            required
            autoFocus
          />
          <TextField
            id="balance-date"
            label={t('accounts.balance.date')}
            value={date}
            onChange={setDate}
            type="date"
            required
          />
        </div>
        <p className="text-xs text-content-subtle">{t('accounts.balance.hint')}</p>
        <div className="flex justify-end">
          <Button type="submit" loading={updateAccount.isPending}>
            {t('common.save')}
          </Button>
        </div>
      </form>

      {history.length > 0 && (
        <section>
          <h3 className="mb-1 text-xs font-medium text-content-muted">{t('accounts.balance.history')}</h3>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {history.map((record) => (
              <li key={record.date} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="flex-1 tabular-nums text-content-muted">{fmt.date(record.date)}</span>
                <span className="font-medium tabular-nums text-content">
                  {fmt.currency(record.balance, account.currency)}
                </span>
                <button
                  type="button"
                  onClick={() => void save(removeBalanceRecord(account, record.date), false)}
                  aria-label={t('accounts.balance.remove')}
                  className="grid h-7 w-7 place-items-center rounded-md text-content-subtle transition hover:bg-surface-2 hover:text-content"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
