"use client";

import { CalendarDays, ClipboardCheck, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { Button } from "@/components/button";
import { CardTitle } from "@/components/card";
import { PageHeader } from "@/components/page-header";
import { ScanTable } from "@/components/scan-table";
import { StatCard } from "@/components/stat-card";
import { AFTERNOON_END_HOUR, MORNING_END_HOUR } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import { formatLongDate } from "@/lib/utils";

const m = messages.dashboard;

function greeting(name: string, isDoctor: boolean): string {
  const hour = new Date().getHours();
  const part =
    hour < MORNING_END_HOUR ? m.morning : hour < AFTERNOON_END_HOUR ? m.afternoon : m.evening;
  return m.greeting(part, isDoctor ? `Dr. ${name}` : name);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const load = useCallback(() => apiClient.dashboardStats(), []);
  const { data, error, loading, reload } = useAsync(load);
  const isDoctor = user?.role === "radiologist";
  const today = formatLongDate(new Date());
  const subtitle = data ? m.subtitle(today, data.pending_review) : today;

  const pending = (
    <section aria-labelledby="pending-title">
      <CardTitle>
        <span id="pending-title">{m.pendingReview}</span>
      </CardTitle>
      <ScanTable
        scans={data?.pending_review_scans ?? null}
        loading={loading}
        error={error}
        emptyText={m.emptyPending}
        caption={m.pendingReview}
        onRetry={reload}
      />
    </section>
  );
  const recent = (
    <section aria-labelledby="recent-title">
      <CardTitle>
        <span id="recent-title">{m.recentScans}</span>
      </CardTitle>
      <ScanTable
        scans={data?.recent_scans ?? null}
        loading={loading}
        error={error}
        emptyText={m.emptyScans}
        caption={m.recentScans}
        onRetry={reload}
      />
    </section>
  );

  return (
    <>
      <PageHeader
        title={greeting(user?.full_name ?? "", isDoctor)}
        subtitle={subtitle}
        actions={
          <Button asChild size="lg">
            <Link href="/scans/new">{m.newScan}</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={m.statTodayScans} value={data?.todays_scans ?? null} icon={CalendarDays} />
        <StatCard
          label={m.statPendingReview}
          value={data?.pending_review ?? null}
          icon={ClipboardCheck}
          hint={m.statHintPending}
        />
        <StatCard
          label={m.statTumorSuspected}
          value={data?.tumor_suspected_today ?? null}
          icon={TriangleAlert}
          hint={m.statHintTumor}
          alert
        />
        <StatCard
          label={m.statTotalPatients}
          value={data?.total_patients ?? null}
          icon={Users}
          hint={m.statHintPatients}
        />
      </div>
      {isDoctor ? pending : recent}
      {isDoctor ? recent : pending}
    </>
  );
}