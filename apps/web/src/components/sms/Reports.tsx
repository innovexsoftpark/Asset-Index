"use client";

// SMS reports with CSV and Excel downloads from the API, and PDF through the
// browser's own "Save as PDF" print option.

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  BTN2,
  download,
  Errors,
  fmtNum,
  humanize,
  LABEL,
  LoadError,
  qs,
  Table,
  TD,
  TH,
  useGet,
  useLang,
  useT,
} from "./shared";

const TYPES = [
  ["campaign", "By campaign"],
  ["employee", "By employee"],
  ["group", "By contact group"],
  ["provider", "By provider"],
  ["daily", "Daily"],
  ["monthly", "Monthly"],
  ["segments", "Segments and cost"],
] as const;

interface Report {
  type: string;
  from: string;
  to: string;
  columns: string[];
  rows: Record<string, string | number | null>[];
}

function isoDay(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}

export function Reports({ token }: { token: string }) {
  const t = useT();
  const lang = useLang();
  const [type, setType] = useState("campaign");
  const [from, setFrom] = useState(() => isoDay(new Date(Date.now() - 29 * 864e5)));
  const [to, setTo] = useState(() => isoDay(new Date()));
  const [errors, setErrors] = useState<string[]>([]);
  const query = qs({ from, to });
  const { data, error, loading } = useGet<Report>(token, `${BASE}/reports/${type}${query}`);

  async function get(format: "csv" | "xlsx") {
    setErrors([]);
    try {
      await download(
        token,
        `/reports/${type}${qs({ from, to, format })}`,
        `asset-index-sms-${type}-${from}-to-${to}.${format}`,
      );
    } catch (e) {
      setErrors(asErrors(e));
    }
  }

  const title = t(TYPES.find(([k]) => k === type)?.[1] ?? "Report");

  return (
    <section className="space-y-4">
      <div className="no-print flex flex-wrap items-end gap-3">
        <label className="block">
          <span className={LABEL}>{t("Report")}</span>
          <select className={FIELD} value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map(([k, label]) => (
              <option key={k} value={k}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>{t("From")}</span>
          <input type="date" className={FIELD} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="block">
          <span className={LABEL}>{t("To")}</span>
          <input type="date" className={FIELD} value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BTN2} onClick={() => get("csv")}>
            CSV
          </button>
          <button type="button" className={BTN2} onClick={() => get("xlsx")}>
            Excel
          </button>
          <button type="button" className={BTN2} onClick={() => window.print()}>
            {t("Print or save as PDF")}
          </button>
        </div>
      </div>
      <Errors list={errors} />
      <LoadError error={error} />
      <div>
        <h2 className="text-base font-semibold">
          Asset Index · {title}
        </h2>
        <p className="text-xs text-subtle">
          {from} – {to} ·{" "}
          {t("Test SMS are left out. Demo-mode SMS were never sent and cost nothing.")}
        </p>
      </div>
      {loading && !data && <p className="text-sm text-subtle">{t("Loading…")}</p>}
      {data && data.rows.length === 0 && (
        <p className="text-sm text-subtle">{t("Nothing in this period.")}</p>
      )}
      {data && data.rows.length > 0 && (
        <Table>
          <thead className="bg-muted">
            <tr>
              {data.columns.map((c) => (
                <th key={c} className={TH}>
                  {t(humanize(c))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i} className="border-t border-line">
                {Object.values(row).map((v, j) => (
                  <td key={j} className={`${TD} ${typeof v === "number" ? "tabular-nums" : ""}`}>
                    {v === null || v === "" ? "—" : typeof v === "number" ? fmtNum(v, lang) : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  );
}
