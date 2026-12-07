/** sessionStorage-backed mock database. Falls back to memory when storage is blocked. */

import { MOCK_FLAG_KEY, MOCK_STORE_KEY } from "@/constants/app-config";
import type { AuditLogOut, PatientOut, ReportOut, ReviewOut, UserOut } from "../api-types";
import { seedAudit, seedPatients, seedScans, seedUsers, type MockScan } from "./seed";

export interface MockState {
  patients: PatientOut[];
  scans: MockScan[];
  users: UserOut[];
  audit: AuditLogOut[];
  reports: ReportOut[];
  reviews: Record<string, ReviewOut>;
}

let memoryState: MockState | null = null;

function freshState(): MockState {
  const patients = seedPatients();
  const users = seedUsers();
  return {
    patients,
    scans: seedScans(patients),
    users,
    audit: seedAudit(users),
    reports: [],
    reviews: {},
  };
}

function readStored(): MockState | null {
  try {
    const raw = window.sessionStorage.getItem(MOCK_STORE_KEY);
    return raw ? (JSON.parse(raw) as MockState) : null;
  } catch {
    return null;
  }
}

export function getState(): MockState {
  if (memoryState) return memoryState;
  memoryState = readStored() ?? freshState();
  return memoryState;
}

export function saveState(): void {
  try {
    window.sessionStorage.setItem(MOCK_STORE_KEY, JSON.stringify(getState()));
  } catch {
    // Storage can be blocked. The in-memory copy still works for this page load.
  }
}

export const MOCK_EVENT = "neuroscan-mock";

export function markMockActive(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MOCK_EVENT));
  try {
    window.sessionStorage.setItem(MOCK_FLAG_KEY, "1");
  } catch {
    memoryFlag = true;
  }
}

let memoryFlag = false;

export function isMockActive(): boolean {
  try {
    return memoryFlag || window.sessionStorage.getItem(MOCK_FLAG_KEY) === "1";
  } catch {
    return memoryFlag;
  }
}

export function resetMockStateForTests(): void {
  memoryState = null;
  memoryFlag = false;
}
