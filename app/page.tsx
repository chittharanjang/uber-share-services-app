"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Title, Text, Skeleton, Icon, Badge } from "@kognitos/lattice";
import { AUTOMATIONS } from "@/lib/automations";
import { PageHeader } from "@/app/components/PageHeader";
import type { RunState } from "@/lib/types";

const DESCRIPTION_MAP: Record<string, string> = {
  "servicenow-jira":
    "Syncs ServiceNow incidents with Jira, auto-resolves matches, and creates tasks for unmatched tickets.",
  "servicenow-incidents":
    "Manages on-hold ServiceNow incidents by auto-resolving known issues and creating Jira tasks.",
  "ticket-triage":
    "Triages bug report emails into categories, extracts required fields, and creates ServiceNow tickets.",
  "resume-screener":
    "Screens resumes against job openings, scores relevance, and routes candidates accordingly.",
};

interface AutomationSummary {
  slug: string;
  name: string;
  runCount: number;
  completedCount: number;
  failedCount: number;
  lastRunStatus?: RunState;
  lastRunTime?: string;
}

export default function HomePage() {
  const [summaries, setSummaries] = useState<AutomationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      const results: AutomationSummary[] = [];

      await Promise.all(
        AUTOMATIONS.map(async (auto) => {
          try {
            const res = await fetch(`/api/automations/${auto.id}/runs`);
            if (!res.ok) {
              results.push({
                slug: auto.slug,
                name: auto.name,
                runCount: 0,
                completedCount: 0,
                failedCount: 0,
              });
              return;
            }

            const data = await res.json();
            const runs = data.runs ?? [];
            const completed = runs.filter(
              (r: { status: RunState }) => r.status === "completed"
            ).length;
            const failed = runs.filter(
              (r: { status: RunState }) => r.status === "failed"
            ).length;
            const lastRun = runs[0];

            results.push({
              slug: auto.slug,
              name: auto.name,
              runCount: runs.length,
              completedCount: completed,
              failedCount: failed,
              lastRunStatus: lastRun?.status,
              lastRunTime: lastRun?.create_time,
            });
          } catch {
            results.push({
              slug: auto.slug,
              name: auto.name,
              runCount: 0,
              completedCount: 0,
              failedCount: 0,
            });
          }
        })
      );

      const ordered = AUTOMATIONS.map(
        (a) => results.find((r) => r.slug === a.slug)!
      );
      setSummaries(ordered);
      setLoading(false);
    }

    fetchAll();
  }, []);

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title="Automation Dashboards"
        subtitle="Monitor all your Kognitos automations from one place."
      />

      <div className="p-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-44 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {summaries.map((s) => (
              <Link
                key={s.slug}
                href={`/automations/${s.slug}`}
                className="group rounded-lg border border-border bg-background p-5 hover:border-primary/40 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <Title level="h4" className="group-hover:text-primary transition-colors">
                      {s.name}
                    </Title>
                    <Text level="xSmall" color="muted" className="mt-1">
                      {DESCRIPTION_MAP[s.slug] ?? ""}
                    </Text>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Text level="small" className="font-semibold">
                      {s.runCount}
                    </Text>
                    <Text level="xSmall" color="muted">
                      runs
                    </Text>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Text level="small" className="font-semibold text-success">
                      {s.completedCount}
                    </Text>
                    <Text level="xSmall" color="muted">
                      completed
                    </Text>
                  </div>
                  {s.failedCount > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Text level="small" className="font-semibold text-destructive">
                        {s.failedCount}
                      </Text>
                      <Text level="xSmall" color="muted">
                        failed
                      </Text>
                    </div>
                  )}
                  <div className="ml-auto flex items-center gap-2">
                    {s.runCount === 0 ? (
                      <Badge variant="secondary">No runs</Badge>
                    ) : s.lastRunStatus ? (
                      <Badge
                        variant={
                          s.lastRunStatus === "completed"
                            ? "success"
                            : s.lastRunStatus === "failed"
                              ? "destructive"
                              : "warning"
                        }
                      >
                        Last: {s.lastRunStatus.replace("_", " ")}
                      </Badge>
                    ) : null}
                    <Icon
                      type="ChevronRight"
                      size="sm"
                      className="text-muted-foreground group-hover:text-primary transition-colors"
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
