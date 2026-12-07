/** Fake seed data. Names and IDs are invented. */

import type {
  AuditLogOut,
  PatientOut,
  PredictedClass,
  PredictionOut,
  ScanSummary,
  UserOut,
} from "../api-types";

export interface MockScan extends ScanSummary {
  patient_age: number;
  patient_gender: string;
  prediction: PredictionOut | null;
  readyAt: number | null;
  error_message: string | null;
}

const DAY_MS = 86_400_000;
const NOW = Date.now();
const iso = (offsetDays: number): string => new Date(NOW - offsetDays * DAY_MS).toISOString();
const day = (offsetDays: number): string => iso(offsetDays).slice(0, 10);

const FAKE_PATIENTS: [string, string, number, "male" | "female" | "other"][] = [
  ["11111111-0000-4000-8000-000000000001", "Sample Patient One", 54, "female"],
  ["11111111-0000-4000-8000-000000000002", "Sample Patient Two", 41, "male"],
  ["11111111-0000-4000-8000-000000000003", "Sample Patient Three", 67, "male"],
  ["11111111-0000-4000-8000-000000000004", "Sample Patient Four", 29, "female"],
  ["11111111-0000-4000-8000-000000000005", "Sample Patient Five", 73, "other"],
];

export function seedPatients(): PatientOut[] {
  return FAKE_PATIENTS.map(([id, name, age, gender], i) => ({
    id,
    patient_code: `NC-2026-${String(i + 1).padStart(5, "0")}`,
    full_name: name,
    age,
    gender,
    phone: `555-010${i}`,
    referring_doctor: "Dr. Example",
    notes: null,
    is_archived: false,
    last_scan_at: iso(i),
    total_scans: 0,
  }));
}

export function makePrediction(
  id: string,
  cls: PredictedClass,
  score: number,
  lowConfidence: boolean,
): PredictionOut {
  const rest = (1 - score) / 3;
  const classScores = { glioma: rest, meningioma: rest, pituitary: rest, no_tumor: rest };
  classScores[cls] = score;
  return {
    id: `${id}-p1`,
    model_version: "mock-0.0.1",
    detection: cls === "no_tumor" ? "no_tumor_suspected" : "tumor_suspected",
    predicted_class: cls,
    score,
    class_scores: classScores,
    is_low_confidence: lowConfidence,
    has_overlay: true,
    has_mask: false,
    inference_ms: 120,
    is_latest: true,
    created_at: iso(0),
  };
}

type SeedRow = [string, number, string, PredictedClass | null, number, boolean, string];

const SCAN_ROWS: SeedRow[] = [
  ["22222222-0000-4000-8000-000000000001", 0, "pending_review", "glioma", 0.91, false, ""],
  ["22222222-0000-4000-8000-000000000002", 1, "pending_review", "meningioma", 0.52, true, ""],
  ["22222222-0000-4000-8000-000000000003", 2, "reviewed", "no_tumor", 0.88, false, ""],
  ["22222222-0000-4000-8000-000000000004", 3, "reviewed", "pituitary", 0.83, false, ""],
  ["22222222-0000-4000-8000-000000000005", 4, "failed", null, 0, false, "inference_error"],
];

export function seedScans(patients: PatientOut[]): MockScan[] {
  return SCAN_ROWS.map(([id, pIndex, status, cls, score, low, err], i) => {
    const patient = patients[pIndex];
    const prediction = cls ? makePrediction(id, cls, score, low) : null;
    return {
      id,
      patient_id: patient.id,
      patient_code: patient.patient_code,
      patient_name: patient.full_name,
      patient_age: patient.age,
      patient_gender: patient.gender,
      scan_date: day(i),
      mri_sequence: "t1c",
      plane: "axial",
      status: status as MockScan["status"],
      detection: prediction?.detection ?? null,
      predicted_class: cls,
      score: prediction ? score : null,
      created_at: iso(i),
      prediction,
      readyAt: null,
      error_message: err || null,
    };
  });
}

export function seedUsers(): UserOut[] {
  const roles = ["admin", "technician", "radiologist"] as const;
  return roles.map((role, i) => ({
    id: `33333333-0000-4000-8000-00000000000${i + 1}`,
    full_name: `Sample ${role}`,
    email: `${role}@example.com`,
    role,
    is_active: true,
    must_change_password: false,
    last_login_at: iso(i),
  }));
}

const AUDIT_ACTIONS = ["login", "scan_upload", "result_view", "review_save", "report_download"];

export function seedAudit(users: UserOut[]): AuditLogOut[] {
  return Array.from({ length: 15 }, (_, i) => {
    const user = users[i % users.length];
    return {
      id: `44444444-0000-4000-8000-0000000000${String(i).padStart(2, "0")}`,
      created_at: new Date(NOW - i * 3_600_000).toISOString(),
      user_id: user.id,
      user_name: user.full_name,
      action: AUDIT_ACTIONS[i % AUDIT_ACTIONS.length],
      target_type: i % 2 ? "scan" : null,
      target_id: i % 2 ? `22222222-0000-4000-8000-00000000000${(i % 5) + 1}` : null,
      ip_address: "192.0.2.10",
    };
  });
}
