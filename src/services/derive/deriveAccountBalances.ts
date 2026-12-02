import {
  INVESTED_ACCOUNT_TYPES,
  LIABILITY_ACCOUNT_TYPES,
  type AccountType,
} from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { Account } from '@/types/account';
import type { Position } from '@/services/calc/portfolio';
import type { Transaction } from '@/types/transaction';

/** A holding rolled into an account, with its EUR market value. */
export interface AccountHolding {
  symbol: string;
  marketValueEur: number;
}

export interface DerivedAccountBalances {
  /**
   * EUR balance for every account: cash types = converted manual balance;
   * investment types = rolled-up market value; loans = minus the amount owed.
   */
  byAccountId: Record<string, number>;
  /** Holdings rolled into each investment account, for tooltips/drill-down. */
  holdingsByAccountId: Record<string, AccountHolding[]>;
  /** EUR market value of holdings that resolve to no account (no mapping + no primary of class). */
  unassignedEur: number;
  unassignedHoldings: AccountHolding[];
  /**
   * Per holding (uppercase symbol): the accounts its trades were explicitly
   * made in, and whether part of it still follows the map / class default.
   */
  accountsBySymbol: Record<string, { pinned: string[]; unpinned: boolean }>;
  /** Σ balances of cash/bank/savings accounts (EUR). */
  totalCashEur: number;
  /** Σ owed on loan accounts (EUR, positive). */
  totalDebtEur: number;
  /** Σ rolled-up market value across investment accounts only (excludes unassigned). */
  investmentBalanceEur: number;
  /** Σ market value of all holdings (EUR) — equals total portfolio value by construction. */
  totalInvestedEur: number;
}

const isInvestment = (type: AccountType): boolean => INVESTED_ACCOUNT_TYPES.includes(type);
const isLiability = (type: AccountType): boolean => LIABILITY_ACCOUNT_TYPES.includes(type);

/**
 * The "primary" account of a type is the earliest-created one (stable tiebreak
 * on id), used as the default destination for unmapped holdings of that class.
 */
export function primaryAccountOfType(accounts: Account[], type: AccountType): Account | undefined {
  return accounts
    .filter((a) => a.type === type)
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))[0];
}

/**
 * Resolves the investment account a holding rolls into: an explicit map entry
 * (when it still points to an existing investment account), else the primary
 * Broker for stocks/ETFs/cash or the primary Crypto for crypto. Returns null
 * when no suitable account exists.
 */
export function resolveHoldingAccountId(
  symbol: string,
  assetType: AccountType | 'stock' | 'etf' | 'crypto' | 'cash',
  accounts: Account[],
  map: Record<string, string>,
): string | null {
  const sym = symbol.toUpperCase();
  const explicit = map[sym];
  if (explicit && accounts.some((a) => a.id === explicit && isInvestment(a.type))) {
    return explicit;
  }
  const wantType: AccountType = assetType === 'crypto' ? 'crypto' : 'broker';
  return primaryAccountOfType(accounts, wantType)?.id ?? null;
}

const UNPINNED = '';

/**
 * Net quantity per symbol per account, from trades that name an existing
 * investment account; every other trade counts toward the unpinned bucket.
 */
function pinnedQuantities(
  transactions: readonly Pick<Transaction, 'symbol' | 'side' | 'quantity' | 'accountId'>[],
  accounts: Account[],
): Map<string, Map<string, number>> {
  const investmentIds = new Set(accounts.filter((a) => isInvestment(a.type)).map((a) => a.id));
  const out = new Map<string, Map<string, number>>();
  for (const tx of transactions) {
    const symbol = tx.symbol.toUpperCase();
    const key = tx.accountId && investmentIds.has(tx.accountId) ? tx.accountId : UNPINNED;
    const buckets = out.get(symbol) ?? new Map<string, number>();
    buckets.set(key, (buckets.get(key) ?? 0) + (tx.side === 'buy' ? tx.quantity : -tx.quantity));
    out.set(symbol, buckets);
  }
  return out;
}

/**
 * Splits one holding across accounts by the quantity still held in each.
 * A bucket at or below zero (sold more there than bought) holds nothing; if no
 * account-pinned bucket holds anything, the whole holding is unpinned.
 */
function splitByAccount(
  buckets: Map<string, number> | undefined,
): { accountId: string | null; fraction: number }[] {
  const held = [...(buckets ?? [])].filter(([, qty]) => qty > 1e-9);
  const total = held.reduce((sum, [, qty]) => sum + qty, 0);
  if (!held.some(([key]) => key !== UNPINNED) || total <= 0) {
    return [{ accountId: null, fraction: 1 }];
  }
  return held.map(([key, qty]) => ({
    accountId: key === UNPINNED ? null : key,
    fraction: qty / total,
  }));
}

