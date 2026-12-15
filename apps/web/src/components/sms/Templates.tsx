"use client";

import { useState } from "react";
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
  Errors,
  humanize,
  LABEL,
  LoadError,
  useGet,
  useT,
} from "./shared";
import { TextBox } from "./TextBox";

export interface Template {
  id: number;
  name: string;
  category: string;
  type: "transactional" | "promotional";
  body: string;
  status: "draft" | "approved";
}

interface Preview {
  text: string;
  rendered: { segments: number; characters: number; encoding: string };
  unknown_placeholders: string[];
  needs_listing: boolean;
}

export function Templates({
  token,
  canEdit,
  canApprove,
}: {
  token: string;
  canEdit: boolean;
  canApprove: boolean;
}) {
  const t = useT();
  const [v, setV] = useState(0);
  const [category, setCategory] = useState("");
  const { data, error } = useGet<{
    templates: Template[];
    categories: string[];
  }>(token, `${BASE}/templates${category ? `?category=${category}` : ""}`, v);
  const [editing, setEditing] = useState<Template | "new" | null>(null);
  const [errs, setErrs] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<number | null>(null);

  async function act(path: string, method = "POST") {
    setErrs([]);
    try {
      await call(token, path, undefined, method);
      setDeleting(null);
      setV((x) => x + 1);
    } catch (e) {
      setErrs(asErrors(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label>
          <span className={LABEL}>{t("Category")}</span>
          <select
            className={FIELD}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{t("All")}</option>
            {data?.categories.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        {canEdit && (
          <button className={BTN} onClick={() => setEditing("new")}>
            + {t("New template")}
          </button>
        )}
      </div>
      <p className="text-sm text-subtle">
        {t(
          "A template must be approved before campaigns and automations can use it. Changing the text sends it back to draft.",
        )}
      </p>
      <Errors list={errs} />
      {editing && data && (
        <TemplateForm
          token={token}
          template={editing === "new" ? null : editing}
          categories={data.categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setV((x) => x + 1);
          }}
        />
      )}
      <LoadError error={error} />
      <div className="grid gap-3 md:grid-cols-2">
        {data?.templates.length === 0 && (
          <p className="text-sm text-subtle">{t("No templates yet.")}</p>
        )}
        {data?.templates.map((tpl) => (
          <article key={tpl.id} className={CARD}>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{tpl.name}</h3>
              <Badge status={tpl.status} />
              <span className="text-xs text-subtle">
                {t(humanize(tpl.category))} · {t(humanize(tpl.type))}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">
              {tpl.body}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {canEdit && (
                <button className={BTN2} onClick={() => setEditing(tpl)}>
                  {t("Edit")}
                </button>
              )}
              {canApprove && tpl.status !== "approved" && (
                <button
                  className={BTN2}
                  onClick={() => act(`/templates/${tpl.id}/approve`)}
                >
                  {t("Approve")}
                </button>
              )}
              {canEdit &&
                (deleting === tpl.id ? (
                  <>
                    <button
                      className={BTN_DANGER}
                      onClick={() => act(`/templates/${tpl.id}`, "DELETE")}
                    >
                      {t("Yes, delete")}
                    </button>
                    <button className={BTN2} onClick={() => setDeleting(null)}>
                      {t("Cancel")}
                    </button>
                  </>
                ) : (
                  <button
                    className={BTN_DANGER}
                    onClick={() => setDeleting(tpl.id)}
                  >
                    {t("Delete")}
                  </button>
                ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function TemplateForm({
  token,
  template,
  categories,
  onClose,
  onSaved,
}: {
  token: string;
  template: Template | null;
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [f, setF] = useState({
    name: template?.name ?? "",
    category: template?.category ?? categories[0] ?? "welcome",
    type: template?.type ?? "transactional",
    body: template?.body ?? "",
  });
  const [errs, setErrs] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrs([]);
    try {
      if (template) await call(token, `/templates/${template.id}`, f, "PATCH");
      else await call(token, "/templates", f);
      onSaved();
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  async function runPreview() {
    setErrs([]);
    try {
      setPreview(
        await call<Preview>(token, "/templates/preview", { body: f.body }),
      );
    } catch (er) {
      setErrs(asErrors(er));
    }
  }

  return (
    <form onSubmit={save} className={`${CARD} space-y-3`}>
      <h3 className="font-semibold">
        {template ? t("Edit template") : t("New template")}
      </h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          <span className={LABEL}>{t("Name")}</span>
          <input
            className={FIELD}
            required
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </label>
        <label>
          <span className={LABEL}>{t("Category")}</span>
          <select
            className={FIELD}
            value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value })}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {t(humanize(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={LABEL}>{t("Type")}</span>
          <select
            className={FIELD}
            value={f.type}
            onChange={(e) =>
              setF({ ...f, type: e.target.value as Template["type"] })
            }
          >
            <option value="transactional">
              {t("Transactional (about their own enquiry)")}
            </option>
            <option value="promotional">
              {t("Promotional (offers: consent needed)")}
            </option>
          </select>
        </label>
      </div>
      <TextBox
        label={t("Text")}
        value={f.body}
        onChange={(body) => setF({ ...f, body })}
        required
      />
      <Errors list={errs} />
      <div className="flex flex-wrap gap-2">
        <button className={BTN}>{t("Save")}</button>
        <button
          type="button"
          className={BTN2}
          onClick={runPreview}
          disabled={!f.body}
        >
          {t("Preview")}
        </button>
        <button type="button" className={BTN2} onClick={onClose}>
          {t("Cancel")}
        </button>
      </div>
      {preview && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="text-xs text-subtle">
            {t("As a sample customer would get it")} ·{" "}
            {t("{s} SMS segments", { s: preview.rendered.segments })}
          </p>
          <p className="mt-1 whitespace-pre-wrap">{preview.text}</p>
          {preview.unknown_placeholders.length > 0 && (
            <p className="mt-1 text-red-600">
              {t("Unknown placeholder")}: {preview.unknown_placeholders.join(", ")}
            </p>
          )}
          {preview.needs_listing && (
            <p className="mt-1 text-xs text-subtle">
              {t(
                "Listing details stay as placeholders here; a campaign fills them from the listing you choose.",
              )}
            </p>
          )}
        </div>
      )}
    </form>
  );
}
