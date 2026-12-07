"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Card, CardTitle } from "@/components/card";
import { PageHeader } from "@/components/page-header";
import { Notice } from "@/components/states";
import { messages } from "@/constants/messages";
import { ApiError, apiClient } from "@/lib/api-client";
import type { PatientOut } from "@/lib/api-types";
import { isFutureDate, rememberHash } from "@/lib/file-validation";
import { formatDate } from "@/lib/utils";
import { StepPatient } from "./step-patient";
import { StepUpload, useObjectUrl, type UploadValues } from "./step-upload";

const m = messages.wizard;
const STEPS = [m.stepPatient, m.stepUpload, m.stepConfirm];

const EMPTY_UPLOAD: UploadValues = {
  file: null,
  check: null,
  scanDate: new Date().toISOString().slice(0, 10),
  sequence: "unknown",
  plane: "unknown",
  acknowledged: false,
  dateError: null,
};

function uploadReady(v: UploadValues): boolean {
  const needsAck = (v.check?.warnings.length ?? 0) > 0 && !v.acknowledged;
  return Boolean(v.file && v.check && !v.check.error && v.scanDate && !needsAck);
}

export function Wizard() {
  const router = useRouter();
  const preselected = useSearchParams().get("patientId");
  const [step, setStep] = useState(0);
  const [patient, setPatient] = useState<PatientOut | null>(null);
  const [upload, setUpload] = useState<UploadValues>(EMPTY_UPLOAD);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!preselected) return;
    apiClient
      .getPatient(preselected)
      .then((p) => setPatient(p))
      .catch(() => setPatient(null));
  }, [preselected]);

  function patchUpload(patch: Partial<UploadValues>) {
    setUpload((prev) => ({ ...prev, ...patch, dateError: null }));
  }

  function goNext() {
    if (step === 1 && isFutureDate(upload.scanDate)) {
      setUpload((prev) => ({ ...prev, dateError: m.errFuture }));
      return;
    }
    setStep((s) => s + 1);
  }

  async function analyze() {
    if (submitting || !patient || !upload.file) return;
    setSubmitting(true);
    setFailure(null);
    try {
      const scan = await apiClient.createScan({
        patient_id: patient.id,
        scan_date: upload.scanDate,
        mri_sequence: upload.sequence,
        plane: upload.plane,
        acknowledge_warnings: upload.acknowledged,
        file: upload.file,
      });
      if (upload.check?.hash) rememberHash(upload.check.hash);
      router.push(`/scans/${scan.id}`);
    } catch (err) {
      setFailure(err instanceof ApiError ? err.message : m.submitFailed);
      setSubmitting(false);
    }
  }

  const canNext = step === 0 ? patient !== null : uploadReady(upload);
  return (
    <>
      <PageHeader title={m.title} />
      <ol className="flex flex-wrap gap-2" aria-label={m.stepLabel(step + 1, STEPS.length)}>
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`rounded-full px-3 py-1 font-medium ${i === step ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      <Card>
        {step === 0 && <StepPatient selected={patient} onSelect={setPatient} />}
        {step === 1 && <StepUpload values={upload} onChange={patchUpload} />}
        {step === 2 && patient && upload.file && (
          <Confirm patient={patient} upload={upload} submitting={submitting} failure={failure} />
        )}
      </Card>
      <div className="flex justify-between">
        <Button
          variant="outline"
          disabled={step === 0 || submitting}
          onClick={() => setStep((s) => s - 1)}
        >
          {messages.common.back}
        </Button>
        {step < 2 ? (
          <Button disabled={!canNext} onClick={goNext}>
            {messages.common.next}
          </Button>
        ) : (
          <Button loading={submitting} onClick={analyze}>
            {submitting ? m.analyzing : m.analyze}
          </Button>
        )}
      </div>
    </>
  );
}

interface ConfirmProps {
  patient: PatientOut;
  upload: UploadValues;
  submitting: boolean;
  failure: string | null;
}

function Confirm({ patient, upload, submitting, failure }: ConfirmProps) {
  const rows: [string, string][] = [
    [m.patient, `${patient.full_name} (${patient.patient_code})`],
    [m.file, upload.file?.name ?? ""],
    [m.scanDate, formatDate(upload.scanDate)],
    [m.sequence, messages.enums.sequence[upload.sequence]],
    [m.plane, messages.enums.plane[upload.plane]],
  ];
  const thumbnail = useObjectUrl(upload.file);
  return (
    <div className="space-y-3">
      <CardTitle>{m.summary}</CardTitle>
      {thumbnail && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnail}
          alt={m.preview}
          className="h-32 w-32 rounded-md bg-viewer object-contain"
        />
      )}
      {failure && <Notice tone="danger">{failure}</Notice>}
      <dl className="grid gap-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {submitting && (
        <div
          role="progressbar"
          aria-label={m.progress}
          className="h-2 overflow-hidden rounded bg-muted"
        >
          <div className="h-2 w-1/3 animate-pulse rounded bg-primary" />
        </div>
      )}
    </div>
  );
}
