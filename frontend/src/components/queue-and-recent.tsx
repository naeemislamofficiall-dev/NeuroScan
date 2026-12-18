"use client";

import { CheckCircle2, ChevronLeft, ChevronRight, ChevronDown, Clock, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { messages } from "@/constants/messages";
import type { ScanSummary } from "@/lib/api-types";
import { cn, formatDate, formatScore } from "@/lib/utils";
import { Card } from "./card";
import { PRIORITY_DOT, PRIORITY_RANK, PRIORITY_STYLE, priorityOf, type Priority } from "./priority";
import { ScanThumb } from "./scan-thumb";

const m = messages.dashboard;
const QUEUE_SIZE = 3;
const PAGE_SIZES = [5, 10, 20];

const label: Record<Priority, string> = {
  high: `${m.priorityHigh} Priority`,
  medium: `${m.priorityMedium} Priority`,
  low: `${m.priorityLow} Priority`,
};

export function PriorityQueue({ scans, pending }: { scans: ScanSummary[]; pending: number }) {
  const top = [...scans]
    .sort((a, b) => PRIORITY_RANK[priorityOf(a)] - PRIORITY_RANK[priorityOf(b)] || (b.score ?? 0) - (a.score ?? 0))
    .slice(0, QUEUE_SIZE);
  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold">
          {m.priorityQueueTitle}
          <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
            {m.pendingBadge(pending)}
          </span>
        </h2>
        <Link href="/scans/new" className="text-xs font-semibold text-primary hover:underline">
          {m.viewAll} ↗
        </Link>
      </div>
      {top.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{m.emptyPending}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {top.map((s) => {
            const p = priorityOf(s);
            return (
              <li
                key={s.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-2.5 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
              >
                <ScanThumb scanId={s.id} className="h-16 w-16" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.patient_name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{s.patient_code}</p>
                  <span
                    className={cn(
                      "mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                      PRIORITY_STYLE[p],
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[p])} aria-hidden />
                    {label[p]}
                  </span>
                </div>
                <div className="border-l border-border pl-3 text-xs">
                  <p className="text-muted-foreground">{m.aiConfidence}</p>
                  <p className="font-mono text-lg font-bold">{formatScore(s.score)}</p>
                  <p className="text-muted-foreground">{formatDate(s.created_at)}</p>
                </div>
                <Link
                  href={`/scans/${s.id}`}
                  className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                >
                  {m.reviewScan} ›
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

type ResultFilter = "all" | "tumor_suspected" | "no_tumor_suspected";
type StatusFilter = "all" | "pending_review" | "reviewed";

export function RecentScansCard({ scans }: { scans: ScanSummary[] }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<ResultFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [size, setSize] = useState(5);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return scans.filter(
      (s) =>
        (!needle || s.patient_name.toLowerCase().includes(needle) || s.patient_code.toLowerCase().includes(needle)) &&
        (result === "all" || s.detection === result) &&
        (status === "all" || s.status === status),
    );
  }, [scans, q, result, status]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * size, current * size);
  const select = "min-h-0 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold";

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{m.recentTitle}</h2>
        <Link href="/patients" className="text-xs font-semibold text-primary hover:underline">
          {m.viewAll} ↗
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="relative min-w-40 flex-1">
          <span className="sr-only">{m.searchPlaceholder}</span>
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={m.searchPlaceholder}
            className="w-full rounded-lg border border-border bg-surface py-2 pl-8 pr-2 text-xs"
          />
        </label>
        <select
          aria-label={m.allResults}
          value={result}
          onChange={(e) => {
            setResult(e.target.value as ResultFilter);
            setPage(1);
          }}
          className={select}
        >
          <option value="all">{m.allResults}</option>
          <option value="tumor_suspected">{m.tumorSuspectedShort}</option>
          <option value="no_tumor_suspected">{m.normalShort}</option>
        </select>
        <select
          aria-label={m.allStatus}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusFilter);
            setPage(1);
          }}
          className={select}
        >
          <option value="all">{m.allStatus}</option>
          <option value="pending_review">{m.statusPending}</option>
          <option value="reviewed">{m.statusReviewed}</option>
        </select>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{m.recentTitle}</caption>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {[messages.scanTable.patientId, messages.scanTable.name, messages.scanTable.scanDate, messages.scanTable.aiResult, messages.scanTable.status, messages.scanTable.action].map((h) => (
                <th key={h} className="whitespace-nowrap px-2 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => {
              const reviewed = s.status === "reviewed";
              return (
                <tr key={s.id} className="border-b border-border/60 transition-colors hover:bg-primary/5">
                  <td className="whitespace-nowrap px-2 py-2 font-mono">{s.patient_code}</td>
                  <td className="whitespace-nowrap px-2 py-2">{s.patient_name}</td>
                  <td className="whitespace-nowrap px-2 py-2">{formatDate(s.scan_date)}</td>
                  <td className="px-2 py-2">
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 font-semibold",
                        s.detection === "tumor_suspected"
                          ? "bg-warning/20 text-[#8a5a00]"
                          : "bg-success/10 text-success",
                      )}
                    >
                      {s.detection === "tumor_suspected" ? m.tumorSuspectedShort : m.normalShort}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                        reviewed ? "bg-success/10 text-success" : "bg-warning/20 text-[#8a5a00]",
                      )}
                    >
                      {reviewed ? <CheckCircle2 className="h-3 w-3" aria-hidden /> : <Clock className="h-3 w-3" aria-hidden />}
                      {reviewed ? m.statusReviewed : m.statusPending}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    <Link
                      href={`/scans/${s.id}`}
                      className="rounded-md border border-border px-3 py-1 font-semibold transition hover:border-primary hover:text-primary"
                    >
                      {reviewed ? m.view : m.review}
                    </Link>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-2 py-6 text-center text-muted-foreground">
                  {m.noMatches}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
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
          {Array.from({ length: Math.min(pages, 4) }, (_, i) => i + 1).map((n) => (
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
        <label className="relative">
          <span className="sr-only">{m.perPage}</span>
          <select
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
            className={cn(select, "appearance-none pr-7")}
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} {m.perPage}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2" aria-hidden />
        </label>
      </div>
    </Card>
  );
}