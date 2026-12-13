"use client";

import { CalendarDays, ClipboardCheck, FolderOpen, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/button";
import { TriageBreakdown, VolumeChart } from "@/components/dashboard-charts";
import { CountUp, Reveal } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { ScanTable } from "@/components/scan-table";
import { StatCard } from "@/components/stat-card";
import { AFTERNOON_END_HOUR, MORNING_END_HOUR } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import type { ScanSummary } from "@/lib/api-types";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import { formatDate, formatLongDate } from "@/lib/utils";

const m = messages.dashboard;
const QUEUE_SIZE = 3;
const FILTERS = [
  ["all", m.filterAll],
  ["pending_review", m.filterPending],
  ["reviewed", m.filterReviewed],
] as const;
type Filter = (typeof FILTERS)[number][0];

function greeting(name: string, isDoctor: boolean): string {
  const hour = new Date().getHours();
  const part =
    hour < MORNING_END_HOUR ? m.morning : hour < AFTERNOON_END_HOUR ? m.afternoon : m.evening;
  const bare = name.replace(/^Dr\.?\s+/i, "");
  return m.greeting(part, isDoctor ? `Dr. ${bare.split(" ").pop()}` : name);
}

function QueueCard({ scan }: { scan: ScanSummary }) {
  const type = scan.predicted_class;
  return (
    <Link
      href={`/scans/${scan.id}`}
      className="block h-full rounded-xl border border-border bg-surface p-3 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
    >
      <div className="flex justify-between gap-2">
        <span className="font-display text-base font-semibold">{scan.patient_name}</span>
        <span className="font-mono text-xs text-muted-foreground">{scan.patient_code}</span>
      </div>
      <div className="flex justify-between gap-2">
        <span>
          {type === "no_tumor" || !type
            ? messages.status.no_tumor_suspected
            : messages.scan.aiSuggestion(messages.enums.predictedClass[type])}
        </span>
        {scan.score !== null && (
          <span
            className={`font-mono font-bold ${scan.is_low_confidence ? "text-[#8a5a00]" : "text-primary"}`}
          >
            <CountUp value={scan.score} decimals={2} />
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {messages.enums.sequence[scan.mri_sequence]} · {messages.enums.plane[scan.plane]} ·{" "}
        {scan.is_low_confidence ? m.lowFlag : m.uploaded(formatDate(scan.created_at))}
      </p>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const load = useCallback(() => apiClient.dashboardStats(), []);
  const { data, error, loading, reload } = useAsync(load);
  const [filter, setFilter] = useState<Filter>("all");
  const recentRef = useRef<HTMLElement>(null);
  const today = formatLongDate(new Date());

  const recent = data?.recent_scans ?? null;
  const pending = data?.pending_review_scans ?? [];
  const rows =
    filter === "all"
      ? recent
      : filter === "pending_review"
        ? (data?.pending_review_scans ?? null)
        : (recent?.filter((s) => s.status === filter) ?? null);

  function openQueue() {
    setFilter("pending_review");
    recentRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <div className="rise">
        <PageHeader
          title={greeting(user?.full_name ?? "", user?.role === "radiologist")}
          subtitle={data ? m.subtitleReview(today, data.pending_review) : today}
          actions={
            <Button asChild size="lg">
              <Link href="/scans/new">{m.newScan}</Link>
            </Button>
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: m.statTodayScans,
            value: data?.todays_scans,
            icon: CalendarDays,
            hint: m.statHintToday,
          },
          {
            label: m.statPendingReview,
            value: data?.pending_review,
            icon: ClipboardCheck,
            hint: data ? m.statHintLow(data.low_confidence_pending) : undefined,
            iconClassName: "text-[#8a5a00]",
          },
          {
            label: m.statTumorSuspected,
            value: data?.tumor_suspected_today,
            icon: ScanSearch,
            hint: m.statHintTumor,
            iconClassName: "text-info",
          },
          {
            label: m.statTotalPatients,
            value: data?.total_patients,
            icon: FolderOpen,
            hint: m.statHintPatients,
            iconClassName: "text-foreground",
          },
        ].map((card, i) => (
          <div key={card.label} className="rise" style={{ animationDelay: `${i * 90}ms` }}>
            <StatCard {...card} value={card.value ?? null} />
          </div>
        ))}
      </div>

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
        <section aria-labelledby="pending-title" className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <span id="pending-title">{m.pendingReview}</span>
              <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                <CountUp value={data.pending_review} />
              </span>
            </h2>
            <button type="button" onClick={openQueue} className="font-semibold text-primary">
              {m.openQueue}
            </button>
          </div>
          {pending.length === 0 ? (
            <p className="text-muted-foreground">{m.emptyPending}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {pending.slice(0, QUEUE_SIZE).map((scan, i) => (
                <Reveal key={scan.id} delay={i * 120}>
                  <QueueCard scan={scan} />
                </Reveal>
              ))}
            </div>
          )}
        </section>
      )}

      <section ref={recentRef} aria-labelledby="recent-title" className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="recent-title" className="text-xl font-semibold">
              {m.recentScans}
            </h2>
            <div
              role="group"
              aria-label={m.filterLabel}
              className="flex gap-1 rounded-full border border-border bg-muted p-1"
            >
              {FILTERS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold transition-colors ${filter === id ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Link href="/patients" className="font-semibold text-primary">
            {m.viewPatients}
          </Link>
        </div>
        <ScanTable
          scans={rows}
          loading={loading}
          error={error}
          emptyText={m.emptyScans}
          caption={m.recentScans}
          onRetry={reload}
        />
      </section>
    </>
  );
}