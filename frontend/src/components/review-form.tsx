"use client";

import { useState } from "react";
import { messages } from "@/constants/messages";
import type { ReviewCreate, ReviewDecision } from "@/lib/api-types";
import { Button } from "./button";
import { Card, CardTitle } from "./card";
import { Field, Textarea } from "./form-fields";

const m = messages.scan.review;

const DECISIONS: { value: ReviewDecision; label: string }[] = [
  { value: "agree", label: m.agree },
  { value: "disagree", label: m.disagree },
  { value: "needs_further_tests", label: m.needsTests },
];

interface ReviewFormProps {
  onSubmit: (review: ReviewCreate) => Promise<void>;
}

interface Errors {
  decision?: string;
  impression?: string;
  reason?: string;
}

function validate(decision: ReviewDecision | null, impression: string, reason: string): Errors {
  const errors: Errors = {};
  if (!decision) errors.decision = m.errDecision;
  if (!impression.trim()) errors.impression = m.errImpression;
  if (decision === "disagree" && !reason.trim()) errors.reason = m.errReason;
  return errors;
}

/** Only rendered for radiologists. The backend rejects everyone else. */
export function ReviewForm({ onSubmit }: ReviewFormProps) {
  const [decision, setDecision] = useState<ReviewDecision | null>(null);
  const [impression, setImpression] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validate(decision, impression, reason);
    setErrors(found);
    if (Object.keys(found).length > 0 || !decision) return;
    setSaving(true);
    try {
      await onSubmit({
        decision,
        final_impression: impression.trim(),
        disagree_reason: decision === "disagree" ? reason.trim() : null,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardTitle>{m.title}</CardTitle>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field id="review-impression" label={m.impression} error={errors.impression}>
          <Textarea
            id="review-impression"
            value={impression}
            onChange={(e) => setImpression(e.target.value)}
            aria-describedby={errors.impression ? "review-impression-error" : undefined}
          />
        </Field>
        <fieldset className="space-y-1">
          <legend className="font-medium">{m.decision}</legend>
          {DECISIONS.map((d) => (
            <label key={d.value} className="flex min-h-target items-center gap-2">
              <input
                type="radio"
                name="decision"
                value={d.value}
                checked={decision === d.value}
                onChange={() => setDecision(d.value)}
                className="h-4 w-4"
              />
              {d.label}
            </label>
          ))}
          {errors.decision && (
            <p role="alert" className="text-danger">
              {errors.decision}
            </p>
          )}
        </fieldset>
        {decision === "disagree" && (
          <Field id="review-reason" label={m.reason} error={errors.reason}>
            <Textarea
              id="review-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        )}
        <Button type="submit" loading={saving}>
          {saving ? m.saving : m.save}
        </Button>
      </form>
    </Card>
  );
}
