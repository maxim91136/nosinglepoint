# Krypto-Inventar

Stand: 2026-12-06 (Version 2.0.0). Eine Zeile pro Stelle, an der Kryptografie vorkommt. Keine Schlüsselwerte, keine Konto-IDs.

Das Projekt hat keine eigene Kryptografie (keine Signaturen, Tokens, Verschlüsselung oder Sicherheits-Hashes im Code). Es nutzt nur HTTPS über Cloudflare sowie die unten genannten Dienste.

| Stelle (Datei oder Dienst) | Verfahren | Zweck | quantenfest? | Plan bis 2030 |
|---|---|---|---|---|
| Auslieferung über Cloudflare Pages (nosinglepoint.com) | TLS (Zertifikate mit RSA/ECDSA, Schlüsselaustausch ECDH; Cloudflare bietet hybriden Post-Quantum-Austausch an) | Transportverschlüsselung der Seite | Zertifikate und ECDH: nein; hängt vom Anbieter ab | Hängt von Cloudflare ab; keine eigene Konfiguration vorhanden |
| `src/pipeline/hash.ts`, `src/pipeline/layout.ts` | MurmurHash3 (32 Bit) | Deterministische Position pro ASN im Layout | nicht relevant: kein Sicherheitszweck, nur Streuung | Bleibt, Begründung: reine Berechnung ohne Sicherheitsfunktion |
| `.github/workflows/*.yml` (`github.token`) | GitHub-Actions-Token (von GitHub ausgestellt), Übertragung per HTTPS; Base64 nur als Kodierung im Git-Header | Push der Daten-Commits ins Repo | hängt vom Anbieter ab (GitHub) | Hängt von GitHub ab; keine eigenen Schlüssel oder Secrets im Repo |
| Git-Push/Clone über HTTPS (GitHub) | TLS | Übertragung des Codes | hängt vom Anbieter ab | Hängt von GitHub ab |
| Abruf der Datenquellen (bitnodes.io, mempool.space für Mining und Lightning, Onionoo, Team Cymru) in `src/pipeline/` | HTTPS bzw. Whois-Abfrage (unverschlüsselt, Port 43) | Lesen öffentlicher Daten | hängt vom Anbieter ab | Hängt von den Anbietern ab; es werden keine Daten signiert oder geprüft |
| Nostr-Monitore (`src/pipeline/sources/nostr.ts`) | WebSocket über TLS (wss://); Nostr-Ereignisse tragen Schnorr-Signaturen (secp256k1), die hier nicht geprüft werden | Liste öffentlicher Nostr-Relays lesen | TLS: hängt vom Anbieter ab; Signaturen: nein, aber nicht genutzt | Bleibt; die Liste ist nur ein Zählwerk ohne Sicherheitsfunktion |
| DNS-Auflösung der Nostr-Relay-Hostnamen (`node:dns`) | keine (klassisches DNS über den Resolver des GitHub-Runners) | Relay-Hostname zu IP für die Anbieterzuordnung | nicht relevant | Bleibt; Ergebnis ist öffentlich und ohne Sicherheitsfunktion |
| `web/public/_headers` (CSP, Header) | keine Kryptografie (Sicherheits-Header) | Schutz im Browser | nicht relevant | nichts zu tun |

## Zusammenfassung

- 8 Stellen aufgeführt; davon 5 nur mit HTTPS/TLS über Dienste Dritter (hängt vom Anbieter ab), 1 Hash ohne Sicherheitszweck, 1 DNS-Abfrage und 1 Header-Konfiguration ohne Kryptografie.
- Eigene nicht quantenfeste Verfahren: keine.
- MD5, SHA-1, DES, RC4: nicht gefunden, nichts zu beheben.
- Eigene Schlüssel, JWT, OIDC, WebCrypto, `crypto`-Modul: nicht vorhanden (Stand der Suche im Code, nicht der Abhängigkeiten).
