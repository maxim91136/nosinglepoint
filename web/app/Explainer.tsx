"use client";

// 30-second explainer video. Without JavaScript the link opens the MP4;
// with it, the video plays in an overlay.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const VIDEO = {
  en: { src: "/video/explainer.mp4", poster: "/video/explainer-poster.jpg" },
  de: { src: "/video/explainer-de.mp4", poster: "/video/explainer-de-poster.jpg" },
} as const;

export default function Explainer({ label, short, close, lang }: { label: string; short: string; close: string; lang: "en" | "de" }) {
  const { src: SRC, poster: POSTER } = VIDEO[lang];
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <a
        className="btn explainer-open"
        href={SRC}
        aria-label={label}
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
      >
        <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
          <path d="M0 0 L10 6 L0 12 Z" fill="currentColor" />
        </svg>
        <span className="explainer-long">{label}</span>
        <span className="explainer-short">{short}</span>
      </a>
      {open &&
        createPortal(
          <div className="explainer-overlay" role="dialog" aria-modal="true" aria-label={label} onClick={() => setOpen(false)}>
            <div className="explainer-frame" onClick={(e) => e.stopPropagation()}>
              <video src={SRC} poster={POSTER} controls autoPlay muted playsInline />
              <button ref={closeRef} type="button" className="btn explainer-close" onClick={() => setOpen(false)}>
                {close}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
