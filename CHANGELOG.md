# Changelog

All notable changes to nosinglepoint.com. Versions follow [semantic versioning](https://semver.org); the version shown in the site footer is the one in `package.json`.

## Unreleased

- **Moved to NotSoDeFi (15 December 2026).** Every address redirects permanently (301) to the same page in the Networks section of notsodefi.com (`web/public/_redirects`). The browser-language entry function is gone (nothing left to choose), and the daily pipeline runs at NotSoDeFi now; here it only runs by hand.

- **Move notice.** Every page shows a short notice (German or English) that NoSinglePoint moves to NotSoDeFi on 15 December 2026, with a link to the same data at notsodefi.com/networks.

- **German is the default.** `/` is now the German home page, English moved to `/en`. No cookies, no automatic redirect by browser language. The old `/de` redirects to `/` (301, `web/public/_redirects`). Canonical, hreflang (`de`, `en`, `x-default` = `/`), sitemap, `llms.txt` and feed links follow. The beginner guide follows: `/guide` is German, `/guide/en` English, `/guide/de` redirects. Each language has its own root layout (route groups `(de)` and `(en)`), so `<html lang>` is correct in the served HTML.
- **German 30-second video** (`explainer-de.mp4`), built with `python3 video/whatif.py --lang de`; the player picks the video by page language.
- The two headline numbers and the data date are in the HTML at build time (no JavaScript needed); a short line explains why the protocol level and the hosting level differ; the EN | DE switch has a visible divider; the no-JavaScript note appears once, in the page language.

- **Share cards** (`/share`, `/share/card/<network>.png`): one image per network with one number (providers that host more than half), the data date and, where a snapshot exists, the value about 7 days earlier with its real date. Built from `network.json` with every daily update; a line without data behind it is left out.

- `llms.txt` and schema.org JSON-LD (WebSite, Dataset with the open JSON files and CC BY 4.0) for search engines and AI assistants.
- "What's new on the site": the last five entries of `data/neu.json` on the home page, and the same entries in `/feed.xml`.
- Preview cards (Open Graph and Twitter) with name and Bitcoin/Tor share for each provider page. Simulator links keep the general card: a static page cannot show a different image per link.

## 2.1.1 – 2026-12-08

- **Fix: the DE/EN switch now covers the whole page.** Until now only the top of the page changed language; every section below stayed English. Scores, countries, Lightning, Nostr, what changed (with German event titles), the outage simulator, trends, the 3D map labels and the footer now follow the switch, with German number and date formats. German browsers open the page in German; the choice is not stored anywhere.
- Fix: the header is fully opaque, so text no longer shows faintly through it while scrolling.
- New social preview image with all four networks (`video/og.py`).

Full changelog: [v2.1.0...v2.1.1](https://github.com/maxim91136/nosinglepoint/compare/v2.1.0...v2.1.1)

## 2.1.0 – 2026-12-07

- **3D map with all four networks**: Bitcoin, Tor, Lightning and Nostr as four clusters, each sized by its computers with a visible host (Lightning by channel capacity). Roots join the 20 providers that matter most across several networks; buttons show or hide a network; a provider's panel lists all four networks and links to its page.
- New colours for Lightning (rose) and Nostr (teal), Bitcoin and Tor slightly adjusted; checked for colour-vision deficiency and always paired with names. Applied across the site, badges, video and social image.
- Fix: on phones the camera now aims at the centre of the scene without rotate mode.

Full changelog: [v2.0.0...v2.1.0](https://github.com/maxim91136/nosinglepoint/compare/v2.0.0...v2.1.0)

## 2.0.0 – 2026-12-06

A new site: four networks instead of two, a new look, and many new ways to read and reuse the data.

### Networks and measurements
- **Lightning** as a third network (mempool.space ISP ranking): Nakamoto coefficient by nodes and by channel capacity, HHI, largest providers.
- **Nostr** as a fourth network (public NIP-66 monitors, relays resolved via DNS): Nakamoto coefficient, HHI, largest providers. Relays behind a CDN count at the CDN.
- **Country level**: how few countries host more than half of Bitcoin and Tor, with a daily trend.
- Lightning and Nostr are optional in each snapshot; a failing source only skips that network for the day.

### New on the home page
- Plain-language intro (EN/DE), a note for visitors without JavaScript, and a 30-second explainer video made from the data (`video/whatif.py`).
- **What changed**: ticker of notable day-to-day shifts, also as an Atom feed (`/feed.xml`).
- **What if a provider goes down?**: outage simulator for Bitcoin and Tor at once, with shareable links.
- **Over time**: every daily value since August 2026, one network at a time.
- Sections fold on phones; the phone page is about a quarter of its former length.

### New pages
- `/guide`, `/guide/de`: two-minute beginner guide with diagrams.
- `/reports`: monthly "State of the networks" report, built automatically once a month is over.
- `/hosts`: profile page for each of the 40 providers that matter most to Bitcoin and Tor.
- `/embed`: daily-updated SVG badges and cards for Bitcoin, Tor, Lightning and Nostr (`/badge/*.svg`).
- `/privacy`, `/datenschutz`: what the site does with data.
- Open data: `/data/reports.json` and `/data/hosts.json` next to `/data/network.json`.

### Design
- Full redesign after an external design review: new mark (3×3 points with an open centre), Source Serif 4 and Public Sans, a calmer palette (amber for Bitcoin, steel blue for Tor, bone for shared infrastructure), a 12-column grid, a sticky top bar and a framed 3D scene with no text over it. New favicon, app icons and social preview image.
- Scores shown as a Bitcoin-vs-Tor comparison; fixes the table that was clipped on phones.

### Privacy
- No cookies, no tracking, nothing stored in the browser; all assets come from the site itself.

### Under the hood
- Build-time modules with tests for events, reports, host profiles, countries and badges (`web/scripts/*.mjs`); test suite grew to 61 tests, run in GitHub Actions.

Full changelog: [v1.1.0...v2.0.0](https://github.com/maxim91136/nosinglepoint/compare/v1.1.0...v2.0.0)

## 1.1.0 – 2026-08-26

- Wordmark redesign (serif display face, "Single" in italic warning red, smaller ".com").

## 1.0.0 – 2026-08-24

- First release: daily pipeline for Bitcoin and Tor, Nakamoto coefficient and HHI on network and hosting level, 7-day rolling average, 3D map of both networks by hosting provider.
