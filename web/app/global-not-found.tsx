import { RootShell } from "./RootShell";

export const metadata = { title: "404 | NoSinglePoint.com", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <RootShell lang="de">
      <main className="wrap" style={{ padding: "96px 24px", maxWidth: 640 }}>
        <h1>404</h1>
        <p lang="de">Diese Seite gibt es nicht. <a href="/">Zur Startseite</a></p>
        <p lang="en">This page does not exist. <a href="/en">Back to the home page</a></p>
      </main>
    </RootShell>
  );
}
