"use client";

import { useState } from "react";
import { messages } from "@/constants/messages";
import type { DashboardStats, PredictedClass } from "@/lib/api-types";
import { Card } from "./card";
import { CountUp } from "./motion";

const m = messages.dashboard;
const TICKS = 3;
const TOTAL_COLOR = "bg-primary";
const REVIEWED_COLOR = "bg-[#5b9dff]";

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} aria-hidden />
      {label}
    </span>
  );
}

const weekday = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

export function VolumeChart({ days }: { days: DashboardStats["weekly_volume"] }) {
  const peak = Math.max(...days.map((d) => d.total), 1);
  const step = Math.ceil(peak / TICKS);
  const top = step * TICKS;
  return (
    <Card className="h-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{m.volumeTitle}</h2>
          <p className="text-xs text-muted-foreground">{m.volumeSubtitle}</p>
        </div>
        <div className="flex gap-4 text-xs font-semibold" aria-hidden>
          <Legend color={TOTAL_COLOR} label={m.totalScans} />
          <Legend color={REVIEWED_COLOR} label={m.reviewed} />
        </div>
      </div>
      <div className="mt-8 flex gap-3" aria-hidden>
        <div className="flex h-40 flex-col justify-between text-right font-mono text-xs">
          {Array.from({ length: TICKS + 1 }, (_, i) => (
            <span key={i} className="h-0 leading-[0]">
              {step * (TICKS - i)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-40 border-b border-border">
            {Array.from({ length: TICKS }, (_, i) => (
              <div
                key={i}
                className="absolute inset-x-0 border-t border-dashed border-border"
                style={{ top: `${(i / TICKS) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 grid grid-flow-col auto-cols-fr">
              {days.map((d, i) => (
                <div
                  key={d.date}
                  className="group relative flex h-full items-end justify-center gap-1.5"
                >
                  <span
                    className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100"
                    style={{ bottom: `calc(${(d.total / top) * 100}% + 8px)` }}
                  >
                    {m.scansUnit(d.total)}
                  </span>
                  {[
                    [d.total, TOTAL_COLOR],
                    [d.reviewed ?? 0, REVIEWED_COLOR],
                  ].map(([count, color], series) => (
                    <div
                      key={series}
                      className={`grow-y w-5 rounded-t transition group-hover:brightness-110 sm:w-8 ${color}`}
                      style={{
                        height: `${(Number(count) / top) * 100}%`,
                        animationDelay: `${300 + i * 140 + series * 90}ms`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 grid grid-flow-col auto-cols-fr text-center text-xs">
            {days.map((d) => (
              <span key={d.date}>{weekday(d.date)}</span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{m.volumeTitle}</caption>
        <thead>
          <tr>
            <th>{m.day}</th>
            <th>{m.totalScans}</th>
            <th>{m.reviewed}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th>{weekday(d.date)}</th>
              <td>{d.total}</td>
              <td>{d.reviewed ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

const CLASSES: [PredictedClass, string][] = [
  ["no_tumor", "#1e6ae1"],
  ["glioma", "#5b9dff"],
  ["meningioma", "#2a4f8f"],
  ["pituitary", "#b4bdcc"],
];
const GAP = 0.6;

export function TriageBreakdown({ counts }: { counts: DashboardStats["weekly_classes"] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = CLASSES.reduce((sum, [key]) => sum + (counts[key] ?? 0), 0);
  let offset = 0;
  return (
    <Card className="h-full">
      <h2 className="text-base font-semibold">{m.breakdownTitle}</h2>
      <p className="text-xs text-muted-foreground">{m.breakdownSubtitle}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
        <div className="relative h-44 w-44 shrink-0" aria-hidden>
          <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90">
            <circle
              cx="21"
              cy="21"
              r="15.9155"
              fill="none"
              strokeWidth="5"
              className="stroke-muted"
            />
            {CLASSES.map(([key, color], i) => {
              const share = total ? ((counts[key] ?? 0) / total) * 100 : 0;
              const start = offset;
              offset += share;
              if (share === 0) return null;
              return (
                <circle
                  key={key}
                  cx="21"
                  cy="21"
                  r="15.9155"
                  fill="none"
                  stroke={color}
                  className="donut-seg cursor-pointer"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  style={{
                    strokeWidth: active === i ? 6.5 : 5,
                    strokeDasharray: `${Math.max(share - GAP, 0.1)} ${100 - Math.max(share - GAP, 0.1)}`,
                    strokeDashoffset: -start,
                    transition: "stroke-width 150ms",
                    animationDelay: `${300 + i * 150}ms`,
                  }}
                >
                  <title>{`${m.classNames[key]}: ${counts[key] ?? 0}`}</title>
                </circle>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-bold">
              <CountUp value={total} />
            </span>
            <span className="text-xs text-muted-foreground">{m.scansLabel}</span>
          </div>
        </div>
        <ul className="space-y-3 text-sm">
          {CLASSES.map(([key, color], i) => {
            const count = counts[key] ?? 0;
            const pct = total ? Math.round((count / total) * 100) : 0;
            return (
              <li
                key={key}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className={`flex items-center gap-3 transition-opacity ${active !== null && active !== i ? "opacity-50" : ""}`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ background: color }}
                  aria-hidden
                />
                <span className="min-w-24">{m.classNames[key]}</span>
                <span className="font-mono font-semibold">
                  {count} ({pct}%)
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}