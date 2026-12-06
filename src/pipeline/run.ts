import { fetchBitcoinNodes } from "./sources/bitnodes.js";
import { fetchPoolShares } from "./sources/miningPools.js";
import { fetchTorRelays } from "./sources/onionoo.js";
import { fetchLightning } from "./sources/lightning.js";
import { fetchNostrRelays } from "./sources/nostr.js";
import { resolveAsns } from "./asnLookup.js";
import { buildSnapshot, buildNostrSnapshot, writeSnapshot, latestBitcoinStandIn } from "./snapshot.js";
import { computeRollingAverages, writeRollingAverages } from "./rollingAverage.js";
import { computeAsnLayout, writeAsnLayout } from "./layout.js";

async function main() {
  console.log("Fetching Bitcoin nodes, mining pools, and Tor relays...");
  const [bitcoinResult, poolShares, torRelays, lightning, nostr] = await Promise.all([
    fetchBitcoinNodes().catch((err) => {
      console.warn("bitnodes.io unreachable, using last known Bitcoin node data:", err);
      return null;
    }),
    fetchPoolShares(),
    fetchTorRelays(),
    // Optional third network: a failure here must never stop the daily run.
    fetchLightning().catch((err) => {
      console.warn("Lightning ISP ranking unavailable, skipping Lightning today:", err);
      return null;
    }),
    // Optional fourth network, same rule.
    fetchNostrRelays().catch((err) => {
      console.warn("Nostr relay list unavailable, skipping Nostr today:", err);
      return null;
    }),
  ]);
  const standIn = bitcoinResult ? null : latestBitcoinStandIn();
  if (!bitcoinResult && !standIn) throw new Error("bitnodes.io unreachable and no earlier snapshot exists");
  const bitcoinNodes = bitcoinResult ?? { nodeCount: standIn!.node_count ?? 0, ips: [] as string[] };
  console.log(
    `Bitcoin: ${bitcoinNodes.nodeCount} nodes${standIn ? " (stand-in, since " + standIn.stale_since + ")" : ""}, ${poolShares.length} pools. Tor: ${torRelays.relayCount} relays.`,
  );

  const allIps = [...bitcoinNodes.ips, ...torRelays.ips, ...(nostr?.ips ?? [])];
  console.log(`Resolving ASNs for ${new Set(allIps).size} unique IPs via Team Cymru...`);
  const asnByIp = await resolveAsns(allIps);
  console.log(`Resolved ${asnByIp.size} IPs to ASNs.`);

  const snapshot = buildSnapshot({
    bitcoin: {
      nodeCount: bitcoinNodes.nodeCount,
      ips: bitcoinNodes.ips,
      poolBlockCounts: poolShares.map((p) => p.blockCount),
    },
    tor: {
      relayCount: torRelays.relayCount,
      ips: torRelays.ips,
      familyWeights: torRelays.familyWeights,
    },
    asnByIp,
  });

  if (nostr) {
    snapshot.nostr = buildNostrSnapshot(nostr, asnByIp);
    console.log(`Nostr: ${snapshot.nostr.relay_count} of ${nostr.listed} relays resolved, Nakamoto ${snapshot.nostr.nakamoto_infra}.`);
  }

  if (lightning) {
    snapshot.lightning = lightning;
    console.log(`Lightning: ${lightning.node_count} clearnet nodes, Nakamoto ${lightning.nakamoto_infra}.`);
  }

  if (standIn) {
    // Mining-pool (network-level) score stays live; node-based fields carry over.
    snapshot.bitcoin = {
      ...snapshot.bitcoin,
      node_count: standIn.node_count,
      nakamoto_infra: standIn.nakamoto_infra,
      hhi_infra: standIn.hhi_infra,
      asn_distribution: standIn.asn_distribution,
      stale_since: standIn.stale_since,
    };
  }

  const filePath = writeSnapshot(snapshot);
  console.log(`Snapshot written to ${filePath}`);

  const rollingAverages = computeRollingAverages();
  const scoresPath = writeRollingAverages(rollingAverages);
  console.log(
    `Rolling averages (${rollingAverages.window_days}-day window) written to ${scoresPath}`,
  );

  const layout = computeAsnLayout();
  const layoutPath = writeAsnLayout(layout);
  console.log(`ASN sphere layout (${layout.asn_count} ASNs) written to ${layoutPath}`);
}

main().catch((err) => {
  console.error("Pipeline failed:", err);
  process.exitCode = 1;
});
