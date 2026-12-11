"use client";

// "What changed" ticker: notable day-to-day changes detected from the daily
// snapshots (scripts/events.mjs), newest first, with an Atom feed. Items from
// the last 7 days are marked "new". Nothing is stored in the visitor's browser.

import { useEffect, useState } from "react";
import type { NetworkEvent, SiteNews } from "./networkData";
import Fold from "./Fold";
import { fmtShortDate, useLang } from "./lang";
import "./events.css";

const SHOW = 6;
const NEW_DAYS = 7;

const TONE_LABEL = {
  en: { better: "more spread out", worse: "more concentrated", neutral: "note" },
  de: { better: "breiter verteilt", worse: "stärker gebündelt", neutral: "Hinweis" },
} as const;
const TONE_MARK = { better: "▲", worse: "▼", neutral: "•" } as const;

export default function Events({ events, today, news }: { events: NetworkEvent[]; today: string; news?: SiteNews[] }) {
  const lang = useLang();
  const de = lang === "de";
  const longDate = (iso: string) => fmtShortDate(iso, lang, true);
  const [all, setAll] = useState(false);
  const [show, setShow] = useState(SHOW);
  useEffect(() => {
    if (window.matchMedia("(max-width: 900px)").matches) setShow(3);
  }, []);
  // Cut-off for "new": NEW_DAYS before the latest snapshot.
  const since = new Date(Date.parse(today + "T00:00:00Z") - NEW_DAYS * 86_400_000).toISOString().slice(0, 10);

  if (events.length === 0) return null;
  const shown = all ? events : events.slice(0, show);
  const newCount = events.filter((e) => e.date > since).length;

  return (
    <Fold id="events" className="events" title={de ? "Was sich geändert hat" : "What changed"} summary={de ? (newCount > 0 ? `${newCount} in den letzten ${NEW_DAYS} Tagen` : `${events.length} Änderungen, zuletzt ${longDate(events[0]!.date)}`) : newCount > 0 ? `${newCount} in the last ${NEW_DAYS} days` : `${events.length} changes, latest ${longDate(events[0]!.date)}`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="events-title">{de ? "Was sich geändert hat" : "What changed"}</h2>
            <p>{de ? "Auffällige Verschiebungen in den Tagesdaten, die neuesten zuerst. Kleine Tagesschwankungen bleiben draußen." : "Notable shifts found in the daily data, newest first. Small day-to-day wobbles are left out."}</p>
            {newCount > 0 && (
              <p className="events-newcount">
                {de ? `${newCount} in den letzten ${NEW_DAYS} Tagen` : `${newCount} in the last ${NEW_DAYS} days`}
              </p>
            )}
            <a className="btn" href="/feed.xml" type="application/atom+xml">
              {de ? "Dem Feed folgen (Atom)" : "Follow the feed (Atom)"}
            </a>
          </div>
        </div>
        <div className="stage">
        <ol className="events-list">
          {shown.map((e, i) => {
            const isNew = e.date > since;
            return (
              <li key={`${e.date}-${e.network}-${e.kind}-${i}`} className={`events-item events-${e.tone}`}>
                <span className={`events-dot dot-${e.network === "bitcoin" ? "btc" : "tor"}`} aria-hidden="true" />
                <div>
                  <div className="events-meta">
                    <span className="events-net">{e.network === "bitcoin" ? "Bitcoin" : "Tor"}</span>
                    <time dateTime={e.date}>{longDate(e.date)}</time>
                    {e.tone !== "neutral" && (
                      <span className="events-tone">
                        <span aria-hidden="true">{TONE_MARK[e.tone]}</span> {TONE_LABEL[lang][e.tone]}
                      </span>
                    )}
                    {isNew && <span className="events-new">{de ? "neu" : "new"}</span>}
                  </div>
                  <div className="events-title">{de ? (e.titleDe ?? e.title) : e.title}</div>
                </div>
              </li>
            );
          })}
        </ol>

        {events.length > show && (
          <button type="button" className="btn events-more" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? (de ? "Weniger zeigen" : "Show fewer") : de ? `Alle ${events.length} zeigen` : `Show all ${events.length}`}
          </button>
        )}
        {news && news.length > 0 && (
          <div className="news">
            <h3 id="news-title">{de ? "Was ist neu auf der Seite" : "What's new on the site"}</h3>
            <ul className="news-list">
              {news.slice(0, 5).map((n, i) => (
                <li key={`${n.date}-${i}`}>
                  <time dateTime={n.date}>{longDate(n.date)}</time>
                  <a href={!de && n.link === "/" ? "/en" : n.link}>{de ? n.titleDe : n.title}</a>
                  <span>{de ? n.textDe : n.text}</span>
                </li>
              ))}
            </ul>
            <a className="news-feed" href="/feed.xml" type="application/atom+xml">
              {de ? "Alles als Feed (Atom)" : "All of it as a feed (Atom)"}
            </a>
          </div>
        )}
        </div>
      </div>
    </Fold>
  );
}
