import { useEffect, useRef } from 'react';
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
  /** Pixel height, or a CSS height like '100%' to fill a flex parent. */
  height?: number | string;
  className?: string;
}

/**
 * Thin wrapper around ECharts (modular build). Consumers build themed options
 * with useChartTheme, so toggling light/dark rebuilds the option and re-renders.
 */
export function Chart({ option, height = 280, className }: ChartProps) {
  const chartRef = useRef<ReactEChartsCore>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Keep ECharts sized to its container (it only listens to window resize on its
  // own) so the hero chart can grow to fill a flex column via height '100%'.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => chartRef.current?.getEchartsInstance()?.resize());
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={boxRef} style={{ height, width: '100%' }} className={className}>
      <ReactEChartsCore
        ref={chartRef}
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'svg' }}
      />
    </div>
  );
}
