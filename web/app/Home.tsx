"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { NetworkData } from "./networkData";
import ScoreTable from "./ScoreTable";
import RelatedProjects from "./RelatedProjects";
import Trends from "./Trends";
import WhatIf from "./WhatIf";
import Events from "./Events";
import Explainer from "./Explainer";
import Countries from "./Countries";
import Lightning from "./Lightning";
import Nostr from "./Nostr";
import { Wordmark } from "./Logo";
import type { HeroData } from "./heroData";
import { LangContext, fmtLongDate, type Lang } from "./lang";
import "./home.css";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

const COPY = {
  en: {
    toggle: "Deutsch",
    toggleLang: "de",
    headline: "How centralized are the networks we call decentralized?",
    text: "Bitcoin, Tor, Lightning and Nostr are built to have no single point of failure. Every day this page checks which hosting providers (ASNs, the networks of companies like Hetzner or Amazon) run their computers, and how few of those companies would control half of each network.",
    ask: "How many hosting providers would have to fail before half of a network is gone? Measured daily.",
    why: "For anyone who relies on cloud and hosting providers: concentration risk in numbers instead of opinion.",
    guide: "Read the two-minute guide",
    guideHref: "/guide",
    video: "Watch the 30-second intro",
    close: "Close",
    videoShort: "30 s intro",
    snapshot: "Latest daily snapshot",
    btcFact: "hosting providers run more than half of the Bitcoin nodes with a visible host",
    torFact: "hosting providers run more than half of all Tor relays",
    noscript:
      "The 3D map and the daily scores load with JavaScript, which is off or blocked here. The open data is still available as",
    levels: (a: number, b: number, c: number, d: number) =>
      `Why the numbers differ: they count two different things. Hosting (the two big numbers above) is where the computers run; the protocol level is who controls the network. Bitcoin: ${a} mining pools hold half of the mining, but its nodes sit at ${b} hosting providers. Tor: ${c} relay families hold half, but only ${d} hosting providers.`,
    legend:
      "Each dot is a hosting provider, sized by its nodes or relays (Lightning: by channel capacity). Lines join the 20 providers that matter most across several networks. Use the network buttons to show or hide one.",
  },
  de: {
    toggle: "English",
    toggleLang: "en",
    headline: "Wie zentral sind die Netze, die wir dezentral nennen?",
    text: "Bitcoin, Tor, Lightning und Nostr sollen keinen einzelnen Ausfallpunkt haben. Diese Seite prüft täglich, bei welchen Hosting-Anbietern (ASNs, also den Netzen von Firmen wie Hetzner oder Amazon) ihre Rechner laufen und wie wenige dieser Firmen die Hälfte eines Netzes kontrollieren würden.",
    ask: "Wie viele Hosting-Anbieter müssten ausfallen, bis die Hälfte eines Netzes weg ist? Täglich nachgemessen.",
    why: "Für alle, die auf Cloud- und Hosting-Anbieter bauen: Konzentrationsrisiko in Zahlen statt Meinung.",
    guide: "Zur Zwei-Minuten-Einführung",
    guideHref: "/guide/de",
    video: "Die Idee in 30 Sekunden",
    close: "Schließen",
    videoShort: "30-s-Video",
    snapshot: "Letzter Tagesstand",
    btcFact: "Hoster betreiben mehr als die Hälfte der Bitcoin-Knoten, deren Hoster sich erkennen lässt",
    torFact: "Hoster betreiben mehr als die Hälfte aller Tor-Relays",
    noscript:
      "Karte und Tageswerte laden per JavaScript, das hier aus oder blockiert ist. Die offenen Daten gibt es als",
    levels: (a: number, b: number, c: number, d: number) =>
      `Warum die Zahlen auseinanderliegen: Sie zählen zwei verschiedene Dinge. Hosting (die zwei großen Zahlen oben) ist, wo die Rechner laufen; die Protokoll-Ebene ist, wer das Netz kontrolliert. Bitcoin: ${a} Mining-Pools halten die Hälfte des Minings, die Knoten laufen aber bei ${b} Hostern. Tor: ${c} Relay-Familien halten die Hälfte, aber nur ${d} Hoster.`,
    legend:
      "Jeder Punkt ist ein Hoster, so groß wie seine Knoten oder Relays (Lightning: nach Kanal-Kapazität). Linien verbinden die 20 wichtigsten Hoster, die mehrere Netze tragen. Mit den Netz-Knöpfen blendet man eines ein oder aus.",
  },
} as const;

