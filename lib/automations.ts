export interface AutomationConfig {
  id: string;
  slug: string;
  name: string;
}

export const AUTOMATIONS: AutomationConfig[] = [
  {
    id: "T39jPe8Y7cOT31dBRZCIT",
    slug: "servicenow-jira",
    name: "ServiceNow to Jira Incident Sync",
  },
  {
    id: "YtsTMqBL7UrrsJne96Fu4",
    slug: "servicenow-incidents",
    name: "ServiceNow On-Hold Incident Management",
  },
  {
    id: "rPL3NFLwK6qglS37kckrc",
    slug: "ticket-triage",
    name: "Ticket Escalation Bug Triage",
  },
  {
    id: "GtFXF0HQwBURCB9pB0Se4",
    slug: "resume-screener",
    name: "Resume Screener & Applicant Router",
  },
];

export function getAutomationBySlug(slug: string): AutomationConfig | undefined {
  return AUTOMATIONS.find((a) => a.slug === slug);
}

export function getAutomationById(id: string): AutomationConfig | undefined {
  return AUTOMATIONS.find((a) => a.id === id);
}
