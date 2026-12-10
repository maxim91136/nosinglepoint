"use client";

import pkg from "../package.json";
import { useLang } from "./lang";
import { Wordmark } from "./Logo";
import "./footer.css";

const PROJECTS = [
  {
    name: "SatoshisGrid",
    url: "https://satoshisgrid.com",
    description: "Bitcoin network visualization",
    descriptionDe: "Visualisierung des Bitcoin-Netzes",
  },
  {
    name: "NotSoDeFi",
    url: "https://notsodefi.com",
    description: "DeFi decentralization framework",
    descriptionDe: "Rahmenwerk zur Dezentralisierung von DeFi",
  },
  {
    name: "Bittensor-Labs",
    url: "https://bittensor-labs.com",
    description: "Bittensor network & subnet dashboard",
    descriptionDe: "Dashboard für das Bittensor-Netz und seine Subnetze",
  },
];

export default function RelatedProjects() {
  const de = useLang() === "de";
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <Wordmark />
            <p>{de ? "Tägliche, offene Daten dazu, wie stark Bitcoin, Tor, Lightning und Nostr wirklich gebündelt sind." : "Daily, open data on how concentrated Bitcoin, Tor, Lightning and Nostr really are."}</p>
          </div>
          <div className="footer-series">
            <p className="footer-head">{de ? "Teil einer Reihe zur Dezentralisierung von Netzen" : "Part of a series on network decentralization"}</p>
            <ul>
              {PROJECTS.map((p) => (
                <li key={p.url}>
                  <a href={p.url}>{p.name}</a>
                  <span>{de ? p.descriptionDe : p.description}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            {de ? "Ein Projekt von" : "A project by"} <a href="https://dreierlabs.com">Dreier Labs™</a>
          </span>
          <a href="https://dreierlabs.com/impressum.html">Impressum</a>
          <a href={de ? "/datenschutz" : "/privacy"}>{de ? "Datenschutz" : "Privacy"}</a>
          <a href="https://github.com/maxim91136/nosinglepoint">{de ? "Quellcode auf GitHub" : "Source on GitHub"}</a>
          <a href="/reports">{de ? "Monatsberichte" : "Monthly reports"}</a>
          <a href="/hosts">{de ? "Hoster" : "Hosting providers"}</a>
          <a href="/embed">{de ? "Einbinden" : "Embed"}</a>
          <a href="/share">{de ? "Bilder teilen" : "Share cards"}</a>
          <a href="/feed.xml">Feed</a>
          <a href="https://github.com/maxim91136/nosinglepoint/blob/main/CHANGELOG.md">v{pkg.version}</a>
          {/* Dreier-Labs-360-Siegel: Bild liegt als /dl360.svg auf dieser Seite, täglicher Abgleich per .github/workflows/dl360.yml (Vorgabe Dreier Labs) */}
          <a
            id="dl360-marke"
            className="footer-seal"
            href="https://dreierlabs.com/en/audit/#dl360-nosinglepoint.com"
            title="Dreier Labs 360 Seal: current result on dreierlabs.com"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dl360.svg" width={36} height={36} alt="" />
            Dreier Labs 360 Seal
          </a>
        </div>
      </div>
    </footer>
  );
}
