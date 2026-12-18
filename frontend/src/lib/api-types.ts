/** Mirrors backend/app/schemas/*.py. Keep in sync with docs/api.md. */

export type Role = "admin" | "technician" | "radiologist";
export type Gender = "male" | "female" | "other";
export type MriSequence = "t1" | "t1c" | "t2" | "flair" | "unknown";
export type ScanPlane = "axial" | "sagittal" | "coronal" | "unknown";
export type ScanStatus = "processing" | "pending_review" | "reviewed" | "failed";
export type Detection = "tumor_suspected" | "no_tumor_suspected";
export type PredictedClass = "glioma" | "meningioma" | "pituitary" | "no_tumor";
export type ReviewDecision = "agree" | "disagree" | "needs_further_tests";
export type ImageKind = "image" | "overlay" | "mask";

export interface ErrorBody {
  code: string;
  message: string;
  correlation_id: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserOut {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
}

export interface UserCreate {
  full_name: string;
  email: string;
  role: Role;
  temporary_password: string;
}

export interface UserUpdate {
  role?: Role;
  is_active?: boolean;
  temporary_password?: string;
}

export interface PatientBase {
  full_name: string;
  age: number;
  gender: Gender;
  phone?: string | null;
  referring_doctor?: string | null;
  notes?: string | null;
}

export interface PatientOut extends PatientBase {
  id: string;
  patient_code: string;
  is_archived: boolean;
  last_scan_at: string | null;
  total_scans: number;
}

/** Assumption: GET /patients/{id} also returns the scan history, newest first. */
export interface PatientDetail extends PatientOut {
  scans: ScanSummary[];
}

export interface PatientListQuery {
  q?: string;
  gender?: Gender;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface PredictionOut {
  id: string;
  model_version: string;
  detection: Detection;
  predicted_class: PredictedClass;
  score: number;
  class_scores: Record<PredictedClass, number>;
  is_low_confidence: boolean;
  has_overlay: boolean;
  has_mask: boolean;
  inference_ms: number;
  is_latest: boolean;
  created_at: string;
}

export interface ReviewOut {
  id: string;
  doctor_id: string;
  doctor_name: string;
  decision: ReviewDecision;
  final_impression: string;
  disagree_reason: string | null;
  created_at: string;
}

export interface ScanSummary {
  id: string;
  patient_id: string;
  patient_code: string;
  patient_name: string;
  scan_date: string;
  mri_sequence: MriSequence;
  plane: ScanPlane;
  status: ScanStatus;
  detection: Detection | null;
  predicted_class: PredictedClass | null;
  score: number | null;
  created_at: string;
  is_low_confidence?: boolean;
  patient_age?: number | null;
  patient_gender?: string | null;
}

export interface ScanDetail extends ScanSummary {
  error_message: string | null;
  latest_prediction: PredictionOut | null;
  previous_predictions: PredictionOut[];
  review: ReviewOut | null;
  low_confidence_banner: boolean;
}

export interface ScanCreateInput {
  patient_id: string;
  scan_date: string;
  mri_sequence: MriSequence;
  plane: ScanPlane;
  acknowledge_warnings: boolean;
  file: File;
}

export interface ReviewCreate {
  decision: ReviewDecision;
  final_impression: string;
  disagree_reason?: string | null;
}

export interface ReportOut {
  id: string;
  scan_id: string;
  patient_code: string;
  patient_name: string;
  scan_date: string;
  generated_by_name: string;
  generated_at: string;
  is_reviewed: boolean;
  version: number;
}

export interface ReportListQuery {
  patient_id?: string;
  date_from?: string;
  date_to?: string;
  reviewed?: boolean;
  page?: number;
  page_size?: number;
}

export interface AuditLogOut {
  id: string;
  created_at: string;
  user_id: string | null;
  user_name: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  ip_address: string | null;
}

export interface AuditListQuery {
  user_id?: string;
  action?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardStats {
  todays_scans: number;
  pending_review: number;
  tumor_suspected_today: number;
  total_patients: number;
  low_confidence_pending: number;
  total_scans?: number;
  ai_flagged?: number;
  scans_trend?: number | null;
  pending_trend?: number | null;
  flagged_trend?: number | null;
  patients_trend?: number | null;
  recent_scans: ScanSummary[];
  pending_review_scans: ScanSummary[];
  weekly_volume: { date: string; total: number; reviewed?: number; suspected: number }[];
  weekly_classes: Partial<Record<PredictedClass, number>>;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}
