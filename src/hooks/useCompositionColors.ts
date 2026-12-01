import { useMemo } from 'react';
import { useChartTheme } from '@/hooks/useChartTheme';

/**
 * Cash takes the one data hue (it is the Accounts screen's subject, drawn over
 * time); invested is ink. Shared so the ring, its legend dots and the cash
 * history line read as one system in both themes.
 */
export function useCompositionColors(): { cash: string; invested: string } {
  const theme = useChartTheme();
  return useMemo(() => ({ cash: theme.palette[0], invested: theme.ramp[1] }), [theme]);
}
