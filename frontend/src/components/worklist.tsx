"use client";

import { ChevronLeft, ChevronRight, ClipboardList, Eye, ImageIcon, Maximize2, Calendar, User, ShieldAlert, CheckCircle2, AlertTriangle, StickyNote, Check } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { messages } from "@/constants/messages";
import type { ScanSummary } from "@/lib/api-types";
import { cn, formatDate, formatScore } from "@/lib/utils";
import { Card } from "./card";
import { PRIORITY_RANK, PRIORITY_STYLE, priorityOf, type Priority } from "./priority";
import { ScanThumb } from "./scan-thumb";

const m = messages.dashboard;
const PAGE_SIZE = 5;
type Filter = "all" | "high" | "low";

const priorityLabel: Record<Priority, string> = {
  high: m.priorityHigh,
  medium: m.priorityMedium,
  low: m.priorityLow,
};

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        PRIORITY_STYLE[priority],
      )}
    >
      {priorityLabel[priority]}
    </span>
  );
}

function AiBadge({ scan }: { scan: ScanSummary }) {
  if (scan.detection === "tumor_suspected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-warning/20 px-2 py-0.5 text-xs font-semibold text-[#8a5a00]">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        {m.tumorSuspectedShort}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
      <CheckCircle2 className="h-3 w-3" aria-hidden />
      {messages.enums.predictedClass.no_tumor}
    </span>
  );
}

function ViewerPanel({ scan }: { scan: ScanSummary | null }) {
  if (!scan) {
    return <p className="p-6 text-muted-foreground">{m.noScanSelected}</p>;
  }
  const priority = priorityOf(scan);
  const tumor = scan.detection === "tumor_suspected";
  const gender = scan.patient_gender
    ? (messages.enums.gender as Record<string, string>)[scan.patient_gender] ?? scan.patient_gender
    : "-";
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ImageIcon className="h-5 w-5 text-primary" aria-hidden />
          {m.viewerTitle}
        </h2>
        <Link href={`/scans/${scan.id}`} className="text-xs font-semibold text-primary hover:underline">
          {m.viewFullReport} →
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
        <div className="group relative aspect-square overflow-hidden rounded-xl bg-viewer">
          <span className="absolute left-2 top-2 z-10 rounded bg-black/60 px-1.5 text-[10px] font-semibold text-white">
            MRI
          </span>
          <ScanThumb scanId={scan.id} className="h-full w-full rounded-none transition duration-500 group-hover:scale-110" />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Maximize2 className="h-6 w-6 rounded bg-black/60 p-1 text-white" aria-hidden />
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <p className="truncate text-lg font-bold">{scan.patient_name}</p>
          <p className="font-mono text-xs text-muted-foreground">PID: {scan.patient_code}</p>
          <PriorityBadge priority={priority} />
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              <dt className="text-muted-foreground">{m.scanType}</dt>
              <dd className="font-semibold">
                {messages.enums.sequence[scan.mri_sequence]} · {messages.enums.plane[scan.plane]}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              <dt className="text-muted-foreground">{m.scanDate}</dt>
              <dd className="font-semibold">{formatDate(scan.scan_date)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              <dt className="text-muted-foreground">{m.ageGender}</dt>
              <dd className="font-semibold">
                {scan.patient_age ?? "-"} / {gender}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <div
        className={cn(
          "rounded-lg border p-3",
          tumor ? "border-danger/30 bg-danger/5" : "border-success/30 bg-success/5",
        )}
      >
        <p className="text-xs text-muted-foreground">{m.aiResult}</p>
        <p className={cn("text-lg font-bold", tumor ? "text-danger" : "text-success")}>
          {tumor ? messages.status.tumor_suspected : messages.status.no_tumor_suspected}
        </p>
        <p className="text-xs">{m.confidence(formatScore(scan.score))}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={`/scans/${scan.id}`}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
        >
          <StickyNote className="h-3.5 w-3.5" aria-hidden />
          {m.addNote}
        </Link>
        <Link
          href={`/scans/${scan.id}`}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-primary px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/5"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          {m.makeDecision}
        </Link>
      </div>
    </div>
  );
}

