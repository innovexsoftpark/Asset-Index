"use client";

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  BTN,
  BTN2,
  call,
  CARD,
  Errors,
  fmtDate,
  humanize,
  LABEL,
  LoadError,
  type Paginated,
  Pager,
  qs,
  Table,
  TD,
  TH,
  useGet,
  useLang,
  useT,
} from "./shared";

interface Row {
  id: number;
  phone: string;
  reason: string;
  note: string | null;
  created_at: string;
}

const REASONS = ["opt_out", "complaint", "wrong_number", "do_not_contact"];

/** Numbers that must never get SMS from us. Checked before every send. */
export function Suppressions({
  token,
  canManage,
}: {
  token: string;
  canManage: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const [v, setV] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useGet<Paginated<Row>>(
    token,
    `${BASE}/suppressions${qs({ search: query, page })}`,
    v,
  );
  const [form, setForm] = useState({ phone: "", reason: "opt_out", note: "" });
  const [errs, setErrs] = useState<string[]>([]);
  const [removing, setRemoving] = useState<number | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErrs([]);
    try {
      await call(token, "/suppressions", form);
      setForm({ phone: "", reason: "opt_out", note: "" });
      setV((x) => x + 1);
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  async function remove(id: number) {
    try {
      await call(token, `/suppressions/${id}`, undefined, "DELETE");
      setRemoving(null);
      setV((x) => x + 1);
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-subtle">
        {t(
          "Nobody on this list gets any SMS from us, not even replies. A customer who replies STOP is added automatically when the provider forwards replies.",
        )}
      </p>
      {canManage && (
        <form onSubmit={add} className={`${CARD} grid gap-3 sm:grid-cols-4`}>
          <label>
            <span className={LABEL}>{t("Mobile number")}</span>
            <input
              className={FIELD}
              required
              inputMode="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="01712-345678"
            />
          </label>
          <label>
            <span className={LABEL}>{t("Reason")}</span>
            <select
              className={FIELD}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(humanize(r))}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={LABEL}>{t("Note")}</span>
            <input
              className={FIELD}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </label>
          <div className="flex items-end">
            <button className={BTN}>{t("Add to list")}</button>
          </div>
        </form>
      )}
      <Errors list={errs} />
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search);
          setPage(1);
        }}
      >
        <input
          className={`${FIELD} max-w-xs`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("Search number")}
          aria-label={t("Search number")}
        />
        <button className={BTN2}>{t("Search")}</button>
      </form>
      <LoadError error={error} />
      {data && (
        <>
          <Table>
            <thead className="border-b border-line">
              <tr>
                <th className={TH}>{t("Phone")}</th>
                <th className={TH}>{t("Reason")}</th>
                <th className={TH}>{t("Note")}</th>
                <th className={TH}>{t("Added")}</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {data.data.length === 0 && (
                <tr>
                  <td className={TD} colSpan={5}>
                    <span className="text-subtle">{t("The list is empty.")}</span>
                  </td>
                </tr>
              )}
              {data.data.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className={`${TD} tabular-nums`}>{r.phone}</td>
                  <td className={TD}>{t(humanize(r.reason))}</td>
                  <td className={TD}>{r.note ?? "—"}</td>
                  <td className={TD}>{fmtDate(r.created_at, lang)}</td>
                  <td className={`${TD} text-right`}>
                    {canManage &&
                      (removing === r.id ? (
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {t(
                            "Remove? They still need new consent before any offer.",
                          )}
                          <button className={BTN2} onClick={() => remove(r.id)}>
                            {t("Yes, remove")}
                          </button>
                          <button
                            className={BTN2}
                            onClick={() => setRemoving(null)}
                          >
                            {t("Cancel")}
                          </button>
                        </span>
                      ) : (
                        <button
                          className="underline"
                          onClick={() => setRemoving(r.id)}
                        >
                          {t("Remove")}
                        </button>
                      ))}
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
        </>
      )}
    </div>
  );
}
