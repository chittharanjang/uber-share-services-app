"use client";

import { useState, useMemo } from "react";
import { Title, Text, Icon, Badge, InsightsCard } from "@kognitos/lattice";
import { PageHeader } from "@/app/components/PageHeader";
import { SLABadge } from "@/app/components/SLABadge";
import { TicketOpsChart } from "@/app/components/TicketOpsChart";
import {
  SAMPLE_TICKETS,
  TICKET_TYPE_LABELS,
  type TicketType,
  type TicketOpsRecord,
} from "@/lib/sample-data";
import {
  getSLAStatus,
  formatDuration,
  computeSLACompliance,
  TICKET_SLAS,
  type SLADefinition,
} from "@/lib/sla";

type TabKey = "all" | TicketType;

const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "All Tickets" },
  { key: "servicenow_jira_sync", label: "ServiceNow → Jira" },
  { key: "ticket_triage", label: "Ticket Triage" },
  { key: "incident_management", label: "Incident Mgmt" },
];

const STATUS_ICONS: Record<string, { icon: string; color: string }> = {
  synced: { icon: "CircleCheck", color: "text-success" },
  triaged: { icon: "CircleCheck", color: "text-success" },
  resolved: { icon: "CircleCheck", color: "text-success" },
  pending: { icon: "Clock", color: "text-warning" },
  failed: { icon: "CircleAlert", color: "text-destructive" },
};

const PRIORITY_VARIANT: Record<string, "destructive" | "warning" | "secondary"> = {
  critical: "destructive",
  high: "warning",
  medium: "secondary",
  low: "secondary",
};

export default function TicketOpsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  const visibleTickets = useMemo(() => {
    if (activeTab === "all") return SAMPLE_TICKETS;
    return SAMPLE_TICKETS.filter((t) => t.type === activeTab);
  }, [activeTab]);

  const totalToday = SAMPLE_TICKETS.filter((t) => {
    const created = new Date(t.createdAt);
    const today = new Date();
    return created.toDateString() === today.toDateString();
  }).length;

  const completedTickets = SAMPLE_TICKETS.filter(
    (t) => t.status === "synced" || t.status === "triaged" || t.status === "resolved"
  );

  const avgProcessingMs = completedTickets.length > 0
    ? completedTickets.reduce((sum, t) => sum + t.processingTimeMs, 0) / completedTickets.length
    : 0;

  const syncCompliance = computeSLACompliance(
    SAMPLE_TICKETS.filter((t) => t.type === "servicenow_jira_sync"),
    (t) => t.processingTimeMs,
    TICKET_SLAS.servicenow_jira_sync.targetMs,
  );

  const triageCompliance = computeSLACompliance(
    SAMPLE_TICKETS.filter((t) => t.type === "ticket_triage"),
    (t) => t.processingTimeMs,
    TICKET_SLAS.ticket_triage.targetMs,
  );

  const overallCompliance = Math.round((syncCompliance + triageCompliance) / 2);

  const pendingCount = SAMPLE_TICKETS.filter((t) => t.status === "pending").length;
  const failedCount = SAMPLE_TICKETS.filter((t) => t.status === "failed").length;

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title="IT Ticket Operations"
        subtitle="ServiceNow syncs, ticket triage, and incident management"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "IT Ticket Ops" },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
          <InsightsCard title="Tickets Today" value={totalToday.toString()} />
          <InsightsCard title="Avg Processing" value={formatDuration(avgProcessingMs)} />
          <InsightsCard title="SLA Compliance" value={`${overallCompliance}%`} />
          <div className="rounded-lg border border-border bg-background p-4 flex flex-col justify-between">
            <Text level="xSmall" color="muted" className="font-medium">Pending</Text>
            <div className="flex items-center gap-2 mt-1">
              <Text className="text-2xl font-bold text-warning">{pendingCount}</Text>
              <Icon type="Clock" size="sm" className="text-warning" />
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background p-4 flex flex-col justify-between">
            <Text level="xSmall" color="muted" className="font-medium">Failed</Text>
            <div className="flex items-center gap-2 mt-1">
              <Text className="text-2xl font-bold text-destructive">{failedCount}</Text>
              <Icon type="CircleAlert" size="sm" className="text-destructive" />
            </div>
          </div>
        </div>

        {/* SLA Compliance Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SLAComplianceBar
            label="ServiceNow → Jira Sync"
            compliance={syncCompliance}
            target="30 min"
          />
          <SLAComplianceBar
            label="Ticket Triage"
            compliance={triageCompliance}
            target="1 hour"
          />
        </div>

        {/* Chart */}
        <TicketOpsChart tickets={SAMPLE_TICKETS} />

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-2 text-xs">
                {tab.key === "all"
                  ? SAMPLE_TICKETS.length
                  : SAMPLE_TICKETS.filter((t) => t.type === tab.key).length}
              </Badge>
            </button>
          ))}
        </div>

        {/* Ticket Table */}
        <div className="rounded-lg border border-border bg-background overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Ticket</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Priority</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Processing</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">SLA</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">IDs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleTickets.map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function TicketRow({ ticket }: { ticket: TicketOpsRecord }) {
  const statusCfg = STATUS_ICONS[ticket.status] ?? { icon: "Circle", color: "text-muted-foreground" };
  const typeMeta = TICKET_TYPE_LABELS[ticket.type];
  const slaDef = TICKET_SLAS[ticket.type] as SLADefinition | undefined;
  const processingMs = ticket.processingTimeMs || (Date.now() - new Date(ticket.createdAt).getTime());
  const slaStatus = slaDef ? getSLAStatus(processingMs, slaDef) : ("on_track" as const);

  return (
    <tr className="hover:bg-muted/20 transition-colors">
      <td className="px-4 py-3">
        <Icon type={statusCfg.icon as "CircleCheck"} size="sm" className={statusCfg.color} />
      </td>
      <td className="px-4 py-3">
        <div>
          <Text level="small" className="font-medium">{ticket.title}</Text>
          <Text level="xSmall" color="muted">{ticket.id} &middot; {ticket.source}</Text>
        </div>
      </td>
      <td className="px-4 py-3">
        <Text level="xSmall">{typeMeta.label}</Text>
      </td>
      <td className="px-4 py-3">
        <Badge variant={PRIORITY_VARIANT[ticket.priority]} className="text-xs capitalize">
          {ticket.priority}
        </Badge>
      </td>
      <td className="px-4 py-3">
        <Text level="small" className="font-mono text-xs">
          {ticket.processingTimeMs > 0 ? formatDuration(ticket.processingTimeMs) : "—"}
        </Text>
      </td>
      <td className="px-4 py-3">
        <SLABadge status={slaStatus} />
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-2">
          {ticket.serviceNowId && (
            <Text level="xSmall" className="font-mono text-xs text-muted-foreground">{ticket.serviceNowId}</Text>
          )}
          {ticket.jiraKey && (
            <Badge variant="secondary" className="text-xs font-mono">{ticket.jiraKey}</Badge>
          )}
        </div>
      </td>
    </tr>
  );
}

function SLAComplianceBar({
  label,
  compliance,
  target,
}: {
  label: string;
  compliance: number;
  target: string;
}) {
  const barColor =
    compliance >= 90 ? "bg-success" : compliance >= 70 ? "bg-warning" : "bg-destructive";

  return (
    <div className="rounded-lg border border-border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between">
        <Text level="small" className="font-medium">{label}</Text>
        <Text level="xSmall" color="muted">Target: {target}</Text>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${compliance}%` }}
          />
        </div>
        <Text level="small" className="font-bold w-12 text-right">{compliance}%</Text>
      </div>
    </div>
  );
}
