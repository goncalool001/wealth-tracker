import { accountsService } from '@/services/firestore/accountsService';
import { transactionsService } from '@/services/firestore/transactionsService';
import { goalsService } from '@/services/firestore/goalsService';
import { monthlyService } from '@/services/firestore/monthlyService';
import {
  accountSnapshotsService,
  portfolioSnapshotsService,
  snapshotsService,
} from '@/services/firestore/snapshotsService';
import { assetMetadataCacheService } from '@/services/firestore/assetMetadataService';
import { addDays, todayIso } from '@/utils/date';
import type { CreateInput } from '@/types/common';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { AccountSnapshot, DailySnapshot, PortfolioSnapshot } from '@/types/snapshot';
import type { AssetMetadataDoc } from '@/types/assetMetadata';

const SEED_FLAG = 'wt:seeded';

const accounts: CreateInput<Account>[] = [
  { name: 'Revolut', type: 'bank', balance: 3250.5, currency: 'EUR' },
  { name: 'Savings — Trade Republic', type: 'savings', balance: 12000, currency: 'EUR' },
  { name: 'Trading 212', type: 'broker', balance: 8650.3, currency: 'EUR' },
  { name: 'Coinbase', type: 'crypto', balance: 2120.75, currency: 'EUR' },
  { name: 'Wallet', type: 'cash', balance: 400, currency: 'EUR' },
];

