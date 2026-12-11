// Beginner guide, English and German. Plain server-rendered HTML with small
// inline diagrams, so it reads fine without JavaScript and is easy to link.

import "./guide.css";
import { Wordmark } from "../Logo";

type Lang = "en" | "de";

const ORANGE = "#d9862f";
const CYAN = "#5b8ce6";
const MUTED = "#8d929a";
const RED = "#e06a5c";

/** Bars sorted by size; the first ones that together pass half are highlighted. */
function NakamotoDiagram({ lang }: { lang: Lang }) {
  const shares = [26, 18, 12, 10, 8, 7, 6, 5, 4, 4];
  const W = 420;
  const H = 150;
  const barW = 32;
  const gap = 8;
  let sum = 0;
  let k = 0;
  for (const s of shares) {
    if (sum > 50) break;
    sum += s;
    k += 1;
  }
  const label =
    lang === "en"
      ? `Ten providers sorted by size. The largest ${k} together hold ${sum}%, more than half: the Nakamoto coefficient is ${k}.`
      : `Zehn Anbieter nach Größe sortiert. Die größten ${k} halten zusammen ${sum} %, mehr als die Hälfte: Der Nakamoto-Koeffizient ist ${k}.`;
  return (
    <figure className="guide-figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {shares.map((s, i) => {
          const h = (s / 26) * 100;
          const x = 10 + i * (barW + gap);
          return (
            <g key={i}>
              <rect x={x} y={110 - h} width={barW} height={h} rx={4} fill={i < k ? RED : "#33373f"} />
              <text x={x + barW / 2} y={128} textAnchor="middle" fontSize="13" fill={MUTED}>
                {s}%
              </text>
            </g>
          );
        })}
        <text x={10} y={146} fontSize="13" fill="#c3c5c9">
          {lang === "en"
            ? `${shares.slice(0, k).join(" + ")} = ${sum}% > 50%  →  Nakamoto ${k}`
            : `${shares.slice(0, k).join(" + ")} = ${sum} % > 50 %  →  Nakamoto ${k}`}
        </text>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** Two pie-like strips: spread out vs. concentrated, with their HHI. */
function HhiDiagram({ lang }: { lang: Lang }) {
  const rows = [
    { shares: Array(10).fill(10), hhi: 1000, name: lang === "en" ? "10 equal providers" : "10 gleich große Anbieter" },
    { shares: [70, 10, 10, 10], hhi: 5200, name: lang === "en" ? "one provider with 70%" : "ein Anbieter mit 70 %" },
  ];
  const W = 420;
  return (
    <figure className="guide-figure">
      <svg
        viewBox={`0 0 ${W} 110`}
        role="img"
        aria-label={
          lang === "en"
            ? "Ten equal providers give an HHI of 1,000. One provider with 70% and three with 10% give 5,200."
            : "Zehn gleich große Anbieter ergeben einen HHI von 1.000. Ein Anbieter mit 70 % und drei mit 10 % ergeben 5.200."
        }
      >
        {rows.map((r, ri) => {
          let x = 10;
          const y = 14 + ri * 52;
          return (
            <g key={ri}>
              <text x={10} y={y} fontSize="13" fill="#c3c5c9">
                {r.name} · HHI {r.hhi.toLocaleString(lang === "en" ? "en-US" : "de-DE")}
              </text>
              {r.shares.map((s, i) => {
                const w = (s / 100) * 400 - 2;
                const rect = (
                  <rect key={i} x={x} y={y + 8} width={w} height={22} rx={3} fill={i === 0 && s > 10 ? RED : CYAN} opacity={i % 2 ? 0.75 : 1} />
                );
                x += w + 2;
                return rect;
              })}
            </g>
          );
        })}
      </svg>
      <figcaption>
        {lang === "en"
          ? "HHI adds up the squared percentage shares. 0 is perfectly spread, 10,000 is one single provider."
          : "Der HHI zählt die quadrierten Prozentanteile zusammen. 0 heißt völlig verteilt, 10.000 heißt ein einziger Anbieter."}
      </figcaption>
    </figure>
  );
}

