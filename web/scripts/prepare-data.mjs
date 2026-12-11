// Runs before every `next build`/`next dev` (see package.json "prebuild").
// Joins the latest daily snapshot with the deterministic ASN sphere layout
// into a single static JSON file the client fetches at runtime.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { detectEvents } from "./events.mjs";
import { buildReports, monthLabel } from "./reports.mjs";
import { buildHosts } from "./hosts.mjs";
import { countrySummary, byCountry, nakamoto as countryNakamoto } from "./countries.mjs";
import { badgeSvg, cardSvg } from "./badges.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const SNAPSHOTS_DIR = path.join(ROOT, "data", "snapshots");
const LAYOUT_PATH = path.join(ROOT, "data", "layout", "asn-positions.json");
const SCORES_PATH = path.join(ROOT, "data", "scores", "latest.json");
const OUT_DIR = path.join(import.meta.dirname, "..", "public", "data");
const OUT_PATH = path.join(OUT_DIR, "network.json");

function latestSnapshotFile() {
  const files = readdirSync(SNAPSHOTS_DIR).filter((f) => f.endsWith(".json"));
  if (files.length === 0) {
    throw new Error("No snapshots in data/snapshots — run `npm run pipeline` at the repo root first");
  }
  files.sort();
  return files[files.length - 1];
}

const snapshotFile = latestSnapshotFile();
const snapshot = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, snapshotFile), "utf-8"));
const layout = JSON.parse(readFileSync(LAYOUT_PATH, "utf-8"));
const rollingAverages = JSON.parse(readFileSync(SCORES_PATH, "utf-8"));

// Registered AS names from the IP -> ASN cache, as a readable fallback for
// ASNs outside the curated provider list ("HETZNER-AS - Hetzner Online GmbH, DE"
// becomes "Hetzner Online GmbH").
const ASN_CACHE_PATH = path.join(ROOT, "data", "asn-cache.json");
const asNameByAsn = new Map();
for (const info of Object.values(JSON.parse(readFileSync(ASN_CACHE_PATH, "utf-8")))) {
  if (!info.asName || asNameByAsn.has(info.asn)) continue;
  const afterDash = info.asName.includes(" - ") ? info.asName.split(" - ").slice(1).join(" - ") : info.asName;
  const name = afterDash.replace(/,\s*[A-Z]{2}$/, "").trim();
  if (name) asNameByAsn.set(info.asn, name);
}

const positionByAsn = new Map(layout.positions.map((p) => [p.asn, p]));
const countryOf = (asn) => positionByAsn.get(asn)?.country ?? "??";
const hostName = (asn) => positionByAsn.get(asn)?.providerName ?? asNameByAsn.get(asn) ?? asn;

// Lightning and Nostr from the latest snapshot that has them (a source can fail on a day).
const latestWith = (key) => {
  for (const f of readdirSync(SNAPSHOTS_DIR).filter((x) => x.endsWith(".json")).sort().reverse()) {
    const v = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, f), "utf-8"))[key];
    if (v) return v;
  }
  return null;
};
const lnSnap = latestWith("lightning");
const nostrSnap = latestWith("nostr");
const lnNodes = lnSnap?.asn_distribution ?? {};
const lnCapacity = lnSnap?.capacity_distribution ?? {};
const nostrRelays = nostrSnap?.asn_distribution ?? {};
const lnCapacityTotal = Object.values(lnCapacity).reduce((a, b) => a + b, 0);

const asns = new Set([
  ...Object.keys(snapshot.bitcoin.asn_distribution),
  ...Object.keys(snapshot.tor.asn_distribution),
  ...Object.keys(lnNodes),
  ...Object.keys(nostrRelays),
]);

const nodes = [...asns]
  .map((asn) => {
    const position = positionByAsn.get(asn);
    if (!position) return null; // layout not yet regenerated for this ASN
    return {
      asn,
      category: position.category,
      providerName: position.providerName,
      asName: asNameByAsn.get(asn) ?? null,
      country: position.country,
      x: position.x,
      y: position.y,
      z: position.z,
      bitcoinCount: snapshot.bitcoin.asn_distribution[asn] ?? 0,
      torCount: snapshot.tor.asn_distribution[asn] ?? 0,
      lightningNodes: lnNodes[asn] ?? 0,
      lightningCapacity: lnCapacity[asn] ?? 0,
      nostrRelays: nostrRelays[asn] ?? 0,
    };
  })
  .filter((n) => n !== null);

// Providers that carry at least two of the four networks, ranked by their
// summed share (Lightning by channel capacity). The 3D scene draws these as
// roots between the clusters; a short list keeps it readable.
const TOP_LINKS = 20;
const shareSum = (n) =>
  n.bitcoinCount / snapshot.bitcoin.node_count +
  n.torCount / snapshot.tor.relay_count +
  (lnCapacityTotal ? n.lightningCapacity / lnCapacityTotal : 0) +
  (nostrSnap ? n.nostrRelays / nostrSnap.relay_count : 0);
