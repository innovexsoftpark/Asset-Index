"use client";

import { useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { asErrors, FIELD, sendJSON } from "@/lib/forms";
import { readSession } from "@/lib/session";

const REASONS = [
  ["sold", "Already sold or rented"],
  ["wrong_price", "Wrong price"],
  ["fake", "Looks fake or a scam"],
  ["duplicate", "Posted more than once"],
  ["other", "Something else"],
] as const;

/** "Report this ad": tells the team a listing looks wrong. */
export function ReportListing({ slug }: { slug: string }) {
  const [reason, setReason] = useState("sold");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [sent, setSent] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    try {
      const r = await sendJSON<{ message: string }>(
        `/listings/${slug}/reports`,
        { reason, details: details || null },
        { token: readSession()?.token },
      );
      setSent(r.message);
    } catch (err) {
      setErrors(asErrors(err));
    }
  }

  return (
    <details className="mt-6 text-sm">
      <summary className="cursor-pointer text-subtle underline">
        Report this ad
      </summary>
      {sent ? (
        <div className="mt-3">
          <Sent>{sent}</Sent>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-3 grid max-w-md gap-3">
          <ErrorList errors={errors} />
          <label className="block font-medium">
            What is wrong?
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`${FIELD} mt-1`}
            >
              {REASONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="block font-medium">
            Details {reason !== "other" && "(optional)"}
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              required={reason === "other"}
              maxLength={1000}
              rows={3}
              className={`${FIELD} mt-1`}
            />
          </label>
          <button
            type="submit"
            className="justify-self-start rounded-lg border border-line bg-surface px-4 py-2 font-semibold"
          >
            Send report
          </button>
        </form>
      )}
    </details>
  );
}
