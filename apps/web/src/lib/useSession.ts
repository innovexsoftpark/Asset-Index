"use client";

import { useSyncExternalStore } from "react";
import { parseSession, sessionSnapshot, subscribeSession } from "./session";

/** The signed-in user and token, kept up to date when they sign in or out in any tab. */
export function useSession() {
  const raw = useSyncExternalStore(subscribeSession, sessionSnapshot, () => null);
  return parseSession(raw);
}
