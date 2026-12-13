"use client";

import { Brain, LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { messages } from "@/constants/messages";
import { useAuth } from "@/lib/auth";
import { Button } from "./button";

export function TopBar() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    await logout();
  }

  return (
    <header className="flex items-center justify-between border-b border-border bg-primary px-4 py-2 text-primary-foreground">
      <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
        <Brain className="h-6 w-6" aria-label={messages.app.logoAlt} />
        <span>{messages.app.name}</span>
      </Link>
      <div className="flex items-center gap-4" aria-label={messages.topBar.userMenu}>
        {user && (
          <span className="text-right leading-tight">
            <span className="block font-semibold">{user.full_name}</span>
            <span className="block text-sm">{messages.roles[user.role]}</span>
          </span>
        )}
        <Button variant="secondary" onClick={handleLogout} loading={busy}>
          <LogOut className="h-4 w-4" aria-hidden />
          {busy ? messages.topBar.loggingOut : messages.topBar.logout}
        </Button>
      </div>
    </header>
  );
}
