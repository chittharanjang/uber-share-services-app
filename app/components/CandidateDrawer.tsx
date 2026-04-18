"use client";

import { Text, Title, Badge, Icon, Button } from "@kognitos/lattice";
import type { Candidate } from "@/lib/sample-data";
import { STAGE_LABELS, STAGE_ORDER } from "@/lib/sample-data";
import {
  getSLAStatusForStage,
  getElapsedMs,
  formatDuration,
  PIPELINE_SLAS,
  getSLARemainingLabel,
} from "@/lib/sla";
import { SLABadge } from "./SLABadge";
import dayjs from "dayjs";

const SCORE_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  high: "success",
  medium: "warning",
  low: "destructive",
};

interface CandidateDrawerProps {
  candidate: Candidate | null;
  onClose: () => void;
}

export function CandidateDrawer({ candidate, onClose }: CandidateDrawerProps) {
  if (!candidate) return null;

  const slaStatus = getSLAStatusForStage(candidate.stage, candidate.stageEnteredAt);
  const elapsed = getElapsedMs(candidate.stageEnteredAt);
  const slaDef = PIPELINE_SLAS[candidate.stage];
  const slaDetail = slaDef ? getSLARemainingLabel(elapsed, slaDef) : undefined;

  const currentStageIdx = STAGE_ORDER.indexOf(candidate.stage);
  const isRejected = candidate.stage === "rejected";

  const timeline = [
    { label: "Resume Received", time: candidate.resumeReceivedAt, done: true },
    { label: "Screening Completed", time: candidate.screeningCompletedAt, done: !!candidate.screeningCompletedAt },
    { label: "Call Scheduled", time: candidate.callScheduledAt, done: !!candidate.callScheduledAt },
    { label: "Call Completed", time: candidate.callCompletedAt, done: !!candidate.callCompletedAt },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-background border-l border-border shadow-xl z-50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-full bg-primary/10 p-2.5 shrink-0">
              <Icon type="User" size="md" className="text-primary" />
            </div>
            <div className="min-w-0">
              <Title level="h4" className="truncate">{candidate.name}</Title>
              <Text level="xSmall" color="muted">{candidate.id}</Text>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted transition-colors">
            <Icon type="X" size="sm" className="text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Status strip */}
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant={isRejected ? "destructive" : "secondary"} className="text-sm">
              {isRejected ? "Rejected" : STAGE_LABELS[candidate.stage]}
            </Badge>
            <Badge variant={SCORE_VARIANT[candidate.relevanceScore]}>
              {candidate.relevanceScore} relevance
            </Badge>
            {!isRejected && <SLABadge status={slaStatus} detail={slaDetail} />}
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Text level="xSmall" color="muted" className="font-medium">Role</Text>
              <Text level="small">{candidate.role}</Text>
            </div>
            <div className="space-y-1">
              <Text level="xSmall" color="muted" className="font-medium">Email</Text>
              <Text level="small" className="truncate">{candidate.email}</Text>
            </div>
            <div className="space-y-1">
              <Text level="xSmall" color="muted" className="font-medium">Job Opening</Text>
              <Text level="small" className="font-mono text-xs">{candidate.jobOpeningId}</Text>
            </div>
            <div className="space-y-1">
              <Text level="xSmall" color="muted" className="font-medium">Time in Stage</Text>
              <Text level="small">{formatDuration(elapsed)}</Text>
            </div>
          </div>

          {/* Rejection reason */}
          {candidate.rejectionReason && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 space-y-1">
              <Text level="xSmall" className="font-medium text-destructive">Rejection Reason</Text>
              <Text level="small">{candidate.rejectionReason}</Text>
            </div>
          )}

          {/* Pipeline progress */}
          <div className="space-y-3">
            <Text level="small" className="font-medium">Pipeline Progress</Text>
            <div className="flex gap-1">
              {STAGE_ORDER.map((stage, idx) => (
                <div
                  key={stage}
                  className={`h-2 flex-1 rounded-full ${
                    isRejected
                      ? idx <= currentStageIdx || currentStageIdx === -1
                        ? "bg-destructive/50"
                        : "bg-muted"
                      : idx <= currentStageIdx
                        ? "bg-primary"
                        : "bg-muted"
                  }`}
                  title={STAGE_LABELS[stage]}
                />
              ))}
            </div>
            <div className="flex justify-between">
              <Text level="xSmall" color="muted">Resume</Text>
              <Text level="xSmall" color="muted">Offer</Text>
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            <Text level="small" className="font-medium">Timeline</Text>
            <div className="space-y-0">
              {timeline.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 relative">
                  <div className="flex flex-col items-center">
                    <div
                      className={`h-3 w-3 rounded-full border-2 mt-0.5 ${
                        item.done
                          ? "bg-primary border-primary"
                          : "bg-background border-muted-foreground/30"
                      }`}
                    />
                    {idx < timeline.length - 1 && (
                      <div className={`w-0.5 h-8 ${item.done ? "bg-primary/30" : "bg-muted"}`} />
                    )}
                  </div>
                  <div className="pb-4">
                    <Text level="small" className={item.done ? "font-medium" : "text-muted-foreground"}>
                      {item.label}
                    </Text>
                    {item.time && (
                      <Text level="xSmall" color="muted">
                        {dayjs(item.time).format("MMM D, YYYY h:mm A")}
                      </Text>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interview notes placeholder */}
          {candidate.interviewNotes && (
            <div className="space-y-2">
              <Text level="small" className="font-medium">Interview Notes</Text>
              <div className="rounded-lg bg-muted/30 border border-border p-3">
                <Text level="small" color="muted">{candidate.interviewNotes}</Text>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-border shrink-0 flex gap-3">
          {!isRejected && candidate.stage !== "offer" && (
            <>
              <Button size="sm" className="flex-1">
                <Icon type="ChevronRight" size="sm" />
                Advance Stage
              </Button>
              <Button variant="outline" size="sm">
                <Icon type="X" size="sm" />
                Reject
              </Button>
            </>
          )}
          {candidate.stage === "screening_passed" && (
            <Button variant="outline" size="sm" className="flex-1">
              <Icon type="Calendar" size="sm" />
              Schedule Call
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
