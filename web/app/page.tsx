import type { Metadata } from "next";
import Home from "./Home";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { en: "/", de: "/de" } },
};

export default function Page() {
  return <Home initialLang="en" />;
}
