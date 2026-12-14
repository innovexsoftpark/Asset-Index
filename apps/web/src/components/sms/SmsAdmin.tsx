"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePermissions } from "@/lib/permissions";
import { sessionSnapshot, subscribeSession } from "@/lib/session";
import { Automations } from "./Automations";
import { Campaigns } from "./Campaigns";
import { Contacts } from "./Contacts";
import { DirectSms } from "./DirectSms";
import { Gateway } from "./Gateway";
import { Groups } from "./Groups";
import { Overview } from "./Overview";
import { Reports } from "./Reports";
import { type Lang, LangProvider, useT } from "./shared";
import { Suppressions } from "./Suppressions";
import { Templates } from "./Templates";

type Tab =
  | "overview"
  | "contacts"
  | "groups"
  | "templates"
  | "campaigns"
  | "direct"
  | "automations"
  | "reports"
  | "gateway"
  | "suppression";

const TABS: [Tab, string, string][] = [
  ["overview", "Overview", "sms.view"],
  ["contacts", "Contacts", "sms.view"],
  ["groups", "Groups", "sms.view"],
  ["templates", "Templates", "sms.view"],
  ["campaigns", "Campaigns", "sms.view"],
  ["direct", "Send one SMS", "sms.send.direct"],
  ["automations", "Automations", "sms.view"],
  ["reports", "Reports", "sms.reports.view"],
  ["gateway", "Gateway and costs", "sms.gateway.manage"],
  ["suppression", "Do-not-SMS list", "sms.view"],
];

const PREF = "assetindex.sms.prefs";

function readPrefs(): { lang: Lang; theme: "system" | "light" | "dark" } {
  try {
    const p = JSON.parse(localStorage.getItem(PREF) ?? "{}");
    return {
      lang: p.lang === "bn" ? "bn" : "en",
      theme: ["light", "dark"].includes(p.theme) ? p.theme : "system",
    };
  } catch {
    return { lang: "en", theme: "system" };
  }
}

/** Bulk SMS back office: contacts, campaigns, automations, reports and the gateway. */
export function SmsAdmin() {
  const raw = useSyncExternalStore(
    subscribeSession,
    sessionSnapshot,
    () => null,
  );
  const session = raw
    ? (JSON.parse(raw) as { token: string; user: { id: number; name: string } })
    : null;
  const token = session?.token;
  const access = usePermissions(token);

  const [prefs, setPrefs] = useState<ReturnType<typeof readPrefs>>({
    lang: "en",
    theme: "system",
  });
  // Read once in the browser; the server render has no localStorage.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load saved preferences after mount
  useEffect(() => setPrefs(readPrefs()), []);
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === "system") delete root.dataset.theme;
    else root.dataset.theme = prefs.theme;
    root.lang = prefs.lang;
    try {
      localStorage.setItem(PREF, JSON.stringify(prefs));
    } catch {
      // storage blocked: the choice lasts for this visit only
    }
    return () => {
      delete root.dataset.theme;
      root.lang = "en";
    };
  }, [prefs]);

  const tabs = TABS.filter(([, , perm]) => access.can(perm));
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab = picked ?? tabs[0]?.[0] ?? null;

  return (
    <LangProvider value={prefs.lang}>
      <Shell
        token={token}
        loaded={access.loaded}
        tabs={tabs}
        tab={tab}
        setTab={setPicked}
        prefs={prefs}
        setPrefs={setPrefs}
      >
        {token && tab === "overview" && (
          <Overview token={token} canMoney={access.can("sms.reports.view")} />
        )}
        {token && tab === "contacts" && (
          <Contacts
            token={token}
            canManage={access.can("sms.contacts.manage")}
          />
        )}
        {token && tab === "groups" && (
          <Groups token={token} canManage={access.can("sms.contacts.manage")} />
        )}
        {token && tab === "templates" && (
          <Templates
            token={token}
            canEdit={access.can("sms.campaigns.create")}
            canApprove={access.can("sms.templates.approve")}
          />
        )}
        {token && tab === "campaigns" && (
          <Campaigns
            token={token}
            meId={session?.user.id}
            canCreate={access.can("sms.campaigns.create")}
            canApprove={access.can("sms.campaigns.approve")}
          />
        )}
        {token && tab === "direct" && <DirectSms token={token} />}
        {token && tab === "automations" && (
          <Automations
            token={token}
            canEdit={access.can("sms.templates.approve")}
          />
        )}
        {token && tab === "reports" && <Reports token={token} />}
        {token && tab === "gateway" && <Gateway token={token} />}
        {token && tab === "suppression" && (
          <Suppressions
            token={token}
            canManage={access.can("sms.contacts.manage")}
          />
        )}
      </Shell>
    </LangProvider>
  );
}

function Shell({
  token,
  loaded,
  tabs,
  tab,
  setTab,
  prefs,
  setPrefs,
  children,
}: {
  token: string | undefined;
  loaded: boolean;
  tabs: [Tab, string, string][];
  tab: Tab | null;
  setTab: (t: Tab) => void;
  prefs: ReturnType<typeof readPrefs>;
  setPrefs: (p: ReturnType<typeof readPrefs>) => void;
  children: React.ReactNode;
}) {
  const t = useT();

  const toolbar = (
    <div className="no-print flex flex-wrap items-center gap-2 text-sm">
      <div
        role="group"
        aria-label={t("Language")}
        className="inline-flex rounded-lg border border-line bg-surface p-0.5"
      >
        {(
          [
            ["en", "English"],
            ["bn", "বাংলা"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            aria-pressed={prefs.lang === k}
            onClick={() => setPrefs({ ...prefs, lang: k })}
            className={`rounded-md px-3 py-1.5 font-medium ${
              prefs.lang === k ? "bg-brand text-on-brand" : ""
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="inline-flex items-center gap-2">
        <span className="text-subtle">{t("Theme")}</span>
        <select
          value={prefs.theme}
          onChange={(e) =>
            setPrefs({
              ...prefs,
              theme: e.target.value as "system" | "light" | "dark",
            })
          }
          className="rounded-lg border border-line bg-surface px-2 py-1.5"
        >
          <option value="system">{t("Same as device")}</option>
          <option value="light">{t("Light")}</option>
          <option value="dark">{t("Dark")}</option>
        </select>
      </label>
    </div>
  );

  if (token && !loaded) {
    return (
      <p className="mx-auto max-w-xl px-4 py-16 text-center text-subtle">
        {t("Loading…")}
      </p>
    );
  }
  if (!token || tabs.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="mb-6 flex justify-center">{toolbar}</div>
        <h1 className="text-2xl font-bold">{t("Bulk SMS")}</h1>
        <p className="mt-3 text-subtle">
          {t(
            "This page is for Asset Index staff with SMS access. Please log in with such an account.",
          )}{" "}
          <Link href="/login" className="text-brand underline">
            {t("Log in")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm text-subtle underline">
            ← {t("Sales dashboard")}
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {t("Bulk SMS")}
          </h1>
          <p className="mt-1 text-sm text-subtle">
            {t(
              "Contacts, campaigns and automatic SMS. Offers go only to people who agreed to get them.",
            )}
          </p>
        </div>
        {toolbar}
      </div>
      <div
        role="tablist"
        aria-label={t("Section")}
        className="no-print mt-6 flex gap-2 overflow-x-auto pb-1"
      >
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              tab === k
                ? "border-brand bg-brand text-on-brand"
                : "border-line bg-surface"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}
