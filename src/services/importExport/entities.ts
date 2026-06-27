import {
  ACCOUNT_TYPES,
  ASSET_TYPES,
  SUPPORTED_CURRENCIES,
  TRANSACTION_SIDES,
  type AccountType,
  type AssetType,
  type CurrencyCode,
  type TransactionSide,
} from '@/constants/finance';
import { accountsService } from '@/services/firestore/accountsService';
import { transactionsService } from '@/services/firestore/transactionsService';
import { goalsService } from '@/services/firestore/goalsService';
import { monthlyService } from '@/services/firestore/monthlyService';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { EntityIO, RawRecord } from './types';

const str = (r: RawRecord, key: string): string => String(r[key] ?? '').trim();
const num = (r: RawRecord, key: string): number => Number(r[key] ?? 0);
const optStr = (r: RawRecord, key: string): { notes?: string } => {
  const value = str(r, key);
  return value ? { notes: value } : {};
};

const accountsIO: EntityIO<Account> = {
  key: 'accounts',
  labelKey: 'nav.accounts',
  service: accountsService,
  idFor: () => null,
  columns: [
    { header: 'Name', type: 'string', required: true, example: 'Revolut' },
    { header: 'Type', type: 'enum', required: true, enumValues: ACCOUNT_TYPES, example: 'bank' },
    { header: 'Balance', type: 'number', required: true, example: 1000 },
    { header: 'Currency', type: 'enum', required: true, enumValues: SUPPORTED_CURRENCIES, example: 'EUR' },
    { header: 'Notes', type: 'string', required: false, example: '' },
  ],
  toRow: (a) => [a.name, a.type, a.balance, a.currency, a.notes ?? ''],
  fromRecord: (r) => ({
    name: str(r, 'Name'),
    type: str(r, 'Type') as AccountType,
    balance: num(r, 'Balance'),
    currency: str(r, 'Currency') as CurrencyCode,
    ...optStr(r, 'Notes'),
  }),
};

const transactionsIO: EntityIO<Transaction> = {
  key: 'transactions',
  labelKey: 'nav.portfolio',
  service: transactionsService,
  idFor: () => null,
  columns: [
    { header: 'Symbol', type: 'string', required: true, example: 'AAPL' },
    { header: 'Name', type: 'string', required: true, example: 'Apple Inc.' },
    { header: 'Type', type: 'enum', required: true, enumValues: ASSET_TYPES, example: 'stock' },
    { header: 'Side', type: 'enum', required: true, enumValues: TRANSACTION_SIDES, example: 'buy' },
    { header: 'Quantity', type: 'number', required: true, example: 10 },
    { header: 'Price', type: 'number', required: true, example: 150 },
    { header: 'Currency', type: 'enum', required: true, enumValues: SUPPORTED_CURRENCIES, example: 'USD' },
    { header: 'Date', type: 'date', required: true, example: '2024-03-15' },
    { header: 'Fees', type: 'number', required: false, example: '' },
    { header: 'Notes', type: 'string', required: false, example: '' },
  ],
  toRow: (t) => [
    t.symbol,
    t.name,
    t.assetType,
    t.side,
    t.quantity,
    t.price,
    t.currency,
    t.date,
    t.fees ?? '',
    t.notes ?? '',
  ],
  fromRecord: (r) => {
    const fees = str(r, 'Fees');
    return {
      symbol: str(r, 'Symbol').toUpperCase(),
      name: str(r, 'Name'),
      assetType: str(r, 'Type') as AssetType,
      side: str(r, 'Side') as TransactionSide,
      quantity: num(r, 'Quantity'),
      price: num(r, 'Price'),
      currency: str(r, 'Currency') as CurrencyCode,
      date: str(r, 'Date'),
      ...(fees ? { fees: Number(fees) } : {}),
      ...optStr(r, 'Notes'),
    };
  },
};

const goalsIO: EntityIO<Goal> = {
  key: 'goals',
  labelKey: 'nav.goals',
  service: goalsService,
  idFor: () => null,
  columns: [
    { header: 'Name', type: 'string', required: true, example: 'Emergency Fund' },
    { header: 'Target', type: 'number', required: true, example: 15000 },
    { header: 'Current', type: 'number', required: true, example: 5000 },
    { header: 'Currency', type: 'enum', required: true, enumValues: SUPPORTED_CURRENCIES, example: 'EUR' },
    { header: 'TargetDate', type: 'date', required: false, example: '2027-12-31' },
    { header: 'Notes', type: 'string', required: false, example: '' },
  ],
  toRow: (g) => [
    g.name,
    g.targetAmount,
    g.manualCurrentAmount,
    g.currency,
    g.targetDate ?? '',
    g.notes ?? '',
  ],
  fromRecord: (r) => {
    const targetDate = str(r, 'TargetDate');
    return {
      name: str(r, 'Name'),
      targetAmount: num(r, 'Target'),
      // Import sets the manual fallback; account links are managed in the UI.
      manualCurrentAmount: num(r, 'Current'),
      linkedAccountIds: [],
      currency: str(r, 'Currency') as CurrencyCode,
      ...(targetDate ? { targetDate } : {}),
      ...optStr(r, 'Notes'),
    };
  },
};

const monthlyIO: EntityIO<MonthlyEntry> = {
  key: 'monthly',
  labelKey: 'nav.monthly',
  service: monthlyService,
  idFor: (input) => input.month,
  columns: [
    { header: 'Month', type: 'month', required: true, example: '2026-01' },
    { header: 'Salary', type: 'number', required: true, example: 3000 },
    { header: 'Expenses', type: 'number', required: true, example: 1800 },
    { header: 'Saved', type: 'number', required: true, example: 700 },
    { header: 'Invested', type: 'number', required: true, example: 500 },
    { header: 'Currency', type: 'enum', required: true, enumValues: SUPPORTED_CURRENCIES, example: 'EUR' },
    { header: 'Notes', type: 'string', required: false, example: '' },
  ],
  toRow: (m) => [m.month, m.salary, m.expenses, m.saved, m.invested, m.currency, m.notes ?? ''],
  fromRecord: (r) => ({
    month: str(r, 'Month'),
    salary: num(r, 'Salary'),
    expenses: num(r, 'Expenses'),
    saved: num(r, 'Saved'),
    invested: num(r, 'Invested'),
    currency: str(r, 'Currency') as CurrencyCode,
    ...optStr(r, 'Notes'),
  }),
};

export const accountsEntityIO = accountsIO;
export const transactionsEntityIO = transactionsIO;
export const goalsEntityIO = goalsIO;
export const monthlyEntityIO = monthlyIO;