/** Two networks, one shared hosting provider underneath. */
function SharedHostDiagram({ lang }: { lang: Lang }) {
  const dots = (cx: number, color: string) =>
    Array.from({ length: 9 }, (_, i) => (
      <circle key={i} cx={cx + ((i % 3) - 1) * 22} cy={30 + Math.floor(i / 3) * 18} r={6} fill={color} />
    ));
  return (
    <figure className="guide-figure">
      <svg
        viewBox="0 0 420 150"
        role="img"
        aria-label={
          lang === "en"
            ? "Bitcoin nodes and Tor relays look like two separate networks, but some of both run at the same hosting provider."
            : "Bitcoin-Knoten und Tor-Relays sehen aus wie zwei getrennte Netze, doch ein Teil von beiden läuft beim selben Hoster."
        }
      >
        {dots(90, ORANGE)}
        {dots(330, CYAN)}
        <text x={90} y={14} textAnchor="middle" fontSize="13" fill={ORANGE}>
          Bitcoin
        </text>
        <text x={330} y={14} textAnchor="middle" fontSize="13" fill={CYAN}>
          Tor
        </text>
        <path d="M 112 66 C 150 100, 190 110, 210 116" stroke="#ece9e1" strokeWidth="2" fill="none" />
        <path d="M 308 66 C 270 100, 230 110, 210 116" stroke="#ece9e1" strokeWidth="2" fill="none" />
        <rect x={140} y={112} width={140} height={28} rx={5} fill="#171a1f" stroke="#ece9e1" />
        <text x={210} y={130} textAnchor="middle" fontSize="13" fill="#ecebe6">
          {lang === "en" ? "one hosting provider" : "ein Hoster"}
        </text>
      </svg>
      <figcaption>
        {lang === "en"
          ? "Two networks that look independent can share the same company underneath."
          : "Zwei Netze, die unabhängig wirken, können darunter dieselbe Firma teilen."}
      </figcaption>
    </figure>
  );
}

