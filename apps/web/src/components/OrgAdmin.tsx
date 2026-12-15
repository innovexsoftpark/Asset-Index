"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { asErrors, FIELD, sendJSON } from "@/lib/forms";
import { usePermissions } from "@/lib/permissions";
import { sessionSnapshot, subscribeSession } from "@/lib/session";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

interface Department {
  id: number;
  name: string;
  users_count?: number;
}
interface Branch {
  id: number;
  name: string;
  code: string;
  city: string | null;
  phone: string | null;
  is_active: boolean;
  users_count: number;
  departments: Department[];
}
interface Role {
  id: number;
  key: string;
  name: string;
  description: string | null;
  all_permissions: boolean;
  users_count: number;
  permissions: string[];
}
interface PermissionDef {
  key: string;
  group: string;
  label: string;
}
interface StaffUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  branch_id: number | null;
  department_id: number | null;
  roles: { id: number; key: string; name: string }[];
  branch: { id: number; name: string } | null;
  department: { id: number; name: string } | null;
}
interface AuditRow {
  id: number;
  action: string;
  auditable_type: string;
  auditable_id: number;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  created_at: string;
  user: { id: number; name: string } | null;
}

type Tab = "branches" | "staff" | "roles" | "audit";

function useGet<T>(token: string, path: string | null, version: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!path) return;
    let alive = true;
    fetch(`${API}${path}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => alive && (setData(j as T), setError("")))
      .catch(
        () =>
          alive && setError("Could not load this list. Is the API running?"),
      );
    return () => {
      alive = false;
    };
  }, [token, path, version]);
  return { data, error };
}

const Errors = ({ list }: { list: string[] }) =>
  list.length ? (
    <ul role="alert" className="mt-2 text-sm text-red-600">
      {list.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  ) : null;

/** Phase 1 back office: branches and departments, staff access, roles, audit log. */
export function OrgAdmin() {
  const raw = useSyncExternalStore(
    subscribeSession,
    sessionSnapshot,
    () => null,
  );
  const session = raw
    ? (JSON.parse(raw) as { token: string; user: { id: number } })
    : null;
  const token = session?.token;
  const access = usePermissions(token);

  const tabs = (
    [
      ["branches", "Branches", "branches.view"],
      ["staff", "Staff", "staff.view"],
      ["roles", "Roles", "staff.view"],
      ["audit", "Audit log", "audit.view"],
    ] as const
  ).filter(([, , perm]) => access.can(perm));
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab = picked ?? tabs[0]?.[0] ?? null;

  if (token && !access.loaded) {
    return (
      <p className="mx-auto max-w-xl px-4 py-16 text-center text-subtle">
        Loading…
      </p>
    );
  }
  if (!token || tabs.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Branches, staff and roles</h1>
        <p className="mt-3 text-subtle">
          This page is for Asset Index staff with access to branches, staff or
          the audit log. Please{" "}
          <Link href="/login" className="text-brand underline">
            log in
          </Link>{" "}
          with such an account.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/dashboard" className="text-sm text-subtle underline">
        ← Sales dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Branches, staff and roles
      </h1>
      <p className="mt-1 text-sm text-subtle">
        Who works where, what each role may do, and a record of every change.
      </p>
      <div
        role="tablist"
        aria-label="Section"
        className="mt-6 flex flex-wrap gap-2"
      >
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setPicked(k)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              tab === k
                ? "border-brand bg-brand text-on-brand"
                : "border-line bg-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "branches" && (
          <Branches token={token} canManage={access.can("branches.manage")} />
        )}
        {tab === "staff" && (
          <Staff
            token={token}
            meId={session?.user.id}
            canManage={access.can("staff.manage")}
          />
        )}
        {tab === "roles" && (
          <Roles token={token} canManage={access.can("roles.manage")} />
        )}
        {tab === "audit" && <Audit token={token} />}
      </div>
    </div>
  );
}

function Branches({ token, canManage }: { token: string; canManage: boolean }) {
  const [v, setV] = useState(0);
  const reload = useCallback(() => setV((x) => x + 1), []);
  const { data, error } = useGet<Branch[]>(token, "/admin/branches", v);
  const [form, setForm] = useState({ name: "", code: "", city: "", phone: "" });
  const [errs, setErrs] = useState<string[]>([]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendJSON("/admin/branches", form, { token });
      setForm({ name: "", code: "", city: "", phone: "" });
      setErrs([]);
      reload();
    } catch (x) {
      setErrs(asErrors(x));
    }
  };

  return (
    <section>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {canManage && (
        <form
          onSubmit={add}
          className="rounded-xl border border-line bg-surface p-4"
        >
          <h2 className="font-semibold">Add a branch</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <input
              required
              aria-label="Branch name"
              placeholder="Name, e.g. Gulshan office"
              className={FIELD}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              required
              aria-label="Code"
              placeholder="Code, e.g. GUL"
              className={FIELD}
              pattern="[A-Za-z0-9-]+"
              value={form.code}
              onChange={(e) =>
                setForm({ ...form, code: e.target.value.toUpperCase() })
              }
            />
            <input
              aria-label="City"
              placeholder="City"
              className={FIELD}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <input
              aria-label="Phone"
              placeholder="Phone"
              className={FIELD}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <Errors list={errs} />
          <button className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand">
            Add branch
          </button>
        </form>
      )}
      <div className="mt-4 space-y-3">
        {data?.length === 0 && <p className="text-subtle">No branches yet.</p>}
        {data?.map((b) => (
          <BranchCard
            key={b.id}
            branch={b}
            token={token}
            canManage={canManage}
            onSaved={reload}
          />
        ))}
      </div>
    </section>
  );
}

function BranchCard({
  branch,
  token,
  canManage,
  onSaved,
}: {
  branch: Branch;
  token: string;
  canManage: boolean;
  onSaved: () => void;
}) {
  const [dept, setDept] = useState("");
  const [errs, setErrs] = useState<string[]>([]);
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setErrs([]);
      onSaved();
    } catch (x) {
      setErrs(asErrors(x));
    }
  };

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {branch.name}{" "}
          <span className="text-xs font-normal text-subtle">{branch.code}</span>
          {!branch.is_active && (
            <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
              Closed
            </span>
          )}
        </h3>
        <p className="text-sm text-subtle">
          {[branch.city, branch.phone, `${branch.users_count} staff`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {branch.departments.length === 0 && (
          <li className="text-sm text-subtle">No departments yet.</li>
        )}
        {branch.departments.map((d) => (
          <li
            key={d.id}
            className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm"
          >
            {d.name} <span className="text-subtle">({d.users_count ?? 0})</span>
            {canManage && (
              <button
                aria-label={`Remove ${d.name}`}
                className="text-subtle hover:text-red-600"
                onClick={() =>
                  run(() =>
                    sendJSON(`/admin/departments/${d.id}`, undefined, {
                      method: "DELETE",
                      token,
                    }),
                  )
                }
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <div className="mt-3 flex flex-wrap gap-2">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() =>
                sendJSON(
                  `/admin/branches/${branch.id}/departments`,
                  { name: dept },
                  { token },
                ),
              ).then(() => setDept(""));
            }}
          >
            <input
              required
              aria-label="New department"
              placeholder="New department, e.g. Sales"
              className={FIELD}
              value={dept}
              onChange={(e) => setDept(e.target.value)}
            />
            <button className="rounded-lg border border-line px-3 text-sm">
              Add
            </button>
          </form>
          <button
            className="rounded-lg border border-line px-3 py-2 text-sm"
            onClick={() =>
              run(() =>
                sendJSON(
                  `/admin/branches/${branch.id}`,
                  { is_active: !branch.is_active },
                  { method: "PATCH", token },
                ),
              )
            }
          >
            {branch.is_active ? "Mark closed" : "Reopen"}
          </button>
        </div>
      )}
      <Errors list={errs} />
    </article>
  );
}

function Staff({
  token,
  meId,
  canManage,
}: {
  token: string;
  meId?: number;
  canManage: boolean;
}) {
  const [v, setV] = useState(0);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const reload = useCallback(() => setV((x) => x + 1), []);
  const staff = useGet<{ data: StaffUser[] }>(
    token,
    `/admin/staff${search ? `?q=${encodeURIComponent(search)}` : ""}`,
    v,
  );
  const roles = useGet<{ roles: Role[] }>(token, "/admin/roles", 0);
  const branches = useGet<Branch[]>(token, "/admin/branches", 0);

  return (
    <section>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <input
          aria-label="Find a person"
          placeholder="Find anyone by name, email or phone"
          className={`${FIELD} max-w-sm`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="rounded-lg border border-line px-4 text-sm">
          Search
        </button>
        {search && (
          <button
            type="button"
            className="text-sm underline"
            onClick={() => {
              setQ("");
              setSearch("");
            }}
          >
            Show staff only
          </button>
        )}
      </form>
      <p className="mt-2 text-sm text-subtle">
        {search
          ? "Everyone who matches. Give someone a role to make them staff."
          : "Admins and everyone with a staff role."}
      </p>
      {staff.error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {staff.error}
        </p>
      )}
      <div className="mt-4 space-y-3">
        {staff.data?.data.length === 0 && (
          <p className="text-subtle">Nobody found.</p>
        )}
        {staff.data?.data.map((u) => (
          <StaffRow
            key={u.id}
            user={u}
            token={token}
            canManage={canManage && u.id !== meId}
            roles={roles.data?.roles ?? []}
            branches={branches.data ?? []}
            onSaved={reload}
          />
        ))}
      </div>
    </section>
  );
}

function StaffRow({
  user,
  token,
  canManage,
  roles,
  branches,
  onSaved,
}: {
  user: StaffUser;
  token: string;
  canManage: boolean;
  roles: Role[];
  branches: Branch[];
  onSaved: () => void;
}) {
  const [picked, setPicked] = useState<number[]>(user.roles.map((r) => r.id));
  const [branchId, setBranchId] = useState<number | null>(user.branch_id);
  const [deptId, setDeptId] = useState<number | null>(user.department_id);
  const [errs, setErrs] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const depts = branches.find((b) => b.id === branchId)?.departments ?? [];

  const save = async () => {
    try {
      await sendJSON(
        `/admin/staff/${user.id}`,
        { roles: picked, branch_id: branchId, department_id: deptId },
        { method: "PATCH", token },
      );
      setErrs([]);
      setSaved(true);
      onSaved();
    } catch (x) {
      setErrs(asErrors(x));
      setSaved(false);
    }
  };

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {user.name}{" "}
          {user.role === "admin" && (
            <span className="ml-1 rounded bg-muted px-2 py-0.5 text-xs">
              Site admin
            </span>
          )}
        </h3>
        <p className="text-sm text-subtle">
          {[user.email, user.phone].filter(Boolean).join(" · ")}
        </p>
      </div>
      {!canManage ? (
        <p className="mt-2 text-sm">
          {user.roles.map((r) => r.name).join(", ") || "No staff role"}
          {user.branch && ` · ${user.branch.name}`}
          {user.department && ` · ${user.department.name}`}
        </p>
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
          <fieldset>
            <legend className="text-xs text-subtle">Roles</legend>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {roles.map((r) => (
                <label
                  key={r.id}
                  className="inline-flex items-center gap-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={picked.includes(r.id)}
                    onChange={(e) => {
                      setSaved(false);
                      setPicked(
                        e.target.checked
                          ? [...picked, r.id]
                          : picked.filter((x) => x !== r.id),
                      );
                    }}
                  />
                  {r.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="text-xs text-subtle">
            Branch
            <select
              className={`${FIELD} mt-1`}
              value={branchId ?? ""}
              onChange={(e) => {
                setSaved(false);
                setBranchId(e.target.value ? Number(e.target.value) : null);
                setDeptId(null);
              }}
            >
              <option value="">None</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-subtle">
            Department
            <select
              className={`${FIELD} mt-1`}
              value={deptId ?? ""}
              disabled={!branchId}
              onChange={(e) => {
                setSaved(false);
                setDeptId(e.target.value ? Number(e.target.value) : null);
              }}
            >
              <option value="">None</option>
              {depts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={save}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-on-brand"
          >
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      )}
      <Errors list={errs} />
    </article>
  );
}

function Roles({ token, canManage }: { token: string; canManage: boolean }) {
  const [v, setV] = useState(0);
  const reload = useCallback(() => setV((x) => x + 1), []);
  const { data, error } = useGet<{
    roles: Role[];
    permissions: PermissionDef[];
  }>(token, "/admin/roles", v);
  const [name, setName] = useState("");
  const [errs, setErrs] = useState<string[]>([]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendJSON("/admin/roles", { name, permissions: [] }, { token });
      setName("");
      setErrs([]);
      reload();
    } catch (x) {
      setErrs(asErrors(x));
    }
  };

  return (
    <section>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {canManage && (
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <input
            required
            aria-label="New role name"
            placeholder="New role, e.g. Telesales"
            className={`${FIELD} max-w-sm`}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand">
            Add role
          </button>
        </form>
      )}
      <Errors list={errs} />
      <div className="mt-4 space-y-3">
        {data?.roles.map((r) => (
          <RoleCard
            key={r.id}
            role={r}
            all={data.permissions}
            token={token}
            canManage={canManage}
            onSaved={reload}
          />
        ))}
      </div>
    </section>
  );
}

function RoleCard({
  role,
  all,
  token,
  canManage,
  onSaved,
}: {
  role: Role;
  all: PermissionDef[];
  token: string;
  canManage: boolean;
  onSaved: () => void;
}) {
  const [keys, setKeys] = useState<string[]>(role.permissions);
  const [errs, setErrs] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setErrs([]);
      setSaved(true);
      onSaved();
    } catch (x) {
      setErrs(asErrors(x));
    }
  };
  const groups = [...new Set(all.map((p) => p.group))];
  const editable = canManage && !role.all_permissions;

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{role.name}</h3>
        <p className="text-sm text-subtle">{role.users_count} staff</p>
      </div>
      {role.description && (
        <p className="mt-1 text-sm text-subtle">{role.description}</p>
      )}
      {role.all_permissions ? (
        <p className="mt-3 text-sm">
          Every permission, always. This role cannot be narrowed or removed.
        </p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <fieldset key={g}>
              <legend className="text-xs font-semibold text-subtle">{g}</legend>
              {all
                .filter((p) => p.group === g)
                .map((p) => (
                  <label
                    key={p.key}
                    className="mt-1 flex items-start gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      disabled={!editable}
                      checked={keys.includes(p.key)}
                      onChange={(e) => {
                        setSaved(false);
                        setKeys(
                          e.target.checked
                            ? [...keys, p.key]
                            : keys.filter((k) => k !== p.key),
                        );
                      }}
                    />
                    {p.label}
                  </label>
                ))}
            </fieldset>
          ))}
        </div>
      )}
      {editable && (
        <div className="mt-3 flex gap-2">
          <button
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand"
            onClick={() =>
              run(() =>
                sendJSON(
                  `/admin/roles/${role.id}`,
                  { permissions: keys },
                  { method: "PATCH", token },
                ),
              )
            }
          >
            {saved ? "Saved" : "Save permissions"}
          </button>
          {role.users_count === 0 && (
            <button
              className="rounded-lg border border-line px-4 py-2 text-sm"
              onClick={() =>
                run(() =>
                  sendJSON(`/admin/roles/${role.id}`, undefined, {
                    method: "DELETE",
                    token,
                  }),
                )
              }
            >
              Remove role
            </button>
          )}
        </div>
      )}
      <Errors list={errs} />
    </article>
  );
}

const show = (v: unknown) =>
  v === null || v === undefined
    ? "—"
    : typeof v === "object"
      ? JSON.stringify(v)
      : String(v);

function Audit({ token }: { token: string }) {
  const [filters, setFilters] = useState({
    type: "",
    action: "",
    from: "",
    to: "",
  });
  const [applied, setApplied] = useState(filters);
  const qs = new URLSearchParams(
    Object.entries(applied).filter(([, v]) => v),
  ).toString();
  const { data, error } = useGet<{ data: AuditRow[] }>(
    token,
    `/admin/audit-logs${qs ? `?${qs}` : ""}`,
    0,
  );

  return (
    <section>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(filters);
        }}
      >
        <label className="text-xs text-subtle">
          What
          <select
            className={`${FIELD} mt-1`}
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">Everything</option>
            {["Branch", "Department", "Role", "User"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-subtle">
          Change
          <select
            className={`${FIELD} mt-1`}
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value })}
          >
            <option value="">Any</option>
            <option value="created">Created</option>
            <option value="updated">Changed</option>
            <option value="deleted">Removed</option>
          </select>
        </label>
        <label className="text-xs text-subtle">
          From
          <input
            type="date"
            className={`${FIELD} mt-1`}
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label className="text-xs text-subtle">
          To
          <input
            type="date"
            className={`${FIELD} mt-1`}
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
        <button className="rounded-lg border border-line px-4 py-2.5 text-sm">
          Show
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-muted text-xs text-subtle">
            <tr>
              <th className="p-3">When</th>
              <th className="p-3">Who</th>
              <th className="p-3">What</th>
              <th className="p-3">Before</th>
              <th className="p-3">After</th>
            </tr>
          </thead>
          <tbody>
            {data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="p-3 text-subtle">
                  No changes recorded.
                </td>
              </tr>
            )}
            {data?.data.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="p-3 whitespace-nowrap">
                  {new Date(r.created_at).toLocaleString("en-GB")}
                </td>
                <td className="p-3">{r.user?.name ?? "—"}</td>
                <td className="p-3">
                  {r.action} {r.auditable_type.split("\\").pop()} #
                  {r.auditable_id}
                </td>
                <td className="p-3 break-all text-subtle">
                  {show(r.old_values)}
                </td>
                <td className="p-3 break-all">{show(r.new_values)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