export default function Home({ initialLang = "de", hero = null }: { initialLang?: Lang; hero?: HeroData | null }) {
  const [data, setData] = useState<NetworkData | null>(null);
  // The address decides the language: "/" is German, "/en" is English. Nothing is stored and nothing redirects.
  const lang: Lang = initialLang;
  const t = COPY[lang];
  // Built-in numbers from the build step; the fetched file takes over once it arrives.
  const snap = data?.snapshot_date ?? hero?.snapshot_date;
  const btc = data?.bitcoin.nakamoto_infra ?? hero?.btcInfra;
  const tor = data?.tor.nakamoto_infra ?? hero?.torInfra;
  const btcNet = data?.bitcoin.nakamoto_network ?? hero?.btcNetwork;
  const torNet = data?.tor.nakamoto_network ?? hero?.torNetwork;

  useEffect(() => {
    fetch("/data/network.json")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);

  // Keep <html lang> in step so screen readers and hyphenation follow the toggle.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LangContext.Provider value={lang}>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a href={lang === "en" ? "/en" : "/"} className="topbar-home" aria-label="NoSinglePoint.com, home">
            <Wordmark />
          </a>
          <nav className="topbar-nav" aria-label="Site">
            <a href="/reports" className="btn btn-quiet topbar-guide">
              {lang === "en" ? "Reports" : "Berichte"}
            </a>
            <a href={t.guideHref} className="btn btn-quiet topbar-guide">
              {lang === "en" ? "Guide" : "Einführung"}
            </a>
            <Explainer label={t.video} short={t.videoShort} close={t.close} lang={lang} />
            <div className="lang-switch" role="group" aria-label={lang === "en" ? "Language" : "Sprache"}>
              <a href="/en" hrefLang="en" lang="en" aria-label="English" aria-current={lang === "en" ? "true" : undefined} className={lang === "en" ? "on" : undefined}>EN</a>
              <span className="lang-sep" aria-hidden="true">|</span>
              <a href="/" hrefLang="de" lang="de" aria-label="Deutsch" aria-current={lang === "de" ? "true" : undefined} className={lang === "de" ? "on" : undefined}>DE</a>
            </div>
          </nav>
        </div>
      </header>

      <main lang={lang}>
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy" lang={lang}>
              <p className="hero-status">
                <span className="live-dot" aria-hidden="true" />
                {t.snapshot}
                {snap ? `: ${fmtLongDate(snap, lang)}` : ""}
              </p>
              <h1>{t.headline}</h1>
              <p className="hero-ask">{t.ask}</p>
              <p className="hero-text">{t.text}</p>
              <p className="hero-why">{t.why}</p>
              <p className="hero-links">
                <a href={t.guideHref}>{t.guide}</a>
              </p>

              <dl className="hero-facts">
                <div>
                  <dt className="num" style={{ color: "var(--btc)" }}>
                    {btc ?? "–"}
                  </dt>
                  <dd>{t.btcFact}</dd>
                </div>
                <div>
                  <dt className="num" style={{ color: "var(--tor)" }}>
                    {tor ?? "–"}
                  </dt>
                  <dd>{t.torFact}</dd>
                </div>
              </dl>
              {btc != null && tor != null && btcNet != null && torNet != null && (
                <p className="hero-levels">{t.levels(btcNet, btc, torNet, tor)}</p>
              )}

              <noscript>
                <p className="noscript-note">
                  {t.noscript} <a href="/data/network.json">network.json</a>.
                </p>
              </noscript>
            </div>

            <div className="hero-visual">
              <div className="scene-frame">
                <Scene data={data} />
              </div>
              <p className="scene-legend" lang={lang}>
                <span className="legend-line" aria-hidden="true" />
                {t.legend}
              </p>
            </div>
          </div>
        </section>

        {data && <ScoreTable data={data} />}
        {data && <Countries data={data} />}
        {data?.lightning && <Lightning l={data.lightning} />}
        {data?.nostr && <Nostr n={data.nostr} />}
        {data?.events && <Events events={data.events} today={data.snapshot_date} news={data.news} />}
        {data && <WhatIf data={data} />}
        {data?.history && <Trends history={data.history} />}
      </main>
      <RelatedProjects />
    </LangContext.Provider>
  );
}
