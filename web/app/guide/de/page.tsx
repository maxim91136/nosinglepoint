import type { Metadata } from "next";
import Guide from "../Guide";

export const metadata: Metadata = {
  title: "Einführung: Was NoSinglePoint.com misst, in einfachen Worten",
  description:
    "Knoten, Relays, Hoster (ASNs), Nakamoto-Koeffizient und HHI in zwei Minuten erklärt, mit kleinen Grafiken.",
  alternates: { canonical: "/guide/de", languages: { en: "/guide", de: "/guide/de" } },
};

export default function Page() {
  return <Guide lang="de" />;
}
