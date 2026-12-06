import { writeFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { nakamotoCoefficient, herfindahlIndex } from "./scoring.js";
import type { AsnInfo } from "./asnLookup.js";
import type { LightningSnapshot } from "./sources/lightning.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOTS_DIR = path.join(__dirname, "..", "..", "data", "snapshots");

interface NetworkSnapshot {
  network_name: string;
  metric_source: string;
  node_count?: number;
  relay_count?: number;
  nakamoto_network: number;
  nakamoto_infra: number;
  hhi_infra: number;
  asn_distribution: Record<string, number>;
  /** Set when the live source was unreachable: date of the data actually shown. */
  stale_since?: string;
}

export interface Snapshot {
  timestamp: string;
  bitcoin: NetworkSnapshot;
  tor: NetworkSnapshot;
  /** Since 2026-12: Lightning nodes per hosting provider (missing on days the source failed). */
  lightning?: LightningSnapshot;
  /** Since 2026-12: clearnet Nostr relays per hosting provider (missing on days the source failed). */
  nostr?: NostrSnapshot;
}

export interface NostrSnapshot {
  network_name: string;
  metric_source: string;
  /** Relays whose host name resolved to a public IP. */
  relay_count: number;
  /** Clearnet relays the NIP-66 monitors listed as online. */
  relays_listed: number;
  nakamoto_network: null;
  nakamoto_infra: number;
  hhi_infra: number;
  asn_distribution: Record<string, number>;
}

export function buildNostrSnapshot(input: { listed: number; ips: string[]; monitors: number }, asnByIp: Map<string, AsnInfo>): NostrSnapshot {
  const dist = asnDistribution(input.ips, asnByIp);
  return {
    network_name: "Nostr",
    metric_source: `NIP-66 monitors (${input.monitors})`,
    relay_count: Object.values(dist).reduce((a, b) => a + b, 0),
    relays_listed: input.listed,
    nakamoto_network: null,
    nakamoto_infra: nakamotoCoefficient(Object.values(dist)),
    hhi_infra: Math.round(herfindahlIndex(Object.values(dist))),
    asn_distribution: dist,
  };
}

/** Counts occurrences of each resolved ASN across a list of IPs (duplicates count once per occurrence). */
function asnDistribution(ips: string[], asnByIp: Map<string, AsnInfo>): Record<string, number> {
  const distribution: Record<string, number> = {};
  for (const ip of ips) {
    const asn = asnByIp.get(ip)?.asn;
    if (!asn) continue;
    distribution[asn] = (distribution[asn] ?? 0) + 1;
  }
  return distribution;
}

export function buildSnapshot(input: {
  bitcoin: { nodeCount: number; ips: string[]; poolBlockCounts: number[] };
  tor: { relayCount: number; ips: string[]; familyWeights: number[] };
  asnByIp: Map<string, AsnInfo>;
}): Snapshot {
  const bitcoinAsnDist = asnDistribution(input.bitcoin.ips, input.asnByIp);
  const torAsnDist = asnDistribution(input.tor.ips, input.asnByIp);

  return {
    timestamp: new Date().toISOString(),
    bitcoin: {
      network_name: "Bitcoin",
      metric_source: "bitnodes.io + mempool.space",
      node_count: input.bitcoin.nodeCount,
      nakamoto_network: nakamotoCoefficient(input.bitcoin.poolBlockCounts),
      nakamoto_infra: nakamotoCoefficient(Object.values(bitcoinAsnDist)),
      hhi_infra: Math.round(herfindahlIndex(Object.values(bitcoinAsnDist))),
      asn_distribution: bitcoinAsnDist,
    },
    tor: {
      network_name: "Tor",
      metric_source: "metrics.torproject.org",
      relay_count: input.tor.relayCount,
      nakamoto_network: nakamotoCoefficient(input.tor.familyWeights),
      nakamoto_infra: nakamotoCoefficient(Object.values(torAsnDist)),
      hhi_infra: Math.round(herfindahlIndex(Object.values(torAsnDist))),
      asn_distribution: torAsnDist,
    },
  };
}

export function writeSnapshot(snapshot: Snapshot): string {
  mkdirSync(SNAPSHOTS_DIR, { recursive: true });
  const dateStr = snapshot.timestamp.slice(0, 10); // YYYY-MM-DD
  const filePath = path.join(SNAPSHOTS_DIR, `${dateStr}.json`);
  writeFileSync(filePath, JSON.stringify(snapshot, null, 2) + "\n");
  return filePath;
}

/**
 * Last known Bitcoin node data, used only when bitnodes.io is unreachable.
 * Keeps the original stale_since if the latest snapshot is already a stand-in.
 */
export function latestBitcoinStandIn(): NetworkSnapshot | null {
  let files: string[];
  try {
    files = readdirSync(SNAPSHOTS_DIR).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return null;
  }
  const last = files[files.length - 1];
  if (!last) return null;
  const snap = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, last), "utf-8")) as Snapshot;
  return { ...snap.bitcoin, stale_since: snap.bitcoin.stale_since ?? snap.timestamp.slice(0, 10) };
}