const links = nodes
  .map((n) => ({
    asn: n.asn,
    networks: [n.bitcoinCount, n.torCount, n.lightningCapacity, n.nostrRelays].filter((c) => c > 0).length,
    weight: shareSum(n),
  }))
  .filter((l) => l.networks >= 2)
  .sort((a, b) => b.weight - a.weight)
  .slice(0, TOP_LINKS);

// Cross-layer highlight: ASNs present in both networks, ranked by combined
// dominance (their share of Bitcoin nodes plus their share of Tor relays).
// Only the top N are surfaced as connections — with 410+ overlapping ASNs
// in a typical snapshot, drawing all of them would be a hairball; the
// point is to highlight the infrastructure that matters, not enumerate
// every incidental overlap.
const TOP_CONNECTIONS = 50;

const connections = nodes
  .filter((n) => n.bitcoinCount > 0 && n.torCount > 0)
  .map((n) => ({
    asn: n.asn,
    dominance: n.bitcoinCount / snapshot.bitcoin.node_count + n.torCount / snapshot.tor.relay_count,
  }))
  .sort((a, b) => b.dominance - a.dominance)
  .slice(0, TOP_CONNECTIONS);

// Daily history of the headline numbers, oldest first, for the trend section.
// One small row per snapshot (~100 bytes), so the full archive stays cheap.
const history = readdirSync(SNAPSHOTS_DIR)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => {
    const s = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, f), "utf-8"));
    const row = (n, count) => {
      // Largest hosting provider that day, by readable name.
      let topAsn = null;
      let topCount = 0;
      let sum = 0;
      for (const [asn, c] of Object.entries(n.asn_distribution)) {
        sum += c;
        if (c > topCount) {
          topCount = c;
          topAsn = asn;
        }
      }
      return {
      count,
      nn: n.nakamoto_network,
      ni: n.nakamoto_infra,
      hhi: Math.round(n.hhi_infra),
      stale: n.stale_since ? true : undefined,
      top: topAsn ? hostName(topAsn) : undefined,
      topShare: sum > 0 ? Math.round((topCount / sum) * 1000) / 10 : undefined,
      dist: n.asn_distribution,
      nc: countryNakamoto(byCountry(n.asn_distribution, countryOf)),
      };
    };
    return {
      date: f.replace(".json", ""),
      bitcoin: row(s.bitcoin, s.bitcoin.node_count),
      tor: row(s.tor, s.tor.relay_count),
      ...(s.nostr ? { nostr: { count: s.nostr.relay_count, ni: s.nostr.nakamoto_infra, hhi: s.nostr.hhi_infra } } : {}),
      ...(s.lightning
        ? { lightning: { count: s.lightning.node_count, ni: s.lightning.nakamoto_infra, hhi: s.lightning.hhi_infra, nc: s.lightning.nakamoto_capacity } }
        : {}),
    };
  });

const allEvents = detectEvents(history);
const events = allEvents.slice(0, 60);
// Hand-written product news (data/neu.json): date, title, link, one sentence. Feeds the site block and the Atom feed.
const news = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "..", "data", "neu.json"), "utf-8"))
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 20);
const reports = buildReports(history, hostName, allEvents, snapshotFile.replace(".json", ""));
const hosts = buildHosts(history, (asn) => ({
  name: hostName(asn),
  country: positionByAsn.get(asn)?.country ?? "??",
  category: positionByAsn.get(asn)?.category ?? "Unknown",
}));

// Lightning (third network, since December 2026): latest snapshot that has it.
function lightningSummary() {
  const files = readdirSync(SNAPSHOTS_DIR).filter((f) => f.endsWith(".json")).sort().reverse();
  for (const f of files) {
    const l = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, f), "utf-8")).lightning;
    if (!l) continue;
    const capTotal = Object.values(l.capacity_distribution).reduce((a, b) => a + b, 0);
    const top = Object.entries(l.asn_distribution)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([asn, nodes]) => {
        // A provider group (e.g. Amazon) can span several ASNs; count Bitcoin and Tor on all of them.
        const group = l.asn_groups?.[asn] ?? [asn];
        const sum = (dist) => group.reduce((acc, a) => acc + (dist[a] ?? 0), 0);
        const node = { b: sum(snapshot.bitcoin.asn_distribution), t: sum(snapshot.tor.asn_distribution) };
        return {
          asn,
          name: l.asn_names[asn] ?? hostName(asn),
          nodes,
          share: Math.round((nodes / l.node_count) * 1000) / 10,
          capacityShare: capTotal > 0 ? Math.round(((l.capacity_distribution[asn] ?? 0) / capTotal) * 1000) / 10 : 0,
          bitcoinNodes: node.b,
          torRelays: node.t,
        };
      });
    return {
      date: f.replace(".json", ""),
      node_count: l.node_count,
      nakamoto_infra: l.nakamoto_infra,
      hhi_infra: l.hhi_infra,
      nakamoto_capacity: l.nakamoto_capacity,
      tor_capacity_share: l.tor_capacity_share,
      providers: Object.keys(l.asn_distribution).length,
      top,
    };
  }
  return null;
}

