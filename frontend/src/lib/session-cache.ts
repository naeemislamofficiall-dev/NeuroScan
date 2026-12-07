import { USER_CACHE_KEY } from "@/constants/app-config";
import type { UserOut } from "./api-types";

export function cacheUser(user: UserOut | null): void {
  try {
    if (user) window.sessionStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    else window.sessionStorage.removeItem(USER_CACHE_KEY);
  } catch {
    // Storage can be blocked. The cache is only a convenience for mock data.
  }
}

export function getCachedUser(): UserOut | null {
  try {
    const raw = window.sessionStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as UserOut) : null;
  } catch {
    return null;
  }
}