/**
 * Derives every account's EUR balance. Cash/bank/savings keep their converted
 * manual balance; broker/crypto balances are the rolled-up market value of the
 * holdings mapped to them (locked decision: investment balances are read-only,
 * derived from the Portfolio). A holding whose trades name accounts (e.g. one
 * fund bought at two brokers) is split between them by quantity. Each position is counted exactly once, so the
 * per-account partition always sums back to the total portfolio value.
 */
export function deriveAccountBalances(
  positions: Position[],
  accounts: Account[],
  map: Record<string, string>,
  transactions: readonly Pick<Transaction, 'symbol' | 'side' | 'quantity' | 'accountId'>[] = [],
  /** Amount owed today per loan account (account currency), from its schedule. */
  loanOwed: Record<string, number> = {},
): DerivedAccountBalances {
  const byAccountId: Record<string, number> = {};
  const holdingsByAccountId: Record<string, AccountHolding[]> = {};

  let totalCashEur = 0;
  let totalDebtEur = 0;
  for (const account of accounts) {
    if (isInvestment(account.type)) {
      byAccountId[account.id] = 0;
      holdingsByAccountId[account.id] = [];
    } else if (isLiability(account.type)) {
      const owedEur = toEur(loanOwed[account.id] ?? account.balance, account.currency);
      byAccountId[account.id] = -owedEur;
      totalDebtEur += owedEur;
    } else {
      const eur = toEur(account.balance, account.currency);
      byAccountId[account.id] = eur;
      totalCashEur += eur;
    }
  }

  let totalInvestedEur = 0;
  let unassignedEur = 0;
  const unassignedHoldings: AccountHolding[] = [];
  const accountsBySymbol: DerivedAccountBalances['accountsBySymbol'] = {};
  const pinnedQty = pinnedQuantities(transactions, accounts);

  for (const position of positions) {
    totalInvestedEur += position.marketValueEur;
    const symbol = position.symbol.toUpperCase();
    const fallbackId = resolveHoldingAccountId(position.symbol, position.assetType, accounts, map);
    const shares = splitByAccount(pinnedQty.get(symbol));
    accountsBySymbol[symbol] = {
      pinned: shares.filter((s) => s.accountId !== null).map((s) => s.accountId as string),
      unpinned: shares.some((s) => s.accountId === null),
    };

    // Allocate by quantity share; the last part takes the rounding remainder
    // so the partition still sums to the position's value exactly.
    let allocated = 0;
    shares.forEach((share, i) => {
      const value =
        i === shares.length - 1
          ? position.marketValueEur - allocated
          : position.marketValueEur * share.fraction;
      allocated += value;
      const accountId = share.accountId ?? fallbackId;
      if (accountId && holdingsByAccountId[accountId]) {
        byAccountId[accountId] += value;
        const list = holdingsByAccountId[accountId];
        const same = list.find((h) => h.symbol === position.symbol);
        if (same) same.marketValueEur += value;
        else list.push({ symbol: position.symbol, marketValueEur: value });
      } else {
        unassignedEur += value;
        unassignedHoldings.push({
          symbol: position.symbol,
          marketValueEur: value,
        });
      }
    });
  }

  // Sum the actual per-account partition (investment accounts only) so the
  // reconciliation guard exercises the bucketing logic rather than re-summing
  // the same positions array.
  let investmentBalanceEur = 0;
  for (const account of accounts) {
    if (isInvestment(account.type)) investmentBalanceEur += byAccountId[account.id];
  }

  return {
    byAccountId,
    holdingsByAccountId,
    unassignedEur,
    unassignedHoldings,
    accountsBySymbol,
    totalCashEur,
    totalDebtEur,
    investmentBalanceEur,
    totalInvestedEur,
  };
}

/**
 * Dev guardrail: the per-account partition — Σ investment-account balances plus
 * the unassigned bucket — must equal the total portfolio market value to the
 * cent. Summing the partition (not re-summing positions) catches dropped,
 * double-added, or mis-bucketed holdings.
 */
export function investedReconciles(
  balances: DerivedAccountBalances,
  portfolioValueEur: number,
): boolean {
  const partition = balances.investmentBalanceEur + balances.unassignedEur;
  return Math.abs(partition - portfolioValueEur) < 0.01;
}
