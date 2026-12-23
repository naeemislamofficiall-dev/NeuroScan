"use client";

import { messages } from "@/constants/messages";
import { useAuth } from "@/lib/auth";
import { DisclaimerNote } from "./disclaimer-note";
import { MockBanner } from "./mock-banner";
import { PageLoading } from "./states";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import { Welcome } from "./welcome";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2"
      >
        {messages.app.skipToContent}
      </a>
      <TopBar />
      <Welcome />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar />
        <main id="main" className="min-w-0 flex-1 space-y-4 p-4 pb-16">
          <MockBanner />
          {loading || !user ? <PageLoading /> : children}
        </main>
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface px-4 py-1.5 text-center">
        <DisclaimerNote />
      </footer>
    </div>
  );
}
