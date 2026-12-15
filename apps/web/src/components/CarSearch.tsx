"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Districts that have car listings or are big car markets. The API includes
// everything inside a district when its slug is used as the location.
const PLACES: { slug: string; name: string }[] = [
  { slug: "", name: "All Bangladesh" },
  { slug: "dhaka", name: "Dhaka" },
  { slug: "chattogram", name: "Chattogram" },
  { slug: "gazipur", name: "Gazipur" },
  { slug: "narayanganj", name: "Narayanganj" },
  { slug: "sylhet", name: "Sylhet" },
  { slug: "rajshahi", name: "Rajshahi" },
  { slug: "khulna", name: "Khulna" },
  { slug: "barishal", name: "Barishal" },
  { slug: "rangpur", name: "Rangpur" },
  { slug: "mymensingh", name: "Mymensingh" },
];

export function CarSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ vertical: "car" });
    if (q.trim()) params.set("q", q.trim());
    if (location) params.set("location", location);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="grid gap-2 rounded-xl bg-surface p-2 text-foreground shadow-lg sm:grid-cols-[1fr_12rem_auto]"
    >
      <label className="sr-only" htmlFor="car-q">
        Brand, model or keyword
      </label>
      <input
        id="car-q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Brand, model or keyword, e.g. Toyota Axio"
        className="min-w-0 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm"
      />
      <label className="sr-only" htmlFor="car-location">
        Location
      </label>
      <select
        id="car-location"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm"
      >
        {PLACES.map((p) => (
          <option key={p.slug} value={p.slug}>
            {p.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="h-11 rounded-lg bg-brand px-6 text-sm font-semibold text-on-brand hover:opacity-90"
      >
        Search cars
      </button>
    </form>
  );
}
