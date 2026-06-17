export const ROUTES = {
  dashboard: '/',
  portfolio: '/portfolio',
  accounts: '/accounts',
  goals: '/goals',
  monthly: '/monthly',
  planning: '/planning',
  login: '/login',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
