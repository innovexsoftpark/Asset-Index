"use client";

import { useCallback, useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  Badge,
  BTN,
  BTN2,
  BTN_DANGER,
  call,
  CARD,
  CATEGORIES,
  download,
  Errors,
  fmtDate,
  fmtNum,
  fmtTk,
  humanize,
  INTERESTS,
  LABEL,
  LoadError,
  Notice,
  type Paginated,
  Pager,
  qs,
  Table,
  TD,
  TH,
  upload,
  useGet,
  useLang,
  useT,
} from "./shared";

export interface Contact {
  id: number;
  phone: string;
  name: string | null;
  email: string | null;
  category: string | null;
  location: string | null;
  interest: string | null;
  budget_min: number | null;
  budget_max: number | null;
  tags: string[] | null;
  language: string | null;
  notes: string | null;
  consent_status: "unknown" | "granted" | "revoked";
  opted_out_at: string | null;
  created_at: string;
  groups: { id: number; name: string }[];
}
interface Group {
  id: number;
  name: string;
  contacts_count: number;
}

type Filters = {
  search: string;
  category: string;
  interest: string;
  consent_status: string;
  group_id: string;
  location: string;
  opted_out: string;
};
const EMPTY: Filters = {
  search: "",
  category: "",
  interest: "",
  consent_status: "",
  group_id: "",
  location: "",
  opted_out: "",
};

