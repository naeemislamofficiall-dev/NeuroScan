/** Mock backend. Same JSON shapes as the real API, used while it answers 501. */

import { MOCK_PROCESSING_MS, PAGE_SIZE } from "@/constants/app-config";
import type {
  AuditLogOut,
  DashboardStats,
  Page,
  PatientDetail,
  PatientOut,
  PredictedClass,
  ReportOut,
  ReviewCreate,
  ScanDetail,
  ScanSummary,
  UserCreate,
  UserOut,
  UserUpdate,
} from "../api-types";
import { getCachedUser } from "../session-cache";
import { getState, saveState, type MockState } from "./store";
import { makePrediction, type MockScan } from "./seed";

export type Query = Record<string, string>;
export type Body = Record<string, unknown> | FormData | undefined;

const CLASSES: PredictedClass[] = ["glioma", "meningioma", "pituitary", "no_tumor"];
const LOW_CONFIDENCE_SCORE = 0.55;

function paginate<T>(items: T[], query: Query, size = PAGE_SIZE): Page<T> {
  const page = Number(query.page ?? 1);
  const pageSize = Number(query.page_size ?? size);
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    page_size: pageSize,
  };
}

function hashOf(text: string): number {
  return [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 1_000_003, 7);
}

function settle(scan: MockScan): MockScan {
  if (scan.status === "processing" && scan.readyAt && Date.now() >= scan.readyAt) {
    const h = hashOf(scan.id);
    const cls = CLASSES[h % CLASSES.length];
    const score = h % 3 === 0 ? LOW_CONFIDENCE_SCORE : 0.7 + (h % 25) / 100;
    scan.prediction = makePrediction(scan.id, cls, score, score <= LOW_CONFIDENCE_SCORE);
    scan.status = "pending_review";
    scan.detection = scan.prediction.detection;
    scan.predicted_class = cls;
    scan.score = score;
    scan.readyAt = null;
  }
  return scan;
}

function summary(scan: MockScan): ScanSummary {
  return {
    id: scan.id,
    patient_id: scan.patient_id,
    patient_code: scan.patient_code,
    patient_name: scan.patient_name,
    scan_date: scan.scan_date,
    mri_sequence: scan.mri_sequence,
    plane: scan.plane,
    status: scan.status,
    detection: scan.detection,
    predicted_class: scan.predicted_class,
    score: scan.score,
    created_at: scan.created_at,
  };
}

function detail(state: MockState, scan: MockScan): ScanDetail {
  settle(scan);
  const review = state.reviews[scan.id] ?? null;
  return {
    ...summary(scan),
    patient_age: scan.patient_age,
    patient_gender: scan.patient_gender,
    error_message: scan.error_message,
    latest_prediction: scan.prediction,
    previous_predictions: [],
    review,
    low_confidence_banner: scan.prediction?.is_low_confidence ?? false,
  };
}

function withCounts(state: MockState, patient: PatientOut): PatientOut {
  const scans = state.scans.filter((s) => s.patient_id === patient.id);
  return { ...patient, total_scans: scans.length, last_scan_at: scans[0]?.created_at ?? null };
}

function listPatients(state: MockState, query: Query): Page<PatientOut> {
  const q = query.q?.toLowerCase();
  const items = state.patients
    .filter((p) => !p.is_archived)
    .filter((p) => !query.gender || p.gender === query.gender)
    .filter(
      (p) => !q || `${p.full_name} ${p.patient_code} ${p.phone ?? ""}`.toLowerCase().includes(q),
    )
    .map((p) => withCounts(state, p));
  return paginate(items, query);
}

function createPatient(state: MockState, body: Record<string, unknown>): PatientOut {
  const code = `NC-2026-${String(state.patients.length + 1).padStart(5, "0")}`;
  const patient = {
    id: crypto.randomUUID(),
    patient_code: code,
    is_archived: false,
    last_scan_at: null,
    total_scans: 0,
    ...body,
  } as PatientOut;
  state.patients.unshift(patient);
  return patient;
}