const T = {
  en: {
    back: "← Back to the map",
    other: { href: "/guide/de", label: "Deutsch" },
    title: "A two-minute guide",
    lead: "What NoSinglePoint.com measures, in plain words, and how to read it.",
    sections: [
      {
        h: "Nodes and relays",
        p: [
          "Bitcoin is run by thousands of computers that keep a copy of all transactions. They are called nodes. Tor, the anonymity network, is run by thousands of volunteer computers that pass traffic along. They are called relays.",
          "Both are built so that no single company or government can switch them off. That is what “decentralized” means here.",
        ],
      },
      {
        h: "Where those computers live",
        p: [
          "Most nodes and relays do not run in someone’s living room. They run on rented servers at hosting companies such as Hetzner, OVH or Amazon.",
          "On the internet, each of these companies has its own network number, an ASN (Autonomous System Number). From a computer’s IP address we can look up which ASN, and so which company, it belongs to.",
        ],
        figure: "shared",
      },
      {
        h: "The Nakamoto coefficient",
        p: [
          "Sort the providers from largest to smallest and count how many you need until they hold more than half of all nodes. That count is the Nakamoto coefficient.",
          "Higher is better. A coefficient of 1 means a single company runs more than half of the network.",
        ],
        figure: "nakamoto",
      },
      {
        h: "The HHI",
        p: [
          "The Herfindahl-Hirschman Index measures concentration across all providers, not only the largest ones. Competition authorities use the same number for markets.",
          "Lower is better. For comparison, the US merger guidelines of 2023 call a market with an HHI above 1,800 highly concentrated.",
        ],
        figure: "hhi",
      },
      {
        h: "Two levels",
        p: [
          "Network level: who controls the protocol itself. For Bitcoin these are the mining pools (by share of blocks found), for Tor the relay families (groups of relays run by the same operator).",
          "Infrastructure level: which hosting providers the nodes and relays run on. This is where one company can matter to both networks at once.",
        ],
      },
      {
        h: "Four networks",
        list: [
          "Bitcoin: the nodes that keep the ledger, and the mining pools that add new blocks.",
          "Tor: the volunteer relays that pass traffic along anonymously.",
          "Lightning: the payment network on top of Bitcoin, measured by nodes and by channel capacity.",
          "Nostr: the relays of an open social media protocol. A relay behind a content delivery network counts at that network.",
        ],
      },
      {
        h: "How to read this site",
        list: [
          "Scores: today’s values and the 7-day average.",
          "Which countries: how few countries host half of each network.",
          "Lightning and Nostr: the same question for two more networks.",
          "What changed: notable shifts found in the daily data, also as a feed.",
          "What if: switch off providers and see what Bitcoin and Tor lose.",
          "Over time: every daily value since August 2026.",
          "Reports and provider pages: a summary per month and a page per major hosting provider.",
        ],
      },
      {
        h: "What this does not show",
        list: [
          "Many Bitcoin nodes are only reachable over Tor, I2P or CJDNS. They have no visible hosting provider and are not counted on the hosting level.",
          "An ASN is a company’s network, not a single building. One ASN can span many data centers, and one data center can host many ASNs.",
          "The what-if model is simple: everything at a provider goes down, nothing moves elsewhere.",
        ],
      },
      {
        h: "Where the data comes from",
        p: [
          "Bitcoin nodes from bitnodes.io, mining pools and Lightning from mempool.space, Tor relays from the Tor Project’s Onionoo service, Nostr relays from public NIP-66 monitors, and IP-to-ASN lookups from Team Cymru. Everything is collected once a day and the code and data are open.",
        ],
      },
    ],
    cta: "Open the map",
  },
  de: {
    back: "← Zurück zur Karte",
    other: { href: "/guide", label: "English" },
    title: "Die Zwei-Minuten-Einführung",
    lead: "Was NoSinglePoint.com misst, in einfachen Worten, und wie man es liest.",
    sections: [
      {
        h: "Knoten und Relays",
        p: [
          "Bitcoin wird von Tausenden Rechnern betrieben, die jeweils eine Kopie aller Transaktionen führen. Sie heißen Knoten (Nodes). Tor, das Anonymisierungsnetz, besteht aus Tausenden Rechnern von Freiwilligen, die Datenverkehr weiterreichen. Sie heißen Relays.",
          "Beide sind so gebaut, dass keine einzelne Firma und keine Regierung sie abschalten kann. Das ist hier mit „dezentral“ gemeint.",
        ],
      },
      {
        h: "Wo diese Rechner stehen",
        p: [
          "Die meisten Knoten und Relays laufen nicht im Wohnzimmer, sondern auf gemieteten Servern bei Hostern wie Hetzner, OVH oder Amazon.",
          "Im Internet hat jede dieser Firmen eine eigene Netznummer, die ASN (Autonomous System Number). Über die IP-Adresse eines Rechners lässt sich nachschlagen, zu welcher ASN und damit zu welcher Firma er gehört.",
        ],
        figure: "shared",
      },
      {
        h: "Der Nakamoto-Koeffizient",
        p: [
          "Man sortiert die Anbieter vom größten zum kleinsten und zählt, wie viele es braucht, bis sie zusammen mehr als die Hälfte aller Knoten halten. Diese Zahl ist der Nakamoto-Koeffizient.",
          "Höher ist besser. Ein Wert von 1 heißt: Eine einzige Firma betreibt mehr als die Hälfte des Netzes.",
        ],
        figure: "nakamoto",
      },
      {
        h: "Der HHI",
        p: [
          "Der Herfindahl-Hirschman-Index misst die Konzentration über alle Anbieter, nicht nur über die größten. Kartellbehörden nutzen dieselbe Zahl für Märkte.",
          "Niedriger ist besser. Zum Vergleich: Die US-Fusionsleitlinien von 2023 nennen einen Markt mit einem HHI über 1.800 stark konzentriert.",
        ],
        figure: "hhi",
      },
      {
        h: "Zwei Ebenen",
        p: [
          "Netz-Ebene: Wer das Protokoll selbst kontrolliert. Bei Bitcoin sind das die Mining-Pools (nach Anteil gefundener Blöcke), bei Tor die Relay-Familien (Gruppen von Relays desselben Betreibers).",
          "Infrastruktur-Ebene: Bei welchen Hostern die Knoten und Relays laufen. Hier kann eine einzige Firma für beide Netze zugleich wichtig sein.",
        ],
      },
      {
        h: "Vier Netze",
        list: [
          "Bitcoin: die Knoten, die das Kassenbuch führen, und die Mining-Pools, die neue Blöcke anhängen.",
          "Tor: die Relays von Freiwilligen, die Datenverkehr anonym weiterreichen.",
          "Lightning: das Zahlungsnetz auf Bitcoin, gemessen nach Knoten und nach Kanal-Kapazität.",
          "Nostr: die Relays eines offenen Protokolls für soziale Medien. Ein Relay hinter einem Content-Delivery-Netz zählt bei diesem Netz.",
        ],
      },
      {
        h: "So liest man die Seite",
        list: [
          "Scores: die heutigen Werte und der 7-Tage-Schnitt.",
          "Which countries: wie wenige Länder die Hälfte jedes Netzes beherbergen.",
          "Lightning und Nostr: dieselbe Frage für zwei weitere Netze.",
          "What changed: auffällige Änderungen aus den Tagesdaten, auch als Feed.",
          "What if: Hoster abschalten und sehen, was Bitcoin und Tor verlieren.",
          "Verlauf: jeder Tageswert seit August 2026.",
          "Berichte und Hoster-Seiten: eine Zusammenfassung pro Monat und eine Seite je großem Hoster.",
        ],
      },
      {
        h: "Was die Seite nicht zeigt",
        list: [
          "Viele Bitcoin-Knoten sind nur über Tor, I2P oder CJDNS erreichbar. Sie haben keinen sichtbaren Hoster und zählen auf der Infrastruktur-Ebene nicht mit.",
          "Eine ASN ist das Netz einer Firma, kein einzelnes Gebäude. Eine ASN kann viele Rechenzentren umfassen, ein Rechenzentrum viele ASNs.",
          "Der Was-wäre-wenn-Rechner ist bewusst einfach: Alles bei einem Hoster fällt aus, nichts zieht woandershin um.",
        ],
      },
      {
        h: "Woher die Daten kommen",
        p: [
          "Bitcoin-Knoten von bitnodes.io, Mining-Pools und Lightning von mempool.space, Tor-Relays vom Onionoo-Dienst des Tor-Projekts, Nostr-Relays von öffentlichen NIP-66-Monitoren und die Zuordnung von IP zu ASN von Team Cymru. Alles wird einmal täglich gesammelt, Code und Daten sind offen.",
        ],
      },
    ],
    cta: "Zur Karte",
  },
} as const;

