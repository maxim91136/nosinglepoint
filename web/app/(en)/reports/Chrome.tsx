// Header and footer for the report pages (server-rendered, no JavaScript needed).
import { Wordmark } from "../../Logo";
import RelatedProjects from "../../RelatedProjects";
import "../../home.css";
import "./reports.css";

export function ReportShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a href="/en" className="topbar-home" aria-label="NoSinglePoint.com, home">
            <Wordmark />
          </a>
          <nav className="topbar-nav" aria-label="Site">
            <a href="/en" className="btn btn-quiet topbar-guide">
              Live data
            </a>
            <a href="/reports" className="btn btn-quiet">
              Reports
            </a>
            <a href="/hosts" className="btn btn-quiet topbar-guide">
              Providers
            </a>
            <a href="/guide/en" className="btn btn-quiet topbar-guide">
              Guide
            </a>
          </nav>
        </div>
      </header>
      <main className="report">{children}</main>
      <RelatedProjects />
    </>
  );
}
