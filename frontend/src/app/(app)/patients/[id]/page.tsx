"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { Card, CardTitle } from "@/components/card";
import { Dialog } from "@/components/dialog";
import { PageHeader } from "@/components/page-header";
import { PatientFormDialog } from "@/components/patient-form-dialog";
import { ScanTable } from "@/components/scan-table";
import { ErrorState, PageLoading } from "@/components/states";
import { messages } from "@/constants/messages";
import { apiClient } from "@/lib/api-client";
import { hasRole, useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";

const m = messages.patientDetail;

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const load = useCallback(() => apiClient.getPatient(id), [id]);
  const { data, error, loading, reload } = useAsync(load);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [busy, setBusy] = useState(false);

  async function archive() {
    setBusy(true);
    try {
      await apiClient.archivePatient(id);
      router.replace("/patients");
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <ErrorState text={error ?? m.notFound} onRetry={reload} />;

  const rows: [string, string][] = [
    [m.patientId, data.patient_code],
    [messages.patients.colName, data.full_name],
    [messages.patients.colAge, String(data.age)],
    [messages.patients.colGender, messages.enums.gender[data.gender]],
    [messages.patients.phone, data.phone ?? messages.common.none],
    [messages.patients.referringDoctor, data.referring_doctor ?? messages.common.none],
    [messages.patients.notes, data.notes ?? messages.common.none],
  ];

  return (
    <>
      <Link
        href="/patients"
        className="inline-flex min-h-target items-center text-primary underline"
      >
        {m.back}
      </Link>
      <PageHeader
        title={m.title}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing(true)}>
              {m.editPatient}
            </Button>
            {hasRole(user, "admin") && (
              <Button variant="danger" onClick={() => setArchiving(true)}>
                {m.archive}
              </Button>
            )}
          </>
        }
      />
      <Card>
        <CardTitle>{m.info}</CardTitle>
        <dl className="grid gap-2 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{m.history}</h2>
        <Button asChild>
          <Link href={`/scans/new?patientId=${data.id}`}>{m.newScan}</Link>
        </Button>
      </div>
      <ScanTable
        scans={data.scans}
        loading={false}
        error={null}
        emptyText={m.emptyHistory}
        caption={m.history}
        onRetry={reload}
      />
      {editing && (
        <PatientFormDialog
          open
          onOpenChange={setEditing}
          title={m.editTitle}
          submitLabel={m.saveChanges}
          initial={data}
          onSaved={reload}
        />
      )}
      <Dialog
        open={archiving}
        onOpenChange={setArchiving}
        title={m.archiveTitle}
        description={m.archiveBody}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setArchiving(false)}>
            {messages.common.cancel}
          </Button>
          <Button variant="danger" loading={busy} onClick={archive}>
            {m.archiveConfirm}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
