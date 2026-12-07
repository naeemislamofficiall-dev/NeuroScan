"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { DataTable, type Column } from "@/components/data-table";
import { Field, Input, Select } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { PatientFormDialog } from "@/components/patient-form-dialog";
import { PAGE_SIZE, SEARCH_DEBOUNCE_MS, SEARCH_MIN_CHARS } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import type { Gender, PatientOut } from "@/lib/api-types";
import { useAsync } from "@/lib/use-async";
import { useDebounced } from "@/lib/use-debounced";
import { formatDate } from "@/lib/utils";

const m = messages.patients;

const columns: Column<PatientOut>[] = [
  { key: "code", header: m.colId, render: (p) => p.patient_code },
  { key: "name", header: m.colName, render: (p) => p.full_name },
  { key: "age", header: m.colAge, render: (p) => p.age },
  { key: "gender", header: m.colGender, render: (p) => messages.enums.gender[p.gender] },
  {
    key: "last",
    header: m.colLastScan,
    render: (p) => (p.last_scan_at ? formatDate(p.last_scan_at) : messages.common.none),
  },
  { key: "total", header: m.colTotalScans, render: (p) => p.total_scans },
  {
    key: "action",
    header: m.colAction,
    render: (p) => (
      <Button asChild variant="outline">
        <Link href={`/patients/${p.id}`}>{m.open}</Link>
      </Button>
    ),
  },
];

export default function PatientsPage() {
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const debounced = useDebounced(search.trim(), SEARCH_DEBOUNCE_MS);
  const query = debounced.length >= SEARCH_MIN_CHARS ? debounced : "";

  const load = useCallback(
    () =>
      apiClient.listPatients({
        q: query || undefined,
        gender: gender || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        page_size: PAGE_SIZE,
      }),
    [query, gender, dateFrom, dateTo, page],
  );
  const { data, error, loading, reload } = useAsync(load);

  function resetPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <>
      <PageHeader
        title={m.title}
        actions={<Button onClick={() => setCreating(true)}>{m.newPatient}</Button>}
      />
      <div className="grid gap-3 md:grid-cols-4">
        <Field
          id="patient-search"
          label={m.searchLabel}
          hint={
            search.trim().length > 0 && search.trim().length < SEARCH_MIN_CHARS
              ? m.searchHint(SEARCH_MIN_CHARS)
              : undefined
          }
        >
          <Input
            id="patient-search"
            type="search"
            placeholder={m.searchPlaceholder}
            value={search}
            onChange={(e) => resetPage(setSearch)(e.target.value)}
          />
        </Field>
        <Field id="patient-gender" label={m.gender}>
          <Select
            id="patient-gender"
            value={gender}
            onChange={(e) => resetPage(setGender)(e.target.value as Gender | "")}
          >
            <option value="">{messages.common.all}</option>
            {Object.entries(messages.enums.gender).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="patient-from" label={m.dateFrom}>
          <Input
            id="patient-from"
            type="date"
            value={dateFrom}
            onChange={(e) => resetPage(setDateFrom)(e.target.value)}
          />
        </Field>
        <Field id="patient-to" label={m.dateTo}>
          <Input
            id="patient-to"
            type="date"
            value={dateTo}
            onChange={(e) => resetPage(setDateTo)(e.target.value)}
          />
        </Field>
      </div>
      <DataTable
        columns={columns}
        rows={data?.items ?? null}
        rowKey={(p) => p.id}
        loading={loading}
        error={error}
        emptyText={m.empty}
        caption={m.title}
        onRetry={reload}
      />
      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      )}
      {creating && (
        <PatientFormDialog
          open
          onOpenChange={setCreating}
          title={m.modalTitle}
          submitLabel={m.create}
          onSaved={reload}
        />
      )}
    </>
  );
}
