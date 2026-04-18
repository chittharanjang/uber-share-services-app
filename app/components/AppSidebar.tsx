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
import { AUTOMATIONS } from "@/lib/automations";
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

        <SidebarGroup>
          <SidebarGroupLabel>Dashboards</SidebarGroupLabel>
          <SidebarMenu>
            {AUTOMATIONS.map((auto) => (
              <SidebarMenuItem key={auto.slug}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === `/automations/${auto.slug}`}
                >
                  <Link href={`/automations/${auto.slug}`}>
                    <Icon type={(ICON_MAP[auto.slug] ?? "Settings2") as IconType} size="sm" />
                    <span>{auto.name}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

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
