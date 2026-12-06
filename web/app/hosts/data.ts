// Build-time access to public/data/hosts.json (written by scripts/prepare-data.mjs).
import { readFileSync } from "node:fs";
import path from "node:path";

export interface HostSide {
  count: number;
  share: number;
  rank: number | null;
  moreToHalf: number;
  before: number;
  asOf: string;
}

export interface Host {
  asn: string;
  slug: string;
  rank: number;
  name: string;
  country: string;
  category: string;
  bitcoin: HostSide;
  tor: HostSide;
  series: { date: string; bitcoin: number | null; tor: number | null }[];
}

export function loadHosts(): Host[] {
  return JSON.parse(readFileSync(path.join(process.cwd(), "public", "data", "hosts.json"), "utf-8")) as Host[];
}

export function fmtShare(n: number): string {
  return `${n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 2 : 1 })}%`;
}
