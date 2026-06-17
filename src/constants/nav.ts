import {
  LayoutDashboard,
  PieChart,
  Wallet,
  Target,
  CalendarRange,
  Calculator,
  type LucideIcon,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';

export interface NavItem {
  /** Route path. */
  to: string;
  /** i18n key under `nav.*`. */
  labelKey: `nav.${'dashboard' | 'portfolio' | 'accounts' | 'goals' | 'monthly' | 'planning'}`;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: ROUTES.portfolio, labelKey: 'nav.portfolio', icon: PieChart },
  { to: ROUTES.accounts, labelKey: 'nav.accounts', icon: Wallet },
  { to: ROUTES.goals, labelKey: 'nav.goals', icon: Target },
  { to: ROUTES.monthly, labelKey: 'nav.monthly', icon: CalendarRange },
  { to: ROUTES.planning, labelKey: 'nav.planning', icon: Calculator },
];
