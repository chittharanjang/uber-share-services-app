"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Text, Skeleton, Icon, Button } from "@kognitos/lattice";
import { getAutomationBySlug } from "@/lib/automations";
import { AutomationMetrics } from "@/app/components/AutomationMetrics";
import { RunsTable, type RunRow } from "@/app/components/RunsTable";
import { StatusChart } from "@/app/components/StatusChart";
import { PageHeader } from "@/app/components/PageHeader";

interface AutomationDetail {
  id: string;
  display_name: string;
  description: string;
  english_code: string;
  connections: unknown[];
}

export default function AutomationDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const config = getAutomationBySlug(slug);

  const [automation, setAutomation] = useState<AutomationDetail | null>(null);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;

    async function fetchData() {
      setLoading(true);
      setError(null);

      try {
        const [autoRes, runsRes] = await Promise.all([
          fetch(`/api/automations/${config!.id}`),
          fetch(`/api/automations/${config!.id}/runs`),
        ]);

        if (!autoRes.ok || !runsRes.ok) {
          setError("Failed to load automation data");
          return;
        }

        const autoData = await autoRes.json();
        const runsData = await runsRes.json();

        setAutomation(autoData);
        setRuns(runsData.runs ?? []);
      } catch {
        setError("Network error — could not reach the API");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [config]);

  if (!config) {
    return (
      <div className="flex-1 overflow-auto">
        <PageHeader
          title="Automation not found"
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Not Found" },
          ]}
        />
        <div className="p-6">
          <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
            <Icon type="CircleAlert" size="xl" className="text-destructive" />
            <Text color="muted">
              No automation matches the slug &ldquo;{slug}&rdquo;.
            </Text>
            <Button variant="outline" asChild>
              <Link href="/">
                <Icon type="ArrowLeft" size="sm" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const kognitosUrl = process.env.NEXT_PUBLIC_KOGNITOS_URL;
  const displayName = automation?.display_name ?? config.name;

  if (loading) {
    return (
      <div className="flex-1 overflow-auto">
        <PageHeader
          title={config.name}
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: config.name },
          ]}
        />
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 overflow-auto">
        <PageHeader
          title={config.name}
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: config.name },
          ]}
        />
        <div className="p-6 space-y-6">
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
            <Text className="text-destructive">{error}</Text>
          </div>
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

  return (
    <div className="flex-1 overflow-auto">
      <PageHeader
        title={displayName}
        subtitle={automation?.description}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: displayName },
        ]}
        actions={
          kognitosUrl ? (
            <Button variant="outline" size="sm" asChild>
              <a href={kognitosUrl} target="_blank" rel="noopener noreferrer">
                <Icon type="ExternalLink" size="sm" />
                Open in Kognitos
              </a>
            </Button>
          ) : undefined
        }
      />

      <div className="p-6 space-y-6">
        <AutomationMetrics runs={runs} />

        {runs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4 rounded-lg border border-border bg-muted/20">
            <Icon type="Package" size="xl" className="text-muted-foreground" />
            <Text level="large" className="font-medium">No runs yet</Text>
            <Text color="muted" className="text-center max-w-md">
              This automation hasn&apos;t been run. Trigger it from the Kognitos
              platform to see data here.
            </Text>
            {kognitosUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={kognitosUrl} target="_blank" rel="noopener noreferrer">
                  <Icon type="ExternalLink" size="sm" />
                  Open in Kognitos
                </a>
              </Button>
            )}
          </div>
        ) : (
          <>
            <StatusChart runs={runs} />
            <RunsTable runs={runs} />
          </>
        )}
      </div>
    </div>
  );
}
