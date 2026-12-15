// API calls for the marketing back office (/admin/marketing).

import { sendJSON } from "@/lib/forms";
import { API } from "../sms/shared";

export const MBASE = "/admin/marketing";

export type Consent = "unknown" | "granted" | "revoked";

export interface Contact {
  id: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  category: string;
  location: string | null;
  interest: string | null;
  budget_min: number | null;
  budget_max: number | null;
  tags: string[] | null;
  birthday: string | null;
  notes: string | null;
  language: string | null;
  source_type: string | null;
  consent_status: Consent;
  consent_at: string | null;
  opted_out_at: string | null;
  email_consent_status: Consent;
  email_consent_at: string | null;
  email_opted_out_at: string | null;
  created_at: string;
  groups?: { id: number; name: string }[];
  owner?: { id: number; name: string } | null;
  branch?: { id: number; name: string } | null;
}

export interface TimelineEntry {
  at: string;
  type: string;
  channel: "sms" | "email" | null;
  text: string;
  status?: string;
  by: string | null;
}

/** JSON request to the marketing API; throws a list of messages on failure. */
export function mcall<T = unknown>(
  token: string,
  path: string,
  body?: unknown,
  method = "POST",
) {
  return sendJSON<T>(`${MBASE}${path}`, body, { method, token });
}

export async function mupload<T>(token: string, path: string, form: FormData) {
  let res: Response;
  try {
    res = await fetch(`${API}${MBASE}${path}`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw ["We could not reach the server. Please try again."];
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errs = json.errors as Record<string, string[]> | undefined;
    throw errs ? Object.values(errs).flat() : [json.message ?? "Upload failed."];
  }
  return json as T;
}

export async function mdownload(token: string, path: string, filename: string) {
  const res = await fetch(`${API}${MBASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw ["The download failed. Please try again."];
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Activity lines are stored in English by the API. This turns the fixed ones
 * ("Contact added (manual)", "SMS consent given (staff)") into the chosen
 * language. Notes and other free text are shown exactly as written.
 */
export function activityText(
  text: string,
  t: (s: string, vars?: Record<string, string | number>) => string,
): string {
  const added = /^Contact added \((.+)\)$/.exec(text);
  if (added) return t("Contact added ({how})", { how: t(source(added[1])) });
  const consent = /^(SMS|Email) consent (given|withdrawn) \((.+)\)$/.exec(text);
  if (consent) {
    const key = `${consent[1]} consent ${consent[2]} ({how})`;
    return t(key, { how: t(source(consent[3])) });
  }
  return text;
}

function source(s: string) {
  const word = s.replace(/_/g, " ");
  return word.charAt(0).toUpperCase() + word.slice(1);
}
