import { nakamotoCoefficient, herfindahlIndex } from "../scoring.js";

// Lightning nodes per hosting provider, as published by mempool.space.
// Only clearnet nodes with a known provider are counted; Tor-only nodes have
// no visible host (their capacity share is reported separately).
const ISP_RANKING_URL = "https://mempool.space/api/v1/lightning/nodes/isp-ranking";

/** One row: [ASNs comma-separated, provider name, capacity in sats, channels, nodes]. */
type IspRow = [string, string, number, number, number];

interface IspRankingResponse {
  clearnetCapacity: number;
  torCapacity: number;
  unknownCapacity: number;
  ispRanking: IspRow[];
}

export interface LightningSnapshot {
  network_name: string;
  metric_source: string;
  /** Clearnet nodes with a known hosting provider. */
  node_count: number;
  /** Lightning has no single protocol-level operator measure; the capacity view stands in. */
  nakamoto_network: number | null;
  nakamoto_infra: number;
  hhi_infra: number;
  /** Fewest providers holding more than half of the channel capacity on clearnet nodes. */
  nakamoto_capacity: number;
  /** Share of all public capacity on Tor-only nodes (no visible host), in percent. */
  tor_capacity_share: number;
  asn_distribution: Record<string, number>;
  capacity_distribution: Record<string, number>;
  /** Provider names as mempool.space groups them, keyed by the first ASN. */
  asn_names: Record<string, string>;
  /** All ASNs of a provider group with more than one, keyed by the first ASN. */
  asn_groups: Record<string, string[]>;
}

/** Turns the mempool.space ISP ranking into a snapshot entry. Pure, so it can be tested. */
export function parseIspRanking(body: IspRankingResponse): LightningSnapshot {
  const nodes: Record<string, number> = {};
  const capacity: Record<string, number> = {};
  const names: Record<string, string> = {};
  const groups: Record<string, string[]> = {};
  for (const [asns, name, cap, , count] of body.ispRanking) {
    const all = asns.split(",").map((a) => a.trim()).filter((a) => /^\d+$/.test(a));
    const first = all[0];
    if (!first) continue;
    const asn = `AS${first}`;
    if (all.length > 1) groups[asn] = all.map((a) => `AS${a}`);
    nodes[asn] = (nodes[asn] ?? 0) + count;
    capacity[asn] = (capacity[asn] ?? 0) + cap;
    names[asn] = name;
  }
  const nodeValues = Object.values(nodes);
  const total = body.clearnetCapacity + body.torCapacity + body.unknownCapacity;
  return {
    network_name: "Lightning",
    metric_source: "mempool.space",
    node_count: nodeValues.reduce((a, b) => a + b, 0),
    nakamoto_network: null,
    nakamoto_infra: nakamotoCoefficient(nodeValues),
    hhi_infra: Math.round(herfindahlIndex(nodeValues)),
    nakamoto_capacity: nakamotoCoefficient(Object.values(capacity)),
    tor_capacity_share: total > 0 ? Math.round((body.torCapacity / total) * 1000) / 10 : 0,
    asn_distribution: nodes,
    capacity_distribution: capacity,
    asn_names: names,
    asn_groups: groups,
  };
}

export async function fetchLightning(): Promise<LightningSnapshot> {
  const res = await fetch(ISP_RANKING_URL);
  if (!res.ok) {
    throw new Error(`mempool.space Lightning ISP ranking failed: ${res.status} ${res.statusText}`);
  }
  return parseIspRanking((await res.json()) as IspRankingResponse);
}
