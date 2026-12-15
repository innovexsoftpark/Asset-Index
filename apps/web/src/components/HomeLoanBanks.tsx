import Image from "next/image";

/**
 * Banks in Bangladesh that offer home loans. Names only for now: a logo is
 * shown only when the owner supplies the file (with the bank's permission)
 * in public/banks/ and its path is set here. No rates are listed, because
 * bank rates change and we will not publish a number we cannot confirm.
 */
type Bank = { name: string; logo?: string };

export const BANKS: Bank[] = [
  { name: "Standard Chartered Bank" },
  { name: "Janata Bank PLC" },
  { name: "BRAC Bank PLC" },
  { name: "Dutch-Bangla Bank PLC" },
  { name: "Bank Asia PLC" },
  { name: "The City Bank PLC" },
  { name: "Eastern Bank PLC" },
  { name: "Dhaka Bank PLC" },
  { name: "Mutual Trust Bank PLC" },
  { name: "Prime Bank PLC" },
];

function initials(name: string) {
  return name
    .replace(/^The /, "")
    .split(/[\s-]+/)
    .filter((w) => w && w !== "PLC" && w !== "Bank")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}

export function HomeLoanBanks() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      {BANKS.map((b) => (
        <li
          key={b.name}
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
        >
          <div className="flex h-14 items-center">
            {b.logo ? (
              <Image
                src={b.logo}
                alt={`${b.name} logo`}
                width={160}
                height={56}
                className="h-12 w-auto object-contain"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand/10 text-sm font-bold text-brand"
              >
                {initials(b.name)}
              </span>
            )}
          </div>
          <p className="min-h-10 text-sm font-semibold leading-5">{b.name}</p>
          <div className="mt-auto flex flex-col gap-1 text-sm">
            <a href="#calculator" className="font-semibold text-brand">
              Calculate EMI
            </a>
            <a href="#consultation" className="font-semibold text-brand">
              Ask about rates
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
