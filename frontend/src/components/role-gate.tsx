"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Role } from "@/lib/api-types";
import { hasRole, useAuth } from "@/lib/auth";
import { PageLoading } from "./states";

/** UI convenience only. The backend enforces the real permission. */
export function RoleGate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const allowed = hasRole(user, ...roles);

  useEffect(() => {
    if (user && !allowed) router.replace("/403");
  }, [user, allowed, router]);

  return allowed ? <>{children}</> : <PageLoading />;
}
