"use client";

import { AlertTriangle, Brain, ClipboardCheck, Users } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { Button } from "@/components/button";
import { DashboardHeader } from "@/components/dashboard-header";
import { TriageBreakdown, VolumeChart } from "@/components/dashboard-charts";
import { Reveal } from "@/components/motion";
import { PriorityQueue, RecentScansCard } from "@/components/queue-and-recent";
import { StatCard } from "@/components/stat-card";
import { Worklist } from "@/components/worklist";
import { AFTERNOON_END_HOUR, MORNING_END_HOUR } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";

const m = messages.dashboard;

function greeting(name: string, isDoctor: boolean): string {
  const hour = new Date().getHours();
  const part =
    hour < MORNING_END_HOUR ? m.morning : hour < AFTERNOON_END_HOUR ? m.afternoon : m.evening;
  const bare = name.replace(/^Dr\.?\s+/i, "");
  return m.greeting(part, isDoctor ? `Dr. ${bare.split(" ").pop()}` : name);
}

const TAGLINES = {
  radiologist: m.taglineDoctor,
  technician: m.taglineTech,
  admin: m.taglineAdmin,
} as const;

export default function DashboardPage() {
  const { user } = useAuth();
  const load = useCallback(() => apiClient.dashboardStats(), []);
  const { data, error, loading, reload } = useAsync(load);

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 6 * 86400000);
  const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  const isAdmin = user?.role === "admin";
  const dateLabel = isAdmin
    ? `${short(weekAgo)} \u2013 ${short(now)}, ${now.getFullYear()}`
    : now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

  const stats = [
    { label: m.statTotalScans, value: data?.total_scans, icon: Brain, trend: data?.scans_trend, hint: m.statHintToday },
    {
      label: m.statPendingReview,
      value: data?.pending_review,
      icon: ClipboardCheck,
      trend: data?.pending_trend,
      hint: data ? m.statHintLow(data.low_confidence_pending) : undefined,
    },
    { label: m.statTumorSuspected, value: data?.ai_flagged, icon: AlertTriangle, trend: data?.flagged_trend, hint: m.statHintTumor },
    { label: m.statTotalPatients, value: data?.total_patients, icon: Users, trend: data?.patients_trend, hint: m.statHintPatients },
  ];

  return (
    <>
      <div className="rise">
        <DashboardHeader
          title={
            isAdmin && user
              ? m.welcome(user.full_name)
              : greeting(user?.full_name ?? "", user?.role === "radiologist")
          }
          subtitle={TAGLINES[user?.role ?? "admin"]}
          dateLabel={dateLabel}
          actions={
            user?.role === "technician" ? (
              <Button asChild size="lg">
                <Link href="/scans/new">{m.newScan}</Link>
              </Button>
            ) : undefined
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((card, i) => (
          <div key={card.label} className="rise" style={{ animationDelay: `${i * 90}ms` }}>
            <StatCard {...card} value={card.value ?? null} />
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-danger">
          {messages.errors.loadFailed}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            {messages.common.retry}
          </button>
        </p>
      )}
      {loading && !data && <p className="text-muted-foreground">{messages.common.loading}</p>}

      {data && (
        <Reveal>
          <Worklist scans={data.pending_review_scans} />
        </Reveal>
      )}

      {data && (
        <div className="grid gap-4 xl:grid-cols-3">
          <Reveal className="min-w-0 xl:col-span-2">
            <VolumeChart days={data.weekly_volume} />
          </Reveal>
          <Reveal delay={150}>
            <TriageBreakdown counts={data.weekly_classes} />
          </Reveal>
        </div>
      )}

      {data && (
        <div className="grid gap-4 xl:grid-cols-5">
          <Reveal className="min-w-0 xl:col-span-2">
            <PriorityQueue scans={data.pending_review_scans} pending={data.pending_review} />
          </Reveal>
          <Reveal delay={150} className="min-w-0 xl:col-span-3">
            <RecentScansCard scans={data.recent_scans} />
          </Reveal>
        </div>
      )}
    </>
  );
}