import {
  Banknote,
  Bitcoin,
  HandCoins,
  Landmark,
  LineChart,
  PiggyBank,
  type LucideIcon,
} from 'lucide-react';
import type { AccountType } from '@/constants/finance';

/** One grey outline icon per account type — identity, not colour. */
export const ACCOUNT_TYPE_ICON: Record<AccountType, LucideIcon> = {
  bank: Landmark,
  savings: PiggyBank,
  broker: LineChart,
  crypto: Bitcoin,
  cash: Banknote,
  loan: HandCoins,
};
