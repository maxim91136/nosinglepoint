import { lookup } from "node:dns/promises";
import net from "node:net";

// Nostr relays that NIP-66 monitors saw online in the last hours. Monitors
// publish one kind-30166 event per relay they checked; its "d" tag is the
// relay URL. We take the union over several monitors, keep clearnet wss://
// relays, and resolve each host name to an IP for the ASN lookup.
// Relays behind a CDN resolve to the CDN's address; that is the provider the
// relay depends on, so it is counted as such.
export const MONITOR_RELAYS = ["wss://relay.nostr.watch", "wss://monitorlizard.nostr1.com", "wss://relaypag.es"];
const WINDOW_HOURS = 3;
const MONITOR_TIMEOUT_MS = 25_000;
const DNS_TIMEOUT_MS = 5_000;
const DNS_CONCURRENCY = 32;

interface NostrEvent {
  kind: number;
  tags: string[][];
}

/** Host names of clearnet relays named in kind-30166 events. Pure, so it can be tested. */
export function relayHosts(events: NostrEvent[]): string[] {
  const hosts = new Set<string>();
  for (const ev of events) {
    if (ev.kind !== 30166) continue;
    const d = ev.tags.find((t) => t[0] === "d")?.[1];
    if (!d) continue;
    const network = ev.tags.find((t) => t[0] === "n")?.[1];
    if (network && network !== "clearnet") continue;
    let url: URL;
    try {
      url = new URL(d);
    } catch {
      continue;
    }
    if (url.protocol !== "wss:" && url.protocol !== "ws:") continue;
    const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (!host || host.endsWith(".onion") || host.endsWith(".i2p") || host === "localhost") continue;
    if (net.isIP(host) && isPrivate(host)) continue;
    hosts.add(host);
  }
  return [...hosts].sort();
}

function isPrivate(ip: string): boolean {
  return /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|fc|fd|fe80)/i.test(ip);
}

/** Collects kind-30166 events from one monitor relay (best effort, ends at EOSE or timeout). */
function fromMonitor(url: string): Promise<NostrEvent[]> {
  return new Promise((resolve) => {
    const events: NostrEvent[] = [];
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      resolve(events);
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // already closed
      }
      resolve(events);
    };
    const timer = setTimeout(finish, MONITOR_TIMEOUT_MS);
    ws.addEventListener("open", () => {
      const since = Math.floor(Date.now() / 1000) - WINDOW_HOURS * 3600;
      ws.send(JSON.stringify(["REQ", "nsp", { kinds: [30166], since, limit: 20000 }]));
    });
    ws.addEventListener("message", (msg) => {
      try {
        const data = JSON.parse(String(msg.data)) as [string, string, NostrEvent?];
        if (data[0] === "EVENT" && data[2]) events.push(data[2]);
        else if (data[0] === "EOSE" || data[0] === "CLOSED") finish();
      } catch {
        // ignore malformed frames
      }
    });
    ws.addEventListener("error", finish);
    ws.addEventListener("close", finish);
  });
}

async function resolveHost(host: string): Promise<string | null> {
  if (net.isIP(host)) return host;
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), DNS_TIMEOUT_MS));
  const query = lookup(host)
    .then((r) => (isPrivate(r.address) ? null : r.address))
    .catch(() => null);
  return Promise.race([query, timeout]);
}

export interface NostrRelaysResult {
  /** Clearnet relays the monitors listed. */
  listed: number;
  /** One public IP per relay that resolved. */
  ips: string[];
  monitors: number;
}

export async function fetchNostrRelays(): Promise<NostrRelaysResult> {
  const perMonitor = await Promise.all(MONITOR_RELAYS.map(fromMonitor));
  const answering = perMonitor.filter((e) => e.length > 0).length;
  if (answering === 0) throw new Error("no NIP-66 monitor answered");
  const hosts = relayHosts(perMonitor.flat());

  const ips: string[] = [];
  for (let i = 0; i < hosts.length; i += DNS_CONCURRENCY) {
    const batch = await Promise.all(hosts.slice(i, i + DNS_CONCURRENCY).map(resolveHost));
    for (const ip of batch) if (ip) ips.push(ip);
  }
  return { listed: hosts.length, ips, monitors: answering };
}