function createScan(state: MockState, form: FormData): ScanSummary {
  const patient = state.patients.find((p) => p.id === form.get("patient_id"));
  if (!patient) throw new Error("patient_missing");
  const scan: MockScan = {
    id: crypto.randomUUID(),
    patient_id: patient.id,
    patient_code: patient.patient_code,
    patient_name: patient.full_name,
    patient_age: patient.age,
    patient_gender: patient.gender,
    scan_date: String(form.get("scan_date")),
    mri_sequence: String(form.get("mri_sequence")) as MockScan["mri_sequence"],
    plane: String(form.get("plane")) as MockScan["plane"],
    status: "processing",
    detection: null,
    predicted_class: null,
    score: null,
    created_at: new Date().toISOString(),
    prediction: null,
    readyAt: Date.now() + MOCK_PROCESSING_MS,
    error_message: null,
  };
  state.scans.unshift(scan);
  return summary(scan);
}

function saveReview(state: MockState, scanId: string, body: ReviewCreate): ScanDetail {
  const scan = state.scans.find((s) => s.id === scanId);
  if (!scan) throw new Error("scan_missing");
  const user = getCachedUser();
  state.reviews[scanId] = {
    id: crypto.randomUUID(),
    doctor_id: user?.id ?? "unknown",
    doctor_name: user?.full_name ?? "Sample radiologist",
    decision: body.decision,
    final_impression: body.final_impression,
    disagree_reason: body.disagree_reason ?? null,
    created_at: new Date().toISOString(),
  };
  scan.status = "reviewed";
  return detail(state, scan);
}

function makeReport(state: MockState, scanId: string): ReportOut {
  const scan = state.scans.find((s) => s.id === scanId);
  if (!scan) throw new Error("scan_missing");
  const version = state.reports.filter((r) => r.scan_id === scanId).length + 1;
  const report: ReportOut = {
    id: crypto.randomUUID(),
    scan_id: scanId,
    patient_code: scan.patient_code,
    patient_name: scan.patient_name,
    scan_date: scan.scan_date,
    generated_by_name: getCachedUser()?.full_name ?? "Sample user",
    generated_at: new Date().toISOString(),
    is_reviewed: Boolean(state.reviews[scanId]),
    version,
  };
  state.reports.unshift(report);
  return report;
}

function listReports(state: MockState, query: Query): Page<ReportOut> {
  const reviewed = query.reviewed === undefined ? null : query.reviewed === "true";
  const items = state.reports.filter((r) => reviewed === null || r.is_reviewed === reviewed);
  return paginate(items, query);
}

function dashboard(state: MockState): DashboardStats {
  const scans = state.scans.map((s) => summary(settle(s)));
  const today = new Date().toISOString().slice(0, 10);
  const volume = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10);
    const day = scans.filter((s) => s.created_at.startsWith(date));
    return {
      date,
      total: day.length,
      suspected: day.filter((s) => s.detection === "tumor_suspected").length,
    };
  });
  const classes: Partial<Record<PredictedClass, number>> = {};
  for (const s of scans) {
    if (s.predicted_class) classes[s.predicted_class] = (classes[s.predicted_class] ?? 0) + 1;
  }
  return {
    todays_scans: scans.filter((s) => s.created_at.startsWith(today)).length,
    pending_review: scans.filter((s) => s.status === "pending_review").length,
    tumor_suspected_today: scans.filter(
      (s) => s.created_at.startsWith(today) && s.detection === "tumor_suspected",
    ).length,
    total_patients: state.patients.filter((p) => !p.is_archived).length,
    low_confidence_pending: scans.filter(
      (s) => s.status === "pending_review" && s.is_low_confidence,
    ).length,
    recent_scans: scans.slice(0, 10),
    pending_review_scans: scans.filter((s) => s.status === "pending_review"),
    weekly_volume: volume,
    weekly_classes: classes,
  };
}

function updateUser(state: MockState, id: string, body: UserUpdate): UserOut {
  const user = state.users.find((u) => u.id === id);
  if (!user) throw new Error("user_missing");
  if (body.role) user.role = body.role;
  if (body.is_active !== undefined) user.is_active = body.is_active;
  if (body.temporary_password) user.must_change_password = true;
  return user;
}

