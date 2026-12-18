import type { ScanSummary } from "@/lib/api-types";

export type Priority = "high" | "medium" | "low";
const HIGH_SCORE = 0.8;

export function priorityOf(scan: ScanSummary): Priority {
  if (scan.detection !== "tumor_suspected") return "low";
  return (scan.score ?? 0) >= HIGH_SCORE ? "high" : "medium";
}

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const PRIORITY_STYLE: Record<Priority, string> = {
  high: "bg-danger/10 text-danger",
  medium: "bg-warning/20 text-[#8a5a00]",
  low: "bg-info/10 text-info",
};

export const PRIORITY_DOT: Record<Priority, string> = {
  high: "bg-danger",
  medium: "bg-warning",
  low: "bg-success",
};