// Nostr relays (fourth network, since December 2026): latest snapshot that has them.
function nostrSummary() {
  const files = readdirSync(SNAPSHOTS_DIR).filter((f) => f.endsWith(".json")).sort().reverse();
  for (const f of files) {
    const n = JSON.parse(readFileSync(path.join(SNAPSHOTS_DIR, f), "utf-8")).nostr;
    if (!n) continue;
    return {
      date: f.replace(".json", ""),
      relay_count: n.relay_count,
      relays_listed: n.relays_listed,
      nakamoto_infra: n.nakamoto_infra,
      hhi_infra: n.hhi_infra,
      providers: Object.keys(n.asn_distribution).length,
      countries: countrySummary(n.asn_distribution, countryOf, 3),
      top: Object.entries(n.asn_distribution)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([asn, relays]) => ({
          asn,
          name: hostName(asn),
          relays,
          share: Math.round((relays / n.relay_count) * 1000) / 10,
          bitcoinNodes: snapshot.bitcoin.asn_distribution[asn] ?? 0,
          torRelays: snapshot.tor.asn_distribution[asn] ?? 0,
        })),
    };
  }
  return null;
}

const output = {
  generated_at: new Date().toISOString(),
  snapshot_date: snapshotFile.replace(".json", ""),
  bitcoin: {
    node_count: snapshot.bitcoin.node_count,
    // Nodes with a public IP that resolved to an ASN (the rest are onion/I2P/CJDNS).
    resolved_count: Object.values(snapshot.bitcoin.asn_distribution).reduce((a, b) => a + b, 0),
    stale_since: snapshot.bitcoin.stale_since ?? null,
    nakamoto_network: snapshot.bitcoin.nakamoto_network,
    nakamoto_infra: snapshot.bitcoin.nakamoto_infra,
    hhi_infra: snapshot.bitcoin.hhi_infra,
  },
  tor: {
    relay_count: snapshot.tor.relay_count,
    nakamoto_network: snapshot.tor.nakamoto_network,
    nakamoto_infra: snapshot.tor.nakamoto_infra,
    hhi_infra: snapshot.tor.hhi_infra,
  },
  nodes,
  connections,
  history: history.map(({ date, bitcoin, tor }) => ({
    date,
    bitcoin: { ...bitcoin, top: undefined, topShare: undefined, dist: undefined },
    tor: { ...tor, top: undefined, topShare: undefined, dist: undefined },
  })),
  events,
  news,
  hostSlugs: hosts.map((h) => h.slug),
  links,
  sceneTotals: {
    lightningNodes: lnSnap?.node_count ?? 0,
    lightningCapacity: lnCapacityTotal,
    nostrRelays: nostrSnap?.relay_count ?? 0,
  },
  // Country level. Bitcoin uses the last day with fresh node data.
  lightning: lightningSummary(),
  nostr: nostrSummary(),
  countries: {
    bitcoin: {
      ...countrySummary(([...history].reverse().find((d) => !d.bitcoin.stale) ?? history.at(-1)).bitcoin.dist, countryOf),
      asOf: ([...history].reverse().find((d) => !d.bitcoin.stale) ?? history.at(-1)).date,
    },
    tor: { ...countrySummary(history.at(-1).tor.dist, countryOf), asOf: history.at(-1).date },
  },
  rollingAverage: {
    window_days: rollingAverages.window_days,
    bitcoin: {
      avg_nakamoto_network: rollingAverages.bitcoin.avg_nakamoto_network,
      avg_nakamoto_infra: rollingAverages.bitcoin.avg_nakamoto_infra,
      avg_hhi_infra: rollingAverages.bitcoin.avg_hhi_infra,
    },
    tor: {
      avg_nakamoto_network: rollingAverages.tor.avg_nakamoto_network,
      avg_nakamoto_infra: rollingAverages.tor.avg_nakamoto_infra,
      avg_hhi_infra: rollingAverages.tor.avg_hhi_infra,
    },
  },
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(output));
console.log(`Wrote ${nodes.length} nodes from ${snapshotFile} to ${OUT_PATH}`);

