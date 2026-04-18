export interface AutomationInput {
  key: string;
  type: "text" | "file";
  placeholder?: string;
  accept?: string;
  defaultValue?: string;
}

export interface AutomationConfig {
  id: string;
  slug: string;
  name: string;
  description?: string;
  isApp?: boolean;
  inputs?: AutomationInput[];
}

export const AUTOMATIONS: AutomationConfig[] = [
  {
    id: "T39jPe8Y7cOT31dBRZCIT",
    slug: "servicenow-jira",
    name: "ServiceNow to Jira Incident Sync",
    description:
      "Fetches ServiceNow incidents, auto-resolves on-hold tickets matching resolved issues, and creates Jira tasks for unmatched tickets.",
    isApp: true,
    inputs: [],
  },
  {
    id: "YtsTMqBL7UrrsJne96Fu4",
    slug: "servicenow-incidents",
    name: "ServiceNow On-Hold Incident Management",
    description:
      "Manages on-hold ServiceNow incidents by auto-resolving known issues and creating Jira tasks.",
  },
  {
    id: "rPL3NFLwK6qglS37kckrc",
    slug: "ticket-triage",
    name: "Ticket Escalation Bug Triage",
    description:
      "Monitors the Ticket Escalation inbox, classifies bug reports into categories, and creates ServiceNow tickets.",
    isApp: true,
    inputs: [],
  },
  {
    id: "GtFXF0HQwBURCB9pB0Se4",
    slug: "resume-screener",
    name: "Resume Screener & Applicant Router",
    description:
      "Extracts candidate data from resumes, analyzes fit against a job description, and routes candidates based on relevance scores.",
    isApp: true,
    inputs: [
      {
        key: "Job Opening ID",
        type: "text",
        placeholder: "e.g. HR-OPN-2026-0002",
      },
      {
        key: "ERPNext Base URL",
        type: "text",
        placeholder: "e.g. http://erptest.kognitos-test.net",
        defaultValue: "http://erptest.kognitos-test.net",
      },
      {
        key: "Resume",
        type: "file",
        accept: ".pdf",
      },
    ],
  },
];

export function getAutomationBySlug(slug: string): AutomationConfig | undefined {
  return AUTOMATIONS.find((a) => a.slug === slug);
}

export function getAutomationById(id: string): AutomationConfig | undefined {
  return AUTOMATIONS.find((a) => a.id === id);
}

export function getAppAutomations(): AutomationConfig[] {
  return AUTOMATIONS.filter((a) => a.isApp);
}