export default function Guide({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <main className="guide" lang={lang}>
      <nav className="guide-nav">
        <a href={lang === "en" ? "/en" : "/"} className="guide-home" aria-label="NoSinglePoint.com, home">
          <Wordmark />
        </a>
        <a href={t.other.href} hrefLang={lang === "en" ? "de" : "en"} lang={lang === "en" ? "de" : "en"}>
          {t.other.label}
        </a>
      </nav>
      <header>
        <p className="guide-kicker">{lang === "en" ? "Guide" : "Einführung"}</p>
        <h1>{t.title}</h1>
        <p className="guide-lead">{t.lead}</p>
      </header>
      {t.sections.map((s, i) => (
        <section key={s.h}>
          <h2>
            <span className="guide-num">{i + 1}</span>
            {s.h}
          </h2>
          {"p" in s && s.p.map((para) => <p key={para}>{para}</p>)}
          {"list" in s && (
            <ul>
              {s.list.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
          )}
          {"figure" in s && s.figure === "shared" && <SharedHostDiagram lang={lang} />}
          {"figure" in s && s.figure === "nakamoto" && <NakamotoDiagram lang={lang} />}
          {"figure" in s && s.figure === "hhi" && <HhiDiagram lang={lang} />}
        </section>
      ))}
      <p className="guide-cta">
        <a className="btn" href={lang === "en" ? "/en" : "/"}>{t.cta}</a>
      </p>
    </main>
  );
}
