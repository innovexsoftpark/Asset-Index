"use client";

import { useState } from "react";
import type { ListingPhoto } from "@/lib/api";

/** Photo viewer on the listing page. Each photo is shown whole, never cropped. */
export function ListingGallery({
  photos,
  title,
}: {
  photos: ListingPhoto[];
  title: string;
}) {
  const [i, setI] = useState(0);
  if (photos.length === 0) return null;
  const current = photos[Math.min(i, photos.length - 1)];

  return (
    <section aria-label="Photos" className="mt-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host */}
      <img
        src={current.url}
        alt={`${title}, photo ${i + 1} of ${photos.length}`}
        className="aspect-[4/3] max-h-[70svh] w-full rounded-xl bg-muted object-contain"
      />
      {photos.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, n) => (
            <li key={p.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(n)}
                aria-label={`Show photo ${n + 1}`}
                aria-current={n === i}
                className={`block rounded-lg border-2 ${n === i ? "border-brand" : "border-transparent"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host */}
                <img
                  src={p.url}
                  alt=""
                  className="h-16 w-24 rounded-md bg-muted object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
