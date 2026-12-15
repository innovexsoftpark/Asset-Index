import { OFFICE_ADDRESS_PARTS } from "@/lib/site";

// The office address. Each part stays on one line, so "Dhaka-1229"
// is never split at its hyphen when the text wraps.
export function OfficeAddress() {
  return (
    <>
      {OFFICE_ADDRESS_PARTS.map((part, i) => (
        <span key={part}>
          <span className="whitespace-nowrap">
            {part}
            {i < OFFICE_ADDRESS_PARTS.length - 1 ? "," : ""}
          </span>
          {i < OFFICE_ADDRESS_PARTS.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}
