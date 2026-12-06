# Ideas

- [x] **Fallback for Bitcoin node data.** Done 2026-11-23: if bitnodes.io is unreachable, the pipeline carries over the last known node data (marked `stale_since`, shown on the site, excluded from the infra averages); mining-pool and Tor data stay live.
- [x] **Own privacy policy** Done 2026-12-06 (/privacy, /datenschutz; legal details stay in the central Dreier Labs policy). covering the external services this site uses (Bitnodes, Tor Onionoo, Team Cymru, mempool.space, hosting).

## Roadmap: reasons to come back (Dec 2026)

- [x] **Plain-language intro (EN/DE) and no-JS note.** Done 2026-12-06.
- [x] **History.** "Over time" section with every daily snapshot, 7/30-day change. Done 2026-12-06.
- [x] **What-if simulator.** Switch off providers, see Bitcoin and Tor lose at once, shareable link. Done 2026-12-06.
- [x] **Event ticker + feed.** Done 2026-12-06. Pipeline detects jumps (pool over 30 %, Nakamoto drops, new top-5 host) and writes an event log; shown on the site, as RSS/Atom, optional bot.
- [x] **Beginner guide (EN/DE).** Done 2026-12-06. Own page: what a node, a relay, an ASN, Nakamoto and HHI are, with small pictures; linked from the intro.
- [x] **Short videos.** First clip 2026-12-06 (video/whatif.py), on the site as the 30-second intro. 20–40 s vertical clips from the real data ("What if Hetzner goes down?", "Tor this month"), rebuilt from the snapshots so they stay true.
- [x] **Monthly report.** Done 2026-12-06 (/reports). Auto-generated "State of the networks" page at month end, archived.
- [x] **Provider pages.** Done 2026-12-06 (/hosts, top 40). One page per major host with its share in Bitcoin and Tor over time.
- [x] **Country level.** Done 2026-12-06 (section "Which countries", trend, events). Nakamoto by jurisdiction (country codes are already in the ASN cache).
- [~] **More networks.** Lightning added 2026-12-06 (mempool.space ISP ranking). Next: Nostr relays once a stable relay list API is confirmed (api.nostr.watch/v1 is down), Ethereum nodes, Monero, Mastodon.
- [x] **Embeddable badge.** Done 2026-12-06 (/embed, /badge/*.svg).
