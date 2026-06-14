import { Landmark, PiggyBank, LineChart, Bitcoin, Banknote, type LucideIcon } from 'lucide-react';
import type { AccountType } from '@/constants/finance';

interface AccountTypeMeta {
  icon: LucideIcon;
  /** Tailwind classes for the icon chip (readable in both themes). */
  accent: string;
}

export const ACCOUNT_TYPE_META: Record<AccountType, AccountTypeMeta> = {
  bank: { icon: Landmark, accent: 'bg-blue-500/15 text-blue-500' },
  savings: { icon: PiggyBank, accent: 'bg-emerald-500/15 text-emerald-500' },
  broker: { icon: LineChart, accent: 'bg-violet-500/15 text-violet-500' },
  crypto: { icon: Bitcoin, accent: 'bg-amber-500/15 text-amber-500' },
  cash: { icon: Banknote, accent: 'bg-teal-500/15 text-teal-500' },
};