// Atom feed of the same events, so people can follow changes without visiting.
const SITE = "https://nosinglepoint.com";
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Monthly reports: open data file for the /reports pages, plus sitemap entries.
writeFileSync(path.join(OUT_DIR, "reports.json"), JSON.stringify(reports));
writeFileSync(path.join(OUT_DIR, "hosts.json"), JSON.stringify(hosts));
const sitemapUrls = [
  "/",
  "/en",
  "/guide",
  "/guide/en",
  "/reports",
  ...reports.map((r) => `/reports/${r.month}`),
  "/hosts",
  ...hosts.map((h) => `/hosts/${h.slug}`),
  "/embed",
  "/share",
  "/privacy",
  "/datenschutz",
];
writeFileSync(
  path.join(import.meta.dirname, "..", "public", "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>https://nosinglepoint.com${u}</loc></url>`).join("\n")}
</urlset>
`,
);
console.log(`Wrote ${reports.length} monthly reports, ${hosts.length} host profiles`);

const reportEntries = reports.slice(0, 12).map(
  (r) => `  <entry>
    <id>tag:nosinglepoint.com,${r.to}:report-${r.month}</id>
    <title>${esc(`State of the networks: ${monthLabel(r.month)}`)}</title>
    <updated>${r.to}T23:59:00Z</updated>
    <link href="${SITE}/reports/${r.month}"/>
    <summary>${esc(r.summary.join(" "))}</summary>
  </entry>`,
);
const newsEntries = news.map(
  (n, i) => `  <entry>
    <id>${esc(`tag:nosinglepoint.com,${n.date}:news-${i}`)}</id>
    <title>${esc(n.title)}</title>
    <updated>${n.date}T12:00:00Z</updated>
    <link href="${SITE}${n.link === "/" ? "/en" : n.link}"/>
    <summary>${esc(n.text)}</summary>
  </entry>`,
);
const feedEntries = events.slice(0, 30).map((e, i) => {
  return `  <entry>
    <id>${esc(`tag:nosinglepoint.com,${e.date}:${e.network}-${e.kind}`)}</id>
    <title>${esc(e.title)}</title>
    <updated>${e.date}T12:00:00Z</updated>
    <link href="${SITE}/en#events"/>
    <summary>${esc(e.title)}</summary>
  </entry>`;
});
const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>NoSinglePoint: changes in Bitcoin, Tor, Lightning and Nostr decentralization</title>
  <subtitle>Notable day-to-day changes in how concentrated Bitcoin and Tor are, plus monthly reports, from daily snapshots.</subtitle>
  <id>${SITE}/</id>
  <link href="${SITE}/"/>
  <link rel="self" href="${SITE}/feed.xml"/>
  <updated>${(events[0]?.date ?? snapshotFile.replace(".json", ""))}T12:00:00Z</updated>
  <author><name>NoSinglePoint</name></author>
${[...newsEntries, ...reportEntries, ...feedEntries].join("\n")}
</feed>
`;
writeFileSync(path.join(import.meta.dirname, "..", "public", "feed.xml"), feed);
console.log(`Wrote ${events.length} events, feed with ${feedEntries.length} entries`);

// Embeddable badges (see /embed): rebuilt with every deploy, so they always show the latest day.
const BADGE_DIR = path.join(import.meta.dirname, "..", "public", "badge");
mkdirSync(BADGE_DIR, { recursive: true });
const badgeDate = new Date(output.snapshot_date + "T00:00:00Z").toLocaleDateString("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const badgeSets = [
  { id: "bitcoin", network: "Bitcoin", n: output.bitcoin.nakamoto_infra, color: "#d9862f", unit: "nodes" },
  { id: "tor", network: "Tor", n: output.tor.nakamoto_infra, color: "#5b8ce6", unit: "relays" },
  ...(output.lightning
    ? [{ id: "lightning", network: "Lightning", n: output.lightning.nakamoto_capacity, color: "#d8729f", unit: "channel capacity" }]
    : []),
  ...(output.nostr ? [{ id: "nostr", network: "Nostr", n: output.nostr.nakamoto_infra, color: "#2a9a7c", unit: "relays" }] : []),
];
for (const b of badgeSets) {
  const what = b.unit === "channel capacity" ? "of the channel capacity" : `of the ${b.unit}`;
  writeFileSync(
    path.join(BADGE_DIR, `${b.id}.svg`),
    badgeSvg({
      label: `${b.network} hosting`,
      value: `${b.n} providers hold half`,
      color: b.color,
      title: `${b.network}: ${b.n} hosting providers hold more than half ${what} (NoSinglePoint, ${badgeDate})`,
    }),
  );
  writeFileSync(
    path.join(BADGE_DIR, `${b.id}-card.svg`),
    cardSvg({
      network: `${b.network} hosting`,
      number: String(b.n),
      line: `hosting providers hold|more than half ${what}`,
      date: badgeDate,
      color: b.color,
    }),
  );
}
console.log(`Wrote ${badgeSets.length} badges`);
