"use client";

import {
  FilePlus2,
  FileText,
  LayoutDashboard,
  ScrollText,
  User,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { messages } from "@/constants/messages";
import { hasRole, useAuth } from "@/lib/auth";
import type { Role } from "@/lib/api-types";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

const ITEMS: NavItem[] = [
  { href: "/dashboard", label: messages.nav.dashboard, icon: LayoutDashboard },
  { href: "/patients", label: messages.nav.patients, icon: UsersRound },
  { href: "/scans/new", label: messages.nav.newScan, icon: FilePlus2 },
  { href: "/reports", label: messages.nav.reports, icon: FileText },
  { href: "/admin/users", label: messages.nav.users, icon: Users, roles: ["admin"] },
  { href: "/admin/audit", label: messages.nav.audit, icon: ScrollText, roles: ["admin"] },
  { href: "/profile", label: messages.nav.profile, icon: User },
];

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const visible = ITEMS.filter((i) => !i.roles || hasRole(user, ...i.roles));

  return (
    <nav
      aria-label={messages.nav.label}
      className="flex gap-1 overflow-x-auto border-b border-border bg-surface p-2 md:w-56 md:shrink-0 md:flex-col md:border-b-0 md:border-r"
    >
      {visible.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href !== "/scans/new" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-target items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 font-medium hover:bg-muted",
              active && "bg-primary/10 text-primary",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
