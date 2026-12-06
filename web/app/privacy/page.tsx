import type { Metadata } from "next";
import Privacy from "./Privacy";

export const metadata: Metadata = {
  title: "Privacy on NoSinglePoint",
  description: "No cookies, no tracking, nothing stored in your browser. What this site does with data, in plain words.",
  alternates: { canonical: "/privacy", languages: { en: "/privacy", de: "/datenschutz" } },
};

export default function Page() {
  return <Privacy lang="en" />;
}
