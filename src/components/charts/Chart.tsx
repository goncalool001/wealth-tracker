import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { BarChart, GaugeChart, LineChart, PieChart } from 'echarts/charts';
import {
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  TooltipComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import type { EChartsOption } from 'echarts';

// Register only the chart types and components the app uses, so the bundle stays
// small (instead of importing all of ECharts). MarkLine/MarkPoint/MarkArea are
// required for reference lines and milestone markers in the projection charts.
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GaugeChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  GraphicComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  SVGRenderer,
]);

interface ChartProps {
  option: EChartsOption;
  height?: number;
  className?: string;
}

/**
 * Thin wrapper around ECharts (modular build). Consumers build themed options
 * with useChartTheme, so toggling light/dark rebuilds the option and re-renders.
 */
export function Chart({ option, height = 280, className }: ChartProps) {
  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      className={className}
    />
  );
}
