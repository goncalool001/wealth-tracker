import type { LucideIcon } from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';

export interface PlanningKpi {
  label: string;
  value: string;
  valueTitle?: string;
  hint?: string;
  icon?: LucideIcon;
  accent?: string;
  valueClassName?: string;
  /** When set with `format`, the value animates (count-up) toward this number. */
  countTo?: number;
  format?: (n: number) => string;
  /** 0–100; renders a thin progress bar under the value. */
  progress?: number;
}

interface PlanningKpiRowProps {
  items: PlanningKpi[];
}

/** Full-width KPI row at the top of the planning results. */
export function PlanningKpiRow({ items }: PlanningKpiRowProps) {
  return (
    <div className="grid animate-slide-up grid-cols-2 gap-4 md:grid-cols-4">
      {items.map((item) => (
        <StatCard
          key={item.label}
          label={item.label}
          value={item.value}
          valueTitle={item.valueTitle}
          hint={item.hint}
          icon={item.icon}
          accent={item.accent}
          valueClassName={item.valueClassName}
          countTo={item.countTo}
          format={item.format}
          progress={item.progress}
        />
      ))}
    </div>
  );
}
