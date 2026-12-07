"use client";

import { UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Field, Input, Select } from "@/components/form-fields";
import { Notice } from "@/components/states";
import { ACCEPTED_IMAGE_TYPES } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { checkFile, type FileCheck } from "@/lib/file-validation";
import type { MriSequence, ScanPlane } from "@/lib/api-types";

const m = messages.wizard;

export interface UploadValues {
  file: File | null;
  check: FileCheck | null;
  scanDate: string;
  sequence: MriSequence;
  plane: ScanPlane;
  acknowledged: boolean;
  dateError: string | null;
}

interface StepUploadProps {
  values: UploadValues;
  onChange: (patch: Partial<UploadValues>) => void;
}

export function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setUrl(null);
    const created = URL.createObjectURL(file);
    setUrl(created);
    return () => URL.revokeObjectURL(created);
  }, [file]);
  return url;
}

export function StepUpload({ values, onChange }: StepUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const preview = useObjectUrl(values.file);

  async function accept(file: File | undefined) {
    if (!file) return;
    onChange({ file, check: null, acknowledged: false });
    onChange({ file, check: await checkFile(file), acknowledged: false });
  }

  function remove() {
    onChange({ file: null, check: null, acknowledged: false });
    if (input.current) input.current.value = "";
  }

  const warnings = values.check?.warnings ?? [];
  return (
    <div className="space-y-4">
      {!values.file && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void accept(e.dataTransfer.files[0]);
          }}
          className={`flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-center ${dragging ? "border-primary bg-primary/5" : "border-border"}`}
        >
          <UploadCloud className="h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">{m.dropTitle}</p>
          <p className="text-muted-foreground">{m.dropHint}</p>
          <Button variant="outline" onClick={() => input.current?.click()}>
            {m.chooseFile}
          </Button>
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="sr-only"
        aria-label={m.chooseFile}
        tabIndex={-1}
        onChange={(e) => void accept(e.target.files?.[0])}
      />
      {values.check?.error && <Notice tone="danger">{values.check.error}</Notice>}
      {values.file && preview && !values.check?.error && (
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt={m.preview}
            className="h-32 w-32 rounded-md bg-viewer object-contain"
          />
          <div className="space-y-2">
            <p className="font-medium">{values.file.name}</p>
            <Button variant="outline" onClick={remove}>
              {m.remove}
            </Button>
          </div>
        </div>
      )}
      {values.check?.error && values.file && (
        <Button variant="outline" onClick={remove}>
          {m.remove}
        </Button>
      )}
      {warnings.length > 0 && (
        <Notice tone="warning">
          <ul className="list-inside list-disc">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p>{m.warnContinue}</p>
          <label className="mt-2 flex min-h-target items-center gap-2">
            <input
              type="checkbox"
              checked={values.acknowledged}
              onChange={(e) => onChange({ acknowledged: e.target.checked })}
              className="h-4 w-4"
            />
            {m.acknowledge}
          </label>
        </Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="scan-date" label={`${m.scanDate} *`} error={values.dateError}>
          <Input
            id="scan-date"
            type="date"
            value={values.scanDate}
            onChange={(e) => onChange({ scanDate: e.target.value })}
          />
        </Field>
        <Field id="scan-seq" label={m.sequence}>
          <Select
            id="scan-seq"
            value={values.sequence}
            onChange={(e) => onChange({ sequence: e.target.value as MriSequence })}
          >
            {Object.entries(messages.enums.sequence).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="scan-plane" label={m.plane}>
          <Select
            id="scan-plane"
            value={values.plane}
            onChange={(e) => onChange({ plane: e.target.value as ScanPlane })}
          >
            {Object.entries(messages.enums.plane).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </div>
  );
}
