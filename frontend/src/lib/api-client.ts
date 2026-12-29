/** Typed API client. Non-auth calls fall back to mock data while the backend answers 501. */

import { API_BASE } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import type {
  AuditListQuery,
  AuditLogOut,
  ChangePasswordInput,
  DashboardStats,
  ImageKind,
  Page,
  PatientBase,
  PatientDetail,
  PatientListQuery,
  PatientOut,
  ReportListQuery,
  ReportOut,
  ReviewCreate,
  ScanCreateInput,
  ScanDetail,
  ScanSummary,
  UserCreate,
  UserOut,
  UserUpdate,
} from "./api-types";
import { mockImage } from "./mock/images";
import { mockRequest, type Body, type Query } from "./mock/handlers";
import { getState, isMockActive, markMockActive } from "./mock/store";
import { cacheUser } from "./session-cache";

const HTTP_NOT_IMPLEMENTED = 501;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;

/** Endpoints that are really built. They never fall back to sample data. */
const REAL_PATH_PREFIXES = ["/scans", "/reports", "/patients", "/dashboard", "/admin"];

function isRealPath(path: string): boolean {
  return REAL_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public correlationId = "",
  ) {
    super(message);
  }
}

interface RequestOptions {
  query?: object;
  body?: unknown;
  /** Auth calls never use mock data. */
  allowMock?: boolean;
}

function toQuery(query?: object): Query {
  const out: Query = {};
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") out[key] = String(value);
  }
  return out;
}

function buildUrl(path: string, query: Query): string {
  const qs = new URLSearchParams(query).toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ""}`;
}

function buildInit(method: string, body: unknown): RequestInit {
  const init: RequestInit = { method, credentials: "same-origin", headers: {} };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "Content-Type": "application/json" };
  }
  return init;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as {
      error?: { code: string; message: string; correlation_id: string };
    };
    const err = data.error;
    if (err) return new ApiError(response.status, err.code, err.message, err.correlation_id);
  } catch {
    // Body was not JSON. Fall through to the generic error.
  }
  return new ApiError(response.status, "unknown", messages.errors.generic);
}

function handleSessionErrors(error: ApiError, path: string): void {
  if (typeof window === "undefined") return;
  // On /login the "already logged in?" check is expected to fail, so never redirect from there.
  const onLoginPage = window.location.pathname === "/login";
  if (error.status === HTTP_UNAUTHORIZED && path !== "/auth/login" && !onLoginPage) {
    cacheUser(null);
    window.location.assign("/login?expired=1");
  }
  if (error.status === HTTP_FORBIDDEN && error.code === "password_change_required") {
    if (window.location.pathname !== "/profile") window.location.assign("/profile");
  }
}

function answerWithMock<T>(method: string, path: string, options: RequestOptions): T {
  markMockActive();
  const body = options.body as Body;
  return mockRequest(method, path, toQuery(options.query), body) as T;
}

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const canMock = options.allowMock !== false && !isRealPath(path);
  let response: Response;
  try {
    response = await fetch(buildUrl(path, toQuery(options.query)), buildInit(method, options.body));
  } catch {
    if (canMock && process.env.NODE_ENV !== "production")
      return answerWithMock<T>(method, path, options);
    throw new ApiError(0, "network", messages.errors.network);
  }
  if (response.status === HTTP_NOT_IMPLEMENTED && canMock)
    return answerWithMock<T>(method, path, options);
  if (!response.ok) {
    const error = await toApiError(response);
    handleSessionErrors(error, path);
    throw error;
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

const auth = { allowMock: false };

export const apiClient = {
  login: (email: string, password: string) =>
    request<UserOut>("POST", "/auth/login", { ...auth, body: { email, password } }),
  logout: () => request<void>("POST", "/auth/logout", auth),
  me: () => request<UserOut>("GET", "/auth/me", auth),
  changePassword: (input: ChangePasswordInput) =>
    request<void>("POST", "/auth/change-password", { ...auth, body: input }),

  dashboardStats: () => request<DashboardStats>("GET", "/dashboard/stats"),

  listPatients: (query: PatientListQuery = {}) =>
    request<Page<PatientOut>>("GET", "/patients", { query }),
  createPatient: (body: PatientBase) => request<PatientOut>("POST", "/patients", { body }),
  getPatient: (id: string) => request<PatientDetail>("GET", `/patients/${id}`),
  updatePatient: (id: string, body: PatientBase) =>
    request<PatientOut>("PUT", `/patients/${id}`, { body }),
  archivePatient: (id: string) => request<PatientOut>("POST", `/patients/${id}/archive`),

  createScan: (input: ScanCreateInput) => {
    const form = new FormData();
    form.set("patient_id", input.patient_id);
    form.set("scan_date", input.scan_date);
    form.set("mri_sequence", input.mri_sequence);
    form.set("plane", input.plane);
    form.set("acknowledge_warnings", String(input.acknowledge_warnings));
    form.set("file", input.file);
    return request<ScanSummary>("POST", "/scans", { body: form });
  },
  getScan: (id: string) => request<ScanDetail>("GET", `/scans/${id}`),
  reanalyzeScan: (id: string) => request<ScanDetail>("POST", `/scans/${id}/reanalyze`),
  saveReview: (id: string, body: ReviewCreate) =>
    request<ScanDetail>("POST", `/scans/${id}/review`, { body }),
  generateReport: (id: string) => request<ReportOut>("POST", `/scans/${id}/report`),

  listReports: (query: ReportListQuery = {}) =>
    request<Page<ReportOut>>("GET", "/reports", { query }),

  listUsers: () => request<Page<UserOut>>("GET", "/admin/users"),
  createUser: (body: UserCreate) => request<UserOut>("POST", "/admin/users", { body }),
  updateUser: (id: string, body: UserUpdate) =>
    request<UserOut>("PUT", `/admin/users/${id}`, { body }),

  listAudit: (query: AuditListQuery = {}) =>
    request<Page<AuditLogOut>>("GET", "/admin/audit", { query }),
};

function isMockScan(scanId: string): boolean {
  return isMockActive() && getState().scans.some((scan) => scan.id === scanId);
}

/** Protected image URL. Real URLs need the session cookie, so they are never public. */
export function imageUrl(scanId: string, kind: ImageKind): string {
  return isMockScan(scanId) ? mockImage(kind, scanId) : `${API_BASE}/scans/${scanId}/${kind}`;
}

function textDataUri(mime: string, text: string): string {
  return `data:${mime};charset=utf-8,${encodeURIComponent(text)}`;
}

export function reportDownloadUrl(reportId: string): string {
  return `${API_BASE}/reports/${reportId}/download`;
}

export function auditCsvUrl(query: AuditListQuery): string {
  if (isMockActive()) {
    const rows = getState().audit.map((a) => [a.created_at, a.user_name, a.action, a.target_id]);
    return textDataUri("text/csv", rows.map((r) => r.join(",")).join("\n"));
  }
  const qs = new URLSearchParams({ ...toQuery(query), format: "csv" }).toString();
  return `${API_BASE}/admin/audit?${qs}`;
}
