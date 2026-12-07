"use client";

import { Brain, Eye, EyeOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { DisclaimerNote } from "@/components/disclaimer-note";
import { Field, Input } from "@/components/form-fields";
import { Notice } from "@/components/states";
import { messages } from "@/constants/messages";
import { ApiError, apiClient } from "@/lib/api-client";
import { cacheUser } from "@/lib/session-cache";

const m = messages.login;
const LOCK_MINUTES_PATTERN = /(\d+)\s*min/i;

function lockMessage(error: ApiError): string {
  const minutes = LOCK_MINUTES_PATTERN.exec(error.message)?.[1];
  return minutes ? m.locked(Number(minutes)) : m.lockedGeneric;
}

function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 423) return lockMessage(error);
    if (error.status === 401) return m.invalid;
    if (error.code === "network") return messages.errors.network;
  }
  return messages.errors.generic;
}

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    apiClient
      .me()
      .then(() => router.replace("/dashboard"))
      .catch(() => setChecking(false));
  }, [router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user = await apiClient.login(email.trim(), password);
      cacheUser(user);
      router.replace(user.must_change_password ? "/profile" : "/dashboard");
    } catch (err) {
      setError(errorText(err));
      setLoading(false);
    }
  }

  if (checking) {
    return <p className="p-8 text-center text-muted-foreground">{m.checking}</p>;
  }

  const expired = params.get("expired") === "1";
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <div className="flex items-center gap-2 text-primary">
        <Brain className="h-10 w-10" aria-label={messages.app.logoAlt} />
        <span className="text-2xl font-semibold">{messages.app.name}</span>
      </div>
      <Card className="w-full max-w-sm">
        <h1 className="mb-4 text-xl font-semibold">{m.title}</h1>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {expired && !error && <Notice tone="info">{m.sessionExpired}</Notice>}
          {error && <Notice tone="danger">{error}</Notice>}
          <Field id="email" label={m.email}>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder={m.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field id="password" label={m.password}>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                className="pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword ? messages.common.hidePassword : messages.common.showPassword
                }
                aria-pressed={showPassword}
                className="absolute right-1 top-0.5 flex min-h-target min-w-target items-center justify-center rounded-md hover:bg-muted"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden />
                )}
              </button>
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={!email || !password} loading={loading}>
            {loading ? m.submitting : m.submit}
          </Button>
          <p className="text-muted-foreground">{m.forgot}</p>
        </form>
      </Card>
      <DisclaimerNote />
    </main>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={null}>
      <LoginFormInner />
    </Suspense>
  );
}
