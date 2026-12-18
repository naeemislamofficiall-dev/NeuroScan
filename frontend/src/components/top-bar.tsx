"use client";

import { Bell, Brain, ChevronDown, LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";

const SEARCH_PLACEHOLDER = "Search patients, scans, reports...";
const ROLE_LABEL = {
  admin: "Administrator",
  radiologist: "Radiologist",
  technician: "Technician",
} as const;

export function TopBar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadPending = useCallback(async () => {
    try {
      const stats = await apiClient.dashboardStats();
      setPending(stats.pending_review);
    } catch {
      setPending(0);
    }
  }, []);

  useEffect(() => {
    if (user) void loadPending();
  }, [user, loadPending]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  async function handleLogout() {
    setBusy(true);
    await logout();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/patients?q=${encodeURIComponent(term)}` : "/patients");
  }

  const initials = (user?.full_name ?? "")
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="flex items-center gap-4 border-b border-border bg-primary px-4 py-2 text-primary-foreground">
      <Link href="/dashboard" className="flex shrink-0 items-center gap-2 font-semibold">
        <Brain className="h-6 w-6" aria-label={messages.app.logoAlt} />
        <span className="hidden sm:inline">{messages.app.name}</span>
      </Link>

      <form onSubmit={submit} role="search" className="relative mx-auto hidden w-full max-w-xl md:block">
        <Search
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          ref={searchRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={SEARCH_PLACEHOLDER}
          aria-label={SEARCH_PLACEHOLDER}
          className="min-h-0 w-full rounded-lg border border-transparent bg-surface py-2 pl-9 pr-16 text-sm text-foreground placeholder:text-muted-foreground"
        />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border px-1.5 text-[11px] text-muted-foreground">
          Ctrl K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-3" aria-label={messages.topBar.userMenu}>
        <Link
          href="/scans/new"
          aria-label={`${pending} pending review`}
          className="relative rounded-full p-2 transition hover:bg-white/10"
        >
          <Bell className="h-5 w-5" aria-hidden />
          {pending > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-danger-foreground">
              {pending > 99 ? "99+" : pending}
            </span>
          )}
        </Link>
        {user && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="flex min-h-0 items-center gap-2 rounded-lg px-2 py-1 transition hover:bg-white/10"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-sm font-bold text-primary">
                {initials}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{user.full_name}</span>
                <span className="block text-xs opacity-80">{ROLE_LABEL[user.role]}</span>
              </span>
              <ChevronDown className="h-4 w-4" aria-hidden />
            </button>
            {open && (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-2 w-44 rounded-lg border border-border bg-surface p-1 text-foreground shadow-lg"
              >
                <Link
                  role="menuitem"
                  href="/profile"
                  className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
                >
                  {messages.nav.profile}
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={busy}
                  className="flex min-h-0 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  {busy ? messages.topBar.loggingOut : messages.topBar.logout}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}