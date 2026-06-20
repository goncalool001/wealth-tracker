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
}

interface PlanningKpiRowProps {
  items: PlanningKpi[];
}

/** Full-width KPI row at the top of the planning results. */
export function PlanningKpiRow({ items }: PlanningKpiRowProps) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
        />
      ))}
    </div>
  );
}
