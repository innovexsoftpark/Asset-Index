"use client";

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  BTN,
  BTN2,
  BTN_DANGER,
  call,
  CARD,
  Errors,
  fmtNum,
  LABEL,
  LoadError,
  Table,
  TD,
  TH,
  useGet,
  useLang,
  useT,
} from "./shared";

interface Group {
  id: number;
  name: string;
  description: string | null;
  contacts_count: number;
}

/** Custom lists such as "Bashundhara flat buyers". Members are added from the Contacts tab. */
export function Groups({
  token,
  canManage,
}: {
  token: string;
  canManage: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const [v, setV] = useState(0);
  const { data, error } = useGet<Group[]>(token, `${BASE}/groups`, v);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editing, setEditing] = useState<Group | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [errs, setErrs] = useState<string[]>([]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrs([]);
    try {
      if (editing) {
        await call(token, `/groups/${editing.id}`, form, "PATCH");
      } else {
        await call(token, "/groups", form);
      }
      setForm({ name: "", description: "" });
      setEditing(null);
      setV((x) => x + 1);
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  async function remove(id: number) {
    setErrs([]);
    try {
      await call(token, `/groups/${id}`, undefined, "DELETE");
      setDeleting(null);
      setV((x) => x + 1);
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <form onSubmit={save} className={`${CARD} grid gap-3 sm:grid-cols-3`}>
          <label>
            <span className={LABEL}>{t("Group name")}</span>
            <input
              className={FIELD}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("e.g. Bashundhara flat buyers")}
            />
          </label>
          <label>
            <span className={LABEL}>{t("Description")}</span>
            <input
              className={FIELD}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>
          <div className="flex items-end gap-2">
            <button className={BTN}>
              {editing ? t("Save") : t("Create group")}
            </button>
            {editing && (
              <button
                type="button"
                className={BTN2}
                onClick={() => {
                  setEditing(null);
                  setForm({ name: "", description: "" });
                }}
              >
                {t("Cancel")}
              </button>
            )}
          </div>
          <p className="text-xs text-subtle sm:col-span-3">
            {t(
              "To add people, tick them in the Contacts tab and choose \"Add to group\", or pick the group when importing a file.",
            )}
          </p>
        </form>
      )}
      <Errors list={errs} />
      <LoadError error={error} />
      {data && (
        <Table>
          <thead className="border-b border-line">
            <tr>
              <th className={TH}>{t("Group")}</th>
              <th className={TH}>{t("Description")}</th>
              <th className={TH}>{t("Contacts")}</th>
              <th className={TH} />
            </tr>
          </thead>
          <tbody>
            {data.length === 0 && (
              <tr>
                <td className={TD} colSpan={4}>
                  <span className="text-subtle">{t("No groups yet.")}</span>
                </td>
              </tr>
            )}
            {data.map((g) => (
              <tr key={g.id} className="border-b border-line last:border-0">
                <td className={`${TD} font-medium`}>{g.name}</td>
                <td className={TD}>{g.description ?? "—"}</td>
                <td className={TD}>{fmtNum(g.contacts_count, lang)}</td>
                <td className={`${TD} whitespace-nowrap text-right`}>
                  {canManage &&
                    (deleting === g.id ? (
                      <span className="inline-flex flex-wrap items-center gap-2">
                        {t("Delete the group? The contacts stay.")}
                        <button
                          className={BTN_DANGER}
                          onClick={() => remove(g.id)}
                        >
                          {t("Yes, delete")}
                        </button>
                        <button
                          className={BTN2}
                          onClick={() => setDeleting(null)}
                        >
                          {t("Cancel")}
                        </button>
                      </span>
                    ) : (
                      <span className="inline-flex gap-3">
                        <button
                          className="underline"
                          onClick={() => {
                            setEditing(g);
                            setForm({
                              name: g.name,
                              description: g.description ?? "",
                            });
                          }}
                        >
                          {t("Edit")}
                        </button>
                        <button
                          className="text-red-700 underline dark:text-red-400"
                          onClick={() => setDeleting(g.id)}
                        >
                          {t("Delete")}
                        </button>
                      </span>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
