import Link from "next/link";
import { messages } from "@/constants/messages";
import type { ScanSummary } from "@/lib/api-types";
import { formatDate, formatScore } from "@/lib/utils";
import { Button } from "./button";
import { DataTable, type Column } from "./data-table";
import { StatusBadge } from "./status-badge";

const m = messages.scanTable;

const columns: Column<ScanSummary>[] = [
  { key: "code", header: m.patientId, render: (s) => s.patient_code },
  { key: "name", header: m.name, render: (s) => s.patient_name },
  { key: "date", header: m.scanDate, render: (s) => formatDate(s.scan_date) },
  {
    key: "ai",
    header: m.aiResult,
    render: (s) => (s.detection ? <StatusBadge kind={s.detection} /> : messages.common.none),
  },
  { key: "score", header: m.score, render: (s) => formatScore(s.score) },
  { key: "status", header: m.status, render: (s) => <StatusBadge kind={s.status} /> },
  {
    key: "action",
    header: m.action,
    render: (s) => (
      <Button asChild variant="outline">
        <Link href={`/scans/${s.id}`}>{m.open}</Link>
      </Button>
    ),
  },
];

interface ScanTableProps {
  scans: ScanSummary[] | null;
  loading: boolean;
  error: string | null;
  emptyText: string;
  caption: string;
  onRetry: () => void;
}

export function ScanTable({ scans, loading, error, emptyText, caption, onRetry }: ScanTableProps) {
  return (
    <DataTable
      columns={columns}
      rows={scans}
      rowKey={(s) => s.id}
      loading={loading}
      error={error}
      emptyText={emptyText}
      caption={caption}
      onRetry={onRetry}
    />
  );
}
