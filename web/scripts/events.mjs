// Detects notable day-to-day changes in the daily snapshots ("events") for the
// ticker on the site and the Atom feed. Pure functions, no file access, so the
// rules can be tested (tests/events.test.mjs at the repo root).
//
// Rules are deliberately conservative: an event should be worth a visit.
// Days whose Bitcoin node data was carried over (stale) never produce
// Bitcoin hosting events; they produce one "data carried over" note instead.

/**
 * @typedef {{ count: number, nn: number, ni: number, hhi: number, stale?: boolean, top?: string, topShare?: number }} DayStats
 * @typedef {{ date: string, bitcoin: DayStats, tor: DayStats }} Day
 * @typedef {{ date: string, network: "bitcoin" | "tor", kind: string, tone: "better" | "worse" | "neutral", title: string }} Event
 */

const NAMES = { bitcoin: "Bitcoin", tor: "Tor" };

const pctChange = (a, b) => (a === 0 ? 0 : ((b - a) / a) * 100);
const fmt = (n) => Math.round(n).toLocaleString("en-US");

/** Min and max of a metric over the `days` entries before index i (non-stale only when asked). */
function window(days, i, side, key, span, skipStale) {
  let min = Infinity;
  let max = -Infinity;
  for (let j = Math.max(0, i - span); j < i; j++) {
    const d = days[j][side];
    if (skipStale && d.stale) continue;
    min = Math.min(min, d[key]);
    max = Math.max(max, d[key]);
  }
  return { min, max };
}

/** Index of the last earlier day with fresh data for this side, or -1. */
function previousFresh(days, i, side) {
  for (let j = i - 1; j >= 0; j--) if (!days[j][side].stale) return j;
  return -1;
}

/**
 * @param {Day[]} days oldest first
 * @returns {Event[]} newest first
 */
export function detectEvents(days) {
  /** @type {Event[]} */
  const events = [];

  for (let i = 1; i < days.length; i++) {
    const date = days[i].date;

    for (const side of /** @type {const} */ (["bitcoin", "tor"])) {
      const name = NAMES[side];
      const now = days[i][side];
      const before = days[i - 1][side];

      // Network level (mining pools / relay families): not affected by stale node data.
      if (side === "bitcoin" && now.nn !== before.nn) {
        events.push({
          date,
          network: side,
          kind: "nakamoto-network",
          tone: now.nn > before.nn ? "better" : "worse",
          title:
            now.nn < before.nn
              ? `Bitcoin mining: now only ${now.nn} pools together find more than half of all blocks (was ${before.nn}).`
              : `Bitcoin mining: it now takes ${now.nn} pools to find more than half of all blocks (was ${before.nn}).`,
        });
      }
      if (side === "tor" && i >= 30) {
        const w = window(days, i, side, "nn", 30, false);
        if (now.nn < w.min) {
          events.push({
            date,
            network: side,
            kind: "nakamoto-network",
            tone: "worse",
            title: `Tor: ${now.nn} relay families now carry more than half of the network, the fewest in 30 days.`,
          });
        } else if (now.nn > w.max) {
          events.push({
            date,
            network: side,
            kind: "nakamoto-network",
            tone: "better",
            title: `Tor: it now takes ${now.nn} relay families to carry more than half of the network, the most in 30 days.`,
          });
        }
      }

      // Hosting level.
      if (now.stale) {
        if (!before.stale) {
          events.push({
            date,
            network: side,
            kind: "stale",
            tone: "neutral",
            title: `${name} node data could not be fetched; the hosting numbers are carried over from the last good day.`,
          });
        }
        continue;
      }
      const p = previousFresh(days, i, side);
      if (p < 0) continue;
      const prev = days[p][side];

      // Small wobbles (12 <-> 13) are noise; report a jump of 2+ or a new 30-day extreme.
      const niWindow = i >= 30 ? window(days, i, side, "ni", 30, true) : null;
      const niExtreme = niWindow !== null && (now.ni < niWindow.min || now.ni > niWindow.max);
      if (now.ni !== prev.ni && (Math.abs(now.ni - prev.ni) >= 2 || niExtreme)) {
        events.push({
          date,
          network: side,
          kind: "nakamoto-infra",
          tone: now.ni > prev.ni ? "better" : "worse",
          title: `${name} hosting: it now takes ${now.ni} providers to hold more than half of all ${side === "tor" ? "relays" : "nodes"} (was ${prev.ni}).`,
        });
      }

      if (now.nc !== undefined && prev.nc !== undefined && now.nc !== prev.nc) {
        events.push({
          date,
          network: side,
          kind: "nakamoto-country",
          tone: now.nc > prev.nc ? "better" : "worse",
          title: `${name}: ${now.nc === 1 ? "a single country now hosts" : `${now.nc} countries now host`} more than half of all ${side === "tor" ? "relays" : "nodes"} (was ${prev.nc}).`,
        });
      }

      const countChange = pctChange(prev.count, now.count);
      if (Math.abs(countChange) >= 10) {
        events.push({
          date,
          network: side,
          kind: "count",
          tone: "neutral",
          title: `${name}: ${fmt(now.count)} ${side === "tor" ? "relays" : "reachable nodes"} counted, ${countChange > 0 ? "up" : "down"} ${fmt(Math.abs(countChange))}% from ${fmt(prev.count)}.`,
        });
      }

      if (now.top && prev.top && now.top !== prev.top) {
        events.push({
          date,
          network: side,
          kind: "top-host",
          tone: "neutral",
          title: `${name}: ${now.top} is now the largest hosting provider${now.topShare ? ` (${now.topShare.toFixed(1)}%)` : ""}, ahead of ${prev.top}.`,
        });
      }
    }
  }

  return events.reverse();
}
