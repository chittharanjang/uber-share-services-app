"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Title, Text, Skeleton, Icon, Badge, Button } from "@kognitos/lattice";
import { PageHeader } from "@/app/components/PageHeader";
import { ResolutionAgent } from "@/app/components/ResolutionAgent";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

const GROUP_LABELS: Record<string, { label: string; variant: "destructive" | "warning" | "secondary" }> = {
  missing_values: { label: "Missing Values", variant: "warning" },
  invalid_values: { label: "Invalid Values", variant: "destructive" },
  user_system_error: { label: "System Error", variant: "destructive" },
  internal_error: { label: "Internal Error", variant: "destructive" },
  validation_error: { label: "Validation Error", variant: "warning" },
};

interface ExceptionItem {
  id: string;
  runId: string;
  automationId: string;
  automationName: string;
  automationSlug?: string;
  message: string;
  description: string;
  state: string;
  group: string;
  stage: string;
  resolver: string;
  assignee: string;
  create_time: string;
  update_time: string;
  kognitosUrl: string;
}

export default function ExceptionsPage() {
  const [exceptions, setExceptions] = useState<ExceptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchExceptions() {
      setLoading(true);
      try {
        const res = await fetch("/api/exceptions");
        if (!res.ok) return;
        const data = await res.json();
        setExceptions(data.exceptions ?? []);
      } catch {
        /* network error */
      } finally {
        setLoading(false);
      }
    }
    fetchExceptions();
  }, []);

  const pending = exceptions.filter((e) => e.state === "EXCEPTION_STATE_PENDING");
  const resolved = exceptions.filter((e) => e.state === "EXCEPTION_STATE_RESOLVED");

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title="Awaiting Guidance"
        subtitle={`${pending.length} exception${pending.length !== 1 ? "s" : ""} need${pending.length === 1 ? "s" : ""} attention`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Awaiting Guidance" },
        ]}
      />

      <div className="p-6 space-y-6">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : pending.length === 0 && resolved.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4 rounded-lg border border-border bg-muted/20">
            <Icon type="CircleCheck" size="xl" className="text-success" />
            <Text level="large" className="font-medium">All clear</Text>
            <Text color="muted">No exceptions need attention right now.</Text>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <div className="space-y-3">
                <Title level="h4">
                  Pending ({pending.length})
                </Title>
                {pending.map((ex) => (
                  <ExceptionCard
                    key={ex.id}
                    exception={ex}
                    expanded={expandedId === ex.id}
                    onToggle={() => setExpandedId(expandedId === ex.id ? null : ex.id)}
                  />
                ))}
              </div>
            )}

            {resolved.length > 0 && (
              <div className="space-y-3">
                <Title level="h4">
                  Resolved ({resolved.length})
                </Title>
                {resolved.map((ex) => (
                  <ExceptionCard
                    key={ex.id}
                    exception={ex}
                    expanded={expandedId === ex.id}
                    onToggle={() => setExpandedId(expandedId === ex.id ? null : ex.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ExceptionCard({
  exception: ex,
  expanded,
  onToggle,
}: {
  exception: ExceptionItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const isPending = ex.state === "EXCEPTION_STATE_PENDING";
  const groupConfig = GROUP_LABELS[ex.group] ?? { label: ex.group || "Unknown", variant: "secondary" as const };

  return (
    <div
      className={`rounded-lg border transition-colors ${
        isPending
          ? "border-warning/40 bg-warning/5"
          : "border-border bg-background"
      }`}
    >
      <button
        className="w-full text-left px-5 py-4 flex items-start gap-4"
        onClick={onToggle}
      >
        <div className={`mt-0.5 rounded-full p-1.5 ${isPending ? "bg-warning/20" : "bg-success/20"}`}>
          <Icon
            type={isPending ? "AlertTriangle" : "CircleCheck"}
            size="sm"
            className={isPending ? "text-warning" : "text-success"}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Text level="small" className="font-medium">
              {ex.description || ex.message?.slice(0, 120) || "Exception"}
            </Text>
          </div>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            <Badge variant={groupConfig.variant}>{groupConfig.label}</Badge>
            {ex.automationSlug ? (
              <Link
                href={`/automations/${ex.automationSlug}`}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                {ex.automationName}
              </Link>
            ) : (
              <Text level="xSmall" color="muted">{ex.automationName}</Text>
            )}
            <Text level="xSmall" color="muted">
              {dayjs(ex.create_time).fromNow()}
            </Text>
            {ex.resolver && (
              <Text level="xSmall" color="muted">
                Resolved by {ex.resolver.split("/").pop()}
              </Text>
            )}
          </div>
        </div>

        <Icon
          type={expanded ? "ChevronUp" : "ChevronDown"}
          size="sm"
          className="text-muted-foreground mt-1 shrink-0"
        />
      </button>

      {expanded && (
      <>
        <div className="border-t border-border px-5 py-4 space-y-4">
          {ex.message && (
            <div>
              <Text level="xSmall" color="muted" className="mb-1 font-medium uppercase tracking-wider">
                Error Details
              </Text>
              <pre className="text-xs bg-muted/50 rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-words max-h-48 overflow-y-auto font-mono">
                {ex.message}
              </pre>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <Text level="xSmall" color="muted" className="font-medium">Run ID</Text>
              <Text level="small" className="font-mono">{ex.runId}</Text>
            </div>
            <div>
              <Text level="xSmall" color="muted" className="font-medium">Exception ID</Text>
              <Text level="small" className="font-mono">{ex.id}</Text>
            </div>
            <div>
              <Text level="xSmall" color="muted" className="font-medium">Time</Text>
              <Text level="small">{dayjs(ex.create_time).format("MMM D, YYYY h:mm A")}</Text>
            </div>
          </div>

        </div>

        {isPending && (
          <ResolutionAgent
            automationId={ex.automationId}
            runId={ex.runId}
            kognitosUrl={ex.kognitosUrl}
          />
        )}
      </>
      )}
    </div>
  );
}
