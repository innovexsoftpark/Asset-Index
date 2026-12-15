import type { FormErrors } from "@/lib/forms";

export function ErrorList({ errors }: { errors: FormErrors }) {
  if (errors.length === 0) return null;
  return (
    <ul
      role="alert"
      className="list-disc rounded-lg border border-red-500/40 bg-red-500/10 p-3 pl-8 text-sm sm:col-span-2"
    >
      {errors.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

export function Sent({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-xl border border-brand bg-brand/10 p-6 text-sm"
    >
      {children}
    </p>
  );
}
