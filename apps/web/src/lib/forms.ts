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

/** Sends files (multipart form) to the API, e.g. listing photos. Throws lines to show, like sendJSON. */
export async function sendForm<T = unknown>(
  path: string,
  form: FormData,
  token: string,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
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
    throw errs
      ? Object.values(errs).flat()
      : [json.message ?? "The upload did not work. Please try again."];
  }
  return json as T;
}

/** GET with the signed-in user's token. Throws the HTTP status on failure. */
export async function getJSON<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}
