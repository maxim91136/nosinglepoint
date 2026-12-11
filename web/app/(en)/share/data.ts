// Share cards: one clear number per network, taken only from public/data/network.json
// (written by scripts/prepare-data.mjs from the daily snapshot). Nothing is estimated;
// a line that has no data behind it is left out.
import { readFileSync } from "node:fs";
import path from "node:path";

export type CardId = "bitcoin" | "tor" | "lightning" | "nostr";
export const CARD_IDS: CardId[] = ["bitcoin", "tor", "lightning", "nostr"];

export interface Card {
  id: CardId;
  network: string;
  color: string;
  /** The one number: providers needed to hold more than half. */
  n: number;
  headline: string;
  /** Supporting facts, each with its own date or source. */
  lines: string[];
  date: string;
  caption: string;
}

interface Net {
  nakamoto_infra: number;
}
interface Hist {
  date: string;
  bitcoin?: { ni: number };
  tor?: { ni: number };
}
interface Top {
  name: string;
  share: number;
}

export function fmtDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function weekAgo(history: Hist[], key: "bitcoin" | "tor", date: string): { ni: number; date: string } | null {
  const target = new Date(Date.parse(date + "T00:00:00Z") - 7 * 86_400_000).toISOString().slice(0, 10);
  // Exactly 7 days back, or the closest earlier snapshot within 2 days (the real date is shown).
  const floor = new Date(Date.parse(target + "T00:00:00Z") - 2 * 86_400_000).toISOString().slice(0, 10);
  const h = history.filter((x) => x.date <= target && x.date >= floor && x[key]).pop();
  const v = h?.[key]?.ni;
  return h === undefined || v === undefined ? null : { ni: v, date: h.date };
}

export function loadCards(): Card[] {
  const d = JSON.parse(readFileSync(path.join(process.cwd(), "public", "data", "network.json"), "utf-8"));
  const date: string = d.snapshot_date;
  const history: Hist[] = d.history ?? [];
  const out: Card[] = [];

  const add = (
    id: CardId,
    network: string,
    color: string,
    net: Net | undefined,
    what: string,
    extra: string[],
    cardDate: string,
  ) => {
    if (!net || typeof net.nakamoto_infra !== "number") return;
    const n = net.nakamoto_infra;
    const headline = `${n === 1 ? "hosting provider hosts" : "hosting providers host"} more than half of ${what}.`;
    out.push({
      id,
      network,
      color,
      n,
      headline,
      lines: extra,
      date: cardDate,
      caption: `${network}: ${n} hosting provider${n === 1 ? "" : "s"} host more than half of ${what} (data of ${fmtDate(cardDate)}). Daily, open data at nosinglepoint.com`,
    });
  };

  const trend = (key: "bitcoin" | "tor", now: number): string[] => {
    const w = weekAgo(history, key, date);
    if (!w) return [];
    if (w.ni === now) return [`Same as on ${fmtDate(w.date)}`];
    return [`On ${fmtDate(w.date)}: ${w.ni}`];
  };

  add("bitcoin", "Bitcoin", "#d9862f", d.bitcoin, "Bitcoin nodes with a visible host", trend("bitcoin", d.bitcoin?.nakamoto_infra), date);
  add("tor", "Tor", "#5b8ce6", d.tor, "Tor relays", trend("tor", d.tor?.nakamoto_infra), date);
  const topLine = (t: Top | undefined, unit: string) => (t ? [`Largest: ${t.name}, ${t.share}% of ${unit}`] : []);
  if (d.lightning) {
    add("lightning", "Lightning", "#d8729f", d.lightning, "Lightning nodes", topLine(d.lightning.top?.[0], "nodes"), d.lightning.date ?? date);
  }
  if (d.nostr) {
    add("nostr", "Nostr", "#2a9a7c", d.nostr, "Nostr relays", topLine(d.nostr.top?.[0], "relays"), d.nostr.date ?? date);
  }
  return out;
}
