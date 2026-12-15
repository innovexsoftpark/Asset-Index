"use client";

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  Badge,
  BTN,
  BTN2,
  BTN_DANGER,
  CARD,
  CATEGORIES,
  Errors,
  fmtDate,
  fmtNum,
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
  useGet,
  useLang,
  useT,
} from "../sms/shared";
import {
  type Consent,
  type Contact,
  MBASE,
  mcall,
  mdownload,
  mupload,
  type TimelineEntry,
  activityText,
} from "./api";

type Panel =
  | { kind: "none" }
  | { kind: "add" }
  | { kind: "import" }
  | { kind: "duplicates" }
  | { kind: "detail"; id: number }
  | { kind: "edit"; contact: Contact };

const EMPTY_FILTERS = {
  search: "",
  reach: "",
  sms_consent: "",
  email_consent: "",
  category: "",
  tag: "",
  location: "",
  added_from: "",
  added_to: "",
};

/** The shared SMS + email contact list. */
export function ContactList({ token, canManage }: { token: string; canManage: boolean }) {
  const t = useT();
  const lang = useLang();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [panel, setPanel] = useState<Panel>({ kind: "none" });
  const [errs, setErrs] = useState<string[]>([]);
  const refresh = () => setVersion((v) => v + 1);

  const query = qs({ ...applied, page });
  const { data, error, loading } = useGet<Paginated<Contact>>(
    token,
    `${MBASE}/contacts${query}`,
    version,
  );
  const { data: tags } = useGet<Record<string, number>>(token, `${MBASE}/contacts/tags`, version);

  const exportFile = async (format: "csv" | "xlsx") => {
    setErrs([]);
    try {
      await mdownload(
        token,
        `/contacts/export${qs({ ...applied, format })}`,
        `contacts.${format}`,
      );
    } catch (e) {
      setErrs(asErrors(e));
    }
  };

  const set = (k: keyof typeof EMPTY_FILTERS) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {canManage && (
          <>
            <button className={BTN} onClick={() => setPanel({ kind: "add" })}>
              {t("Add contact")}
            </button>
            <button className={BTN2} onClick={() => setPanel({ kind: "import" })}>
              {t("Import CSV or Excel")}
            </button>
            <button className={BTN2} onClick={() => exportFile("csv")}>
              {t("Export CSV")}
            </button>
            <button className={BTN2} onClick={() => exportFile("xlsx")}>
              {t("Export Excel")}
            </button>
          </>
        )}
        <button className={BTN2} onClick={() => setPanel({ kind: "duplicates" })}>
          {t("Possible duplicates")}
        </button>
      </div>
      <Errors list={errs} />

      {panel.kind === "add" && (
        <ContactForm
          token={token}
          onDone={(c) => {
            refresh();
            setPanel(c ? { kind: "detail", id: c.id } : { kind: "none" });
          }}
        />
      )}
      {panel.kind === "edit" && (
        <ContactForm
          token={token}
          contact={panel.contact}
          onDone={(c) => {
            refresh();
            setPanel(c ? { kind: "detail", id: c.id } : { kind: "none" });
          }}
        />
      )}
      {panel.kind === "import" && (
        <ImportForm
          token={token}
          onClose={() => setPanel({ kind: "none" })}
          onImported={refresh}
        />
      )}
      {panel.kind === "duplicates" && (
        <Duplicates
          token={token}
          version={version}
          onOpen={(id) => setPanel({ kind: "detail", id })}
          onClose={() => setPanel({ kind: "none" })}
        />
      )}
      {panel.kind === "detail" && (
        <ContactDetail
          key={`${panel.id}-${version}`}
          token={token}
          id={panel.id}
          canManage={canManage}
          onEdit={(c) => setPanel({ kind: "edit", contact: c })}
          onChanged={refresh}
          onClose={() => setPanel({ kind: "none" })}
        />
      )}

      <form
        className={`${CARD} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(filters);
        }}
      >
        <label className="sm:col-span-2">
          <span className={LABEL}>{t("Search name, phone or email")}</span>
          <input className={FIELD} value={filters.search} onChange={set("search")} />
        </label>
        <label>
          <span className={LABEL}>{t("Can be reached by")}</span>
          <select className={FIELD} value={filters.reach} onChange={set("reach")}>
            <option value="">{t("Any")}</option>
            <option value="phone">{t("Phone")}</option>
            <option value="email">{t("Email")}</option>
            <option value="both">{t("Phone and email")}</option>
            <option value="phone_only">{t("Phone only")}</option>
            <option value="email_only">{t("Email only")}</option>
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Type")}</span>
          <select className={FIELD} value={filters.category} onChange={set("category")}>
            <option value="">{t("Any")}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("SMS consent")}</span>
          <ConsentSelect value={filters.sms_consent} onChange={set("sms_consent")} />
        </label>
        <label>
          <span className={LABEL}>{t("Email consent")}</span>
          <ConsentSelect value={filters.email_consent} onChange={set("email_consent")} />
        </label>
        <label>
          <span className={LABEL}>{t("Tag")}</span>
          <select className={FIELD} value={filters.tag} onChange={set("tag")}>
            <option value="">{t("Any")}</option>
            {Object.entries(tags ?? {}).map(([tag, count]) => (
              <option key={tag} value={tag}>
                {tag} ({fmtNum(count, lang)})
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Location")}</span>
          <input className={FIELD} value={filters.location} onChange={set("location")} />
        </label>
        <label>
          <span className={LABEL}>{t("Added from")}</span>
          <input type="date" className={FIELD} value={filters.added_from} onChange={set("added_from")} />
        </label>
        <label>
          <span className={LABEL}>{t("Added to")}</span>
          <input type="date" className={FIELD} value={filters.added_to} onChange={set("added_to")} />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button type="submit" className={BTN}>
            {t("Search")}
          </button>
          <button
            type="button"
            className={BTN2}
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setApplied(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            {t("Clear")}
          </button>
        </div>
      </form>

      <LoadError error={error} />
      {data && (
        <>
          <p className="text-sm text-subtle">
            {t("{n} contacts match", { n: data.total })}
            {loading ? ` · ${t("Loading…")}` : ""}
          </p>
          <Table>
            <thead className="border-b border-line">
              <tr>
                <th className={TH}>{t("Name")}</th>
                <th className={TH}>{t("Phone")}</th>
                <th className={TH}>{t("Email")}</th>
                <th className={TH}>{t("Type")}</th>
                <th className={TH}>{t("SMS")}</th>
                <th className={TH}>{t("Email")}</th>
                <th className={TH}>{t("Added")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.data.length === 0 && (
                <tr>
                  <td className={TD} colSpan={7}>
                    <span className="text-subtle">{t("No contacts yet.")}</span>
                  </td>
                </tr>
              )}
              {data.data.map((c) => (
                <tr key={c.id}>
                  <td className={TD}>
                    <button
                      className="text-left font-medium text-brand underline"
                      onClick={() => setPanel({ kind: "detail", id: c.id })}
                    >
                      {c.name || t("(no name)")}
                    </button>
                  </td>
                  <td className={`${TD} tabular-nums`}>{c.phone ?? "—"}</td>
                  <td className={TD}>{c.email ?? "—"}</td>
                  <td className={TD}>{t(humanize(c.category))}</td>
                  <td className={TD}>
                    {c.phone ? <ConsentBadge status={c.consent_status} out={c.opted_out_at} /> : "—"}
                  </td>
                  <td className={TD}>
                    {c.email ? (
                      <ConsentBadge status={c.email_consent_status} out={c.email_opted_out_at} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap text-subtle`}>
                    {fmtDate(c.created_at, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pager page={data.current_page} last={data.last_page} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}

function ConsentSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  const t = useT();
  return (
    <select className={FIELD} value={value} onChange={onChange}>
      <option value="">{t("Any")}</option>
      <option value="granted">{t("Agreed")}</option>
      <option value="unknown">{t("Not asked yet")}</option>
      <option value="revoked">{t("Said no / opted out")}</option>
    </select>
  );
}

function ConsentBadge({ status, out }: { status: Consent; out: string | null }) {
  return <Badge status={out ? "revoked" : status} />;
}

/* ---------- add / edit ---------- */

function ContactForm({
  token,
  contact,
  onDone,
}: {
  token: string;
  contact?: Contact;
  onDone: (c: Contact | null) => void;
}) {
  const t = useT();
  const [f, setF] = useState({
    name: contact?.name ?? "",
    phone: contact?.phone ?? "",
    email: contact?.email ?? "",
    category: contact?.category ?? "customer",
    location: contact?.location ?? "",
    interest: contact?.interest ?? "",
    budget_min: contact?.budget_min?.toString() ?? "",
    budget_max: contact?.budget_max?.toString() ?? "",
    birthday: contact?.birthday ?? "",
    tags: (contact?.tags ?? []).join(", "),
    language: contact?.language ?? "",
    notes: contact?.notes ?? "",
    sms_consent: false,
    email_consent: false,
    consent_evidence: "",
  });
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setF({ ...f, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrs([]);
    const body: Record<string, unknown> = {
      name: f.name || null,
      phone: f.phone || null,
      email: f.email || null,
      category: f.category || null,
      location: f.location || null,
      interest: f.interest || null,
      budget_min: f.budget_min ? Number(f.budget_min) : null,
      budget_max: f.budget_max ? Number(f.budget_max) : null,
      birthday: f.birthday || null,
      tags: f.tags.split(",").map((s) => s.trim()).filter(Boolean),
      language: f.language || null,
      notes: f.notes || null,
    };
    if (!contact) {
      if (f.sms_consent) body.sms_consent = "grant";
      if (f.email_consent) body.email_consent = "grant";
      if (f.sms_consent || f.email_consent) body.consent_evidence = f.consent_evidence;
    }
    try {
      const saved = contact
        ? await mcall<Contact>(token, `/contacts/${contact.id}`, body, "PATCH")
        : await mcall<Contact>(token, "/contacts", body);
      onDone(saved);
    } catch (er) {
      setErrs(asErrors(er));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className={`${CARD} space-y-3`}>
      <h2 className="font-semibold">{contact ? t("Edit contact") : t("Add contact")}</h2>
      <p className="text-sm text-subtle">
        {t("A contact needs a phone number, an email address, or both.")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label>
          <span className={LABEL}>{t("Name")}</span>
          <input className={FIELD} value={f.name} onChange={set("name")} />
        </label>
        <label>
          <span className={LABEL}>{t("Mobile number")}</span>
          <input className={FIELD} inputMode="tel" placeholder="01712-345678" value={f.phone} onChange={set("phone")} />
        </label>
        <label>
          <span className={LABEL}>{t("Email address")}</span>
          <input className={FIELD} type="email" value={f.email} onChange={set("email")} />
        </label>
        <label>
          <span className={LABEL}>{t("Type")}</span>
          <select className={FIELD} value={f.category} onChange={set("category")}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Location")}</span>
          <input className={FIELD} value={f.location} onChange={set("location")} />
        </label>
        <label>
          <span className={LABEL}>{t("Interested in")}</span>
          <select className={FIELD} value={f.interest} onChange={set("interest")}>
            <option value="">—</option>
            {INTERESTS.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Budget from (Tk)")}</span>
          <input className={FIELD} inputMode="numeric" value={f.budget_min} onChange={set("budget_min")} />
        </label>
        <label>
          <span className={LABEL}>{t("Budget to (Tk)")}</span>
          <input className={FIELD} inputMode="numeric" value={f.budget_max} onChange={set("budget_max")} />
        </label>
        <label>
          <span className={LABEL}>{t("Birthday")}</span>
          <input className={FIELD} type="date" value={f.birthday} onChange={set("birthday")} />
        </label>
        <label>
          <span className={LABEL}>{t("Tags (comma between)")}</span>
          <input className={FIELD} value={f.tags} onChange={set("tags")} />
        </label>
        <label>
          <span className={LABEL}>{t("Preferred language")}</span>
          <select className={FIELD} value={f.language} onChange={set("language")}>
            <option value="">—</option>
            <option value="bn">বাংলা</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className={LABEL}>{t("Notes")}</span>
        <textarea className={FIELD} rows={2} value={f.notes} onChange={set("notes")} />
      </label>

      {!contact && (
        <fieldset className="space-y-2 rounded-lg border border-line p-3">
          <legend className="px-1 text-sm font-medium">{t("Consent for offers")}</legend>
          <p className="text-xs text-subtle">
            {t("Tick only if the customer really agreed. Promotional messages go only to people who agreed.")}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={f.sms_consent}
              onChange={(e) => setF({ ...f, sms_consent: e.target.checked })}
            />
            {t("Agreed to promotional SMS")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={f.email_consent}
              onChange={(e) => setF({ ...f, email_consent: e.target.checked })}
            />
            {t("Agreed to promotional email")}
          </label>
          {(f.sms_consent || f.email_consent) && (
            <label className="block">
              <span className={LABEL}>{t("How did they agree?")}</span>
              <input
                className={FIELD}
                required
                placeholder={t("e.g. ticked the box on our website form on 12 Dec")}
                value={f.consent_evidence}
                onChange={set("consent_evidence")}
              />
            </label>
          )}
        </fieldset>
      )}

      <Errors list={errs} />
      <div className="flex gap-2">
        <button className={BTN} disabled={busy}>
          {busy ? t("Saving…") : t("Save")}
        </button>
        <button type="button" className={BTN2} onClick={() => onDone(contact ?? null)}>
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}

/* ---------- import ---------- */

interface ImportReport {
  rows: number;
  created: number;
  updated: number;
  duplicates_in_file: number;
  invalid: number;
  consent_granted: { sms: number; email: number };
  errors: { row: number; value: string; error: string }[];
  dry_run: boolean;
}

function ImportForm({
  token,
  onClose,
  onImported,
}: {
  token: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [sms, setSms] = useState(false);
  const [email, setEmail] = useState(false);
  const [basis, setBasis] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (dry: boolean) => {
    if (!file) {
      setErrs([t("Choose a CSV or Excel file first.")]);
      return;
    }
    setBusy(true);
    setErrs([]);
    const form = new FormData();
    form.append("file", file);
    if (category) form.append("category", category);
    if (sms) form.append("consent_channels[]", "sms");
    if (email) form.append("consent_channels[]", "email");
    if (sms || email) form.append("consent_basis", basis);
    form.append("dry_run", dry ? "1" : "0");
    try {
      const r = await mupload<ImportReport>(token, "/contacts/import", form);
      setReport(r);
      if (!dry) onImported();
    } catch (e) {
      setErrs(asErrors(e));
    } finally {
      setBusy(false);
    }
  };

  const num = (v: number) => fmtNum(v, lang);

  return (
    <div className={`${CARD} space-y-3`}>
      <h2 className="font-semibold">{t("Import contacts")}</h2>
      <p className="text-sm text-subtle">
        {t(
          "First row = column names. Each row needs a phone or an email column. Other columns we read: name, category, location, interest, budget_min, budget_max, tags, birthday, notes. A row that matches an existing contact by phone or email updates that contact.",
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={LABEL}>{t("File (.csv or .xlsx, up to 10 MB)")}</span>
          <input
            type="file"
            accept=".csv,.xlsx,text/csv"
            className={FIELD}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Type for rows without one")}</span>
          <select className={FIELD} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">—</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="space-y-2 rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">{t("Consent")}</legend>
        <p className="text-xs text-subtle">
          {t(
            "Tick only if everyone in this file agreed to receive offers. A contact who already said no stays no.",
          )}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} />
          {t("Everyone in this file agreed to promotional SMS")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />
          {t("Everyone in this file agreed to promotional email")}
        </label>
        {(sms || email) && (
          <label className="block">
            <span className={LABEL}>{t("How did they agree?")}</span>
            <input className={FIELD} value={basis} onChange={(e) => setBasis(e.target.value)} />
          </label>
        )}
      </fieldset>
      <Errors list={errs} />
      <div className="flex flex-wrap gap-2">
        <button className={BTN2} disabled={busy} onClick={() => run(true)}>
          {t("Check the file first")}
        </button>
        <button className={BTN} disabled={busy} onClick={() => run(false)}>
          {busy ? t("Working…") : t("Import")}
        </button>
        <button className={BTN2} onClick={onClose}>
          {t("Close")}
        </button>
      </div>
      {report && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">
            {report.dry_run ? t("Check only: nothing was saved") : t("Import finished")}
          </p>
          <ul className="mt-1 space-y-0.5">
            <li>{t("Rows read: {n}", { n: num(report.rows) })}</li>
            <li>{t("New contacts: {n}", { n: num(report.created) })}</li>
            <li>{t("Existing contacts updated: {n}", { n: num(report.updated) })}</li>
            <li>{t("Repeated inside the file (skipped): {n}", { n: num(report.duplicates_in_file) })}</li>
            <li>{t("Rows with no valid phone or email (skipped): {n}", { n: num(report.invalid) })}</li>
            {!report.dry_run && (
              <li>
                {t("Consent recorded: SMS {sms}, email {email}", {
                  sms: num(report.consent_granted.sms),
                  email: num(report.consent_granted.email),
                })}
              </li>
            )}
          </ul>
          {report.errors.length > 0 && (
            <ul className="mt-2 max-h-40 overflow-y-auto text-xs text-red-600">
              {report.errors.map((e) => (
                <li key={e.row}>
                  {t("Row {row}", { row: e.row })}: {e.value || "—"} · {t(e.error)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- duplicates ---------- */

interface DupGroup {
  reason: "email" | "name_and_location";
  value: string;
  total: number;
  contacts: Pick<Contact, "id" | "name" | "phone" | "email" | "location" | "created_at">[];
}

function Duplicates({
  token,
  version,
  onOpen,
  onClose,
}: {
  token: string;
  version: number;
  onOpen: (id: number) => void;
  onClose: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const { data, error } = useGet<DupGroup[]>(token, `${MBASE}/contacts/duplicates`, version);
  return (
    <div className={`${CARD} space-y-3`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{t("Possible duplicates")}</h2>
          <p className="text-sm text-subtle">
            {t(
              "Contacts with the same email, or the same name and location. Nothing is merged for you: open each one and edit or delete it yourself.",
            )}
          </p>
        </div>
        <button className={BTN2} onClick={onClose}>
          {t("Close")}
        </button>
      </div>
      <LoadError error={error} />
      {data && data.length === 0 && <p className="text-sm text-subtle">{t("No duplicates found.")}</p>}
      {data?.map((g) => (
        <div key={`${g.reason}-${g.value}`} className="rounded-lg border border-line p-3 text-sm">
          <p className="font-medium">
            {g.reason === "email" ? t("Same email") : t("Same name and location")}: {g.value} ·{" "}
            {t("{n} contacts", { n: g.total })}
          </p>
          <ul className="mt-1 space-y-1">
            {g.contacts.map((c) => (
              <li key={c.id}>
                <button className="text-brand underline" onClick={() => onOpen(c.id)}>
                  #{c.id} {c.name || t("(no name)")}
                </button>{" "}
                <span className="text-subtle">
                  {[c.phone, c.email, c.location].filter(Boolean).join(" · ")} · {fmtDate(c.created_at, lang)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ---------- one contact ---------- */

function ContactDetail({
  token,
  id,
  canManage,
  onEdit,
  onChanged,
  onClose,
}: {
  token: string;
  id: number;
  canManage: boolean;
  onEdit: (c: Contact) => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [v, setV] = useState(0);
  const { data, error } = useGet<{ contact: Contact; timeline: TimelineEntry[] }>(
    token,
    `${MBASE}/contacts/${id}`,
    v,
  );
  const [errs, setErrs] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setErrs([]);
    setMsg("");
    try {
      await fn();
      setMsg(done);
      setV((x) => x + 1);
      onChanged();
      return true;
    } catch (e) {
      setErrs(asErrors(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (error) return <LoadError error={error} />;
  if (!data) return <p className="text-subtle">{t("Loading…")}</p>;
  const c = data.contact;

  const consentRow = (channel: "sms" | "email") => {
    const has = channel === "sms" ? c.phone : c.email;
    const status = channel === "sms" ? c.consent_status : c.email_consent_status;
    const out = channel === "sms" ? c.opted_out_at : c.email_opted_out_at;
    const at = channel === "sms" ? c.consent_at : c.email_consent_at;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-16 font-medium">{channel === "sms" ? t("SMS") : t("Email")}</span>
        {has ? (
          <>
            <ConsentBadge status={status} out={out} />
            {at && status === "granted" && (
              <span className="text-xs text-subtle">{fmtDate(at, lang)}</span>
            )}
            {canManage && status !== "granted" && (
              <button
                className={BTN2}
                disabled={busy}
                onClick={() => {
                  if (!evidence.trim()) {
                    setErrs([t("First write how the customer agreed (box below).")]);
                    return;
                  }
                  act(
                    () => mcall(token, `/contacts/${c.id}/consent`, { channel, action: "grant", evidence }),
                    t("Consent recorded."),
                  );
                }}
              >
                {t("Record agreement")}
              </button>
            )}
            {canManage && status === "granted" && (
              <button
                className={BTN_DANGER}
                disabled={busy}
                onClick={() =>
                  act(
                    () => mcall(token, `/contacts/${c.id}/consent`, { channel, action: "revoke" }),
                    t("Marked as opted out."),
                  )
                }
              >
                {t("Opt out")}
              </button>
            )}
          </>
        ) : (
          <span className="text-subtle">
            {channel === "sms" ? t("No phone number") : t("No email address")}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className={`${CARD} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            {c.name || t("(no name)")} <span className="text-sm font-normal text-subtle">#{c.id}</span>
          </h2>
          <p className="text-sm text-subtle">
            {[c.phone, c.email].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && (
            <>
              <button className={BTN2} onClick={() => onEdit(c)}>
                {t("Edit")}
              </button>
              <button
                className={BTN_DANGER}
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(t("Delete this contact? Its history is deleted too. This cannot be undone."))) return;
                  act(() => mcall(token, `/contacts/${c.id}`, undefined, "DELETE"), "").then((ok) => ok && onClose());
                }}
              >
                {t("Delete")}
              </button>
            </>
          )}
          <button className={BTN2} onClick={onClose}>
            {t("Close")}
          </button>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {(
          [
            ["Type", t(humanize(c.category))],
            ["Location", c.location],
            ["Interested in", c.interest ? t(humanize(c.interest)) : null],
            [
              "Budget (Tk)",
              c.budget_min || c.budget_max
                ? `${c.budget_min ? fmtNum(c.budget_min, lang) : "…"} – ${c.budget_max ? fmtNum(c.budget_max, lang) : "…"}`
                : null,
            ],
            ["Birthday", c.birthday],
            ["Tags", (c.tags ?? []).join(", ")],
            ["Groups", (c.groups ?? []).map((g) => g.name).join(", ")],
            ["Branch", c.branch?.name],
            ["Owner", c.owner?.name],
            ["Came from", t(humanize(c.source_type))],
            ["Added", fmtDate(c.created_at, lang)],
          ] as [string, string | null | undefined][]
        ).map(([k, val]) => (
          <div key={k}>
            <dt className="text-xs text-subtle">{t(k)}</dt>
            <dd>{val || "—"}</dd>
          </div>
        ))}
      </dl>
      {c.notes && <p className="whitespace-pre-line text-sm">{c.notes}</p>}

      <section className="space-y-2 rounded-lg border border-line p-3 text-sm">
        <h3 className="font-medium">{t("Consent for offers")}</h3>
        {consentRow("sms")}
        {consentRow("email")}
        {canManage && (
          <label className="block">
            <span className={LABEL}>{t("How did they agree? (needed to record agreement)")}</span>
            <input className={FIELD} value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          </label>
        )}
      </section>

      <Errors list={errs} />
      <Notice text={msg} />

      <section>
        <h3 className="font-medium">{t("History")}</h3>
        {canManage && (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim()) return;
              act(() => mcall(token, `/contacts/${c.id}/notes`, { text: note }), t("Note added.")).then(
                (ok) => ok && setNote(""),
              );
            }}
          >
            <input
              className={FIELD}
              maxLength={255}
              placeholder={t("Add a note, e.g. called, wants a flat in Uttara")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button className={BTN2} disabled={busy}>
              {t("Add note")}
            </button>
          </form>
        )}
        {data.timeline.length === 0 ? (
          <p className="mt-2 text-sm text-subtle">{t("Nothing yet.")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {data.timeline.map((e, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                <span className="text-xs tabular-nums text-subtle">{fmtDate(e.at, lang)}</span>
                {e.channel && (
                  <span className="rounded bg-muted px-1.5 text-xs uppercase">{e.channel}</span>
                )}
                <span>{e.type === "note" ? e.text : activityText(e.text, t)}</span>
                {e.status && <Badge status={e.status} />}
                {e.by && <span className="text-xs text-subtle">{t("by {name}", { name: e.by })}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
