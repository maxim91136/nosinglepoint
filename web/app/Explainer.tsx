"use client";

// 30-second explainer video at the top of the page. Without JavaScript the
// link simply opens the MP4; with it, the video plays in an overlay.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const SRC = "/video/explainer.mp4";
const POSTER = "/video/explainer-poster.jpg";

export default function Explainer({ label }: { label: string }) {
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
        className="explainer-open"
        href={SRC}
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
      >
        <img src={POSTER} alt="" width={54} height={96} />
        <span>
          <span aria-hidden="true">▶ </span>
          {label}
        </span>
      </a>
      {open &&
        createPortal(
        <div className="explainer-overlay" role="dialog" aria-modal="true" aria-label={label} onClick={() => setOpen(false)}>
          <div className="explainer-frame" onClick={(e) => e.stopPropagation()}>
            <video src={SRC} poster={POSTER} controls autoPlay muted playsInline />
            <button ref={closeRef} type="button" className="explainer-close" onClick={() => setOpen(false)}>
              Close ✕
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
