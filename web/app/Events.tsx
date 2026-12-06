"use client";

// "What changed" ticker: notable day-to-day changes detected from the daily
// snapshots (scripts/events.mjs), newest first, with an Atom feed. Items
// newer than the visitor's last visit are marked "new" (kept in this browser
// only, nothing is sent anywhere).

import { useEffect, useState } from "react";
import type { NetworkEvent } from "./networkData";
import Fold from "./Fold";
import "./events.css";

const SHOW = 6;
const LAST_VISIT_KEY = "nsp-last-visit";

function longDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const TONE_LABEL = { better: "more spread out", worse: "more concentrated", neutral: "note" } as const;
const TONE_MARK = { better: "▲", worse: "▼", neutral: "•" } as const;

export default function Events({ events }: { events: NetworkEvent[] }) {
  const [all, setAll] = useState(false);
  const [show, setShow] = useState(SHOW);
  useEffect(() => {
    if (window.matchMedia("(max-width: 900px)").matches) setShow(3);
  }, []);
  const [lastVisit, setLastVisit] = useState<string | null>(null);

  useEffect(() => {
    try {
      const prev = window.localStorage.getItem(LAST_VISIT_KEY);
      setLastVisit(prev);
      if (events[0]) window.localStorage.setItem(LAST_VISIT_KEY, events[0].date);
    } catch {
      // Storage blocked: no "new" markers, nothing else changes.
    }
  }, [events]);

  if (events.length === 0) return null;
  const shown = all ? events : events.slice(0, show);
  const newCount = lastVisit ? events.filter((e) => e.date > lastVisit).length : 0;

  return (
    <Fold id="events" className="events" title="What changed" summary={newCount > 0 ? `${newCount} new since your last visit` : `${events.length} changes, latest ${longDate(events[0]!.date)}`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="events-title">What changed</h2>
            <p>Notable shifts found in the daily data, newest first. Small day-to-day wobbles are left out.</p>
            {newCount > 0 && <p className="events-newcount">{newCount} new since your last visit</p>}
            <a className="btn" href="/feed.xml" type="application/atom+xml">
              Follow the feed (Atom)
            </a>
          </div>
        </div>
        <div className="stage">
        <ol className="events-list">
          {shown.map((e, i) => {
            const isNew = lastVisit !== null && e.date > lastVisit;
            return (
              <li key={`${e.date}-${e.network}-${e.kind}-${i}`} className={`events-item events-${e.tone}`}>
                <span className={`events-dot dot-${e.network === "bitcoin" ? "btc" : "tor"}`} aria-hidden="true" />
                <div>
                  <div className="events-meta">
                    <span className="events-net">{e.network === "bitcoin" ? "Bitcoin" : "Tor"}</span>
                    <time dateTime={e.date}>{longDate(e.date)}</time>
                    {e.tone !== "neutral" && (
                      <span className="events-tone">
                        <span aria-hidden="true">{TONE_MARK[e.tone]}</span> {TONE_LABEL[e.tone]}
                      </span>
                    )}
                    {isNew && <span className="events-new">new</span>}
                  </div>
                  <div className="events-title">{e.title}</div>
                </div>
              </li>
            );
          })}
        </ol>

        {events.length > show && (
          <button type="button" className="btn events-more" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? "Show fewer" : `Show all ${events.length}`}
          </button>
        )}
        </div>
      </div>
    </Fold>
  );
}
