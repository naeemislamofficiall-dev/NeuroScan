"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { DataTable, type Column } from "@/components/data-table";
import { Field, Input, Select } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Notice } from "@/components/states";
import { PAGE_SIZE } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { ApiError, apiClient, reportDownloadUrl } from "@/lib/api-client";
import type { ReportOut } from "@/lib/api-types";
import { hasRole, useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import { formatDate, formatDateTime } from "@/lib/utils";

const m = messages.reports;

export default function ReportsPage() {
  const { user } = useAuth();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [reviewed, setReviewed] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    () =>
      apiClient.listReports({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        reviewed: reviewed === "" ? undefined : reviewed === "yes",
        page,
        page_size: PAGE_SIZE,
      }),
    [dateFrom, dateTo, reviewed, page],
  );
  const { data, error, loading, reload } = useAsync(load);
  const technician = hasRole(user, "technician");

  async function regenerate(report: ReportOut) {
    try {
      await apiClient.generateReport(report.scan_id);
      setNotice(m.regenerated);
      reload();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : messages.errors.generic);
    }
  }

  const columns: Column<ReportOut>[] = [
    { key: "id", header: m.colId, render: (r) => `${r.id.slice(0, 8)} ${m.version(r.version)}` },
    {
      key: "patient",
      header: m.colPatient,
      render: (r) => `${r.patient_name} (${r.patient_code})`,
    },
    { key: "scan", header: m.colScanDate, render: (r) => formatDate(r.scan_date) },
    { key: "by", header: m.colGeneratedBy, render: (r) => r.generated_by_name },
    { key: "at", header: m.colGeneratedAt, render: (r) => formatDateTime(r.generated_at) },
    {
      key: "reviewed",
      header: m.colReviewed,
      render: (r) => (r.is_reviewed ? messages.status.reviewed : messages.common.none),
    },
    {
      key: "action",
      header: m.colAction,
      render: (r) => (
        <div className="flex gap-2">
          <Button asChild variant="outline" disabled={technician && !r.is_reviewed}>
            <a href={reportDownloadUrl(r.id)} download>
              {m.download}
            </a>
          </Button>
          <Button variant="outline" onClick={() => void regenerate(r)}>
            {m.regenerate}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={m.title} />
      <div className="grid gap-3 md:grid-cols-3">
        <Field id="report-from" label={messages.common.from}>
          <Input
            id="report-from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field id="report-to" label={messages.common.to}>
          <Input
            id="report-to"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field id="report-reviewed" label={m.filterReviewed}>
          <Select
            id="report-reviewed"
            value={reviewed}
            onChange={(e) => {
              setReviewed(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{messages.common.all}</option>
            <option value="yes">{m.reviewedOnly}</option>
            <option value="no">{m.notReviewedOnly}</option>
          </Select>
        </Field>
      </div>
      {notice && <Notice tone="info">{notice}</Notice>}
      <DataTable
        columns={columns}
        rows={data?.items ?? null}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        emptyText={m.empty}
        caption={m.title}
        onRetry={reload}
      />
      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      )}
    </>
  );
}
