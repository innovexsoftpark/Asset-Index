"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export interface Access {
  /** false until the server has answered. */
  loaded: boolean;
  roles: string[];
  can: (key: string) => boolean;
}

/**
 * What the signed-in person may do, from GET /me/permissions. The page only
 * uses this to decide what to show; the API checks every request again.
 */
export function usePermissions(token: string | undefined): Access {
  const [state, setState] = useState<{
    keys: string[];
    roles: string[];
    loaded: boolean;
  }>({
    keys: [],
    roles: [],
    loaded: false,
  });

  useEffect(() => {
    if (!token) return;
    let alive = true;
    fetch(`${API}/me/permissions`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : { permissions: [], roles: [] }))
      .catch(() => ({ permissions: [], roles: [] }))
      .then(
        (j) =>
          alive &&
          setState({
            keys: j.permissions ?? [],
            roles: j.roles ?? [],
            loaded: true,
          }),
      );
    return () => {
      alive = false;
    };
  }, [token]);

  return {
    loaded: !token || state.loaded,
    roles: state.roles,
    can: (key) => state.keys.includes("*") || state.keys.includes(key),
  };
}
