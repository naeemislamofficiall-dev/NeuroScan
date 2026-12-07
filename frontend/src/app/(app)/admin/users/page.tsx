"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/button";
import { DataTable, type Column } from "@/components/data-table";
import { Dialog } from "@/components/dialog";
import { Field, Input, Select } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { Notice } from "@/components/states";
import { PASSWORD_MIN_LENGTH } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { ApiError, apiClient } from "@/lib/api-client";
import type { Role, UserOut } from "@/lib/api-types";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import { formatDateTime } from "@/lib/utils";

const m = messages.adminUsers;
const ROLES = Object.keys(messages.roles) as Role[];

function passwordOk(value: string): boolean {
  return value.length >= PASSWORD_MIN_LENGTH && /[A-Za-z]/.test(value) && /\d/.test(value);
}

type Mode = { kind: "create" } | { kind: "role"; user: UserOut } | { kind: "reset"; user: UserOut };

function UserDialog({
  mode,
  onClose,
  onDone,
}: {
  mode: Mode;
  onClose: () => void;
  onDone: () => void;
}) {
  const existing = mode.kind === "create" ? null : mode.user;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(existing?.role ?? "technician");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function check(): Record<string, string> {
    const found: Record<string, string> = {};
    if (mode.kind === "create" && name.trim().length < 2) found.name = m.errName;
    if (mode.kind === "create" && !/^\S+@\S+\.\S+$/.test(email)) found.email = m.errEmail;
    if (mode.kind !== "role" && !passwordOk(password)) found.password = m.errPassword;
    return found;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      if (mode.kind === "create") {
        await apiClient.createUser({
          full_name: name.trim(),
          email: email.trim(),
          role,
          temporary_password: password,
        });
      } else if (mode.kind === "role") {
        await apiClient.updateUser(mode.user.id, { role });
      } else {
        await apiClient.updateUser(mode.user.id, { temporary_password: password });
      }
      onDone();
      onClose();
    } catch (err) {
      setFailure(err instanceof ApiError ? err.message : messages.errors.saveFailed);
      setBusy(false);
    }
  }

  const title = { create: m.addTitle, role: m.editTitle, reset: m.resetTitle }[mode.kind];
  const submitLabel = { create: m.create, role: m.saveRole, reset: m.resetConfirm }[mode.kind];
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={title}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        {failure && <Notice tone="danger">{failure}</Notice>}
        {mode.kind === "create" && (
          <>
            <Field id="user-name" label={`${m.fullName} *`} error={errors.name}>
              <Input id="user-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field id="user-email" label={`${m.email} *`} error={errors.email}>
              <Input
                id="user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </>
        )}
        {mode.kind !== "reset" && (
          <Field id="user-role" label={`${m.role} *`}>
            <Select id="user-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {messages.roles[r]}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {mode.kind !== "role" && (
          <Field
            id="user-password"
            label={`${m.tempPassword} *`}
            error={errors.password}
            hint={m.tempPasswordHint}
          >
            <Input
              id="user-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {messages.common.cancel}
          </Button>
          <Button type="submit" loading={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function UsersContent() {
  const { user: me } = useAuth();
  const load = useCallback(() => apiClient.listUsers(), []);
  const { data, error, loading, reload } = useAsync(load);
  const [mode, setMode] = useState<Mode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function toggleActive(user: UserOut) {
    try {
      await apiClient.updateUser(user.id, { is_active: !user.is_active });
      reload();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : messages.errors.saveFailed);
    }
  }

  const columns: Column<UserOut>[] = [
    { key: "name", header: m.colName, render: (u) => u.full_name },
    { key: "email", header: m.colEmail, render: (u) => u.email },
    { key: "role", header: m.colRole, render: (u) => messages.roles[u.role] },
    { key: "status", header: m.colStatus, render: (u) => (u.is_active ? m.active : m.inactive) },
    {
      key: "last",
      header: m.colLastLogin,
      render: (u) => (u.last_login_at ? formatDateTime(u.last_login_at) : m.never),
    },
    {
      key: "action",
      header: m.colAction,
      render: (u) => (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={u.id === me?.id}
            onClick={() => setMode({ kind: "role", user: u })}
          >
            {m.editRole}
          </Button>
          <Button variant="outline" onClick={() => setMode({ kind: "reset", user: u })}>
            {m.resetPassword}
          </Button>
          <Button variant="outline" disabled={u.id === me?.id} onClick={() => void toggleActive(u)}>
            {u.is_active ? m.deactivate : m.activate}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={m.title}
        actions={<Button onClick={() => setMode({ kind: "create" })}>{m.add}</Button>}
      />
      <p className="text-muted-foreground">{m.selfNote}</p>
      {notice && <Notice tone="danger">{notice}</Notice>}
      <DataTable
        columns={columns}
        rows={data?.items ?? null}
        rowKey={(u) => u.id}
        loading={loading}
        error={error}
        emptyText={m.empty}
        caption={m.title}
        onRetry={reload}
      />
      {mode && <UserDialog mode={mode} onClose={() => setMode(null)} onDone={reload} />}
    </>
  );
}

export default function AdminUsersPage() {
  return (
    <RoleGate roles={["admin"]}>
      <UsersContent />
    </RoleGate>
  );
}
