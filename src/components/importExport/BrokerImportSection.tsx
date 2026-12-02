import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Check, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { SelectField } from '@/components/forms/fields';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { useFormatters } from '@/hooks/useFormatters';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { accountsService } from '@/services/firestore/accountsService';
import { transactionsService } from '@/services/firestore/transactionsService';
import { marketDataService } from '@/services/marketData';
import { queryClient } from '@/services/queryClient';
import {
  readBrokerFile,
  summariseInstruments,
  toTransactions,
  type BrokerId,
  type BrokerParseResult,
  type InstrumentRow,
} from '@/services/importExport/brokers';
import { toast } from '@/store/toastStore';
import { cn } from '@/utils/cn';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';

const BROKER_NAME: Record<BrokerId, string> = {
  xtb: 'XTB',
  trade_republic: 'Trade Republic',
};
const NEW_ACCOUNT = '__new__';
const QTY_TOLERANCE = 1e-4;

interface BrokerImportSectionProps {
  accounts: Account[];
  transactions: Transaction[];
}

/** Imports trades from an XTB statement (.xlsx) or a Trade Republic export (.csv) into one account. */
export function BrokerImportSection({ accounts, transactions }: BrokerImportSectionProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const uid = useCurrentUid();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<BrokerParseResult | null>(null);
  const [instruments, setInstruments] = useState<InstrumentRow[]>([]);
  const [accountId, setAccountId] = useState(NEW_ACCOUNT);
  const [importing, setImporting] = useState(false);

  const investmentAccounts = accounts.filter((a) => INVESTED_ACCOUNT_TYPES.includes(a.type));

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let parsed: BrokerParseResult;
    try {
      parsed = await readBrokerFile(file);
    } catch {
      toast.error(t('importExport.broker.unknownFormat'));
      return;
    }
    if (parsed.trades.length === 0) {
      toast.info(t('importExport.broker.noTrades'));
      return;
    }
    const rows = summariseInstruments(parsed, transactions);
    const brokerName = BROKER_NAME[parsed.broker].toLowerCase();
    const sameName = investmentAccounts.find((a) => a.name.toLowerCase().includes(brokerName));
    setResult(parsed);
    setInstruments(rows);
    setAccountId(sameName?.id ?? NEW_ACCOUNT);

    // Trade Republic gives only ISINs: look up the ones the app doesn't know.
    const lookup = marketDataService.lookupIsin;
    if (!lookup) return;
    for (const row of rows.filter((r) => !r.symbol && r.isin)) {
      void lookup(row.isin as string).then((match) => {
        if (!match) return;
        setInstruments((current) =>
          current.map((r) =>
            r.instrumentKey === row.instrumentKey && !r.symbol ? { ...r, symbol: match.symbol } : r,
          ),
        );
      });
    }
  };

  const setSymbol = (key: string, symbol: string) =>
    setInstruments((rows) =>
      rows.map((r) => (r.instrumentKey === key ? { ...r, symbol: symbol.toUpperCase() } : r)),
    );

  const plan = useMemo(
    () => (result ? toTransactions(result, instruments, accountId, transactions) : null),
    [result, instruments, accountId, transactions],
  );

  if (!result || !plan) {
    return (
      <div className="rounded-xl border border-border bg-surface-2/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-content">{t('importExport.broker.title')}</p>
            <p className="text-xs text-content-muted">{t('importExport.broker.hint')}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {t('importExport.broker.choose')}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={handleFile}
          />
        </div>
      </div>
    );
  }

  const broker = BROKER_NAME[result.broker];
  const missingSymbols = instruments.filter((r) => !r.symbol.trim()).length;
  const checked = instruments.filter((r) => r.reportedQuantity !== undefined);
  const mismatched = checked.filter(
    (r) => Math.abs(r.quantity - (r.reportedQuantity ?? 0)) > QTY_TOLERANCE,
  );
  const symbols = new Set(instruments.map((r) => r.symbol.trim().toUpperCase()).filter(Boolean));
  // Hand-entered transactions for these symbols that no trade in the file matched.
  const manualOverlap = Math.max(
    0,
    transactions.filter((tx) => !tx.externalId && symbols.has(tx.symbol.toUpperCase())).length -
      plan.alreadyRecorded,
  );
  const skipped = Object.entries(result.skipped).sort((a, b) => b[1] - a[1]);
  const currency = result.trades[0]?.currency ?? 'EUR';

  const accountOptions = [
    ...investmentAccounts.map((a) => ({ value: a.id, label: a.name })),
    {
      value: NEW_ACCOUNT,
      label: t('importExport.broker.newAccount', { name: broker }),
    },
  ];

  const cancel = () => {
    setResult(null);
    setInstruments([]);
  };

  const handleConfirm = async () => {
    if (!uid || plan.transactions.length === 0) return;
    setImporting(true);
    try {
      let target = accountId;
      if (target === NEW_ACCOUNT) {
        const created = await accountsService.create(uid, {
          name: broker,
          type: 'broker',
          balance: 0,
          currency,
        });
        target = created.id;
      }
      const { transactions: toWrite } = toTransactions(result, instruments, target, transactions);
      for (let i = 0; i < toWrite.length; i += 20) {
        await Promise.all(
          toWrite.slice(i, i + 20).map((tx) => transactionsService.create(uid, tx)),
        );
      }
      await queryClient.invalidateQueries();
      toast.success(t('importExport.broker.imported', { count: toWrite.length, broker }));
      cancel();
    } catch {
      toast.error(t('importExport.importError'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface-2/40 p-4 animate-fade-in">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-content">
          {broker}
          {result.accountNumber && (
            <span className="ml-2 font-normal text-content-muted">{result.accountNumber}</span>
          )}
        </p>
        <p className="text-sm text-content-muted">
          {t('importExport.broker.found', { count: result.trades.length })}
        </p>
      </div>

      <div className="mt-3 max-w-xs">
        <SelectField
          id="broker-import-account"
          label={t('importExport.broker.into')}
          value={accountId}
          onChange={setAccountId}
          options={accountOptions}
        />
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-sm sm:min-w-[520px]">
          <thead>
            <tr className="border-b border-border text-left text-xs text-content-subtle">
              <th className="px-3 py-2 font-medium">{t('importExport.broker.instrument')}</th>
              <th className="px-3 py-2 font-medium">{t('importExport.broker.symbol')}</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                {t('importExport.broker.trades')}
              </th>
              <th className="px-3 py-2 text-right font-medium">{t('importExport.broker.held')}</th>
              {checked.length > 0 && (
                <th className="px-3 py-2 text-right font-medium">
                  {t('importExport.broker.reported', { broker })}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {instruments.map((row) => {
              const off =
                row.reportedQuantity !== undefined &&
                Math.abs(row.quantity - row.reportedQuantity) > QTY_TOLERANCE;
              return (
                <tr key={row.instrumentKey} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2">
                    <div className="max-w-[9rem] truncate text-content sm:max-w-none" title={row.name}>
                      {row.name}
                    </div>
                    <div className="text-xs text-content-subtle">
                      {row.isin ?? row.instrumentKey}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      aria-label={t('importExport.broker.symbolFor', {
                        name: row.name,
                      })}
                      value={row.symbol}
                      onChange={(e) => setSymbol(row.instrumentKey, e.target.value)}
                      placeholder={t('importExport.broker.symbolPlaceholder')}
                      className={cn(
                        'input-base h-8 w-24 py-0 text-sm uppercase sm:w-28',
                        !row.symbol.trim() && 'border-negative',
                      )}
                    />
                  </td>
                  <td className="hidden px-3 py-2 text-right tabular-nums text-content-muted sm:table-cell">
                    {row.trades}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-content">
                    {row.quantity === 0
                      ? t('importExport.broker.soldOut')
                      : fmt.number(row.quantity, 4)}
                  </td>
                  {checked.length > 0 && (
                    <td
                      className={cn(
                        'px-3 py-2 text-right tabular-nums',
                        off ? 'font-medium text-negative' : 'text-content-muted',
                      )}
                    >
                      {row.reportedQuantity !== undefined && (
                        <span className="inline-flex items-center gap-1">
                          {!off && <Check className="h-3.5 w-3.5" aria-hidden />}
                          {fmt.number(row.reportedQuantity, 4)}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-3 space-y-1 text-sm text-content-muted">
        {checked.length > 0 && (
          <li className={cn(mismatched.length > 0 && 'text-negative')}>
            {mismatched.length === 0
              ? t('importExport.broker.reconciled', { broker })
              : t('importExport.broker.mismatch', {
                  count: mismatched.length,
                  broker,
                })}
            {result.reportedValue !== undefined &&
              ` ${t('importExport.broker.reportedValue', {
                broker,
                value: fmt.currency(result.reportedValue, currency),
              })}`}
          </li>
        )}
        {missingSymbols > 0 && (
          <li className="text-negative">
            {t('importExport.broker.missingSymbols', { count: missingSymbols })}
          </li>
        )}
        {plan.alreadyImported > 0 && (
          <li>{t('importExport.broker.duplicates', { count: plan.alreadyImported })}</li>
        )}
        {plan.alreadyRecorded > 0 && (
          <li>{t('importExport.broker.alreadyRecorded', { count: plan.alreadyRecorded })}</li>
        )}
        {manualOverlap > 0 && (
          <li>{t('importExport.broker.manualOverlap', { count: manualOverlap })}</li>
        )}
        {skipped.length > 0 && (
          <li className="text-xs">
            {t('importExport.broker.skipped', {
              list: skipped.map(([label, n]) => `${label} (${n})`).join(', '),
            })}
          </li>
        )}
      </ul>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={cancel} disabled={importing}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={handleConfirm}
          loading={importing}
          disabled={plan.transactions.length === 0}
        >
          {plan.transactions.length === 0
            ? t('importExport.broker.nothingNew')
            : t('importExport.broker.confirm', {
                count: plan.transactions.length,
              })}
        </Button>
      </div>
    </div>
  );
}
