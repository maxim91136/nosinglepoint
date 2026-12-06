"use client";

// A page section that folds shut on phones. On wide screens it is always open
// and the header row is hidden (the section's own rail heading is shown);
// on phones a compact header with a one-line summary opens and closes it.
// Without JavaScript every section stays open.

import { useEffect, useState, type ReactNode } from "react";
import "./fold.css";

const PHONE = "(max-width: 900px)";

export default function Fold({
  id,
  className = "",
  title,
  summary,
  children,
}: {
  id: string;
  className?: string;
  title: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const linked = window.location.hash.slice(1).startsWith(id);
    if (mq.matches && !linked) setOpen(false);
    const onHash = () => {
      if (window.location.hash.slice(1).startsWith(id)) setOpen(true);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [id]);

  return (
    <section className={`section fold ${className}`} id={id} aria-label={title}>
      <details open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="fold-summary">
          <span className="wrap fold-row">
            <span className="fold-text">
              <span className="fold-title">{title}</span>
              <span className="fold-sub">{summary}</span>
            </span>
            <svg className="fold-chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
        </summary>
        {children}
      </details>
    </section>
  );
}
