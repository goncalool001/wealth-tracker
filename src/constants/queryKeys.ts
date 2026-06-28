/** Central registry of TanStack Query keys, all scoped by user where relevant. */
export const queryKeys = {
  accounts: (uid: string) => ['accounts', uid] as const,
  transactions: (uid: string) => ['transactions', uid] as const,
  goals: (uid: string) => ['goals', uid] as const,
  monthly: (uid: string) => ['monthly', uid] as const,
  snapshots: (uid: string) => ['snapshots', uid] as const,
  portfolioSnapshots: (uid: string) => ['portfolioSnapshots', uid] as const,
  accountSnapshots: (uid: string) => ['accountSnapshots', uid] as const,
  holdingAccountMap: (uid: string) => ['holdingAccountMap', uid] as const,
  assetMetadata: (uid: string) => ['assetMetadata', uid] as const,
  price: (symbol: string) => ['price', symbol] as const,
} as const;
