import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteError } from '@/components/layout/RouteError';
import { DashboardPage } from '@/pages/DashboardPage';
import { PortfolioPage } from '@/pages/PortfolioPage';
import { AccountsPage } from '@/pages/AccountsPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { MonthlyPage } from '@/pages/MonthlyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ROUTES } from '@/constants/routes';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: ROUTES.portfolio, element: <PortfolioPage /> },
      { path: ROUTES.accounts, element: <AccountsPage /> },
      { path: ROUTES.goals, element: <GoalsPage /> },
      { path: ROUTES.monthly, element: <MonthlyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
