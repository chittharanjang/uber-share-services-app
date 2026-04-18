"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Title,
  Text,
  Button,
  Icon,
  Skeleton,
  Badge,
  Spinner,
  Alert,
  AlertTitle,
  AlertDescription,
  type IconType,
} from "@kognitos/lattice";
import { getAutomationBySlug } from "@/lib/automations";
import { PageHeader } from "@/app/components/PageHeader";
import { RunStatusBadge } from "@/app/components/RunStatusBadge";
import type { RunState } from "@/lib/types";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

interface RunResult {
  runId: string;
  status: RunState;
  outputs: Record<string, unknown>;
  error?: string;
}

interface HistoryRun {
  id: string;
  status: RunState;
  create_time: string;
  outputs: Record<string, unknown>;
}

export default function AppPage() {
  const { slug } = useParams<{ slug: string }>();
  const config = getAutomationBySlug(slug);

  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [fileValues, setFileValues] = useState<Record<string, File | null>>({});
  const [running, setRunning] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [history, setHistory] = useState<HistoryRun[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [selectedHistory, setSelectedHistory] = useState<HistoryRun | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!config) return;
    const defaults: Record<string, string> = {};
    for (const input of config.inputs ?? []) {
      if (input.defaultValue) defaults[input.key] = input.defaultValue;
    }
    setFormValues(defaults);
  }, [config]);

  const fetchHistory = useCallback(async () => {
    if (!config) return;
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/automations/${config.id}/runs`);
      if (res.ok) {
        const data = await res.json();
        setHistory((data.runs ?? []).slice(0, 10));
      }
    } catch {
      /* ignore */
    } finally {
      setHistoryLoading(false);
    }
  }, [config]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  if (!config || !config.isApp) {
    return (
      <div className="flex-1 overflow-auto">
        <PageHeader
          title="App not found"
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Not Found" }]}
        />
        <div className="p-6 flex flex-col items-center justify-center h-[50vh] gap-4">
          <Icon type="CircleAlert" size="xl" className="text-destructive" />
          <Text color="muted">No app matches &ldquo;{slug}&rdquo;.</Text>
          <Button variant="outline" asChild>
            <Link href="/">
              <Icon type="ArrowLeft" size="sm" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const inputs = config.inputs ?? [];
  const hasInputs = inputs.length > 0;
  const isRunning = running || polling;

  function setField(key: string, value: string) {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  }

  function setFile(key: string, file: File | null) {
    setFileValues((prev) => ({ ...prev, [key]: file }));
  }

  function isFormValid(): boolean {
    for (const input of inputs) {
      if (input.type === "text" && !formValues[input.key]?.trim()) return false;
      if (input.type === "file" && !fileValues[input.key]) return false;
    }
    return true;
  }

  async function pollRunStatus(automationId: string, runId: string) {
    setPolling(true);
    const deadline = Date.now() + 90_000;
    pollingRef.current = setInterval(async () => {
      if (Date.now() > deadline) {
        if (pollingRef.current) clearInterval(pollingRef.current);
        setPolling(false);
        setRunResult((prev) =>
          prev
            ? { ...prev, status: "failed" as RunState, error: "Polling timed out" }
            : null
        );
        return;
      }
      try {
        const res = await fetch(`/api/automations/${automationId}/runs`);
        if (!res.ok) return;
        const data = await res.json();
        const run = (data.runs ?? []).find((r: { id: string }) => r.id === runId);
        if (!run) return;
        if (
          run.status === "completed" ||
          run.status === "failed" ||
          run.status === "awaiting_guidance"
        ) {
          if (pollingRef.current) clearInterval(pollingRef.current);
          setPolling(false);
          setRunResult({ runId, status: run.status, outputs: run.outputs ?? {}, error: run.error });
          fetchHistory();
        } else {
          setRunResult((prev) => (prev ? { ...prev, status: run.status } : null));
        }
      } catch {
        /* ignore */
      }
    }, 2000);
  }

  async function handleProcess() {
    if (isRunning || !config) return;
    setRunning(true);
    setRunResult(null);
    setSelectedHistory(null);
    const automationId = config.id;

    try {
      const apiInputs: Record<string, unknown> = {};

      for (const input of inputs) {
        if (input.type === "text") {
          apiInputs[input.key] = { text: formValues[input.key] };
        } else if (input.type === "file" && fileValues[input.key]) {
          setUploadProgress(`Uploading ${fileValues[input.key]!.name}...`);
          const uploadForm = new FormData();
          uploadForm.append("file", fileValues[input.key]!);
          const uploadRes = await fetch("/api/files", { method: "POST", body: uploadForm });
          if (!uploadRes.ok) {
            const err = await uploadRes.json();
            setRunResult({ runId: "", status: "failed", outputs: {}, error: err.error ?? "File upload failed" });
            setUploadProgress(null);
            return;
          }
          const uploadData = await uploadRes.json();
          apiInputs[input.key] = { file: { remote: uploadData.remotePath } };
          setUploadProgress(null);
        }
      }

      const res = await fetch(`/api/automations/${automationId}/invoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputs: apiInputs }),
      });

      if (!res.ok) {
        const data = await res.json();
        setRunResult({ runId: "", status: "failed", outputs: {}, error: data.error ?? `Failed (${res.status})` });
        return;
      }

      const data = await res.json();
      setRunResult({ runId: data.runId, status: "pending", outputs: {} });
      pollRunStatus(automationId, data.runId);
    } catch (err) {
      setRunResult({ runId: "", status: "failed", outputs: {}, error: err instanceof Error ? err.message : "Network error" });
    } finally {
      setRunning(false);
    }
  }

  const statusLabel = uploadProgress
    ? uploadProgress
    : runResult?.status === "pending"
      ? "Starting..."
      : runResult?.status === "executing"
        ? "Analyzing..."
        : null;

  const displayOutputs = selectedHistory?.outputs ?? (runResult?.status === "completed" ? runResult.outputs : null);
  const displayStatus = selectedHistory?.status ?? runResult?.status;

  const APP_CONFIG: Record<string, { icon: string; action: string; resultTitle: string }> = {
    "resume-screener": { icon: "FileScan", action: "Screen Resume", resultTitle: "Candidate Analysis" },
    "servicenow-jira": { icon: "ChevronsRight", action: "Sync Now", resultTitle: "Sync Results" },
    "ticket-triage": { icon: "AlertTriangle", action: "Triage Now", resultTitle: "Triage Results" },
  };

  const appUi = APP_CONFIG[slug] ?? { icon: "Play", action: "Process", resultTitle: "Results" };

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title={config.name}
        subtitle={config.description}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Apps" },
          { label: config.name },
        ]}
      />

      <div className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* Left panel — Input + Action */}
          <div className="xl:col-span-2 space-y-6">
            <div className="rounded-lg border border-border bg-background p-6 space-y-5">
              {hasInputs ? (
                <>
                  {inputs.map((input) =>
                    input.type === "file" ? (
                      <div key={input.key} className="space-y-2">
                        <label className="text-sm font-medium block">{input.key}</label>
                        <label className={`flex items-center justify-center gap-3 cursor-pointer rounded-lg border-2 border-dashed p-8 transition-all ${
                          fileValues[input.key]
                            ? "border-primary/40 bg-primary/5"
                            : "border-input bg-muted/20 hover:border-primary/40 hover:bg-muted/30"
                        }`}>
                          <div className="text-center">
                            <Icon
                              type={fileValues[input.key] ? "FileCheck" : "Upload"}
                              size="lg"
                              className={fileValues[input.key] ? "text-primary mx-auto mb-2" : "text-muted-foreground mx-auto mb-2"}
                            />
                            <Text level="small" className="font-medium">
                              {fileValues[input.key]
                                ? fileValues[input.key]!.name
                                : "Drop file here or click to browse"}
                            </Text>
                            <Text level="xSmall" color="muted">
                              {fileValues[input.key]
                                ? `${(fileValues[input.key]!.size / 1024).toFixed(0)} KB`
                                : input.accept ? `Accepts ${input.accept}` : "Any file type"}
                            </Text>
                          </div>
                          <input
                            type="file"
                            accept={input.accept}
                            className="hidden"
                            disabled={isRunning}
                            onChange={(e) => setFile(input.key, e.target.files?.[0] ?? null)}
                          />
                        </label>
                      </div>
                    ) : (
                      <div key={input.key} className="space-y-2">
                        <label className="text-sm font-medium block">{input.key}</label>
                        <input
                          type="text"
                          value={formValues[input.key] ?? ""}
                          placeholder={input.placeholder}
                          disabled={isRunning}
                          onChange={(e) => setField(input.key, e.target.value)}
                          className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                        />
                      </div>
                    )
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <Icon type={appUi.icon as IconType} size="xl" className="text-primary mx-auto mb-3" />
                  <Text color="muted">
                    Ready to run. Click below to start processing.
                  </Text>
                </div>
              )}

              <Button
                className="w-full"
                size="lg"
                onClick={handleProcess}
                disabled={isRunning || (hasInputs && !isFormValid())}
              >
                {isRunning ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    {statusLabel ?? "Processing..."}
                  </>
                ) : (
                  <>
                    <Icon type="Play" size="sm" />
                    {appUi.action}
                  </>
                )}
              </Button>
            </div>

            {/* History sidebar */}
            <div className="rounded-lg border border-border bg-background p-4 space-y-3">
              <Text level="xSmall" color="muted" className="font-medium uppercase tracking-wider">
                Past Runs
              </Text>
              {historyLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 rounded" />
                  ))}
                </div>
              ) : history.length === 0 ? (
                <Text level="xSmall" color="muted">
                  No runs yet.
                </Text>
              ) : (
                <div className="space-y-1">
                  {history.map((run) => (
                    <button
                      key={run.id}
                      onClick={() => {
                        setSelectedHistory(selectedHistory?.id === run.id ? null : run);
                        setRunResult(null);
                      }}
                      className={`w-full text-left rounded-md px-3 py-2 text-sm transition-colors ${
                        selectedHistory?.id === run.id
                          ? "bg-primary/10 border border-primary/30"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Text level="xSmall">
                          {dayjs(run.create_time).format("MMM D, h:mm A")}
                        </Text>
                        <RunStatusBadge status={run.status} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right panel — Results */}
          <div className="xl:col-span-3">
            {isRunning && runResult && (
              <div className="rounded-lg border border-border bg-background p-8">
                <div className="flex flex-col items-center justify-center gap-4 py-8">
                  <Spinner className="h-8 w-8 text-primary" />
                  <div className="text-center">
                    <Text className="font-medium">{statusLabel ?? "Processing..."}</Text>
                    <Text level="xSmall" color="muted" className="mt-1">
                      Run ID: {runResult.runId}
                    </Text>
                  </div>
                  <div className="flex gap-2 mt-2">
                    {["Invoking", "Executing", "Analyzing"].map((step, i) => (
                      <div
                        key={step}
                        className={`h-1.5 w-12 rounded-full ${
                          i === 0
                            ? "bg-primary"
                            : runResult.status === "executing" && i <= 1
                              ? "bg-primary"
                              : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {runResult?.status === "failed" && !isRunning && (
              <Alert variant="destructive">
                <Icon type="CircleAlert" size="sm" />
                <AlertTitle>Processing Failed</AlertTitle>
                <AlertDescription>{runResult.error ?? "An unknown error occurred."}</AlertDescription>
              </Alert>
            )}

            {runResult?.status === "awaiting_guidance" && !isRunning && (
              <Alert>
                <Icon type="AlertTriangle" size="sm" />
                <AlertTitle>Needs Attention</AlertTitle>
                <AlertDescription>
                  This run encountered an exception.{" "}
                  <Link href="/exceptions" className="underline underline-offset-4 text-primary">
                    View in Awaiting Guidance
                  </Link>
                </AlertDescription>
              </Alert>
            )}

            {displayOutputs && displayStatus === "completed" && (
              <div className="rounded-lg border border-border bg-background overflow-hidden">
                <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon type="CircleCheck" size="sm" className="text-success" />
                    <Title level="h4">{appUi.resultTitle}</Title>
                  </div>
                  {selectedHistory && (
                    <Text level="xSmall" color="muted">
                      {dayjs(selectedHistory.create_time).format("MMM D, YYYY h:mm A")}
                    </Text>
                  )}
                </div>

                {slug === "resume-screener" ? (
                  <ResumeScreenerResults outputs={displayOutputs} />
                ) : slug === "servicenow-jira" ? (
                  <SyncResults outputs={displayOutputs} />
                ) : (
                  <GenericResults outputs={displayOutputs} />
                )}
              </div>
            )}

            {!displayOutputs && !isRunning && !runResult && (
              <div className="rounded-lg border border-border bg-background p-8">
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                  <Icon type="BarChart3" size="xl" className="text-muted-foreground" />
                  <Title level="h4" className="text-muted-foreground">
                    No results yet
                  </Title>
                  <Text level="small" color="muted" className="max-w-sm">
                    {hasInputs
                      ? "Fill in the form and click Process to see results here."
                      : `Click "${appUi.action}" to start and results will appear here.`}
                  </Text>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ResumeScreenerResults({ outputs }: { outputs: Record<string, unknown> }) {
  const name = outputs.candidate_name as string | undefined;
  const score = outputs.relevance_score as string | undefined;
  const status = outputs.candidate_status as string | undefined;
  const applicantId = outputs.applicant_id as string | undefined;

  const scoreVariant =
    score?.toLowerCase() === "high"
      ? "success"
      : score?.toLowerCase() === "low"
        ? "destructive"
        : "warning";

  const statusVariant =
    status?.toLowerCase() === "open"
      ? "success"
      : status?.toLowerCase().includes("reject")
        ? "destructive"
        : "warning";

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <div className="rounded-full bg-primary/10 p-3">
          <Icon type="User" size="lg" className="text-primary" />
        </div>
        <div>
          <Title level="h3">{name ?? "Unknown Candidate"}</Title>
          <Text level="small" color="muted">{applicantId}</Text>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-border p-4 space-y-2">
          <Text level="xSmall" color="muted" className="uppercase tracking-wider font-medium">
            Relevance Score
          </Text>
          <Badge variant={scoreVariant as "success" | "destructive" | "warning"} className="text-base px-3 py-1">
            {score ?? "—"}
          </Badge>
        </div>
        <div className="rounded-lg border border-border p-4 space-y-2">
          <Text level="xSmall" color="muted" className="uppercase tracking-wider font-medium">
            Routing Decision
          </Text>
          <Badge variant={statusVariant as "success" | "destructive" | "warning"} className="text-base px-3 py-1">
            {status ?? "—"}
          </Badge>
        </div>
      </div>

      {Object.keys(outputs).length > 4 && (
        <div className="border-t border-border pt-4 space-y-2">
          <Text level="xSmall" color="muted" className="font-medium">Additional Details</Text>
          {Object.entries(outputs)
            .filter(([k]) => !["candidate_name", "relevance_score", "candidate_status", "applicant_id"].includes(k))
            .map(([k, v]) => (
              <div key={k} className="flex justify-between items-center py-1">
                <Text level="small" color="muted">{k.replace(/_/g, " ")}</Text>
                <Text level="small" className="font-medium">
                  {typeof v === "string" ? v : JSON.stringify(v)}
                </Text>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function SyncResults({ outputs }: { outputs: Record<string, unknown> }) {
  const entries = Object.entries(outputs);

  return (
    <div className="p-6">
      {entries.length === 0 ? (
        <Text color="muted">Sync completed with no output data.</Text>
      ) : (
        <div className="space-y-3">
          {entries.map(([key, val]) => (
            <div key={key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
              <Text level="small" color="muted" className="capitalize">
                {key.replace(/_/g, " ")}
              </Text>
              <Text className="font-semibold text-lg">
                {typeof val === "string" ? val : JSON.stringify(val)}
              </Text>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GenericResults({ outputs }: { outputs: Record<string, unknown> }) {
  const entries = Object.entries(outputs);

  return (
    <div className="p-6">
      {entries.length === 0 ? (
        <Text color="muted">Completed with no output data.</Text>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {entries.map(([key, val]) => (
            <div key={key} className="rounded-lg border border-border p-4 space-y-1">
              <Text level="xSmall" color="muted" className="uppercase tracking-wider font-medium">
                {key.replace(/_/g, " ")}
              </Text>
              <Text level="small" className="font-medium break-words">
                {typeof val === "string" ? val : JSON.stringify(val, null, 2)}
              </Text>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
