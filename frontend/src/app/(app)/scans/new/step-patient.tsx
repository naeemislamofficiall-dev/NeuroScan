"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/form-fields";
import { PatientFormDialog } from "@/components/patient-form-dialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_CHARS } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import type { PatientOut } from "@/lib/api-types";
import { useAsync } from "@/lib/use-async";
import { useDebounced } from "@/lib/use-debounced";

const m = messages.wizard;
const RESULT_LIMIT = 8;

interface StepPatientProps {
  selected: PatientOut | null;
  onSelect: (patient: PatientOut) => void;
}

export function StepPatient({ selected, onSelect }: StepPatientProps) {
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const debounced = useDebounced(search.trim(), SEARCH_DEBOUNCE_MS);
  const q = debounced.length >= SEARCH_MIN_CHARS ? debounced : undefined;
  const load = useCallback(() => apiClient.listPatients({ q, page_size: RESULT_LIMIT }), [q]);
  const { data, error, loading, reload } = useAsync(load);

  return (
    <div className="space-y-4">
      {selected && (
        <p className="rounded-md bg-primary/10 p-3">
          <span className="font-medium">{m.selected}: </span>
          {selected.full_name} ({selected.patient_code})
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <Field id="wizard-search" label={m.searchPatient}>
            <Input
              id="wizard-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
        </div>
        <Button variant="outline" onClick={() => setCreating(true)}>
          {m.newPatient}
        </Button>
      </div>
      {error && <ErrorState text={error} onRetry={reload} />}
      {loading && <Skeleton className="h-20 w-full" />}
      {!loading && !error && data?.items.length === 0 && <EmptyState text={m.noResults} />}
      <ul className="divide-y divide-border rounded-md border border-border bg-surface">
        {(data?.items ?? []).map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2 p-2">
            <span>
              {p.full_name} <span className="text-muted-foreground">({p.patient_code})</span>
            </span>
            <Button
              variant={selected?.id === p.id ? "primary" : "outline"}
              onClick={() => onSelect(p)}
            >
              {m.selectPatient}
            </Button>
          </li>
        ))}
      </ul>
      {creating && (
        <PatientFormDialog
          open
          onOpenChange={setCreating}
          title={messages.patients.modalTitle}
          submitLabel={messages.patients.create}
          onSaved={onSelect}
        />
      )}
    </div>
  );
}
