"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AiResultCard } from "@/components/ai-result-card";
import { Button } from "@/components/button";
import { Card, CardTitle } from "@/components/card";
import { Dialog } from "@/components/dialog";
import { ImageViewer } from "@/components/image-viewer";
import { PatientHeader } from "@/components/patient-header";
import { ReviewForm } from "@/components/review-form";
import { ErrorState, Notice, Skeleton } from "@/components/states";
import { PROCESSING_POLL_MS } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { ApiError, apiClient, imageUrl } from "@/lib/api-client";
import type { ReviewCreate, ScanDetail } from "@/lib/api-types";
import { hasRole, useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import { formatDateTime } from "@/lib/utils";

const m = messages.scan;

function ReadOnlyReview({ scan }: { scan: ScanDetail }) {
  const review = scan.review;
  return (
    <Card>
      <CardTitle>{m.review.readOnlyTitle}</CardTitle>
      {review ? (
        <div className="space-y-2">
          <p className="font-medium">
            {
              {
                agree: m.review.agree,
                disagree: m.review.disagree,
                needs_further_tests: m.review.needsTests,
              }[review.decision]
            }
          </p>
          <p>{review.final_impression}</p>
          {review.disagree_reason && <p>{review.disagree_reason}</p>}
          <p className="text-muted-foreground">
            {m.review.reviewedBy(review.doctor_name, formatDateTime(review.created_at))}
          </p>
        </div>
      ) : (
        <p>{m.review.notReviewed}</p>
      )}
    </Card>
  );
}

export default function ScanResultPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const load = useCallback(() => apiClient.getScan(id), [id]);
  const { data, error, loading, reload, setData } = useAsync(load);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const processing = data?.status === "processing";
  useEffect(() => {
    if (!processing) return;
    const timer = setInterval(reload, PROCESSING_POLL_MS);
    return () => clearInterval(timer);
  }, [processing, reload]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : messages.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  const saveReview = (review: ReviewCreate) =>
    run(async () => {
      setData(await apiClient.saveReview(id, review));
      setNotice(m.review.saved);
    });
  const makeReport = () =>
    run(async () => {
      await apiClient.generateReport(id);
      setNotice(m.actions.reportReady);
    });
  const reanalyze = () =>
    run(async () => {
      setData(await apiClient.reanalyzeScan(id));
      setConfirming(false);
    });

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  if (error || !data) return <ErrorState text={error ?? m.notFound} onRetry={reload} />;

  const prediction = data.latest_prediction;
  const isAdmin = hasRole(user, "admin");
  return (
    <>
      <PatientHeader
        name={data.patient_name}
        patientCode={data.patient_code}
        age={data.patient_age ?? 0}
        gender={data.patient_gender ?? ""}
        scanDate={data.scan_date}
      />
      <Button asChild variant="outline">
        <Link href={`/patients/${data.patient_id}`}>{m.backToPatient}</Link>
      </Button>
      {notice && <Notice tone="info">{notice}</Notice>}
      {actionError && <Notice tone="danger">{actionError}</Notice>}
      {processing && (
        <Notice tone="info" title={m.processingTitle}>
          {m.processingBody}
          <Skeleton className="mt-2 h-24 w-full" />
        </Notice>
      )}
      {data.status === "failed" && (
        <ErrorState text={`${m.failedTitle}. ${m.failedBody}`} onRetry={reload} />
      )}
      {prediction && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ImageViewer
              originalSrc={imageUrl(id, "image")}
              heatmapSrc={prediction.has_overlay ? imageUrl(id, "overlay") : null}
              maskSrc={prediction.has_mask ? imageUrl(id, "mask") : null}
            />
          </div>
          <div className="space-y-4">
            {data.low_confidence_banner && (
              <Notice tone="warning" title={m.lowConfidenceTitle}>
                {m.lowConfidenceBody}
              </Notice>
            )}
            <AiResultCard prediction={prediction} />
            {data.review || !hasRole(user, "radiologist") ? (
              <ReadOnlyReview scan={data} />
            ) : (
              <ReviewForm onSubmit={saveReview} />
            )}
            {!hasRole(user, "radiologist") && !data.review && (
              <p className="text-muted-foreground">{m.review.radiologistOnly}</p>
            )}
          </div>
        </div>
      )}
      {prediction && (
        <div className="flex flex-wrap gap-2">
          <Button loading={busy} onClick={makeReport}>
            {m.actions.report}
          </Button>
          <Button asChild variant="outline" disabled={!prediction.has_mask}>
            <a href={imageUrl(id, "mask")} download>
              {m.actions.mask}
            </a>
          </Button>
          {isAdmin && (
            <Button variant="outline" onClick={() => setConfirming(true)}>
              {m.actions.reanalyze}
            </Button>
          )}
          {hasRole(user, "technician") && !data.review && (
            <p className="self-center text-muted-foreground">{m.actions.reportNeedsReview}</p>
          )}
        </div>
      )}
      {data.previous_predictions.length > 0 && (
        <Card>
          <CardTitle>{m.previousRuns}</CardTitle>
          <ul>
            {data.previous_predictions.map((p) => (
              <li key={p.id}>{m.previousRunLine(p.model_version, formatDateTime(p.created_at))}</li>
            ))}
          </ul>
        </Card>
      )}
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title={m.actions.reanalyzeTitle}
        description={m.actions.reanalyzeBody}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirming(false)}>
            {messages.common.cancel}
          </Button>
          <Button loading={busy} onClick={reanalyze}>
            {m.actions.reanalyze}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
