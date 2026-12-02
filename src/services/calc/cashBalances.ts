import { CASH_ACCOUNT_TYPES } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { Account, BalanceRecord } from '@/types/account';

const isCash = (a: Account) => CASH_ACCOUNT_TYPES.includes(a.type);

const sortedHistory = (account: Account): BalanceRecord[] =>
  [...(account.balanceHistory ?? [])].sort((a, b) => a.date.localeCompare(b.date));

/**
 * An account's balance on `date`: the latest record on or before it; before
 * the first record, the first record; with no history, the current balance.
 */
export function accountBalanceOn(account: Account, date: string): number {
  const history = sortedHistory(account);
  if (history.length === 0) return account.balance;
  let value = history[0].balance;
  for (const record of history) {
    if (record.date > date) break;
    value = record.balance;
  }
  return value;
}

/** Σ cash accounts on `date`, in EUR. */
export function totalCashOn(accounts: readonly Account[], date: string): number {
  return accounts.filter(isCash).reduce((sum, a) => sum + toEur(accountBalanceOn(a, date), a.currency), 0);
}

/** True when any cash account has a recorded balance on or before `date`. */
export function hasCashRecordBy(accounts: readonly Account[], date: string): boolean {
  return accounts.some((a) => isCash(a) && (a.balanceHistory ?? []).some((r) => r.date <= date));
}

/** Every date a cash balance was recorded, ascending. */
export function cashRecordDates(accounts: readonly Account[]): string[] {
  const dates = new Set<string>();
  for (const a of accounts) if (isCash(a)) for (const r of a.balanceHistory ?? []) dates.add(r.date);
  return [...dates].sort();
}

const epochToIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * The account after recording `balance` on `date`. A record on the same date
 * is replaced. The first record also keeps the balance the account had (dated
 * at its last update), so neither the past nor the present is overwritten.
 * `balance` becomes the latest record's value.
 */
export function recordBalance(
  account: Account,
  date: string,
  balance: number,
): Pick<Account, 'balance' | 'balanceHistory'> {
  let history = [...(account.balanceHistory ?? [])];
  if (history.length === 0) {
    // The balance the account had (as of its last update) becomes a record too:
    // before a newer record it keeps the past; after a back-dated one it stays
    // the current balance.
    const previousDate = epochToIso(account.updatedAt || account.createdAt || Date.now());
    if (previousDate !== date) history.push({ date: previousDate, balance: account.balance });
  }
  history = history.filter((r) => r.date !== date);
  history.push({ date, balance });
  history.sort((a, b) => a.date.localeCompare(b.date));
  return { balance: history[history.length - 1].balance, balanceHistory: history };
}

/** The account after removing the record on `date`; `balance` follows the latest left. */
export function removeBalanceRecord(
  account: Account,
  date: string,
): Pick<Account, 'balance' | 'balanceHistory'> {
  const history = sortedHistory(account).filter((r) => r.date !== date);
  return {
    balance: history.length > 0 ? history[history.length - 1].balance : account.balance,
    balanceHistory: history,
  };
}

/** Last day of a YYYY-MM month. */
export const monthEnd = (yearMonth: string): string => {
  const [y, m] = yearMonth.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
