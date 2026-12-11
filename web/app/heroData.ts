// Headline numbers for the first screen, read from the daily data file while the
// site is built, so they are in the HTML and show without JavaScript.
// Only what the first screen needs is passed on (not the whole data file).

import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface HeroData {
  snapshot_date: string;
  btcInfra: number;
  torInfra: number;
  btcNetwork: number;
  torNetwork: number;
}

export function loadHero(): HeroData | null {
  try {
    const d = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "network.json"), "utf8"));
    return {
      snapshot_date: d.snapshot_date,
      btcInfra: d.bitcoin.nakamoto_infra,
      torInfra: d.tor.nakamoto_infra,
      btcNetwork: d.bitcoin.nakamoto_network,
      torNetwork: d.tor.nakamoto_network,
    };
  } catch {
    return null;
  }
}
