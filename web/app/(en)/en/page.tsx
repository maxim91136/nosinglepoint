import type { Metadata } from "next";
import { loadHero } from "../../heroData";
import Home from "../../Home";

export const metadata: Metadata = {
  alternates: { canonical: "/en", languages: { de: "/", en: "/en", "x-default": "/" } },
  openGraph: { type: "website", url: "https://nosinglepoint.com/en", siteName: "NoSinglePoint.com", locale: "en_US", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "NoSinglePoint.com" }] },
};

export default function PageEn() {
  return <Home initialLang="en" hero={loadHero()} />;
}
