// Profiles of the hosting providers (ASNs) that matter most to Bitcoin and Tor
// together, built from the daily snapshots. Pure functions, tested in
// tests/hosts.test.mjs at the repo root.
//
// Shares are of Bitcoin nodes with a visible host and of all Tor relays.
// Days with carried-over Bitcoin data have no Bitcoin share (null).

export const HOST_LIMIT = 40;

const round2 = (n) => Math.round(n * 100) / 100;

function total(dist) {
  return Object.values(dist).reduce((a, b) => a + b, 0);
}

/** Providers still needed, after `asn` is gone, to take out more than half of the original. */
function moreToHalf(dist, asn) {
  const all = total(dist);
  let gone = dist[asn] ?? 0;
  let k = 0;
  for (const c of Object.entries(dist)
    .filter(([a]) => a !== asn)
    .map(([, c]) => c)
    .sort((a, b) => b - a)) {
    if (gone > all / 2) break;
    gone += c;
    k += 1;
  }
  return k;
}

function rankOf(dist, asn) {
  const mine = dist[asn] ?? 0;
  if (mine <= 0) return null;
  return 1 + Object.values(dist).filter((c) => c > mine).length;
}

/**
 * @param {{ date: string, bitcoin: { stale?: boolean, dist: Record<string, number> }, tor: { dist: Record<string, number> } }[]} days oldest first
 * @param {(asn: string) => { name: string, country: string, category: string }} info
 * @param {number} [limit]
 */
export function buildHosts(days, info, limit = HOST_LIMIT) {
  if (days.length === 0) return [];
  // Latest day with fresh Bitcoin data, for the Bitcoin side of "today".
  let lastFresh = days.length - 1;
  while (lastFresh > 0 && days[lastFresh].bitcoin.stale) lastFresh -= 1;
  const btcDist = days[lastFresh].bitcoin.dist;
  const torDist = days[days.length - 1].tor.dist;
  const btcTotal = total(btcDist);
  const torTotal = total(torDist);

  const asns = new Set([...Object.keys(btcDist), ...Object.keys(torDist)]);
  const ranked = [...asns]
    .map((asn) => {
      const b = btcDist[asn] ?? 0;
      const t = torDist[asn] ?? 0;
      return { asn, weight: (btcTotal ? b / btcTotal : 0) + (torTotal ? t / torTotal : 0) };
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit);

  return ranked.map(({ asn }, i) => {
    const b = btcDist[asn] ?? 0;
    const t = torDist[asn] ?? 0;
    const meta = info(asn);
    return {
      asn,
      slug: asn.toLowerCase(),
      rank: i + 1,
      name: meta.name,
      country: meta.country,
      category: meta.category,
      bitcoin: {
        count: b,
        share: btcTotal ? round2((b / btcTotal) * 100) : 0,
        rank: rankOf(btcDist, asn),
        moreToHalf: moreToHalf(btcDist, asn),
        before: moreToHalf(btcDist, "\u0000"),
        asOf: days[lastFresh].date,
      },
      tor: {
        count: t,
        share: torTotal ? round2((t / torTotal) * 100) : 0,
        rank: rankOf(torDist, asn),
        moreToHalf: moreToHalf(torDist, asn),
        before: moreToHalf(torDist, "\u0000"),
        asOf: days[days.length - 1].date,
      },
      series: days.map((d) => {
        const bt = total(d.bitcoin.dist);
        const tt = total(d.tor.dist);
        return {
          date: d.date,
          bitcoin: d.bitcoin.stale || !bt ? null : round2(((d.bitcoin.dist[asn] ?? 0) / bt) * 100),
          tor: tt ? round2(((d.tor.dist[asn] ?? 0) / tt) * 100) : null,
        };
      }),
    };
  });
}
