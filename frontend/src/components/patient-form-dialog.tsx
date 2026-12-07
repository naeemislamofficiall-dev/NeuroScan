"use client";

import { useState } from "react";
import { messages } from "@/constants/messages";
import { ApiError, apiClient } from "@/lib/api-client";
import type { Gender, PatientBase, PatientOut } from "@/lib/api-types";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { Field, Input, Select, Textarea } from "./form-fields";
import { Notice } from "./states";

const m = messages.patients;
const MAX_AGE = 130;

interface PatientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  submitLabel: string;
  initial?: PatientOut;
  onSaved: (patient: PatientOut) => void;
}

interface Errors {
  name?: string;
  age?: string;
  gender?: string;
}

function validate(name: string, age: string, gender: string): Errors {
  const errors: Errors = {};
  if (name.trim().length < 2) errors.name = m.errName;
  const n = Number(age);
  if (age === "" || !Number.isInteger(n) || n < 0 || n > MAX_AGE) errors.age = m.errAge;
  if (!gender) errors.gender = m.errGender;
  return errors;
}

export function PatientFormDialog({
  open,
  onOpenChange,
  title,
  submitLabel,
  initial,
  onSaved,
}: PatientFormDialogProps) {
  const [name, setName] = useState(initial?.full_name ?? "");
  const [age, setAge] = useState(initial ? String(initial.age) : "");
  const [gender, setGender] = useState<string>(initial?.gender ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [doctor, setDoctor] = useState(initial?.referring_doctor ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validate(name, age, gender);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body: PatientBase = {
      full_name: name.trim(),
      age: Number(age),
      gender: gender as Gender,
      phone: phone.trim() || null,
      referring_doctor: doctor.trim() || null,
      notes: notes.trim() || null,
    };
    setSaving(true);
    setFailure(null);
    try {
      const saved = initial
        ? await apiClient.updatePatient(initial.id, body)
        : await apiClient.createPatient(body);
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setFailure(err instanceof ApiError ? err.message : messages.errors.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {failure && <Notice tone="danger">{failure}</Notice>}
        <Field id="pf-name" label={`${m.fullName} *`} error={errors.name}>
          <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="pf-age" label={`${m.age} *`} error={errors.age}>
            <Input
              id="pf-age"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </Field>
          <Field id="pf-gender" label={`${m.gender} *`} error={errors.gender}>
            <Select id="pf-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="" />
              {Object.entries(messages.enums.gender).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id="pf-phone" label={m.phone}>
          <Input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field id="pf-doctor" label={m.referringDoctor}>
          <Input id="pf-doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} />
        </Field>
        <Field id="pf-notes" label={m.notes}>
          <Textarea id="pf-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {messages.common.cancel}
          </Button>
          <Button type="submit" loading={saving}>
            {saving ? m.creating : submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
