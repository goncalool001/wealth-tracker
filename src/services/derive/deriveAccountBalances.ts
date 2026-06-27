import { INVESTED_ACCOUNT_TYPES, type AccountType } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { Account } from '@/types/account';
import type { Position } from '@/services/calc/portfolio';

/** A holding rolled into an account, with its EUR market value. */
export interface AccountHolding {
  symbol: string;
  marketValueEur: number;
}

export interface DerivedAccountBalances {
  /** EUR balance for every account: cash types = converted manual balance; investment types = rolled-up market value. */
  byAccountId: Record<string, number>;
  /** Holdings rolled into each investment account, for tooltips/drill-down. */
  holdingsByAccountId: Record<string, AccountHolding[]>;
  /** EUR market value of holdings that resolve to no account (no mapping + no primary of class). */
  unassignedEur: number;
  unassignedHoldings: AccountHolding[];
  /** Σ balances of cash/bank/savings accounts (EUR). */
  totalCashEur: number;
  /** Σ rolled-up market value across investment accounts only (excludes unassigned). */
  investmentBalanceEur: number;
  /** Σ market value of all holdings (EUR) — equals total portfolio value by construction. */
  totalInvestedEur: number;
}

const isInvestment = (type: AccountType): boolean => INVESTED_ACCOUNT_TYPES.includes(type);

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

/**
 * Derives every account's EUR balance. Cash/bank/savings keep their converted
 * manual balance; broker/crypto balances are the rolled-up market value of the
 * holdings mapped to them (locked decision: investment balances are read-only,
 * derived from the Portfolio). Each position is counted exactly once, so the
 * per-account partition always sums back to the total portfolio value.
 */
export function deriveAccountBalances(
  positions: Position[],
  accounts: Account[],
  map: Record<string, string>,
): DerivedAccountBalances {
  const byAccountId: Record<string, number> = {};
  const holdingsByAccountId: Record<string, AccountHolding[]> = {};

  let totalCashEur = 0;
  for (const account of accounts) {
    if (isInvestment(account.type)) {
      byAccountId[account.id] = 0;
      holdingsByAccountId[account.id] = [];
    } else {
      const eur = toEur(account.balance, account.currency);
      byAccountId[account.id] = eur;
      totalCashEur += eur;
    }
  }

  let totalInvestedEur = 0;
  let unassignedEur = 0;
  const unassignedHoldings: AccountHolding[] = [];

  for (const position of positions) {
    totalInvestedEur += position.marketValueEur;
    const holding: AccountHolding = {
      symbol: position.symbol,
      marketValueEur: position.marketValueEur,
    };
    const accountId = resolveHoldingAccountId(position.symbol, position.assetType, accounts, map);
    if (accountId && holdingsByAccountId[accountId]) {
      byAccountId[accountId] += position.marketValueEur;
      holdingsByAccountId[accountId].push(holding);
    } else {
      unassignedEur += position.marketValueEur;
      unassignedHoldings.push(holding);
    }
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
    totalCashEur,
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
