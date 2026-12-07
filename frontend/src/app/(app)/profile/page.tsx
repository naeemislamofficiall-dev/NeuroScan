"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Card, CardTitle } from "@/components/card";
import { Field, Input } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { Notice } from "@/components/states";
import { PASSWORD_MIN_LENGTH } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { ApiError, apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";

const m = messages.profile;

function rulesOk(value: string): boolean {
  return value.length >= PASSWORD_MIN_LENGTH && /[A-Za-z]/.test(value) && /\d/.test(value);
}

function ChangePasswordForm() {
  const { refresh } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (!current) found.current = m.errCurrent;
    if (!rulesOk(next)) found.next = m.errRules;
    if (next !== confirm) found.confirm = m.errMatch;
    setErrors(found);
    setDone(false);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setFailure(null);
    try {
      await apiClient.changePassword({ current_password: current, new_password: next });
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
      await refresh();
    } catch (err) {
      setFailure(
        err instanceof ApiError && err.status === 400 ? m.errCurrent : messages.errors.saveFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-3" noValidate>
      {done && <Notice tone="info">{m.success}</Notice>}
      {failure && <Notice tone="danger">{failure}</Notice>}
      <Field id="pw-current" label={m.current} error={errors.current}>
        <Input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </Field>
      <Field id="pw-new" label={m.newPassword} error={errors.next}>
        <Input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
      </Field>
      <Field id="pw-confirm" label={m.confirmPassword} error={errors.confirm}>
        <Input
          id="pw-confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={busy}>
        {busy ? m.submitting : m.submit}
      </Button>
    </form>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const rows: [string, string][] = [
    [m.name, user?.full_name ?? ""],
    [m.email, user?.email ?? ""],
    [m.role, user ? messages.roles[user.role] : ""],
  ];
  return (
    <>
      <PageHeader title={m.title} />
      {user?.must_change_password && <Notice tone="warning">{m.mustChange}</Notice>}
      <Card>
        <dl className="grid gap-2 sm:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-muted-foreground">{m.readOnlyNote}</p>
      </Card>
      <Card>
        <CardTitle>{m.changePassword}</CardTitle>
        <ChangePasswordForm />
      </Card>
    </>
  );
}
