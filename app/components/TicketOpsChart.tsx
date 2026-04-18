"use client";

import { Title } from "@kognitos/lattice";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TicketOpsRecord } from "@/lib/sample-data";

interface TicketOpsChartProps {
  tickets: TicketOpsRecord[];
}

export function TicketOpsChart({ tickets }: TicketOpsChartProps) {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    days.push(d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }));
  }

  const data = days.map((label, idx) => {
    const dayStart = new Date(Date.now() - (6 - idx) * 86400_000);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const dayTickets = tickets.filter((t) => {
      const created = new Date(t.createdAt);
      return created >= dayStart && created <= dayEnd;
    });

    return {
      name: label,
      synced: dayTickets.filter((t) => t.type === "servicenow_jira_sync").length,
      triaged: dayTickets.filter((t) => t.type === "ticket_triage").length,
      incidents: dayTickets.filter((t) => t.type === "incident_management").length,
    };
  });

  return (
    <div>
      <Title level="h4" className="mb-3">Ticket Volume — Last 7 Days</Title>
      <div className="rounded-lg border border-border p-4 bg-background">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="fill-muted-foreground" />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--background)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="synced" name="SN → Jira Sync" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="triaged" name="Ticket Triage" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="incidents" name="Incident Mgmt" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
