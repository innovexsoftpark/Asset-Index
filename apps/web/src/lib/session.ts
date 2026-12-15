// The signed-in user's API token, kept in this browser only.
// Phone OTP sign-in is planned for a later release; today it is email and password.

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role?: string;
}

const KEY = "assetindex.session";
const EVENT = "assetindex-session";

function notify() {
  window.dispatchEvent(new Event(EVENT));
}

/** For useSyncExternalStore: re-read when this tab or another one signs in or out. */
export function subscribeSession(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function sessionSnapshot(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: SessionUser) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ token, user }));
  } catch {
    // Storage can be blocked (private mode); then the sign-in is not remembered.
  }
  notify();
}

export function readSession(): { token: string; user: SessionUser } | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
  notify();
}

/** The current sign-in, read from this browser. null while signed out (and on the server). */
export function parseSession(
  raw: string | null,
): { token: string; user: SessionUser } | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
