"use client";

import { useRef } from "react";
import { FIELD } from "@/lib/forms";
import { LABEL, useT } from "./shared";
import { useSegments } from "./segments";

export const PLACEHOLDERS = [
  "customer_name",
  "customer_phone",
  "property_id",
  "property_location",
  "property_price",
  "car_model",
  "agent_name",
  "company_name",
  "contact_number",
];

/** SMS text area with placeholder buttons and a live length and segment counter. */
export function TextBox({
  label,
  value,
  onChange,
  extra = [],
  max = 1600,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  extra?: string[];
  max?: number;
  required?: boolean;
}) {
  const t = useT();
  const ref = useRef<HTMLTextAreaElement>(null);
  const seg = useSegments(value);

  function insert(name: string) {
    const el = ref.current;
    const token = `{${name}}`;
    if (!el) return onChange(value + token);
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + token + value.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <div>
      <label className="block">
        <span className={LABEL}>{label}</span>
        <textarea
          ref={ref}
          className={FIELD}
          rows={5}
          maxLength={max}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className="text-xs text-subtle">{t("Insert")}:</span>
        {[...PLACEHOLDERS, ...extra].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => insert(p)}
            className="rounded-md border border-line bg-muted px-1.5 py-0.5 font-mono text-xs"
          >
            {`{${p}}`}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-subtle" aria-live="polite">
        {t(
          "{c} characters · {s} SMS segments · {enc} · {r} left in this segment",
          {
            c: seg.characters,
            s: seg.segments,
            enc: seg.encoding === "gsm" ? "GSM" : "Unicode",
            r: seg.remaining,
          },
        )}
        {seg.encoding === "unicode" &&
          ` · ${t("Bangla or emoji: 70 characters per SMS (67 when longer)")}`}
      </p>
      <p className="text-xs text-subtle">
        {t(
          "Placeholders are filled in for each customer, so the real length can differ. The cost estimate counts each message.",
        )}
      </p>
    </div>
  );
}
