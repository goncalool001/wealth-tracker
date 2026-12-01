import { KpiStrip, type Kpi } from '@/components/common/KpiStrip';

export type PlanningKpi = Kpi;

interface PlanningKpiRowProps {
  items: PlanningKpi[];
}

/** Full-width KPI strip at the top of the planning results. */
export function PlanningKpiRow({ items }: PlanningKpiRowProps) {
  return <KpiStrip items={items} />;
}
