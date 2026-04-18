"use client";

import Link from "next/link";
import { Title, Text, Icon, Badge, Button, type IconType } from "@kognitos/lattice";
import { PageHeader } from "@/app/components/PageHeader";
import { SLAMetricsStrip } from "@/app/components/SLAMetricsStrip";
import {
  SAMPLE_CANDIDATES,
  SAMPLE_TICKETS,
  SAMPLE_EXCEPTIONS,
  STAGE_ORDER,
  STAGE_LABELS,
} from "@/lib/sample-data";
import {
  getSLAStatusForStage,
  computeSLACompliance,
  TICKET_SLAS,
  type SLAStatus,
} from "@/lib/sla";

export default function HomePage() {
  const activeCandidates = SAMPLE_CANDIDATES.filter((c) => c.stage !== "rejected");
  const resumesToday = SAMPLE_CANDIDATES.filter((c) => {
    const d = new Date(c.resumeReceivedAt);
    return d.toDateString() === new Date().toDateString();
  }).length;

  const ticketsToday = SAMPLE_TICKETS.filter((t) => {
    const d = new Date(t.createdAt);
    return d.toDateString() === new Date().toDateString();
  }).length;

  const pendingExceptions = SAMPLE_EXCEPTIONS.filter((e) => e.state === "pending");

  const recruitingSLACompliance = activeCandidates.length > 0
    ? Math.round(
        (activeCandidates.filter(
          (c) => getSLAStatusForStage(c.stage, c.stageEnteredAt) === "on_track"
        ).length / activeCandidates.length) * 100
      )
    : 100;

  const ticketSLACompliance = computeSLACompliance(
    SAMPLE_TICKETS.filter((t) => t.processingTimeMs > 0),
    (t) => t.processingTimeMs,
    TICKET_SLAS.servicenow_jira_sync.targetMs,
  );

  const overallSuccess = (() => {
    const completed = SAMPLE_TICKETS.filter(
      (t) => t.status === "synced" || t.status === "triaged" || t.status === "resolved"
    ).length;
    const total = SAMPLE_TICKETS.length;
    return total > 0 ? Math.round((completed / total) * 100) : 100;
  })();

  const heroMetrics = [
    {
      title: "Resumes Today",
      value: resumesToday.toString(),
      target: "< 2hr turnaround",
      status: (recruitingSLACompliance >= 90 ? "on_track" : recruitingSLACompliance >= 70 ? "at_risk" : "breached") as SLAStatus,
      icon: "FileScan",
    },
    {
      title: "Tickets Today",
      value: ticketsToday.toString(),
      target: "< 30min sync",
      status: (overallSuccess >= 90 ? "on_track" : overallSuccess >= 70 ? "at_risk" : "breached") as SLAStatus,
      icon: "ListFilter",
    },
    {
      title: "Open Exceptions",
      value: pendingExceptions.length.toString(),
      target: "< 4hr resolution",
      status: (pendingExceptions.length === 0 ? "on_track" : pendingExceptions.length <= 2 ? "at_risk" : "breached") as SLAStatus,
      icon: "AlertTriangle",
    },
    {
      title: "Overall Success",
      value: `${overallSuccess}%`,
      target: "> 95%",
      status: (overallSuccess >= 95 ? "on_track" : overallSuccess >= 80 ? "at_risk" : "breached") as SLAStatus,
      icon: "TrendingUp",
    },
  ];

  // Pipeline funnel data
  const stageCounts = STAGE_ORDER.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage],
    count: activeCandidates.filter((c) => c.stage === stage).length,
  }));

  // Ticket ops summary
  const syncedCount = SAMPLE_TICKETS.filter((t) => t.status === "synced").length;
  const triagedCount = SAMPLE_TICKETS.filter((t) => t.status === "triaged").length;
  const resolvedCount = SAMPLE_TICKETS.filter((t) => t.status === "resolved").length;
  const pendingTickets = SAMPLE_TICKETS.filter((t) => t.status === "pending").length;
  const failedTickets = SAMPLE_TICKETS.filter((t) => t.status === "failed").length;

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title="Uber Shared Services"
        subtitle="Onboarding operations command center"
      />

      <div className="p-6 space-y-6">
        {/* Hero SLA Strip */}
        <SLAMetricsStrip metrics={heroMetrics} />

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Recruiting Pipeline Funnel */}
          <div className="rounded-lg border border-border bg-background overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon type="Users" size="sm" className="text-primary" />
                <Title level="h4">Recruiting Pipeline</Title>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/recruiting">
                  View Pipeline
                  <Icon type="ChevronRight" size="sm" />
                </Link>
              </Button>
            </div>
            <div className="p-5 space-y-4">
              {/* Funnel visualization */}
              <div className="space-y-2">
                {stageCounts.map((s, idx) => {
                  const maxCount = Math.max(...stageCounts.map((sc) => sc.count), 1);
                  const width = Math.max((s.count / maxCount) * 100, 8);
                  const breachedInStage = activeCandidates.filter(
                    (c) =>
                      c.stage === s.stage &&
                      getSLAStatusForStage(c.stage, c.stageEnteredAt) === "breached"
                  ).length;

                  return (
                    <div key={s.stage} className="flex items-center gap-3">
                      <Text level="xSmall" color="muted" className="w-28 text-right truncate">
                        {s.label}
                      </Text>
                      <div className="flex-1 flex items-center gap-2">
                        <div
                          className="h-7 rounded bg-primary/20 flex items-center px-2 transition-all"
                          style={{ width: `${width}%` }}
                        >
                          <Text level="xSmall" className="font-bold">{s.count}</Text>
                        </div>
                        {breachedInStage > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {breachedInStage} overdue
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary row */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <Text level="xSmall" color="muted">
                  {activeCandidates.length} active &middot; {SAMPLE_CANDIDATES.filter((c) => c.stage === "rejected").length} rejected
                </Text>
                <Text level="xSmall" className="font-medium">
                  SLA Compliance: {recruitingSLACompliance}%
                </Text>
              </div>
            </div>
          </div>

          {/* IT Ticket Ops Summary */}
          <div className="rounded-lg border border-border bg-background overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon type="ListFilter" size="sm" className="text-primary" />
                <Title level="h4">IT Ticket Operations</Title>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/ticket-ops">
                  View All
                  <Icon type="ChevronRight" size="sm" />
                </Link>
              </Button>
            </div>
            <div className="p-5 space-y-4">
              {/* Status breakdown */}
              <div className="grid grid-cols-3 gap-3">
                <StatusCard label="Synced / Resolved" count={syncedCount + resolvedCount} icon="CircleCheck" color="text-success" />
                <StatusCard label="Triaged" count={triagedCount} icon="CircleCheck" color="text-success" />
                <StatusCard label="Pending" count={pendingTickets} icon="Clock" color="text-warning" />
              </div>

              {/* Recent ticket list */}
              <div className="space-y-2">
                <Text level="xSmall" color="muted" className="font-medium uppercase tracking-wider">
                  Recent Activity
                </Text>
                {SAMPLE_TICKETS.slice(0, 5).map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center gap-3 py-2 border-b border-border last:border-0"
                  >
                    <Icon
                      type={ticket.status === "failed" ? "CircleAlert" : ticket.status === "pending" ? "Clock" : "CircleCheck"}
                      size="xs"
                      className={
                        ticket.status === "failed"
                          ? "text-destructive"
                          : ticket.status === "pending"
                            ? "text-warning"
                            : "text-success"
                      }
                    />
                    <Text level="xSmall" className="flex-1 truncate">{ticket.title}</Text>
                    <Badge
                      variant={ticket.priority === "critical" ? "destructive" : ticket.priority === "high" ? "warning" : "secondary"}
                      className="text-xs capitalize shrink-0"
                    >
                      {ticket.priority}
                    </Badge>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <Text level="xSmall" color="muted">
                  {SAMPLE_TICKETS.length} total &middot; {failedTickets} failed
                </Text>
                <Text level="xSmall" className="font-medium">
                  Success: {overallSuccess}%
                </Text>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Exceptions */}
        <div className="rounded-lg border border-border bg-background overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon type="AlertTriangle" size="sm" className="text-warning" />
              <Title level="h4">Awaiting Guidance</Title>
              {pendingExceptions.length > 0 && (
                <Badge variant="destructive">{pendingExceptions.length}</Badge>
              )}
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/exceptions">
                View All
                <Icon type="ChevronRight" size="sm" />
              </Link>
            </Button>
          </div>
          <div className="p-5">
            {pendingExceptions.length === 0 ? (
              <div className="flex items-center gap-3 py-4 justify-center">
                <Icon type="CircleCheck" size="sm" className="text-success" />
                <Text color="muted">All clear — no exceptions need attention.</Text>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingExceptions.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4"
                  >
                    <div className="rounded-full bg-warning/20 p-1.5 mt-0.5 shrink-0">
                      <Icon type="AlertTriangle" size="xs" className="text-warning" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Text level="small" className="font-medium">{ex.description}</Text>
                      <div className="flex items-center gap-3 mt-1">
                        <Text level="xSmall" color="muted">{ex.automationName}</Text>
                        <Badge variant="secondary" className="text-xs">{ex.group.replace(/_/g, " ")}</Badge>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/exceptions">
                        Resolve
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusCard({ label, count, icon, color }: { label: string; count: number; icon: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 text-center space-y-1">
      <Icon type={icon as IconType} size="sm" className={`${color} mx-auto`} />
      <Text className="text-xl font-bold">{count}</Text>
      <Text level="xSmall" color="muted">{label}</Text>
    </div>
  );
}
