import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteError } from '@/components/layout/RouteError';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { DashboardPage } from '@/pages/DashboardPage';
import { PortfolioPage } from '@/pages/PortfolioPage';
import { AccountsPage } from '@/pages/AccountsPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { MonthlyPage } from '@/pages/MonthlyPage';
import { PlanningPage } from '@/pages/PlanningPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ROUTES } from '@/constants/routes';

export const router = createBrowserRouter([
  {
    path: ROUTES.login,
    element: <LoginPage />,
    errorElement: <RouteError />,
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: ROUTES.portfolio, element: <PortfolioPage /> },
          { path: ROUTES.accounts, element: <AccountsPage /> },
          { path: ROUTES.goals, element: <GoalsPage /> },
          { path: ROUTES.monthly, element: <MonthlyPage /> },
          { path: ROUTES.planning, element: <PlanningPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
