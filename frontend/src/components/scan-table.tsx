import Link from "next/link";
import { messages } from "@/constants/messages";
import type { ScanSummary } from "@/lib/api-types";
import { formatDate, formatScore } from "@/lib/utils";
import { Button } from "./button";
import { DataTable, type Column } from "./data-table";
import { StatusBadge } from "./status-badge";

const m = messages.scanTable;
const classLabels = messages.enums.predictedClass;

const ACTION_LABEL: Record<string, string> = {
  pending_review: m.review,
  reviewed: m.view,
  failed: m.retry,
};

function aiResult(scan: ScanSummary) {
  if (!scan.detection) return messages.common.none;
  const label = scan.predicted_class
    ? classLabels[scan.predicted_class as keyof typeof classLabels]
    : undefined;
  return (
    <div className="flex flex-col items-start gap-1">
      <StatusBadge kind={scan.detection} />
      {scan.detection === "tumor_suspected" && label && (
        <span className="text-muted-foreground">{messages.scan.aiSuggestion(label)}</span>
      )}
    </div>
  );
}

const columns: Column<ScanSummary>[] = [
  {
    key: "code",
    header: m.patientId,
    render: (s) => <span className="font-mono">{s.patient_code}</span>,
  },
  { key: "name", header: m.name, render: (s) => s.patient_name },
  { key: "date", header: m.scanDate, render: (s) => formatDate(s.scan_date) },
  { key: "ai", header: m.aiResult, render: aiResult },
  {
    key: "score",
    header: m.score,
    render: (s) => <span className="font-mono tabular-nums">{formatScore(s.score)}</span>,
  },
  { key: "status", header: m.status, render: (s) => <StatusBadge kind={s.status} /> },
  {
    key: "action",
    header: m.action,
    render: (s) => (
      <Button asChild variant="outline">
        <Link href={`/scans/${s.id}`}>{ACTION_LABEL[s.status] ?? m.open}</Link>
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
