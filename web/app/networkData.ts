// Shared shape of public/data/network.json (see scripts/prepare-data.mjs),
// used by the scene, the score table, and the page that fetches it once.

export type Side = "bitcoin" | "tor";

export interface NetworkNode {
  asn: string;
  category: string;
  providerName: string | null;
  /** Registered AS name, fallback label when providerName is null. */
  asName?: string | null;
  country: string;
  x: number;
  y: number;
  z: number;
  bitcoinCount: number;
  torCount: number;
  /** Lightning nodes and channel capacity (sats) at this provider; 0 if none or no data. */
  lightningNodes?: number;
  lightningCapacity?: number;
  /** Nostr relays at this provider. */
  nostrRelays?: number;
}

/** A provider drawn as a root between clusters: it carries at least two networks. */
export interface SceneLink {
  asn: string;
  networks: number;
  weight: number;
}

export interface Connection {
  asn: string;
  dominance: number;
}

export interface NetworkStats {
  nakamoto_network: number;
  nakamoto_infra: number;
  hhi_infra: number;
}

export interface RollingAverageStats {
  avg_nakamoto_network: number;
  avg_nakamoto_infra: number;
  avg_hhi_infra: number;
}

/** One day of headline numbers (see scripts/prepare-data.mjs). */
export interface HistoryPoint {
  /** Nodes (Bitcoin) or relays (Tor). */
  count: number;
  /** Nakamoto coefficient, network level. */
  nn: number;
  /** Nakamoto coefficient, infrastructure level (ASNs). */
  ni: number;
  /** Herfindahl-Hirschman Index over ASNs, 0-10000. */
  hhi: number;
  /** Node data carried over because the source was unreachable. */
  stale?: boolean;
  /** Nakamoto coefficient by country (country each provider is registered in). */
  nc?: number;
}

export interface HistoryDay {
  date: string;
  bitcoin: HistoryPoint;
  tor: HistoryPoint;
  /** Only on days since Lightning was added; nc here is the capacity Nakamoto. */
  lightning?: Omit<HistoryPoint, "nn">;
  nostr?: Omit<HistoryPoint, "nn" | "nc">;
}

export interface NostrSummary {
  date: string;
  relay_count: number;
  relays_listed: number;
  nakamoto_infra: number;
  hhi_infra: number;
  providers: number;
  countries: { nakamoto: number; countries: number; top: { cc: string; count: number; share: number }[] };
  top: { asn: string; name: string; relays: number; share: number; bitcoinNodes: number; torRelays: number }[];
}

export interface LightningSummary {
  date: string;
  node_count: number;
  nakamoto_infra: number;
  hhi_infra: number;
  nakamoto_capacity: number;
  tor_capacity_share: number;
  providers: number;
  top: {
    asn: string;
    name: string;
    nodes: number;
    share: number;
    capacityShare: number;
    bitcoinNodes: number;
    torRelays: number;
  }[];
}

/** Hand-written product news from data/neu.json. */
export interface SiteNews {
  date: string;
  title: string;
  titleDe: string;
  link: string;
  text: string;
  textDe: string;
}

/** A notable day-to-day change (see scripts/events.mjs). */
export interface NetworkEvent {
  date: string;
  network: Side;
  kind: string;
  tone: "better" | "worse" | "neutral";
  title: string;
  titleDe?: string;
}

export interface CountrySide {
  nakamoto: number;
  hhi: number;
  countries: number;
  top: { cc: string; count: number; share: number }[];
  asOf: string;
}

export interface NetworkData {
  generated_at: string;
  snapshot_date: string;
  bitcoin: NetworkStats & { node_count: number; resolved_count?: number; stale_since?: string | null };
  tor: NetworkStats & { relay_count: number };
  nodes: NetworkNode[];
  connections: Connection[];
  history?: HistoryDay[];
  events?: NetworkEvent[];
  news?: SiteNews[];
  /** Providers with their own page under /hosts/<slug>. */
  hostSlugs?: string[];
  links?: SceneLink[];
  sceneTotals?: { lightningNodes: number; lightningCapacity: number; nostrRelays: number };
  countries?: { bitcoin: CountrySide; tor: CountrySide };
  lightning?: LightningSummary | null;
  nostr?: NostrSummary | null;
  rollingAverage: {
    window_days: number;
    bitcoin: RollingAverageStats;
    tor: RollingAverageStats;
  };
}
