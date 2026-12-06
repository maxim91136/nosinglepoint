# Ideas

- [x] **Fallback for Bitcoin node data.** Done 2026-11-23: if bitnodes.io is unreachable, the pipeline carries over the last known node data (marked `stale_since`, shown on the site, excluded from the infra averages); mining-pool and Tor data stay live.
- [x] **Own privacy policy.** Done 2026-12-06 (/privacy, /datenschutz): the external services this site uses, in plain words; legal details stay in the central Dreier Labs policy.

## Roadmap: reasons to come back (Dec 2026, shipped as v2.0.0)

- [x] **Plain-language intro (EN/DE) and no-JS note.** Done 2026-12-06.
- [x] **History.** "Over time" section with every daily snapshot, 7/30-day change. Done 2026-12-06.
- [x] **What-if simulator.** Switch off providers, see Bitcoin and Tor lose at once, shareable link. Done 2026-12-06.
- [x] **Event ticker + feed.** Done 2026-12-06. Pipeline detects jumps (pool over 30 %, Nakamoto drops, new top-5 host) and writes an event log; shown on the site, as RSS/Atom, optional bot.
- [x] **Beginner guide (EN/DE).** Done 2026-12-06. Own page: what a node, a relay, an ASN, Nakamoto and HHI are, with small pictures; linked from the intro.
- [x] **Short videos.** First clip 2026-12-06 (video/whatif.py), on the site as the 30-second intro. 20–40 s vertical clips from the real data ("What if Hetzner goes down?", "Tor this month"), rebuilt from the snapshots so they stay true.
- [x] **Monthly report.** Done 2026-12-06 (/reports). Auto-generated "State of the networks" page at month end, archived.
- [x] **Provider pages.** Done 2026-12-06 (/hosts, top 40). One page per major host with its share in Bitcoin and Tor over time.
- [x] **Country level.** Done 2026-12-06 (section "Which countries", trend, events). Nakamoto by jurisdiction (country codes are already in the ASN cache).
- [~] **More networks.** Lightning added 2026-12-06 (mempool.space ISP ranking). Nostr relays added 2026-12-06 (NIP-66 monitors). Next: Ethereum nodes, Monero, Mastodon.
- [x] **Embeddable badge.** Done 2026-12-06 (/embed, /badge/*.svg).

## Next

- [ ] Lightning and Nostr in the events ticker and the monthly reports, once they have a few weeks of history.
- [ ] More networks: Ethereum nodes, Monero, Mastodon instances.
- [ ] A second short video (e.g. "Nostr: 30% at one company").
- [ ] Optional bot that posts the feed to Mastodon or Telegram.
