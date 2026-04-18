"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  ModeToggle,
  Badge,
  Text,
  Icon,
  type IconType,
} from "@kognitos/lattice";
import { AUTOMATIONS, getAppAutomations } from "@/lib/automations";
import { useChatContext } from "@/lib/chat/chat-context";

const ICON_MAP: Record<string, string> = {
  "servicenow-jira": "ChevronsRight",
  "servicenow-incidents": "ShieldAlert",
  "ticket-triage": "AlertTriangle",
  "resume-screener": "FileScan",
};

export function AppSidebar() {
  const pathname = usePathname();
  const { setActiveSessionId } = useChatContext();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetch("/api/exceptions")
      .then((r) => r.json())
      .then((data) => {
        const pending = (data.exceptions ?? []).filter(
          (e: { state: string }) => e.state === "EXCEPTION_STATE_PENDING"
        );
        setPendingCount(pending.length);
      })
      .catch(() => {});
  }, []);

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/" className="block">
          <Image
            src="/logo.png"
            alt="Logo"
            width={80}
            height={28}
            className="invert"
            priority
          />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {/* Overview */}
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/"}>
                <Link href="/">
                  <Icon type="Home" size="sm" />
                  <span>Home</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* Recruiting */}
        <SidebarGroup>
          <SidebarGroupLabel>Recruiting</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/recruiting"}>
                <Link href="/recruiting">
                  <Icon type="Users" size="sm" />
                  <span>Pipeline</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/apps/resume-screener"}
              >
                <Link href="/apps/resume-screener">
                  <Icon type="FileScan" size="sm" />
                  <span>Resume Screener</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/automations/resume-screener"}
              >
                <Link href="/automations/resume-screener">
                  <Icon type="BarChart3" size="sm" />
                  <span>Screening Analytics</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* IT Operations */}
        <SidebarGroup>
          <SidebarGroupLabel>IT Operations</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/ticket-ops"}>
                <Link href="/ticket-ops">
                  <Icon type="ListFilter" size="sm" />
                  <span>Ticket Ops</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/apps/servicenow-jira"}
              >
                <Link href="/apps/servicenow-jira">
                  <Icon type="ChevronsRight" size="sm" />
                  <span>SN → Jira Sync</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/apps/ticket-triage"}
              >
                <Link href="/apps/ticket-triage">
                  <Icon type="AlertTriangle" size="sm" />
                  <span>Ticket Triage</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/automations/servicenow-incidents"}
              >
                <Link href="/automations/servicenow-incidents">
                  <Icon type="ShieldAlert" size="sm" />
                  <span>Incident Mgmt</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* Operations */}
        <SidebarGroup>
          <SidebarGroupLabel>Operations</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/exceptions"}>
                <Link href="/exceptions">
                  <Icon type="AlertTriangle" size="sm" />
                  <span className="flex-1">Awaiting Guidance</span>
                  {pendingCount > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs px-1.5 py-0">
                      {pendingCount}
                    </Badge>
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* Support */}
        <SidebarGroup>
          <SidebarGroupLabel>Support</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/chat"}
                onClick={() => setActiveSessionId(null)}
              >
                <Link href="/chat">
                  <Icon type="MessageSquare" size="sm" />
                  <span>Chat</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="flex items-center justify-between">
          <Text level="xSmall" color="muted">Powered by Kognitos</Text>
          <ModeToggle />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
