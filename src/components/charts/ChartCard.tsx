import type { ReactNode } from 'react';
import { Card } from '@/components/common/Card';
import { cn } from '@/utils/cn';

interface ChartCardProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartCard({ title, action, children, className }: ChartCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-content">{title}</h3>
        {action}
      </div>
      {children}
    </Card>
  );
}
