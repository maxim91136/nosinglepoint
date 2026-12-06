// Country level: which countries the hosting providers of Bitcoin nodes and
// Tor relays are registered in. Pure functions, tested in
// tests/countries.test.mjs at the repo root.
//
// Each provider (ASN) is counted in one country: the country most of its
// resolved IP addresses are registered in (Team Cymru). Providers with no
// known country ("??") are left out.

/** Sums an ASN -> count distribution into country -> count. */
export function byCountry(dist, countryOf) {
  const out = {};
  for (const [asn, c] of Object.entries(dist)) {
    const cc = countryOf(asn);
    if (!cc || cc === "??") continue;
    out[cc] = (out[cc] ?? 0) + c;
  }
  return out;
}

/** Fewest countries that together hold more than half. */
export function nakamoto(dist) {
  const values = Object.values(dist).sort((a, b) => b - a);
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  let acc = 0;
  let k = 0;
  for (const v of values) {
    acc += v;
    k += 1;
    if (acc > total / 2) break;
  }
  return k;
}

/** HHI on the 0-10000 scale. */
export function hhi(dist) {
  const values = Object.values(dist);
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  return Math.round(values.reduce((acc, v) => acc + ((v / total) * 100) ** 2, 0));
}

/** Summary for one network on one day. */
export function countrySummary(dist, countryOf, top = 10) {
  const c = byCountry(dist, countryOf);
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  return {
    nakamoto: nakamoto(c),
    hhi: hhi(c),
    countries: Object.keys(c).length,
    top: Object.entries(c)
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([cc, count]) => ({ cc, count, share: total > 0 ? Math.round((count / total) * 1000) / 10 : 0 })),
  };
}
