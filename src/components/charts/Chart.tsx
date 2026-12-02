import { useEffect, useMemo, useRef, useState } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { BarChart, GaugeChart, LineChart, PieChart, ScatterChart } from 'echarts/charts';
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
  ScatterChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  GraphicComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  SVGRenderer,
]);

/**
 * The app's typeface for every chart. ECharts otherwise falls back to its own
 * default, which rendered some text (the goal ring's percentage) in a serif.
 */
export const CHART_FONT = "Geist, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

interface ChartProps {
  option: EChartsOption;
  /** Pixel height, or a CSS height like '100%' to fill a flex parent. */
  height?: number | string;
  className?: string;
  /** ECharts event handlers by event name (e.g. click). */
  onEvents?: Record<string, (params: unknown) => void>;
}

/**
 * Thin wrapper around ECharts (modular build). Consumers build themed options
 * with useChartTheme, so toggling light/dark rebuilds the option and re-renders.
 */
export function Chart({ option: rawOption, height = 280, className, onEvents }: ChartProps) {
  const fill = typeof height === 'string';
  const option = useMemo<EChartsOption>(
    () => ({ ...rawOption, textStyle: { fontFamily: CHART_FONT, ...(rawOption.textStyle as object) } }),
    [rawOption],
  );
  const boxRef = useRef<HTMLDivElement>(null);
  const [pxHeight, setPxHeight] = useState(0);

  // Fill mode ('100%'): measure the flex container and give ECharts a concrete
  // pixel height (it can't reliably size off a percentage), re-measuring on resize.
  useEffect(() => {
    const box = boxRef.current;
    if (!fill || !box) return;
    const update = () => setPxHeight(box.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fill]);

  if (fill) {
    return (
      <div ref={boxRef} style={{ height, width: '100%' }} className={className}>
        {pxHeight > 0 && (
          <ReactEChartsCore
            echarts={echarts}
            option={option}
            notMerge
            onEvents={onEvents}
            style={{ height: pxHeight, width: '100%' }}
            opts={{ renderer: 'svg' }}
          />
        )}
      </div>
    );
  }

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      notMerge
      onEvents={onEvents}
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      className={className}
    />
  );
}
