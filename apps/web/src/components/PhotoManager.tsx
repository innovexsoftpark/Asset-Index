"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorList } from "@/components/FormStatus";
import type { ListingPhoto } from "@/lib/api";
import { asErrors, getJSON, sendForm, sendJSON } from "@/lib/forms";

const MAX = 20;

/**
 * Lets a listing's owner add, order and remove its photos. Photos are shown
 * whole (never cropped). The API turns each one upright, shrinks very large
 * ones and removes the hidden location data from phone photos.
 */
export function PhotoManager({ slug, token }: { slug: string; token: string }) {
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getJSON<{ data: { media?: ListingPhoto[] } }>(`/me/listings/${slug}`, token)
      .then((r) => setPhotos(r.data.media ?? []))
      .catch(() => setErrors(["We could not load the photos. Please reload the page."]));
  }, [slug, token]);

  async function run(job: () => Promise<{ data: ListingPhoto[] }>) {
    setBusy(true);
    setErrors([]);
    try {
      setPhotos((await job()).data);
    } catch (e) {
      setErrors(asErrors(e));
    } finally {
      setBusy(false);
    }
  }

  function upload(files: FileList | null) {
    if (!files?.length) return;
    const form = new FormData();
    Array.from(files)
      .slice(0, 10)
      .forEach((f) => form.append("photos[]", f));
    void run(() => sendForm(`/listings/${slug}/media`, form, token)).then(() => {
      if (input.current) input.current.value = "";
    });
  }

  const patch = (body: unknown) =>
    run(() =>
      sendJSON(`/listings/${slug}/media`, body, { method: "PATCH", token }),
    );

  function move(i: number, by: number) {
    const ids = photos.map((p) => p.id);
    const j = i + by;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void patch({ order: ids });
  }

  return (
    <div className="grid gap-4">
      <ErrorList errors={errors} />
      {photos.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li
              key={p.id}
              className="rounded-lg border border-line bg-surface p-2 text-xs"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host */}
              <img
                src={p.url}
                alt={`Photo ${i + 1}`}
                className="aspect-[4/3] w-full rounded bg-muted object-contain"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {p.is_cover ? (
                  <span className="rounded bg-brand px-2 py-1 font-semibold text-on-brand">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void patch({ cover_id: p.id })}
                    className="rounded border border-line px-2 py-1"
                  >
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy || i === 0}
                  onClick={() => move(i, -1)}
                  aria-label={`Move photo ${i + 1} earlier`}
                  className="rounded border border-line px-2 py-1 disabled:opacity-40"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={busy || i === photos.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={`Move photo ${i + 1} later`}
                  className="rounded border border-line px-2 py-1 disabled:opacity-40"
                >
                  →
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      sendJSON(`/listings/${slug}/media/${p.id}`, undefined, {
                        method: "DELETE",
                        token,
                      }),
                    )
                  }
                  className="ml-auto rounded border border-red-500/40 px-2 py-1 text-red-700"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-subtle">
          No photos yet. Ads with clear photos get far more calls.
        </p>
      )}
      {photos.length < MAX && (
        <label className="block text-sm font-medium">
          Add photos (JPG, PNG or WebP, up to 10 at a time, {MAX} in total)
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={busy}
            onChange={(e) => upload(e.target.files)}
            className="mt-1 block w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm"
          />
        </label>
      )}
      {busy && (
        <p role="status" className="text-sm text-subtle">
          Saving…
        </p>
      )}
    </div>
  );
}
