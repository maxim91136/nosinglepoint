# NoSinglePoint

**[nosinglepoint.com](https://nosinglepoint.com)**

How centralized are the networks we call decentralized? NoSinglePoint measures every day how few hosting providers (ASNs) and countries run Bitcoin nodes, Tor relays, Lightning nodes and Nostr relays. Data-driven, with transparent, mathematically grounded scores per network. No opinion, just data.

The thesis behind it: networks that look independent share a surprising amount of physical infrastructure underneath. The same company often hosts Bitcoin nodes, Tor relays, Lightning nodes and Nostr relays at once.

## What it measures

- **Network level** (Bitcoin: mining pools by block share; Tor: mutual relay families). How many entities would you need to control to break the protocol's own consensus?
- **Hosting level**: how many distinct hosting providers would you need to take down to remove more than half of the nodes or relays? For Lightning also by channel capacity.
- **Country level**: how few countries host more than half of each network (each provider counted in the country most of its IP addresses are registered in).

Each Nakamoto coefficient comes with a Herfindahl-Hirschman Index (0 = maximally distributed, 10,000 = single provider) and, for Bitcoin and Tor, a 7-day rolling average.

## What is on the site

- **Home**: today's scores, countries, Lightning, Nostr, a "what changed" ticker, an outage simulator ("what if a provider goes down?", shareable links) and trend charts for every day since August 2026, plus a 3D map of all four networks by provider. Sections fold on phones.
- **`/guide` (German), `/guide/en`**: a two-minute beginner guide.
- **`/reports`**: a monthly "State of the networks" report, built automatically once a month is over.
- **`/hosts`**: a page for each of the 40 providers that matter most to Bitcoin and Tor together.
- **`/embed`**: daily-updated SVG badges and cards to embed elsewhere (`/badge/<network>.svg`).
- **`/feed.xml`**: Atom feed of notable changes and monthly reports.
- **`/privacy`, `/datenschutz`**: what the site does with data (no cookies, no tracking, nothing stored in the browser).
- **Open data**: `/data/network.json`, `/data/reports.json`, `/data/hosts.json`.

## Architecture

Two independent pieces in one repo:

- **`src/pipeline/`**: a TypeScript/Node data pipeline (no framework) that fetches raw node/relay data, resolves every IP to an ASN, computes the scores and writes daily JSON snapshots. Runs on a GitHub Actions cron.
- **`web/`**: a Next.js static-export frontend (React Three Fiber scene, plain CSS with design tokens in `web/app/globals.css`) that reads the pipeline's output and deploys to Cloudflare Pages on every push.

The frontend never talks to a live API: it is fully static, rebuilt from whatever the pipeline last committed to `data/`. Lightning and Nostr are optional in each snapshot; if one of those sources fails, that network is skipped for the day and everything else runs as usual.

## Running the pipeline

```bash
npm install
npm run pipeline
```

Writes a snapshot to `data/snapshots/YYYY-MM-DD.json`, a deterministic ASN sphere layout to `data/layout/asn-positions.json`, and a 7-day rolling average to `data/scores/latest.json`. ASN lookups are cached in `data/asn-cache.json`; repeated runs only re-query new IPs. A GitHub Actions workflow (`.github/workflows/pipeline.yml`) runs this daily and commits the result.

## Running the frontend

```bash
cd web
npm install
npm run dev
```

The `prebuild` step (`web/scripts/prepare-data.mjs`) turns the snapshots into everything the site serves: `network.json` (latest values, history, events, countries, Lightning, Nostr), `reports.json`, `hosts.json`, the Atom feed, the sitemap and the badges. The rules behind events, reports, host profiles, countries and badges live in small, tested modules next to it (`events.mjs`, `reports.mjs`, `hosts.mjs`, `countries.mjs`, `badges.mjs`). `npm run build` produces the static export Cloudflare Pages deploys (root directory `web`, build command `npm run build`, output directory `out`).

The 30-second explainer video is drawn from the same data by `video/whatif.py` (Pillow + ffmpeg); see the header of that file.

## Tests

```bash
npm install
npm test
```

Runs the unit tests in `tests/` (scoring, hashing, rolling average, provider list, Lightning and Nostr parsing, events, reports, host profiles, countries, badges, freshness display) via `tsx --test` with coverage. The same suite runs in GitHub Actions (`.github/workflows/tests.yml`).

## Data sources

- Bitcoin nodes: [bitnodes.io API](https://bitnodes.io/api/)
- Bitcoin mining pools and Lightning nodes per provider: [mempool.space API](https://mempool.space/docs/api/rest)
- Tor relays: [Onionoo](https://metrics.torproject.org/onionoo.html)
- Nostr relays: public [NIP-66](https://github.com/nostr-protocol/nips/blob/master/66.md) monitors (kind 30166 events), host names resolved via DNS
- ASN + country resolution: [Team Cymru IP-to-ASN Bulk Whois](https://www.team-cymru.com/ip-asn-mapping)

All sources are fetched by the daily pipeline, never by visitors' browsers.

## Part of a series

Sibling projects exploring decentralization from different angles: [SatoshisGrid](https://satoshisgrid.com) (Bitcoin network visualization), [NotSoDeFi](https://notsodefi.com) (DeFi decentralization framework) and [Bittensor-Labs](https://bittensor-labs.com) (Bittensor network and subnet dashboard).

## Versions

Current version: **2.1.0** (7 December 2026). See [CHANGELOG.md](CHANGELOG.md) and the [releases](https://github.com/maxim91136/nosinglepoint/releases). To publish a release after a version bump: `./scripts/release.sh "Short title"`.

## License

Code: MIT. Methodology, scores and own data: CC BY 4.0, credit "Dreier DeFi Score Networks by Steve Dreier (Dreier Labs), notsodefi.com, CC BY 4.0" (this measurement moves into NotSoDeFi as the Networks section). The names (NoSinglePoint, Dreier DeFi Score, Dreier Labs) are not part of the licence.
