import { PieChart, Target, Wallet, CalendarRange, type LucideIcon } from 'lucide-react';
import type { QuickAction } from '@/store/uiStore';

export interface QuickActionItem {
  key: QuickAction;
  icon: LucideIcon;
  labelKey: `quickActions.${QuickAction}`;
}

/** The "add anything" actions, offered from the header's New menu and the phone sheet. */
export const QUICK_ACTIONS: QuickActionItem[] = [
  { key: 'transaction', icon: PieChart, labelKey: 'quickActions.transaction' },
  { key: 'account', icon: Wallet, labelKey: 'quickActions.account' },
  { key: 'goal', icon: Target, labelKey: 'quickActions.goal' },
  { key: 'monthly', icon: CalendarRange, labelKey: 'quickActions.monthly' },
];
