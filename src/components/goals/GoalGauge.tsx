import type { EChartsOption } from 'echarts';
import { Chart, CHART_FONT } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import type { GoalStatus } from '@/constants/finance';

interface GoalGaugeProps {
  progressPct: number;
  status: GoalStatus;
  height?: number;
}

// palette: [indigo, emerald, violet, amber, teal, rose, sky]
// Progress is the data: every ring takes the one hue, and only a reached goal
// turns positive. "Behind" is said by the status pill, not by the ring.
const STATUS_PALETTE_INDEX: Record<GoalStatus, number> = {
  on_track: 0,
  achieved: 1,
  behind: 0,
  no_target: 0,
  no_forecast: 0,
};

export function GoalGauge({ progressPct, status, height = 112 }: GoalGaugeProps) {
  const theme = useChartTheme();
  const color = theme.palette[STATUS_PALETTE_INDEX[status]];

  const option: EChartsOption = {
    series: [
      {
        type: 'gauge',
        startAngle: 90,
        endAngle: -270,
        min: 0,
        max: 100,
        radius: '95%',
        center: ['50%', '50%'],
        pointer: { show: false },
        progress: { show: true, roundCap: true, width: 6, itemStyle: { color } },
        axisLine: { lineStyle: { width: 6, color: [[1, theme.splitLine]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        anchor: { show: false },
        detail: {
          valueAnimation: true,
          formatter: (value: number) => `${Math.round(value)}%`,
          color: theme.text,
          fontFamily: CHART_FONT,
          fontSize: 18,
          fontWeight: 500,
          offsetCenter: [0, 0],
        },
        data: [{ value: progressPct }],
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
