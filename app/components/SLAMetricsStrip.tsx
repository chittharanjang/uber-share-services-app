"use client";

import { Text, Icon, type IconType } from "@kognitos/lattice";
import type { SLAStatus } from "@/lib/sla";

interface SLAMetricCardProps {
  title: string;
  value: string;
  target: string;
  status: SLAStatus;
  icon: string;
}

function SLAMetricCard({ title, value, target, status, icon }: SLAMetricCardProps) {
  const borderClass =
    status === "breached"
      ? "border-destructive/40"
      : status === "at_risk"
        ? "border-warning/40"
        : "border-border";

  const dotClass =
    status === "breached"
      ? "bg-destructive"
      : status === "at_risk"
        ? "bg-warning"
        : "bg-success";

  return (
    <div className={`rounded-lg border ${borderClass} bg-background p-4 space-y-2`}>
      <div className="flex items-center justify-between">
        <Text level="xSmall" color="muted" className="font-medium">{title}</Text>
        <Icon type={icon as IconType} size="sm" className="text-muted-foreground" />
      </div>
      <div className="flex items-end gap-2">
        <Text className="text-2xl font-bold">{value}</Text>
        <span className={`inline-block h-2.5 w-2.5 rounded-full mb-1.5 ${dotClass}`} />
      </div>
      <Text level="xSmall" color="muted">Target: {target}</Text>
    </div>
  );
}

interface SLAMetricsStripProps {
  metrics: SLAMetricCardProps[];
}

export function SLAMetricsStrip({ metrics }: SLAMetricsStripProps) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {metrics.map((m) => (
        <SLAMetricCard key={m.title} {...m} />
      ))}
    </div>
  );
}
