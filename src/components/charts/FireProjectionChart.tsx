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

/** A what-if line overlaid on the base projection (full yearly series). */
export interface ScenarioLine {
  label: string;
  color: string;
  points: number[];
}

interface FireProjectionChartProps {
  result: FireResult;
  height?: number | string;
  milestones?: MilestoneMarker[];
  scenarios?: ScenarioLine[];
}

export function FireProjectionChart({
  result,
  height = 360,
  milestones = [],
  scenarios = [],
}: FireProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const fiYear = result.yearsToFi !== null ? Math.round(result.yearsToFi) : null;
  const capYear = Math.min(50, fiYear !== null ? fiYear + 6 : 50);
  const points = result.projection.series.filter((p) => p.year <= capYear);
  const endValue = points.length > 0 ? points[points.length - 1].balanceReal : 0;

  const lines: ProjectionLine[] = [
    {
      name: t('planning.scenarios.current'),
      color: theme.palette[0],
      points: points.map((p) => p.balanceReal),
      area: true,
      endLabel: fmt.currencyCompact(endValue),
    },
    ...scenarios.map((s) => ({
      name: s.label,
      color: s.color,
      points: s.points.filter((_, i) => i <= capYear),
      dashed: true,
    })),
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
      showLegend={scenarios.length > 0}
    />
  );
}