function createUser(state: MockState, body: UserCreate): UserOut {
  const user: UserOut = {
    id: crypto.randomUUID(),
    full_name: body.full_name,
    email: body.email,
    role: body.role,
    is_active: true,
    must_change_password: true,
    last_login_at: null,
  };
  state.users.unshift(user);
  return user;
}

function listAudit(state: MockState, query: Query): Page<AuditLogOut> {
  const items = state.audit
    .filter((a) => !query.user_id || a.user_id === query.user_id)
    .filter((a) => !query.action || a.action === query.action);
  return paginate(items, query);
}

function patientDetail(state: MockState, id: string): PatientDetail {
  const patient = state.patients.find((p) => p.id === id);
  if (!patient) throw new Error("patient_missing");
  const scans = state.scans.filter((s) => s.patient_id === id).map((s) => summary(settle(s)));
  return { ...withCounts(state, patient), scans };
}

function archive(state: MockState, id: string): PatientOut {
  const patient = state.patients.find((p) => p.id === id);
  if (!patient) throw new Error("patient_missing");
  patient.is_archived = true;
  return patient;
}

function reanalyze(state: MockState, id: string): ScanDetail {
  const scan = state.scans.find((s) => s.id === id);
  if (!scan) throw new Error("scan_missing");
  scan.status = "processing";
  scan.prediction = null;
  scan.readyAt = Date.now() + MOCK_PROCESSING_MS;
  return detail(state, scan);
}

type Handler = (state: MockState, params: string[], query: Query, body: Body) => unknown;

const ROUTES: [string, RegExp, Handler][] = [
  ["GET", /^\/dashboard\/stats$/, (s) => dashboard(s)],
  ["GET", /^\/patients$/, (s, _p, q) => listPatients(s, q)],
  ["POST", /^\/patients$/, (s, _p, _q, b) => createPatient(s, b as Record<string, unknown>)],
  ["GET", /^\/patients\/([^/]+)$/, (s, p) => patientDetail(s, p[0])],
  ["PUT", /^\/patients\/([^/]+)$/, (s, p, _q, b) => Object.assign(findPatient(s, p[0]), b)],
  ["POST", /^\/patients\/([^/]+)\/archive$/, (s, p) => archive(s, p[0])],
  ["POST", /^\/scans$/, (s, _p, _q, b) => createScan(s, b as FormData)],
  ["GET", /^\/scans\/([^/]+)$/, (s, p) => detail(s, findScan(s, p[0]))],
  ["POST", /^\/scans\/([^/]+)\/reanalyze$/, (s, p) => reanalyze(s, p[0])],
  [
    "POST",
    /^\/scans\/([^/]+)\/review$/,
    (s, p, _q, b) => saveReview(s, p[0], b as unknown as ReviewCreate),
  ],
  ["POST", /^\/scans\/([^/]+)\/report$/, (s, p) => makeReport(s, p[0])],
  ["GET", /^\/reports$/, (s, _p, q) => listReports(s, q)],
  ["GET", /^\/admin\/users$/, (s, _p, q) => paginate(s.users, q)],
  ["POST", /^\/admin\/users$/, (s, _p, _q, b) => createUser(s, b as unknown as UserCreate)],
  ["PUT", /^\/admin\/users\/([^/]+)$/, (s, p, _q, b) => updateUser(s, p[0], b as UserUpdate)],
  ["GET", /^\/admin\/audit$/, (s, _p, q) => listAudit(s, q)],
];

function findPatient(state: MockState, id: string): PatientOut {
  const patient = state.patients.find((p) => p.id === id);
  if (!patient) throw new Error("patient_missing");
  return patient;
}

function findScan(state: MockState, id: string): MockScan {
  const scan = state.scans.find((s) => s.id === id);
  if (!scan) throw new Error("scan_missing");
  return scan;
}

export function mockRequest(method: string, path: string, query: Query, body: Body): unknown {
  const state = getState();
  for (const [routeMethod, pattern, handler] of ROUTES) {
    const match = routeMethod === method ? pattern.exec(path) : null;
    if (match) {
      const result = handler(state, match.slice(1), query, body);
      saveState();
      return result;
    }
  }
  throw new Error("mock_route_missing");
}