const transactions: CreateInput<Transaction>[] = [
  // Older holdings (2024) — portfolio history.
  { symbol: 'AAPL', name: 'Apple Inc.', assetType: 'stock', side: 'buy', quantity: 10, price: 150, currency: 'USD', date: '2024-03-15' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', assetType: 'stock', side: 'buy', quantity: 5, price: 320, currency: 'USD', date: '2024-07-01' },
  { symbol: 'VWCE', name: 'Vanguard FTSE All-World', assetType: 'etf', side: 'buy', quantity: 25, price: 105, currency: 'EUR', date: '2024-05-20' },
  { symbol: 'BTC', name: 'Bitcoin', assetType: 'crypto', side: 'buy', quantity: 0.05, price: 38000, currency: 'EUR', date: '2024-01-10' },
  { symbol: 'ETH', name: 'Ethereum', assetType: 'crypto', side: 'buy', quantity: 0.5, price: 2200, currency: 'EUR', date: '2024-02-14' },
  // Recent activity across the recorded months — drives "invested this month" /
  // net deployed. May 2026 includes a sell, so net deployed < gross that month.
  { symbol: 'VWCE', name: 'Vanguard FTSE All-World', assetType: 'etf', side: 'buy', quantity: 4, price: 112, currency: 'EUR', date: '2025-12-10' },
  { symbol: 'AAPL', name: 'Apple Inc.', assetType: 'stock', side: 'buy', quantity: 2, price: 175, currency: 'USD', date: '2026-01-12' },
  { symbol: 'BTC', name: 'Bitcoin', assetType: 'crypto', side: 'buy', quantity: 0.01, price: 42000, currency: 'EUR', date: '2026-02-08' },
  { symbol: 'VWCE', name: 'Vanguard FTSE All-World', assetType: 'etf', side: 'buy', quantity: 5, price: 113, currency: 'EUR', date: '2026-03-20' },
  { symbol: 'VWCE', name: 'Vanguard FTSE All-World', assetType: 'etf', side: 'buy', quantity: 10, price: 110, currency: 'EUR', date: '2026-04-15' },
  { symbol: 'ETH', name: 'Ethereum', assetType: 'crypto', side: 'buy', quantity: 0.2, price: 2300, currency: 'EUR', date: '2026-05-05' },
  { symbol: 'AAPL', name: 'Apple Inc.', assetType: 'stock', side: 'sell', quantity: 1, price: 180, currency: 'USD', date: '2026-05-22' },
  { symbol: 'VWCE', name: 'Vanguard FTSE All-World', assetType: 'etf', side: 'buy', quantity: 6, price: 114, currency: 'EUR', date: '2026-06-10' },
];

const goals: CreateInput<Goal>[] = [
  { name: 'Emergency Fund', targetAmount: 15000, manualCurrentAmount: 12000, linkedAccountIds: [], currency: 'EUR' },
  { name: 'House Deposit', targetAmount: 50000, manualCurrentAmount: 18500, linkedAccountIds: [], currency: 'EUR', targetDate: '2027-12-31' },
  { name: 'Dream Trip', targetAmount: 6000, manualCurrentAmount: 2400, linkedAccountIds: [], currency: 'EUR', targetDate: '2026-09-01' },
];

// Income + recorded end-of-month cash; everything else is derived. The earliest
// month carries an explicit startCash seed so the chain is deterministic. Recent
// buys/sells land in these months, so savings = ΔCash + net deployed each month.
const monthly: CreateInput<MonthlyEntry>[] = [
  { month: '2025-12', income: 3200, endCash: 15650, startCash: 14800, currency: 'EUR' }, // ΔCash +850 + VWCE 448
  { month: '2026-01', income: 3200, endCash: 16250, currency: 'EUR' }, // ΔCash +600 + AAPL ~322
  { month: '2026-02', income: 3200, endCash: 17170, currency: 'EUR' }, // ΔCash +920 + BTC 420
  { month: '2026-03', income: 3350, endCash: 18120, currency: 'EUR' }, // ΔCash +950 + VWCE 565
  { month: '2026-04', income: 3350, endCash: 17820, currency: 'EUR' }, // ΔCash −300 + VWCE 1100 → savings 800
  { month: '2026-05', income: 3350, endCash: 18850, currency: 'EUR' }, // ΔCash +1030 + ETH 460 − AAPL sell ~166
  { month: '2026-06', income: 3350, endCash: 19400, currency: 'EUR' }, // ΔCash +550 + VWCE 684
];

// Pre-seeded exposure metadata for the demo's stock/ETF holdings (crypto is
// hardcoded at read time). Lets the breakdown charts populate without the
// scrapers, which only run on a deployed Vercel + Firebase setup.
const SEED_FETCHED_AT = todayIso() + 'T12:00:00.000Z';
const seedMetadata: CreateInput<AssetMetadataDoc>[] = [
  {
    symbol: 'AAPL',
    assetType: 'stock',
    countries: [{ name: 'United States', weight: 100 }],
    sectors: [{ name: 'Technology', weight: 100 }],
    industries: [{ name: 'Consumer Electronics', weight: 100 }],
    fetchedAt: SEED_FETCHED_AT,
    source: 'yahoo',
  },
  {
    symbol: 'MSFT',
    assetType: 'stock',
    countries: [{ name: 'United States', weight: 100 }],
    sectors: [{ name: 'Technology', weight: 100 }],
    industries: [{ name: 'Software', weight: 100 }],
    fetchedAt: SEED_FETCHED_AT,
    source: 'yahoo',
  },
  {
    symbol: 'VWCE',
    assetType: 'etf',
    countries: [
      { name: 'United States', weight: 62 },
      { name: 'Japan', weight: 6 },
      { name: 'United Kingdom', weight: 4 },
      { name: 'Canada', weight: 3 },
      { name: 'France', weight: 3 },
      { name: 'Switzerland', weight: 3 },
      { name: 'China', weight: 3 },
      { name: 'Germany', weight: 2 },
      { name: 'Australia', weight: 2 },
      { name: 'Taiwan', weight: 2 },
      { name: 'India', weight: 2 },
      { name: 'Netherlands', weight: 1.5 },
    ],
    sectors: [
      { name: 'Technology', weight: 25 },
      { name: 'Financials', weight: 16 },
      { name: 'Industrials', weight: 12 },
      { name: 'Health Care', weight: 11 },
      { name: 'Consumer Discretionary', weight: 10 },
      { name: 'Communication', weight: 7 },
      { name: 'Consumer Staples', weight: 6 },
      { name: 'Energy', weight: 4 },
      { name: 'Materials', weight: 4 },
      { name: 'Utilities', weight: 2.5 },
      { name: 'Real Estate', weight: 2.5 },
    ],
    industries: [],
    fetchedAt: SEED_FETCHED_AT,
    source: 'justetf',
  },
];

interface SeedHistory {
  daily: CreateInput<DailySnapshot>[];
  portfolio: CreateInput<PortfolioSnapshot>[];
  accounts: CreateInput<AccountSnapshot>[];
}

/**
 * ~90 trailing days of consistent history (ending yesterday), trending up — for
 * the Dashboard, Portfolio value, and Accounts cash charts. Market value, cash
 * and net worth stay coherent across the three collections; cost basis rises
 * more slowly than market value so P/L grows over the window.
 */
function buildHistory(): SeedHistory {
  const days = 90;
  const start = 21000;
  const end = 28500;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const history: SeedHistory = { daily: [], portfolio: [], accounts: [] };

  for (let i = days; i >= 1; i -= 1) {
    const date = addDays(todayIso(), -i);
    const progress = (days - i) / days;
    const noise = Math.sin(i / 3) * 250 + Math.cos(i / 7) * 180;
    const netWorth = r2(start + (end - start) * progress + noise);
    const marketValue = r2(netWorth * 0.45);
    const cash = r2(netWorth - marketValue);
    const totalCost = r2(marketValue * (0.92 - 0.12 * progress));

    history.daily.push({
      date,
      netWorthEur: netWorth,
      portfolioValueEur: marketValue,
      cashEur: cash,
      goalProgress: {},
    });
    history.portfolio.push({
      date,
      marketValue,
      totalCost,
      pl: r2(marketValue - totalCost),
      currency: 'EUR',
    });
    history.accounts.push({
      date,
      totalCash: cash,
      totalInvested: marketValue,
      netWorth,
      currency: 'EUR',
    });
  }
  return history;
}

/**
 * Seeds the local/demo backend with a realistic dataset on first sign-in, so the
 * app is immediately usable end-to-end with no keys. Idempotent per user.
 */
export async function ensureDemoSeed(uid: string): Promise<void> {
  const flagKey = `${SEED_FLAG}:${uid}`;
  if (localStorage.getItem(flagKey) === '1') return;
  // Mark first so concurrent callers don't double-seed.
  localStorage.setItem(flagKey, '1');

  const history = buildHistory();
  try {
    await Promise.all([
      ...accounts.map((a) => accountsService.create(uid, a)),
      ...transactions.map((t) => transactionsService.create(uid, t)),
      ...goals.map((g) => goalsService.create(uid, g)),
      ...monthly.map((m) => monthlyService.set(uid, m.month, m)),
      ...history.daily.map((s) => snapshotsService.set(uid, s.date, s)),
      ...history.portfolio.map((s) => portfolioSnapshotsService.set(uid, s.date, s)),
      ...history.accounts.map((s) => accountSnapshotsService.set(uid, s.date, s)),
      ...seedMetadata.map((m) => assetMetadataCacheService.set(uid, m.symbol, m)),
    ]);
  } catch {
    // If seeding fails, allow a retry on next load.
    localStorage.removeItem(flagKey);
  }
}