export function Contacts({
  token,
  canManage,
}: {
  token: string;
  canManage: boolean;
}) {
  const t = useT();
  const [v, setV] = useState(0);
  const reload = useCallback(() => setV((x) => x + 1), []);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [panel, setPanel] = useState<"" | "import" | "crm" | "duplicates">("");
  const [errs, setErrs] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const query = qs({ ...filters, page, per_page: 25 });
  const { data, error } = useGet<Paginated<Contact>>(
    token,
    `${BASE}/contacts${query}`,
    v,
  );
  const groups = useGet<Group[]>(token, `${BASE}/groups`, v).data ?? [];

  const toggle = (id: number) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function addToGroup(groupId: string) {
    if (!groupId || selected.length === 0) return;
    setErrs([]);
    try {
      await call(token, `/groups/${groupId}/members`, {
        action: "add",
        contact_ids: selected,
      });
      setNote(t("Added {n} contacts to the group.", { n: selected.length }));
      setSelected([]);
      reload();
    } catch (e) {
      setErrs(asErrors(e));
    }
  }

  async function exportCsv() {
    setErrs([]);
    try {
      await download(
        token,
        `/contacts/export${qs({ ...filters })}`,
        `sms-contacts-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } catch (e) {
      setErrs(asErrors(e));
    }
  }

  return (
    <div className="space-y-4">
      <form
        className={`${CARD} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}
        onSubmit={(e) => {
          e.preventDefault();
          setFilters(draft);
          setPage(1);
          setSelected([]);
        }}
      >
        <label className="sm:col-span-2">
          <span className={LABEL}>{t("Search name, phone or email")}</span>
          <input
            className={FIELD}
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            placeholder="01712… / Rahim"
          />
        </label>
        <Select
          label={t("Category")}
          value={draft.category}
          onChange={(x) => setDraft({ ...draft, category: x })}
          options={CATEGORIES}
        />
        <Select
          label={t("Interest")}
          value={draft.interest}
          onChange={(x) => setDraft({ ...draft, interest: x })}
          options={INTERESTS}
        />
        <Select
          label={t("Consent")}
          value={draft.consent_status}
          onChange={(x) => setDraft({ ...draft, consent_status: x })}
          options={["granted", "unknown", "revoked"]}
        />
        <label>
          <span className={LABEL}>{t("Group")}</span>
          <select
            className={FIELD}
            value={draft.group_id}
            onChange={(e) => setDraft({ ...draft, group_id: e.target.value })}
          >
            <option value="">{t("Any")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Location")}</span>
          <input
            className={FIELD}
            value={draft.location}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            placeholder="Bashundhara"
          />
        </label>
        <label>
          <span className={LABEL}>{t("Opted out")}</span>
          <select
            className={FIELD}
            value={draft.opted_out}
            onChange={(e) => setDraft({ ...draft, opted_out: e.target.value })}
          >
            <option value="">{t("Any")}</option>
            <option value="0">{t("No")}</option>
            <option value="1">{t("Yes")}</option>
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
          <button className={BTN}>{t("Filter")}</button>
          <button
            type="button"
            className={BTN2}
            onClick={() => {
              setDraft(EMPTY);
              setFilters(EMPTY);
              setPage(1);
            }}
          >
            {t("Clear")}
          </button>
          {canManage && (
            <>
              <span className="mx-1 hidden h-6 w-px bg-line sm:inline-block" />
              <button
                type="button"
                className={BTN2}
                onClick={() => setEditing("new")}
              >
                + {t("Add contact")}
              </button>
              <button
                type="button"
                className={BTN2}
                onClick={() => setPanel(panel === "import" ? "" : "import")}
              >
                {t("Import CSV / Excel")}
              </button>
              <button
                type="button"
                className={BTN2}
                onClick={() => setPanel(panel === "crm" ? "" : "crm")}
              >
                {t("Import from CRM")}
              </button>
              <button type="button" className={BTN2} onClick={exportCsv}>
                {t("Export CSV")}
              </button>
            </>
          )}
          <button
            type="button"
            className={BTN2}
            onClick={() =>
              setPanel(panel === "duplicates" ? "" : "duplicates")
            }
          >
            {t("Possible duplicates")}
          </button>
        </div>
      </form>

      <Errors list={errs} />
      <Notice text={note} />

      {panel === "import" && (
        <ImportPanel
          token={token}
          groups={groups}
          onDone={() => reload()}
        />
      )}
      {panel === "crm" && <CrmImport token={token} onDone={reload} />}
      {panel === "duplicates" && <Duplicates token={token} />}

      {editing && (
        <ContactForm
          token={token}
          contact={editing === "new" ? null : editing}
          groups={groups}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {viewing && (
        <ContactDetail
          token={token}
          id={viewing}
          canManage={canManage}
          onClose={() => setViewing(null)}
          onChanged={reload}
        />
      )}

      {canManage && selected.length > 0 && (
        <div className={`${CARD} flex flex-wrap items-center gap-3 text-sm`}>
          <span>{t("{n} selected", { n: selected.length })}</span>
          <label className="flex items-center gap-2">
            {t("Add to group")}
            <select
              className="rounded-lg border border-line bg-surface px-2 py-1.5"
              defaultValue=""
              onChange={(e) => addToGroup(e.target.value)}
            >
              <option value="">{t("Choose…")}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <button className={BTN2} onClick={() => setSelected([])}>
            {t("Clear selection")}
          </button>
        </div>
      )}

      <LoadError error={error} />
      {data && (
        <>
          <p className="text-sm text-subtle">
            {t("{n} contacts match", { n: data.total })}
          </p>
          <Table>
            <thead className="border-b border-line">
              <tr>
                {canManage && (
                  <th className={TH}>
                    <input
                      type="checkbox"
                      aria-label={t("Select all on this page")}
                      checked={
                        data.data.length > 0 &&
                        data.data.every((c) => selected.includes(c.id))
                      }
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? Array.from(
                                new Set([...selected, ...data.data.map((c) => c.id)]),
                              )
                            : selected.filter(
                                (id) => !data.data.some((c) => c.id === id),
                              ),
                        )
                      }
                    />
                  </th>
                )}
                <th className={TH}>{t("Name")}</th>
                <th className={TH}>{t("Phone")}</th>
                <th className={TH}>{t("Category")}</th>
                <th className={TH}>{t("Interest")}</th>
                <th className={TH}>{t("Location")}</th>
                <th className={TH}>{t("Consent")}</th>
                <th className={TH}>{t("Groups")}</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {data.data.length === 0 && (
                <tr>
                  <td className={TD} colSpan={9}>
                    <span className="text-subtle">
                      {t("No contacts yet. Add one, or import a file.")}
                    </span>
                  </td>
                </tr>
              )}
              {data.data.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  {canManage && (
                    <td className={TD}>
                      <input
                        type="checkbox"
                        aria-label={t("Select {name}", { name: c.name ?? c.phone })}
                        checked={selected.includes(c.id)}
                        onChange={() => toggle(c.id)}
                      />
                    </td>
                  )}
                  <td className={TD}>
                    <button
                      className="text-left font-medium text-brand underline-offset-2 hover:underline"
                      onClick={() => setViewing(c.id)}
                    >
                      {c.name || t("(no name)")}
                    </button>
                  </td>
                  <td className={`${TD} whitespace-nowrap tabular-nums`}>
                    {c.phone}
                  </td>
                  <td className={TD}>{t(humanize(c.category))}</td>
                  <td className={TD}>{t(humanize(c.interest))}</td>
                  <td className={TD}>{c.location ?? "—"}</td>
                  <td className={TD}>
                    {c.opted_out_at ? (
                      <Badge status="revoked" />
                    ) : (
                      <Badge status={c.consent_status} />
                    )}
                  </td>
                  <td className={TD}>
                    {c.groups.map((g) => g.name).join(", ") || "—"}
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>
                    {canManage && (
                      <button
                        className="text-sm underline"
                        onClick={() => setEditing(c)}
                      >
                        {t("Edit")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pager
            page={data.current_page}
            last={data.last_page}
            total={data.total}
            onPage={setPage}
          />
          <p className="text-xs text-subtle">
            {t("Budgets are in Taka. Times are Bangladesh time.")}
          </p>
        </>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  any = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  any?: boolean;
}) {
  const t = useT();
  return (
    <label>
      <span className={LABEL}>{label}</span>
      <select
        className={FIELD}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {any && <option value="">{t("Any")}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {t(humanize(o))}
          </option>
        ))}
      </select>
    </label>
  );
}

function ContactForm({
  token,
  contact,
  groups,
  onClose,
  onSaved,
}: {
  token: string;
  contact: Contact | null;
  groups: Group[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [f, setF] = useState({
    phone: contact?.phone ?? "",
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    category: contact?.category ?? "",
    interest: contact?.interest ?? "",
    location: contact?.location ?? "",
    budget_min: contact?.budget_min?.toString() ?? "",
    budget_max: contact?.budget_max?.toString() ?? "",
    tags: contact?.tags?.join(", ") ?? "",
    language: contact?.language ?? "bn",
    notes: contact?.notes ?? "",
    group_ids: contact?.groups.map((g) => g.id) ?? [],
    consent: "",
    consent_evidence: "",
  });
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrs([]);
    const body = {
      ...f,
      email: f.email || null,
      category: f.category || null,
      interest: f.interest || null,
      location: f.location || null,
      budget_min: f.budget_min ? Number(f.budget_min) : null,
      budget_max: f.budget_max ? Number(f.budget_max) : null,
      tags: f.tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      consent: f.consent || null,
      consent_evidence: f.consent_evidence || null,
    };
    try {
      if (contact) await call(token, `/contacts/${contact.id}`, body, "PATCH");
      else await call(token, "/contacts", body);
      onSaved();
    } catch (er) {
      setErrs(asErrors(er));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={`${CARD} space-y-3`}>
      <h3 className="font-semibold">
        {contact ? t("Edit contact") : t("Add contact")}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label>
          <span className={LABEL}>{t("Mobile number")} *</span>
          <input
            className={FIELD}
            required
            inputMode="tel"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
            placeholder="01712-345678"
          />
        </label>
        <label>
          <span className={LABEL}>{t("Name")}</span>
          <input
            className={FIELD}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Email")}</span>
          <input
            className={FIELD}
            type="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </label>
        <Select
          label={t("Category")}
          value={f.category}
          onChange={(x) => setF({ ...f, category: x })}
          options={CATEGORIES}
        />
        <Select
          label={t("Interest")}
          value={f.interest}
          onChange={(x) => setF({ ...f, interest: x })}
          options={INTERESTS}
        />
        <label>
          <span className={LABEL}>{t("Location")}</span>
          <input
            className={FIELD}
            value={f.location}
            onChange={(e) => setF({ ...f, location: e.target.value })}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Budget from (Tk)")}</span>
          <input
            className={FIELD}
            inputMode="numeric"
            value={f.budget_min}
            onChange={(e) => setF({ ...f, budget_min: e.target.value })}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Budget up to (Tk)")}</span>
          <input
            className={FIELD}
            inputMode="numeric"
            value={f.budget_max}
            onChange={(e) => setF({ ...f, budget_max: e.target.value })}
          />
        </label>
        <label>
          <span className={LABEL}>{t("SMS language")}</span>
          <select
            className={FIELD}
            value={f.language}
            onChange={(e) => setF({ ...f, language: e.target.value })}
          >
            <option value="bn">বাংলা</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className={LABEL}>{t("Tags (comma separated)")}</span>
          <input
            className={FIELD}
            value={f.tags}
            onChange={(e) => setF({ ...f, tags: e.target.value })}
          />
        </label>
        <fieldset className="sm:col-span-2 lg:col-span-3">
          <legend className={LABEL}>{t("Groups")}</legend>
          <div className="mt-1 flex flex-wrap gap-3 text-sm">
            {groups.length === 0 && (
              <span className="text-subtle">{t("No groups yet.")}</span>
            )}
            {groups.map((g) => (
              <label key={g.id} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={f.group_ids.includes(g.id)}
                  onChange={(e) =>
                    setF({
                      ...f,
                      group_ids: e.target.checked
                        ? [...f.group_ids, g.id]
                        : f.group_ids.filter((x) => x !== g.id),
                    })
                  }
                />
                {g.name}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="sm:col-span-2 lg:col-span-3">
          <span className={LABEL}>{t("Notes")}</span>
          <textarea
            className={FIELD}
            rows={2}
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
        </label>
      </div>
      <fieldset className="rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">
          {t("Consent to offers (promotional SMS)")}
        </legend>
        <p className="text-xs text-subtle">
          {t(
            "Record consent only when the customer really agreed, and say how (for example: \"Ticked the box on the enquiry form\" or \"Said yes on a call on 12 Dec\"). Without consent they still get replies about their own enquiry.",
          )}
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <select
            className={FIELD}
            value={f.consent}
            onChange={(e) => setF({ ...f, consent: e.target.value })}
          >
            <option value="">
              {contact
                ? t("No change ({status})", {
                    status: t(humanize(contact.consent_status)),
                  })
                : t("Not asked yet")}
            </option>
            <option value="grant">{t("Agreed to offers")}</option>
            <option value="revoke">{t("Does not want offers")}</option>
          </select>
          <input
            className={`${FIELD} sm:col-span-2`}
            placeholder={t("How did they agree? (required for yes)")}
            value={f.consent_evidence}
            onChange={(e) => setF({ ...f, consent_evidence: e.target.value })}
          />
        </div>
      </fieldset>
      <Errors list={errs} />
      <div className="flex gap-2">
        <button className={BTN} disabled={busy}>
          {busy ? t("Saving…") : t("Save")}
        </button>
        <button type="button" className={BTN2} onClick={onClose}>
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}

interface Detail {
  contact: Contact & {
    consent_records: {
      id: number;
      action: string;
      source: string;
      evidence: string | null;
      created_at: string;
    }[];
  };
  messages: {
    id: number;
    body: string;
    type: string;
    status: string;
    segments: number;
    cost: string | null;
    is_test: boolean;
    created_at: string;
    error: string | null;
  }[];
}

function ContactDetail({
  token,
  id,
  canManage,
  onClose,
  onChanged,
}: {
  token: string;
  id: number;
  canManage: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [v, setV] = useState(0);
  const { data, error } = useGet<Detail>(token, `${BASE}/contacts/${id}`, v);
  const [evidence, setEvidence] = useState("");
  const [errs, setErrs] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function consent(action: "grant" | "revoke") {
    setErrs([]);
    try {
      await call(token, `/contacts/${id}/consent`, {
        action,
        evidence: evidence || null,
      });
      setEvidence("");
      setV((x) => x + 1);
      onChanged();
    } catch (e) {
      setErrs(asErrors(e));
    }
  }

  async function remove() {
    try {
      await call(token, `/contacts/${id}`, undefined, "DELETE");
      onChanged();
      onClose();
    } catch (e) {
      setErrs(asErrors(e));
    }
  }

  return (
    <section className={`${CARD} space-y-4`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold">
          {data?.contact.name || data?.contact.phone || t("Contact")}
        </h3>
        <button className={BTN2} onClick={onClose}>
          {t("Close")}
        </button>
      </div>
      <LoadError error={error} />
      {data && (
        <>
          <dl className="grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className={LABEL}>{t("Phone")}</dt>
              <dd className="tabular-nums">{data.contact.phone}</dd>
            </div>
            <div>
              <dt className={LABEL}>{t("Consent")}</dt>
              <dd>
                <Badge
                  status={
                    data.contact.opted_out_at
                      ? "revoked"
                      : data.contact.consent_status
                  }
                />
              </dd>
            </div>
            <div>
              <dt className={LABEL}>{t("Budget")}</dt>
              <dd>
                {data.contact.budget_min || data.contact.budget_max
                  ? `${fmtTk(data.contact.budget_min, lang)} – ${fmtTk(data.contact.budget_max, lang)}`
                  : "—"}
              </dd>
            </div>
          </dl>

          {canManage && (
            <div className="rounded-lg border border-line p-3">
              <p className="text-sm font-medium">{t("Change consent")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  className={`${FIELD} max-w-md`}
                  placeholder={t("How did they agree? (required for yes)")}
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                />
                <button className={BTN2} onClick={() => consent("grant")}>
                  {t("Agreed to offers")}
                </button>
                <button className={BTN2} onClick={() => consent("revoke")}>
                  {t("Stop offers")}
                </button>
              </div>
              <Errors list={errs} />
            </div>
          )}

          <div>
            <h4 className="text-sm font-semibold">{t("Consent history")}</h4>
            {data.contact.consent_records.length === 0 ? (
              <p className="text-sm text-subtle">{t("No consent recorded.")}</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {data.contact.consent_records.map((r) => (
                  <li key={r.id}>
                    <span className="text-subtle">
                      {fmtDate(r.created_at, lang)}
                    </span>{" "}
                    · {t(humanize(r.action))} · {t(humanize(r.source))}
                    {r.evidence ? ` · “${r.evidence}”` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold">{t("SMS sent")}</h4>
            {data.messages.length === 0 ? (
              <p className="text-sm text-subtle">{t("No SMS yet.")}</p>
            ) : (
              <ul className="mt-1 divide-y divide-line text-sm">
                {data.messages.map((m) => (
                  <li key={m.id} className="py-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                      {fmtDate(m.created_at, lang)} <Badge status={m.status} />
                      {t(humanize(m.type))} ·{" "}
                      {t("{n} segments", { n: m.segments })} ·{" "}
                      {fmtTk(m.cost, lang)}
                      {m.is_test && ` · ${t("Test")}`}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
                    {m.error && (
                      <p className="text-xs text-red-600">{m.error}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {canManage &&
            (confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {t("Delete this contact? Their do-not-SMS entry stays.")}
                <button className={BTN_DANGER} onClick={remove}>
                  {t("Yes, delete")}
                </button>
                <button className={BTN2} onClick={() => setConfirmDelete(false)}>
                  {t("Cancel")}
                </button>
              </div>
            ) : (
              <button
                className={BTN_DANGER}
                onClick={() => setConfirmDelete(true)}
              >
                {t("Delete contact")}
              </button>
            ))}
        </>
      )}
    </section>
  );
}

interface ImportReport {
  rows: number;
  created: number;
  updated: number;
  duplicates_in_file: number;
  invalid: number;
  consent_granted: number;
  dry_run: boolean;
  errors: { row: number; phone: string; error: string }[];
}

function ImportPanel({
  token,
  groups,
  onDone,
}: {
  token: string;
  groups: Group[];
  onDone: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [groupId, setGroupId] = useState("");
  const [basis, setBasis] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function run(dry: boolean) {
    if (!file) return;
    setBusy(true);
    setErrs([]);
    const form = new FormData();
    form.append("file", file);
    if (category) form.append("category", category);
    if (groupId) form.append("group_id", groupId);
    if (basis) form.append("consent_basis", basis);
    form.append("dry_run", dry ? "1" : "0");
    try {
      const r = await upload<ImportReport>(token, "/contacts/import", form);
      setReport(r);
      if (!dry) onDone();
    } catch (e) {
      setErrs(asErrors(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${CARD} space-y-3`}>
      <h3 className="font-semibold">{t("Import contacts")}</h3>
      <p className="text-sm text-subtle">
        {t(
          "A .csv or .xlsx file with a header row. Columns: phone (required), name, email, category, location, interest, budget_min, budget_max, notes. Numbers like 01712345678, 8801712345678 or +880 1712-345678 all become +8801712345678; a number is stored once.",
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2">
          <span className={LABEL}>{t("File")}</span>
          <input
            type="file"
            accept=".csv,.txt,.xlsx"
            className={FIELD}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setReport(null);
            }}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Category for rows without one")}</span>
          <select
            className={FIELD}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{t("None")}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Add everyone to group")}</span>
          <select
            className={FIELD}
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <option value="">{t("None")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2 lg:col-span-4">
          <span className={LABEL}>
            {t(
              "Consent basis (only if everyone in this file agreed to offers, and how)",
            )}
          </span>
          <input
            className={FIELD}
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
            placeholder={t("Leave empty if you are not sure")}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className={BTN2}
          disabled={!file || busy}
          onClick={() => run(true)}
        >
          {t("Check the file first")}
        </button>
        <button
          className={BTN}
          disabled={!file || busy}
          onClick={() => run(false)}
        >
          {busy ? t("Working…") : t("Import")}
        </button>
      </div>
      <Errors list={errs} />
      {report && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">
            {report.dry_run ? t("Check result (nothing saved)") : t("Imported")}
          </p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-3">
            <li>{t("Rows")}: {fmtNum(report.rows, lang)}</li>
            <li>{t("New")}: {fmtNum(report.created, lang)}</li>
            <li>{t("Updated")}: {fmtNum(report.updated, lang)}</li>
            <li>
              {t("Duplicates in the file")}:{" "}
              {fmtNum(report.duplicates_in_file, lang)}
            </li>
            <li>{t("Invalid numbers")}: {fmtNum(report.invalid, lang)}</li>
            {!report.dry_run && (
              <li>
                {t("Consent recorded")}: {fmtNum(report.consent_granted, lang)}
              </li>
            )}
          </ul>
          {report.errors.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer">
                {t("Rows with problems")}
              </summary>
              <ul className="mt-1 max-h-48 overflow-y-auto text-xs">
                {report.errors.map((e) => (
                  <li key={e.row}>
                    {t("Row {row}", { row: e.row })}: “{e.phone}” — {t(e.error)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function CrmImport({ token, onDone }: { token: string; onDone: () => void }) {
  const t = useT();
  const [sources, setSources] = useState<string[]>([
    "leads",
    "inquiries",
    "home_loans",
  ]);
  const [res, setRes] = useState<{ created: number; updated: number } | null>(
    null,
  );
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <section className={`${CARD} space-y-3`}>
      <h3 className="font-semibold">{t("Import from CRM")}</h3>
      <p className="text-sm text-subtle">
        {t(
          "Copies phone numbers from contact forms, listing enquiries and home loan requests. Their consent stays \"not asked\", so they get only replies about their own enquiry, not offers.",
        )}
      </p>
      <div className="flex flex-wrap gap-4 text-sm">
        {(
          [
            ["leads", "Contact forms"],
            ["inquiries", "Listing enquiries"],
            ["home_loans", "Home loan requests"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={sources.includes(k)}
              onChange={(e) =>
                setSources(
                  e.target.checked
                    ? [...sources, k]
                    : sources.filter((s) => s !== k),
                )
              }
            />
            {t(label)}
          </label>
        ))}
      </div>
      <button
        className={BTN}
        disabled={busy || sources.length === 0}
        onClick={async () => {
          setBusy(true);
          setErrs([]);
          try {
            setRes(await call(token, "/contacts/import-crm", { sources }));
            onDone();
          } catch (e) {
            setErrs(asErrors(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? t("Working…") : t("Import")}
      </button>
      <Errors list={errs} />
      {res && (
        <p className="text-sm">
          {t("New: {a} · Updated: {b}", { a: res.created, b: res.updated })}
        </p>
      )}
    </section>
  );
}

function Duplicates({ token }: { token: string }) {
  const t = useT();
  const { data, error } = useGet<{ email: string; total: number; phones: string }[]>(
    token,
    `${BASE}/contacts/duplicates`,
  );
  return (
    <section className={`${CARD} space-y-2`}>
      <h3 className="font-semibold">{t("Possible duplicates")}</h3>
      <p className="text-sm text-subtle">
        {t(
          "The same phone number is never stored twice. These are different numbers with the same email address, which may be one person.",
        )}
      </p>
      <LoadError error={error} />
      {data && data.length === 0 && (
        <p className="text-sm text-subtle">{t("None found.")}</p>
      )}
      {data && data.length > 0 && (
        <ul className="text-sm">
          {data.map((d) => (
            <li key={d.email}>
              <span className="font-medium">{d.email}</span>: {d.phones}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
