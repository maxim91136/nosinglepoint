import type { Metadata } from "next";
import Guide from "./Guide";

export const metadata: Metadata = {
  title: "Guide: what NoSinglePoint.com measures, in plain words",
  description:
    "Nodes, relays, hosting providers (ASNs), the Nakamoto coefficient and the HHI explained in two minutes, with small diagrams.",
  alternates: { canonical: "/guide", languages: { en: "/guide", de: "/guide/de" } },
};

export default function Page() {
  return <Guide lang="en" />;
}
