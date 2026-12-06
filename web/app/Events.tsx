"use client";

// "What changed" ticker: notable day-to-day changes detected from the daily
// snapshots (scripts/events.mjs), newest first, with an Atom feed. Items
// newer than the visitor's last visit are marked "new" (kept in this browser
// only, nothing is sent anywhere).

import { useEffect, useState } from "react";
import { COLOR_BITCOIN, COLOR_TOR } from "./colors";
import type { NetworkEvent } from "./networkData";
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
  const shown = all ? events : events.slice(0, SHOW);
  const newCount = lastVisit ? events.filter((e) => e.date > lastVisit).length : 0;

  return (
    <section className="events" id="events" aria-labelledby="events-title">
      <div className="events-inner">
        <div className="events-head">
          <div>
            <h2 id="events-title">What changed</h2>
            <p>
              Notable shifts found in the daily data, newest first.
              {newCount > 0 && (
                <>
                  {" "}
                  <strong>
                    {newCount} new since your last visit.
                  </strong>
                </>
              )}
            </p>
          </div>
          <a className="events-feed" href="/feed.xml" type="application/atom+xml">
            Follow via feed (Atom)
          </a>
        </div>

        <ol className="events-list">
          {shown.map((e, i) => {
            const isNew = lastVisit !== null && e.date > lastVisit;
            return (
              <li key={`${e.date}-${e.network}-${e.kind}-${i}`} className={`events-item events-${e.tone}`}>
                <span
                  className="events-dot"
                  style={{ background: e.network === "bitcoin" ? COLOR_BITCOIN : COLOR_TOR }}
                  aria-hidden="true"
                />
                <div>
                  <div className="events-meta">
                    <time dateTime={e.date}>{longDate(e.date)}</time>
                    <span className="events-tone">
                      <span aria-hidden="true">{TONE_MARK[e.tone]}</span> {TONE_LABEL[e.tone]}
                    </span>
                    {isNew && <span className="events-new">new</span>}
                  </div>
                  <div className="events-title">{e.title}</div>
                </div>
              </li>
            );
          })}
        </ol>

        {events.length > SHOW && (
          <button type="button" className="events-more" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? "Show fewer" : `Show all ${events.length}`}
          </button>
        )}
      </div>
    </section>
  );
}
