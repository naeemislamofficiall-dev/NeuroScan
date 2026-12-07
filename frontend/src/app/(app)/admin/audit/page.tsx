"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { DataTable, type Column } from "@/components/data-table";
import { Field, Input, Select } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { RoleGate } from "@/components/role-gate";
import { AUDIT_PAGE_SIZE } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient, auditCsvUrl } from "@/lib/api-client";
import type { AuditListQuery, AuditLogOut } from "@/lib/api-types";
import { useAsync } from "@/lib/use-async";
import { formatDateTime } from "@/lib/utils";

const m = messages.audit;

const columns: Column<AuditLogOut>[] = [
  { key: "time", header: m.colTime, render: (a) => formatDateTime(a.created_at) },
  { key: "user", header: m.colUser, render: (a) => a.user_name ?? m.system },
  { key: "action", header: m.colAction, render: (a) => messages.enums.audit[a.action] ?? a.action },
  {
    key: "target",
    header: m.colTarget,
    render: (a) =>
      a.target_type ? `${a.target_type} ${a.target_id?.slice(0, 8) ?? ""}` : messages.common.none,
  },
  { key: "ip", header: m.colIp, render: (a) => a.ip_address ?? messages.common.none },
];

function AuditContent() {
  const [action, setAction] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const query: AuditListQuery = {
    action: action || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  };
  const load = useCallback(
    () => apiClient.listAudit({ ...query, page, page_size: AUDIT_PAGE_SIZE }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [action, dateFrom, dateTo, page],
  );
  const { data, error, loading, reload } = useAsync(load);

  return (
    <>
      <PageHeader
        title={m.title}
        actions={
          <Button asChild variant="outline">
            <a href={auditCsvUrl(query)} download="audit-log.csv">
              {m.exportCsv}
            </a>
          </Button>
        }
      />
      <div className="grid gap-3 md:grid-cols-3">
        <Field id="audit-action" label={m.filterAction}>
          <Select
            id="audit-action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{messages.common.all}</option>
            {Object.entries(messages.enums.audit).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="audit-from" label={m.dateFrom}>
          <Input
            id="audit-from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field id="audit-to" label={m.dateTo}>
          <Input
            id="audit-to"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </Field>
      </div>
      <DataTable
        columns={columns}
        rows={data?.items ?? null}
        rowKey={(a) => a.id}
        loading={loading}
        error={error}
        emptyText={m.empty}
        caption={m.title}
        onRetry={reload}
      />
      {data && data.total > 0 && (
        <Pagination page={page} pageSize={AUDIT_PAGE_SIZE} total={data.total} onChange={setPage} />
      )}
    </>
  );
}

export default function AuditPage() {
  return (
    <RoleGate roles={["admin"]}>
      <AuditContent />
    </RoleGate>
  );
}
