/* Frisch halten, nur in der Home-Bildschirm-App (ohne Browserleiste).
   1. Kehrt man nach mindestens 30 Sekunden zurueck, prueft die Seite leise per HEAD,
      ob es eine neue Fassung gibt (ETag/Last-Modified), und laedt dann neu.
   2. Ganz oben nach unten ziehen laedt neu. Eigene Gesten (3D-Szene, Knoepfe,
      Felder, seitlich scrollende Tabellen) haben Vorrang.
   Im normalen Browser tut die Datei nichts. Kein Tracking, nur Anfragen an die eigene Seite. */
(function () {
  "use strict";
  var SCHWELLE = 80, WEG_MS = 30000;

  function istApp(w) {
    return w.navigator.standalone === true ||
      !!(w.matchMedia && w.matchMedia("(display-mode: standalone)").matches);
  }
  function bereit(zug) { return zug >= SCHWELLE; }
  function eigeneGeste(el) {
    return !!(el && el.closest && el.closest("canvas, button, a, input, textarea, select, [role=region], [data-keinzug]"));
  }
  function gezogen(dy) { return dy * 0.55; }

  if (typeof module === "object" && module.exports) {
    module.exports = { istApp: istApp, bereit: bereit, gezogen: gezogen, SCHWELLE: SCHWELLE, WEG_MS: WEG_MS };
  }
  if (typeof window === "undefined" || !istApp(window)) return;

  var de = (document.documentElement.lang || "en").indexOf("de") === 0;
  var stand = null, weg = 0;

  function kennung() {
    return fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(function (r) {
      return r.ok ? (r.headers.get("etag") || r.headers.get("last-modified") || "") : null;
    }).catch(function () { return null; });
  }
  kennung().then(function (k) { stand = k; });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { weg = Date.now(); return; }
    if (!weg || Date.now() - weg < WEG_MS) return;
    kennung().then(function (k) {
      if (k && stand && k !== stand) location.reload();
      else if (k) stand = k;
    });
  });

  var y0 = null, zug = 0;
  var kreis = document.createElement("div");
  kreis.className = "frisch";
  kreis.setAttribute("role", "status");
  kreis.setAttribute("aria-live", "polite");
  kreis.innerHTML = '<span class="frisch-ring" aria-hidden="true"></span><span class="frisch-text"></span>';
  var text = kreis.querySelector(".frisch-text");
  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "/frisch.css";
  document.head.appendChild(css);
  document.body.appendChild(kreis);

  function zeigen(px) {
    kreis.style.setProperty("--zug", Math.min(px, SCHWELLE * 1.4) + "px");
    kreis.classList.toggle("bereit", bereit(px));
    text.textContent = bereit(px) ? (de ? "Loslassen zum Aktualisieren" : "Release to refresh")
                                  : (de ? "Zum Aktualisieren ziehen" : "Pull to refresh");
  }

  document.addEventListener("touchstart", function (e) {
    if (window.scrollY > 0 || e.touches.length !== 1 || eigeneGeste(e.target)) { y0 = null; return; }
    y0 = e.touches[0].clientY; zug = 0;
  }, { passive: true });

  document.addEventListener("touchmove", function (e) {
    if (y0 === null) return;
    zug = gezogen(e.touches[0].clientY - y0);
    if (zug <= 4 || window.scrollY > 0) { kreis.classList.remove("sichtbar"); return; }
    kreis.classList.add("sichtbar");
    zeigen(zug);
  }, { passive: true });

  document.addEventListener("touchend", function () {
    if (y0 === null) return;
    y0 = null;
    if (bereit(zug)) {
      kreis.classList.add("laedt");
      text.textContent = de ? "Wird aktualisiert …" : "Refreshing …";
      location.reload();
    } else {
      kreis.classList.remove("sichtbar", "bereit");
    }
    zug = 0;
  }, { passive: true });
  document.addEventListener("touchcancel", function () {
    y0 = null; zug = 0; kreis.classList.remove("sichtbar", "bereit");
  }, { passive: true });
})();
