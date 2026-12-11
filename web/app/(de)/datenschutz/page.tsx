import type { Metadata } from "next";
import Privacy from "../../(en)/privacy/Privacy";

export const metadata: Metadata = {
  title: "Datenschutz bei NoSinglePoint",
  description: "Keine Cookies, kein Tracking, nichts im Browser gespeichert. Was diese Seite mit Daten tut, in einfachen Worten.",
  alternates: { canonical: "/datenschutz", languages: { en: "/privacy", de: "/datenschutz" } },
};

export default function Page() {
  return <Privacy lang="de" />;
}
