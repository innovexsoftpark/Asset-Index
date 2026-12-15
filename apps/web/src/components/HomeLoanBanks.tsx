import Image from "next/image";

/**
 * Banks in Bangladesh that offer home loans, with the logos the owner
 * supplied (public/banks/). Logos are shown as supplied, never redrawn.
 * No rates are listed, because bank rates change and we will not publish a
 * number we cannot confirm.
 */
type Bank = { name: string; logo?: string };

export const BANKS: Bank[] = [
  { name: "Pubali Bank PLC", logo: "/banks/pubali.png" },
  { name: "Uttara Bank PLC", logo: "/banks/uttara.png" },
  { name: "Islami Bank Bangladesh PLC", logo: "/banks/islami.png" },
  { name: "IFIC Bank PLC", logo: "/banks/ific.png" },
  { name: "Mutual Trust Bank PLC", logo: "/banks/mtb.webp" },
  { name: "Prime Bank PLC", logo: "/banks/prime.png" },
  { name: "Eastern Bank PLC", logo: "/banks/ebl.webp" },
  { name: "The City Bank PLC", logo: "/banks/city.webp" },
  { name: "Dutch-Bangla Bank PLC", logo: "/banks/dbbl.png" },
  { name: "BRAC Bank PLC", logo: "/banks/brac.svg" },
  { name: "Bank Asia PLC", logo: "/banks/bank-asia.png" },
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
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {BANKS.map((b) => (
        <li
          key={b.name}
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
        >
          <div className="flex h-20 items-center justify-center rounded-lg bg-white px-3">
            {b.logo ? (
              <Image
                src={b.logo}
                alt={`${b.name} logo`}
                width={240}
                height={64}
                unoptimized={b.logo.endsWith(".svg")}
                className="h-16 w-full object-contain"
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
