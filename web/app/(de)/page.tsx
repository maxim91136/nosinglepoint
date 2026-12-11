import type { Metadata } from "next";
import { loadHero } from "../heroData";
import Home from "../Home";

const TITLE = "NoSinglePoint.com: wie zentral Bitcoin, Tor, Lightning und Nostr wirklich sind";
const DESCRIPTION =
  "Tägliche, offene Daten dazu, wie wenige Hosting-Anbieter und Länder die Bitcoin-Knoten, Tor-Relays, Lightning- und Nostr-Server betreiben: Nakamoto-Koeffizient, HHI, ein Ausfall-Simulator, Monatsberichte und eine 3D-Karte.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/", languages: { de: "/", en: "/en", "x-default": "/" } },
  openGraph: { type: "website", url: "https://nosinglepoint.com/", siteName: "NoSinglePoint.com", title: TITLE, description: DESCRIPTION, locale: "de_DE", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "NoSinglePoint.com" }] },
};

export default function Page() {
  return <Home initialLang="de" hero={loadHero()} />;
}
