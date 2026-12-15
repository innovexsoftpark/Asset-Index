"use client";

// Automatic SMS: one card per trigger. Staff with template approval rights can
// switch each one on, write its text or pick an approved template, and set a delay.

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  Badge,
  BTN,
  call,
  CARD,
  Errors,
  fmtNum,
  humanize,
  LABEL,
  LoadError,
  Notice,
  useGet,
  useLang,
  useT,
} from "./shared";
import { TextBox } from "./TextBox";
import type { Template } from "./Templates";

interface Automation {
  id: number;
  trigger: string;
  name: string;
  type: "transactional" | "promotional";
  enabled: boolean;
  available: boolean;
  body: string | null;
  template_id: number | null;
  delay_minutes: number;
  config: { max_per_listing?: number } | null;
  sent_count: number;
  skipped_count: number;
  extra_placeholders: string[];
}

export function Automations({
  token,
  canEdit,
}: {
  token: string;
  canEdit: boolean;
}) {
  const t = useT();
  const [version, setVersion] = useState(0);
  const { data, error } = useGet<Automation[]>(token, `${BASE}/automations`, version);
  const templates = useGet<{ templates: Template[] }>(token, `${BASE}/templates`);
  const approved = (templates.data?.templates ?? []).filter((x) => x.status === "approved");

  return (
    <section className="space-y-4">
      <p className="text-sm text-subtle">
        {t(
          "These SMS go out by themselves when something happens on the site. Promotional ones still go only to contacts who gave consent.",
        )}
      </p>
      <LoadError error={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        {(data ?? []).map((a) => (
          <AutomationCard
            key={a.id}
            a={a}
            token={token}
            canEdit={canEdit}
            templates={approved}
            onSaved={() => setVersion((v) => v + 1)}
          />
        ))}
      </div>
    </section>
  );
}

function AutomationCard({
  a,
  token,
  canEdit,
  templates,
  onSaved,
}: {
  a: Automation;
  token: string;
  canEdit: boolean;
  templates: Template[];
  onSaved: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [body, setBody] = useState(a.body ?? "");
  const [templateId, setTemplateId] = useState<number | null>(a.template_id);
  const [delay, setDelay] = useState(String(a.delay_minutes ?? 0));
  const [maxPer, setMaxPer] = useState(String(a.config?.max_per_listing ?? ""));
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(patch: Record<string, unknown>, done: string) {
    setBusy(true);
    setErrors([]);
    setNotice("");
    try {
      await call(token, `/automations/${a.id}`, patch, "PATCH");
      setNotice(done);
      onSaved();
    } catch (e) {
      setErrors(asErrors(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={`${CARD} ${a.available ? "" : "opacity-70"}`}
      onSubmit={(e) => {
        e.preventDefault();
        const patch: Record<string, unknown> = {
          body: body || null,
          template_id: templateId,
          delay_minutes: Number(delay) || 0,
        };
        if (a.trigger === "listing.new_match" && maxPer) {
          patch.config = { max_per_listing: Number(maxPer) };
        }
        save(patch, t("Saved."));
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">{t(a.name)}</h3>
          <p className="text-xs text-subtle">
            <code>{a.trigger}</code> · {t(humanize(a.type))}
          </p>
        </div>
        {!a.available ? (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-subtle">
            {t("Not available yet")}
          </span>
        ) : (
          <Badge status={a.enabled ? "approved" : "draft"} />
        )}
      </div>
      <p className="mt-2 text-xs text-subtle">
        {t("Queued {s} · skipped {k}", { s: a.sent_count, k: a.skipped_count })}
      </p>
      {!a.available && (
        <p className="mt-2 text-sm text-subtle">
          {t("This needs a feature the site does not have yet (bookings, payments or listing expiry).")}
        </p>
      )}
      {a.available && canEdit && (
        <div className="mt-3 space-y-3">
          <label className="block">
            <span className={LABEL}>{t("Approved template (optional)")}</span>
            <select
              className={FIELD}
              value={templateId ?? ""}
              onChange={(e) => setTemplateId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t("Use the text below")}</option>
              {templates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {!templateId && (
            <TextBox
              label={t("Message")}
              value={body}
              onChange={setBody}
              extra={a.extra_placeholders}
              max={640}
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>{t("Delay (minutes)")}</span>
              <input
                className={FIELD}
                inputMode="numeric"
                value={delay}
                onChange={(e) => setDelay(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            {a.trigger === "listing.new_match" && (
              <label className="block">
                <span className={LABEL}>{t("Most SMS per new listing")}</span>
                <input
                  className={FIELD}
                  inputMode="numeric"
                  value={maxPer}
                  onChange={(e) => setMaxPer(e.target.value.replace(/\D/g, ""))}
                />
              </label>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={BTN} disabled={busy}>
              {t("Save")}
            </button>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={a.enabled}
                disabled={busy}
                onChange={(e) =>
                  save(
                    { enabled: e.target.checked },
                    e.target.checked ? t("Switched on.") : t("Switched off."),
                  )
                }
              />
              {t("On")}
            </label>
          </div>
        </div>
      )}
      {a.available && !canEdit && (a.body || a.template_id) && (
        <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted p-2 text-sm">
          {a.body ?? t("Uses template #{id}", { id: a.template_id ?? 0 })}
        </p>
      )}
      {a.delay_minutes > 0 && !canEdit && (
        <p className="mt-2 text-xs text-subtle">
          {t("Sent {m} minutes after the event.", { m: fmtNum(a.delay_minutes, lang) })}
        </p>
      )}
      <Errors list={errors} />
      <Notice text={notice} />
    </form>
  );
}
