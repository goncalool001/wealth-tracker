import { useTranslation } from 'react-i18next';
import {
  ProjectionChart,
  type ProjectionLine,
  type ReferenceLine,
  type MilestoneMarker,
} from '@/components/charts/ProjectionChart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { FireResult } from '@/services/calc/planning';

interface FireProjectionChartProps {
  result: FireResult;
  height?: number;
  milestones?: MilestoneMarker[];
}

export function FireProjectionChart({ result, height = 360, milestones = [] }: FireProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const fiYear = result.yearsToFi !== null ? Math.round(result.yearsToFi) : null;
  const capYear = Math.min(50, fiYear !== null ? fiYear + 6 : 50);
  const points = result.projection.series.filter((p) => p.year <= capYear);
  const endValue = points.length > 0 ? points[points.length - 1].balanceReal : 0;

  const lines: ProjectionLine[] = [
    {
      name: t('pages.planning.title'),
      color: theme.palette[0],
      points: points.map((p) => p.balanceReal),
      area: true,
      endLabel: fmt.currencyCompact(endValue),
    },
  ];

  const references: ReferenceLine[] = [
    {
      axis: 'y',
      value: result.fireNumber,
      label: `FIRE · ${fmt.currencyCompact(result.fireNumber)}`,
      color: theme.palette[1],
    },
    ...(fiYear !== null
      ? [{ axis: 'x' as const, value: fiYear, label: t('planning.fire.fi') }]
      : []),
  ];

  return (
    <ProjectionChart
      categories={points.map((p) => Math.round(p.year))}
      lines={lines}
      references={references}
      milestones={milestones}
      height={height}
    />
  );
}
