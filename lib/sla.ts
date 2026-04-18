import type { PipelineStage } from "./sample-data";

export type SLAStatus = "on_track" | "at_risk" | "breached";

export interface SLADefinition {
  targetMs: number;
  warningMs: number;
  label: string;
}

export const PIPELINE_SLAS: Partial<Record<PipelineStage, SLADefinition>> = {
  resume_received: { targetMs: 2 * 3600_000, warningMs: 1.5 * 3600_000, label: "Screen within 2 hours" },
  screening: { targetMs: 2 * 3600_000, warningMs: 1.5 * 3600_000, label: "Complete screening in 2 hours" },
  screening_passed: { targetMs: 24 * 3600_000, warningMs: 18 * 3600_000, label: "Schedule call within 24 hours" },
  screening_call_scheduled: { targetMs: 48 * 3600_000, warningMs: 36 * 3600_000, label: "Complete call within 48 hours" },
  screening_call_done: { targetMs: 72 * 3600_000, warningMs: 48 * 3600_000, label: "Schedule interview within 72 hours" },
  interview_round_1: { targetMs: 72 * 3600_000, warningMs: 48 * 3600_000, label: "Complete round within 72 hours" },
  interview_round_2: { targetMs: 72 * 3600_000, warningMs: 48 * 3600_000, label: "Complete round within 72 hours" },
  interview_round_3: { targetMs: 72 * 3600_000, warningMs: 48 * 3600_000, label: "Complete round within 72 hours" },
};

export const TICKET_SLAS = {
  servicenow_jira_sync: { targetMs: 30 * 60_000, warningMs: 20 * 60_000, label: "Sync within 30 minutes" },
  ticket_triage: { targetMs: 60 * 60_000, warningMs: 45 * 60_000, label: "Triage within 1 hour" },
  incident_management: { targetMs: 24 * 3600_000, warningMs: 18 * 3600_000, label: "Resolve within 24 hours" },
  exception_resolution: { targetMs: 4 * 3600_000, warningMs: 3 * 3600_000, label: "Resolve within 4 hours" },
} as const;

export function getSLAStatus(elapsedMs: number, definition: SLADefinition): SLAStatus {
  if (elapsedMs >= definition.targetMs) return "breached";
  if (elapsedMs >= definition.warningMs) return "at_risk";
  return "on_track";
}

export function getElapsedMs(enteredAt: string): number {
  return Date.now() - new Date(enteredAt).getTime();
}

export function getSLAStatusForStage(stage: PipelineStage, stageEnteredAt: string): SLAStatus {
  const def = PIPELINE_SLAS[stage];
  if (!def) return "on_track";
  return getSLAStatus(getElapsedMs(stageEnteredAt), def);
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}

export function getSLARemainingLabel(elapsedMs: number, definition: SLADefinition): string {
  const remaining = definition.targetMs - elapsedMs;
  if (remaining <= 0) {
    return `${formatDuration(Math.abs(remaining))} overdue`;
  }
  return `${formatDuration(remaining)} remaining`;
}

export function computeSLACompliance<T>(
  items: T[],
  getProcessingMs: (item: T) => number,
  targetMs: number,
): number {
  const completed = items.filter((item) => getProcessingMs(item) > 0);
  if (completed.length === 0) return 100;
  const withinSLA = completed.filter((item) => getProcessingMs(item) <= targetMs);
  return Math.round((withinSLA.length / completed.length) * 100);
}
