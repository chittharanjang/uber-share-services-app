"use client";

import { Text, Badge, Icon } from "@kognitos/lattice";
import type { Candidate } from "@/lib/sample-data";
import { getSLAStatusForStage, getElapsedMs, formatDuration, PIPELINE_SLAS, getSLARemainingLabel } from "@/lib/sla";
import { SLABadge } from "./SLABadge";

const SCORE_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  high: "success",
  medium: "warning",
  low: "destructive",
};

interface CandidateCardProps {
  candidate: Candidate;
  onClick: () => void;
}

export function CandidateCard({ candidate, onClick }: CandidateCardProps) {
  const slaStatus = getSLAStatusForStage(candidate.stage, candidate.stageEnteredAt);
  const elapsed = getElapsedMs(candidate.stageEnteredAt);
  const slaDef = PIPELINE_SLAS[candidate.stage];
  const slaDetail = slaDef ? getSLARemainingLabel(elapsed, slaDef) : undefined;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-lg border p-3 space-y-2 transition-all hover:shadow-md hover:border-primary/40 ${
        slaStatus === "breached"
          ? "border-destructive/40 bg-destructive/5"
          : slaStatus === "at_risk"
            ? "border-warning/40 bg-warning/5"
            : "border-border bg-background"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <Text level="small" className="font-medium truncate">
          {candidate.name}
        </Text>
        <Badge variant={SCORE_VARIANT[candidate.relevanceScore]} className="text-xs shrink-0">
          {candidate.relevanceScore}
        </Badge>
      </div>

      <Text level="xSmall" color="muted" className="truncate">
        {candidate.role}
      </Text>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Icon type="Clock" size="xs" className="text-muted-foreground" />
          <Text level="xSmall" color="muted">
            {formatDuration(elapsed)}
          </Text>
        </div>
        <SLABadge status={slaStatus} detail={slaDetail} compact />
      </div>
    </button>
  );
}