export function Worklist({ scans }: { scans: ScanSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sorted = useMemo(
    () =>
      [...scans].sort(
        (a, b) => PRIORITY_RANK[priorityOf(a)] - PRIORITY_RANK[priorityOf(b)] || (b.score ?? 0) - (a.score ?? 0),
      ),
    [scans],
  );
  const highCount = sorted.filter((s) => priorityOf(s) === "high").length;
  const lowCount = sorted.filter((s) => s.is_low_confidence).length;
  const rows = sorted.filter((s) =>
    filter === "high" ? priorityOf(s) === "high" : filter === "low" ? s.is_low_confidence : true,
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selected = rows.find((s) => s.id === selectedId) ?? visible[0] ?? null;

  const filters: [Filter, string][] = [
    ["all", `${messages.common.all} (${sorted.length})`],
    ["high", `${m.filterHigh} (${highCount})`],
    ["low", `${m.filterLow} (${lowCount})`],
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-5">
      <Card className="min-w-0 xl:col-span-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <ClipboardList className="mt-0.5 h-6 w-6 text-primary" aria-hidden />
            <div>
              <h2 className="text-base font-semibold">{m.worklistTitle}</h2>
              <p className="text-xs text-muted-foreground">{m.worklistSubtitle}</p>
            </div>
          </div>
          <div role="group" aria-label={m.filterButton} className="flex flex-wrap gap-2">
            {filters.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition",
                  filter === id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface hover:border-primary",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{m.worklistTitle}</caption>
            <thead className="text-muted-foreground">
              <tr className="border-b border-border">
                {[m.colPatient, m.colScanType, m.colScanDate, m.colAiResult, m.colConfidence, m.colPriority, m.colAction].map((h) => (
                  <th key={h} className="whitespace-nowrap px-2 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={cn(
                    "cursor-pointer border-b border-border/60 transition-colors hover:bg-primary/5",
                    selected?.id === s.id && "bg-primary/10",
                  )}
                >
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                        {initials(s.patient_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{s.patient_name}</p>
                        <p className="font-mono text-[10px] text-muted-foreground">PID: {s.patient_code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2">
                    {messages.enums.sequence[s.mri_sequence]} · {messages.enums.plane[s.plane]}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2">{formatDate(s.scan_date)}</td>
                  <td className="px-2 py-2">
                    <AiBadge scan={s} />
                  </td>
                  <td className="px-2 py-2 font-mono tabular-nums">{formatScore(s.score)}</td>
                  <td className="px-2 py-2">
                    <PriorityBadge priority={priorityOf(s)} />
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/scans/${s.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-md bg-primary px-3 py-1.5 font-semibold text-primary-foreground transition hover:brightness-110"
                      >
                        {m.review}
                      </Link>
                      <button
                        type="button"
                        aria-label={m.viewScan}
                        onClick={() => setSelectedId(s.id)}
                        className="rounded-md p-1.5 text-primary transition hover:bg-primary/10"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-6 text-center text-muted-foreground">
                    {m.noMatches}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            {m.showing(rows.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1, Math.min(current * PAGE_SIZE, rows.length), rows.length)}
          </span>
          <nav aria-label={messages.common.pagination} className="flex items-center gap-1">
            <button
              type="button"
              aria-label={messages.common.previous}
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              className="rounded-md p-1.5 hover:bg-muted disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                aria-current={n === current ? "page" : undefined}
                onClick={() => setPage(n)}
                className={cn(
                  "h-7 w-7 rounded-md font-semibold transition",
                  n === current ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label={messages.common.next}
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
              className="rounded-md p-1.5 hover:bg-muted disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </nav>
        </div>
      </Card>
      <Card className="min-w-0 xl:col-span-2">
        <ViewerPanel scan={selected} />
      </Card>
    </div>
  );
}