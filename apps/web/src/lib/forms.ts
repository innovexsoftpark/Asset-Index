// Sends a form to the API and turns its answer into either a success message
// or a list of problems to show above the form.

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export type FormErrors = string[];

export async function sendJSON<T = { message?: string }>(
  path: string,
  body: unknown,
  opts: { method?: string; token?: string } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: opts.method ?? "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw ["We could not reach the server. Please try again."];
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errs = json.errors as Record<string, string[]> | undefined;
    throw errs
      ? Object.values(errs).flat()
      : [json.message ?? "Something went wrong. Please try again."];
  }
  return json as T;
}

/** Turns whatever sendJSON threw into lines to show the visitor. */
export function asErrors(e: unknown): FormErrors {
  return Array.isArray(e) ? (e as string[]) : ["Something went wrong."];
}

export const FIELD =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";

export const PHONE_PROPS = {
  type: "tel",
  inputMode: "tel",
  autoComplete: "tel",
  placeholder: "01XXXXXXXXX",
  pattern: "(\\+?88)?01[3-9][0-9]{8}",
  title: "A Bangladeshi mobile number, e.g. 01712345678",
} as const;
