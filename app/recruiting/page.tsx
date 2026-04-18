"use client";

import { useState, useMemo } from "react";
import { Title, Text, Icon, Badge, InsightsCard } from "@kognitos/lattice";
import { PageHeader } from "@/app/components/PageHeader";
import { PipelineBoard } from "@/app/components/PipelineBoard";
import { SLABadge } from "@/app/components/SLABadge";
import {
  SAMPLE_CANDIDATES,
  STAGE_ORDER,
  STAGE_LABELS,
  type PipelineStage,
} from "@/lib/sample-data";
import {
  getSLAStatusForStage,
  getElapsedMs,
  formatDuration,
  PIPELINE_SLAS,
} from "@/lib/sla";

type FilterMode = "all" | "on_track" | "at_risk" | "breached";

export default function RecruitingPage() {
  const [showRejected, setShowRejected] = useState(false);
  const [filterSLA, setFilterSLA] = useState<FilterMode>("all");

  const activeCandidates = SAMPLE_CANDIDATES.filter((c) => c.stage !== "rejected");
  const rejectedCount = SAMPLE_CANDIDATES.filter((c) => c.stage === "rejected").length;

  const filtered = useMemo(() => {
    if (filterSLA === "all") return SAMPLE_CANDIDATES;
    return SAMPLE_CANDIDATES.filter((c) => {
      if (c.stage === "rejected") return showRejected;
      return getSLAStatusForStage(c.stage, c.stageEnteredAt) === filterSLA;
    });
  }, [filterSLA, showRejected]);

  const slaBreached = activeCandidates.filter(
    (c) => getSLAStatusForStage(c.stage, c.stageEnteredAt) === "breached"
  ).length;
  const slaAtRisk = activeCandidates.filter(
    (c) => getSLAStatusForStage(c.stage, c.stageEnteredAt) === "at_risk"
  ).length;
  const slaOnTrack = activeCandidates.filter(
    (c) => getSLAStatusForStage(c.stage, c.stageEnteredAt) === "on_track"
  ).length;
  const complianceRate = activeCandidates.length > 0
    ? Math.round((slaOnTrack / activeCandidates.length) * 100)
    : 100;

  const bottleneckStage = useMemo(() => {
    let maxAvg = 0;
    let worst: PipelineStage | null = null;
    for (const stage of STAGE_ORDER) {
      const inStage = activeCandidates.filter((c) => c.stage === stage);
      if (inStage.length === 0) continue;
      const avg = inStage.reduce((sum, c) => sum + getElapsedMs(c.stageEnteredAt), 0) / inStage.length;
      if (avg > maxAvg) {
        maxAvg = avg;
        worst = stage;
      }
    }
    return worst ? { stage: worst, avgTime: maxAvg } : null;
  }, [activeCandidates]);

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title="Recruiting Pipeline"
        subtitle={`${activeCandidates.length} active candidates across ${STAGE_ORDER.length} stages`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Recruiting Pipeline" },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* SLA Metrics Strip */}
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
          <InsightsCard title="Active Candidates" value={activeCandidates.length.toString()} />
          <InsightsCard title="SLA Compliance" value={`${complianceRate}%`} />
          <div className="rounded-lg border border-border bg-background p-4 flex flex-col justify-between">
            <Text level="xSmall" color="muted" className="font-medium">On Track</Text>
            <div className="flex items-center gap-2 mt-1">
              <Text className="text-2xl font-bold text-success">{slaOnTrack}</Text>
              <SLABadge status="on_track" compact />
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background p-4 flex flex-col justify-between">
            <Text level="xSmall" color="muted" className="font-medium">At Risk</Text>
            <div className="flex items-center gap-2 mt-1">
              <Text className="text-2xl font-bold text-warning">{slaAtRisk}</Text>
              <SLABadge status="at_risk" compact />
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background p-4 flex flex-col justify-between">
            <Text level="xSmall" color="muted" className="font-medium">Breached</Text>
            <div className="flex items-center gap-2 mt-1">
              <Text className="text-2xl font-bold text-destructive">{slaBreached}</Text>
              <SLABadge status="breached" compact />
            </div>
          </div>
        </div>

        {/* Bottleneck alert */}
        {bottleneckStage && (
          <div className="rounded-lg bg-warning/10 border border-warning/30 px-4 py-3 flex items-center gap-3">
            <Icon type="AlertTriangle" size="sm" className="text-warning shrink-0" />
            <Text level="small">
              <span className="font-medium">Bottleneck:</span>{" "}
              {STAGE_LABELS[bottleneckStage.stage]} — avg. {formatDuration(bottleneckStage.avgTime)} in stage
              {PIPELINE_SLAS[bottleneckStage.stage] && (
                <span className="text-muted-foreground">
                  {" "}(SLA: {PIPELINE_SLAS[bottleneckStage.stage]!.label})
                </span>
              )}
            </Text>
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <Text level="xSmall" color="muted" className="font-medium uppercase tracking-wider">
            Filter:
          </Text>
          {(["all", "on_track", "at_risk", "breached"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilterSLA(mode)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filterSLA === mode
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-muted/80 text-foreground"
              }`}
            >
              {mode === "all" ? "All" : mode.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setShowRejected(!showRejected)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                showRejected
                  ? "bg-destructive/10 text-destructive border border-destructive/30"
                  : "bg-muted hover:bg-muted/80 text-foreground"
              }`}
            >
              Rejected ({rejectedCount})
            </button>
          </div>
        </div>

        {/* Kanban Board */}
        <PipelineBoard candidates={filtered} showRejected={showRejected} />
      </div>
    </div>
  );
}
