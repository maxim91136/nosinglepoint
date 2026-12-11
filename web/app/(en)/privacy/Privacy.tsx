// Site-specific privacy notes for nosinglepoint.com, in English and German.
// The legal privacy policy for all Dreier Labs sites (controller, legal bases,
// rights) is the central one on dreierlabs.com; this page only describes what
// this particular site does, and must stay consistent with it.

import { ReportShell } from "../reports/Chrome";
import "./privacy.css";

const CENTRAL = "https://dreierlabs.com/datenschutz.html";
const IMPRINT = "https://dreierlabs.com/impressum.html";

const T = {
  en: {
    title: "Privacy on this site",
    lead: "What nosinglepoint.com does and does not do with your data, in plain words.",
    other: { href: "/datenschutz", label: "Deutsch" },
    sections: [
      {
        h: "In short",
        list: [
          "No cookies, no tracking, no analytics scripts, no ads.",
          "Nothing is stored in your browser.",
          "Your browser only talks to nosinglepoint.com. Fonts, the video, the data and all images come from this site itself.",
        ],
      },
      {
        h: "Hosting and server logs",
        p: [
          "The site is a set of static files served through Cloudflare. To deliver and protect it, Cloudflare processes technical request data such as your IP address, the time, the requested address and your browser identifier. Details, the legal basis and Cloudflare’s role are in the central Dreier Labs privacy policy.",
        ],
      },
      {
        h: "Where the numbers come from",
        p: [
          "Once a day, a script on GitHub (not your browser) fetches public data from bitnodes.io (Bitcoin nodes), mempool.space (mining pools and Lightning), the Tor Project’s Onionoo service (Tor relays), public Nostr monitor relays (lists of Nostr relays, whose host names are then looked up in DNS) and Team Cymru (which provider an IP address belongs to). The results are saved as files in the public repository and published here. Visiting the site does not contact any of these services.",
          "These are addresses of public network servers, not of visitors. The site does not collect or publish anything about the people who run them beyond what those public services already list.",
        ],
      },
      {
        h: "Video, feed and badges",
        p: [
          "The 30-second video plays from this site; nothing is loaded from video platforms. The Atom feed is a plain file that feed readers fetch from this site.",
          "If another website shows one of our badges, your browser loads that image from nosinglepoint.com when you visit that other site. Cloudflare then sees the same technical request data as above. We do not count or track these requests ourselves.",
        ],
      },
      {
        h: "Responsible, contact and your rights",
        p: [
          "This site is a Dreier Labs project. Who is responsible, how to reach us, the legal bases and your rights (access, rectification, erasure, restriction, portability, objection, complaint to a supervisory authority) are set out in the central privacy policy and the imprint.",
        ],
      },
    ],
    central: "Central privacy policy (Datenschutz)",
    imprint: "Imprint (Impressum)",
    updated: "Last updated: 6 December 2026",
  },
  de: {
    title: "Datenschutz auf dieser Seite",
    lead: "Was nosinglepoint.com mit Ihren Daten tut und was nicht, in einfachen Worten.",
    other: { href: "/privacy", label: "English" },
    sections: [
      {
        h: "Kurz gesagt",
        list: [
          "Keine Cookies, kein Tracking, keine Analyse-Skripte, keine Werbung.",
          "Im Browser wird nichts gespeichert.",
          "Ihr Browser spricht nur mit nosinglepoint.com. Schriften, Video, Daten und alle Bilder kommen von dieser Seite selbst.",
        ],
      },
      {
        h: "Hosting und Server-Protokolle",
        p: [
          "Die Seite besteht aus statischen Dateien, die über Cloudflare ausgeliefert werden. Um sie auszuliefern und zu schützen, verarbeitet Cloudflare technische Anfragedaten wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browserkennung. Einzelheiten, Rechtsgrundlage und die Rolle von Cloudflare stehen in der zentralen Datenschutzerklärung von Dreier Labs.",
        ],
      },
      {
        h: "Woher die Zahlen kommen",
        p: [
          "Einmal täglich holt ein Skript auf GitHub (nicht Ihr Browser) öffentliche Daten von bitnodes.io (Bitcoin-Knoten), mempool.space (Mining-Pools und Lightning), dem Onionoo-Dienst des Tor-Projekts (Tor-Relays), öffentlichen Nostr-Monitor-Relays (Listen von Nostr-Relays, deren Hostnamen danach per DNS aufgelöst werden) und Team Cymru (zu welchem Anbieter eine IP-Adresse gehört). Die Ergebnisse werden als Dateien im öffentlichen Repository gespeichert und hier veröffentlicht. Beim Besuch der Seite wird keiner dieser Dienste kontaktiert.",
          "Es handelt sich um Adressen öffentlicher Netzwerk-Server, nicht um Besucher. Über die Menschen, die diese Server betreiben, erhebt oder veröffentlicht die Seite nichts über das hinaus, was diese öffentlichen Dienste ohnehin führen.",
        ],
      },
      {
        h: "Video, Feed und Abzeichen",
        p: [
          "Das 30-Sekunden-Video wird von dieser Seite abgespielt; von Videoplattformen wird nichts geladen. Der Atom-Feed ist eine einfache Datei, die Feed-Reader von dieser Seite abrufen.",
          "Zeigt eine andere Website eines unserer Abzeichen, lädt Ihr Browser dieses Bild beim Besuch jener Seite von nosinglepoint.com. Cloudflare sieht dann dieselben technischen Anfragedaten wie oben. Wir selbst zählen oder verfolgen diese Abrufe nicht.",
        ],
      },
      {
        h: "Verantwortlich, Kontakt und Ihre Rechte",
        p: [
          "Diese Seite ist ein Projekt von Dreier Labs. Wer verantwortlich ist, wie Sie uns erreichen, die Rechtsgrundlagen und Ihre Rechte (Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch, Beschwerde bei einer Aufsichtsbehörde) stehen in der zentralen Datenschutzerklärung und im Impressum.",
        ],
      },
    ],
    central: "Zentrale Datenschutzerklärung",
    imprint: "Impressum",
    updated: "Stand: 6. Dezember 2026",
  },
} as const;

export default function Privacy({ lang }: { lang: "en" | "de" }) {
  const t = T[lang];
  return (
    <ReportShell>
      <div className="wrap privacy" lang={lang}>
        <p className="report-kicker">
          <a href={t.other.href} hrefLang={lang === "en" ? "de" : "en"}>
            {t.other.label}
          </a>
        </p>
        <h1>{t.title}</h1>
        <p className="report-lead">{t.lead}</p>
        {t.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {"p" in s && s.p.map((para) => <p key={para}>{para}</p>)}
            {"list" in s && (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <p className="privacy-links">
          <a className="btn" href={CENTRAL}>
            {t.central}
          </a>
          <a className="btn" href={IMPRINT}>
            {t.imprint}
          </a>
        </p>
        <p className="report-small">{t.updated}</p>
      </div>
    </ReportShell>
  );
}
