import { useTranslation } from 'react-i18next';
import {
  ProjectionChart,
  type ProjectionLine,
  type ReferenceLine,
} from '@/components/charts/ProjectionChart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { FireResult } from '@/services/calc/planning';

/** An optimistic/pessimistic band overlaid on the projection (full yearly series). */
export interface ScenarioLine {
  label: string;
  color: string;
  points: number[];
}

interface FireProjectionChartProps {
  result: FireResult;
  /** Used to label the x-axis by age. */
  currentAge: number;
  height?: number | string;
  scenarios?: ScenarioLine[];
}

export function FireProjectionChart({
  result,
  currentAge,
  height = 360,
  scenarios = [],
}: FireProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const series = result.projection.series;
  const lastYear = series.length > 0 ? Math.round(series[series.length - 1].year) : 40;
  const fiYear = result.yearsToFi !== null ? Math.round(result.yearsToFi) : null;
  // Show through age ~72 (like the design), but always past the FI crossover.
  const capYear = Math.min(Math.max(72 - currentAge, (fiYear ?? 20) + 8, 30), lastYear);
  const points = series.filter((p) => p.year <= capYear);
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
      color: theme.palette[3], // amber
    },
    ...(fiYear !== null
      ? [{ axis: 'x' as const, value: currentAge + fiYear, label: t('planning.fire.fi'), color: theme.palette[3] }]
      : []),
  ];

  return (
    <ProjectionChart
      categories={points.map((p) => currentAge + Math.round(p.year))}
      lines={lines}
      references={references}
      height={height}
      showLegend={scenarios.length > 0}
      xFormatter={(v) => `${v}`}
      tooltipTitle={(v) => `${t('planning.chart.age')} ${v}`}
    />
  );
}
