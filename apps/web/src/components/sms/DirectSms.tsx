"use client";

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  Badge,
  BTN,
  call,
  CARD,
  Errors,
  LABEL,
  useT,
} from "./shared";
import { useSegments } from "./segments";

/** One SMS to one customer about their own enquiry (always transactional). */
export function DirectSms({ token }: { token: string }) {
  const t = useT();
  const [f, setF] = useState({ phone: "", name: "", body: "" });
  const [errs, setErrs] = useState<string[]>([]);
  const [sent, setSent] = useState<{ id: number; status: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const seg = useSegments(f.body);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrs([]);
    setSent(null);
    try {
      const m = await call<{ id: number; status: string }>(token, "/send", {
        phone: f.phone,
        name: f.name || null,
        body: f.body,
      });
      setSent(m);
      setF({ ...f, body: "" });
    } catch (er) {
      setErrs(asErrors(er));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className={`${CARD} max-w-2xl space-y-3`}>
      <h2 className="font-semibold">{t("Send one SMS")}</h2>
      <p className="text-sm text-subtle">
        {t(
          "For a reply about the customer's own enquiry, visit or payment. Not for offers: offers go through a campaign, and only to people who agreed.",
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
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
          <span className={LABEL}>{t("Name (if new)")}</span>
          <input
            className={FIELD}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </label>
      </div>
      <label className="block">
        <span className={LABEL}>{t("Message")} *</span>
        <textarea
          className={FIELD}
          required
          rows={4}
          maxLength={640}
          value={f.body}
          onChange={(e) => setF({ ...f, body: e.target.value })}
          placeholder={t("Dear {customer_name}, …")}
        />
      </label>
      <p className="text-xs text-subtle">
        {t("{c} characters · {s} SMS segments · {enc}", {
          c: seg.characters,
          s: seg.segments,
          enc: seg.encoding === "gsm" ? "GSM" : "Unicode",
        })}
      </p>
      <Errors list={errs} />
      {sent && (
        <p role="status" className="flex items-center gap-2 text-sm">
          {t("Queued as message #{id}.", { id: sent.id })}{" "}
          <Badge status={sent.status} />
        </p>
      )}
      <button className={BTN} disabled={busy}>
        {busy ? t("Sending…") : t("Send")}
      </button>
    </form>
  );
}
