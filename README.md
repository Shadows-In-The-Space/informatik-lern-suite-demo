# Informatik Lern-Suite – 13 Visuelle Lern-Apps (114 Quests)

## English overview

A German-language, browser-based computer science learning suite: 13 interactive trainers, quizzes, explainer videos and podcasts. It runs locally without an account or API key. The public demo includes the media files (about 900 MiB total); the app loads media from the same directory as the exercises.

**Suggested walkthrough:** Open the Linux Terminal Trainer, try one quest, then open “Theorie & Übung” to play an explainer video. Alternatively, try the [Zahlungsstopp case](awareness-zahlungsstopp.html), a short defensive security awareness exercise with fictional data.

**Local launch:** Run `python3 -m http.server 8760 --bind 127.0.0.1` from the repository root and visit <http://127.0.0.1:8760/>. Node.js is only needed for the test suite. Printable learning reports are self-documentation, not an official qualification.

Ein **komplettes, 100 % offline-fähiges Auslieferungspaket** mit lernpfadgeführtem Hub-Portal (Themenfilter, Suche, Live-Medien-Badges, Fortschritts-Export/-Import & **🏆 druckbarem Lern- & EU-AI-Act-Art.-4-Nachweis**), globalem **📽️ Beamer- & ☀️ Hell/Dunkel-Modus**, durchsuchbarem Glossar, frei ziehbarem Splitter-Layout (`📐 Layout ↺` & `⤢ Groß`) und **13 interaktiven Browser-Sandboxes** für Einsteiger, Büroalltag, KI-Kompetenz & IHK-Prüfung (AP1/AP2).

## Empfohlener Lernpfad (13 Themen · 114 Quests insgesamt)

1. **Zahlensysteme & Datengrößen** (`trainers/numbers/`, 8 Quests) – 8-Bit-Lichtschalter, Dez/Bin/Hex/Oktal, Bit-Logik (`AND`/`OR`/`XOR`/`NOT`), ASCII vs. UTF-8 Bytes, `KB` vs. `KiB` & Übertragungszeit.
2. **Linux Terminal Trainer** (`trainers/linux/`, 10 Quests) – Live-Ordnerbaum, Pfadvorschau beim Tippen, 33 Bash-Befehle inkl. Pipes, Umleitung sowie **Archive & Kompression (`tar`, `gzip`, `bzip2`, `xz`, `zip`)**, 7 Offline-Medien inkl. Video & Podcast.
3. **Linux Rechte-Trainer** (`trainers/permissions/`, 10 Quests) – `ls -l`-Anatomie, `rwx` (Datei vs. Ordner), Oktal `4-2-1`, `chmod`/`chown`/`chgrp`, First-Match-Wins (`0044`), SUID/SGID/Sticky, `umask`, 7 Offline-Medien inkl. Video & Podcast.
4. **Netzwerk- & Subnetting-Trainer** (`trainers/network/`, 8 Quests) – IPv4 & CIDR (`/0`–`/32`), Subnetz-Zerleger (`/24 → /26`), Hauspost-Router & DNS, TCP 3-Wege-Handshake vs. UDP, geordnete Firewall (*First Match Wins*).
5. **Webentwicklung-Trainer** (`trainers/webdev/`, 8 Quests) – HTML, CSS Box-Model, Flexbox, lokales Bootstrap 5 (12-Spalten-Grid), Handy/Tablet/Desktop-Ansicht, Live-DOM-Baum & isolierte `iframe`-Sandbox.
6. **Programmier- & Algorithmen-Trainer (IHK FIAE)** (`trainers/programming/`, 12 Quests) – PAP & Struktogramm live synchron mit 5 Sprachen, Schreibtischtest inkl. *Selbst raten*, Arrays/2D, Stack/Queue/BST, Bubblesort (`temp`), A-Stern (`A*`)/Dijkstra/BFS/DFS & Bug-Jagd.
7. **OOP Fahrzeug-Fabrik** (`trainers/oop/`, 8 Quests) – 14 Fahrzeug-Klassen mit Live-SVG, Vererbung, Override, `super()`, Kapselung, Polymorphie & 4-Sprachen-Code-Spiegel.
8. **MySQL- / SQL-Trainer** (`trainers/mysql/`, 8 Quests) – Schul-AGs-Schema, Schritt-für-Schritt SQL-Pipeline, `INNER` vs. `LEFT JOIN`, `GROUP BY`/`HAVING`, Fremdschlüssel, Transaktionen & Index/`EXPLAIN`.
9. **Git-Trainer** (`trainers/git/`, 8 Quests) – 4-Zonen-Fluss (*Werkbank → Karton → Tresor → Cloud*), SVG-Commit-Graph, Merge-Konflikt-Löser, `rebase`/`revert`/`reset`, `push`/`pull`.
10. **Docker-Trainer** (`trainers/docker/`, 8 Quests) – `Dockerfile`, Image-Layer-Cache (`CACHED ⚡`), Container-Hafen, Port-Tunnel (`-p 8080:80`), Volumes, Bridge-Netzwerke & `docker compose`.
11. **Kryptografie-Trainer** (`trainers/crypto/`, 10 Quests) – Cäsar/XOR/AES (`ECB` vs. `CBC`), Mini-RSA, Diffie-Hellman Farbmischen, echtes SHA-256 + Salt, Digitale Signatur & HTTPS/TLS.
12. **KI-Kompetenz, JSON, APIs & n8n** (`trainers/ai-kompetenz/`, 8 Quests) – EU AI Act (Art. 4 & 4 Risikoklassen), DSGVO-Maskierung, LLMs/Tokens/Halluzination/Injection, JSON-Werkstatt, API-Keys & Key-Leak-Notfalldrill, Zero-`eval` n8n-Workflow-Sandbox.
13. **Agentic Coding & CLI-Harnesses** (`trainers/agentic-coding/`, 8 Quests) – Agent-Loop & Schrittbudget, Read-Only vs. Build-Sandbox, `MCP` vs. `Skill (SKILL.md)` vs. `Plugin` vs. `AGENTS.md`, Hermes & OpenCode, Prompt-Injection-Abwehr.

> Alle 13 Trainer enthalten im Tab **„📚 Theorie & Übung“** eine interaktive Mindmap, Lernkarten (mit Tastatursteuerung & Speicher), ein Quiz (mit Auswertung & Speicher) sowie einen druckbaren Spickzettel – 100 % offline!
>
> **Extra-Seite:** [`packlabor.html`](packlabor.html) (**Packlabor — Dateien packen unter Linux**) bietet zusätzlich eine druckbare Einzel-Unterrichtseinheit mit Pack-Simulation, Vorlesefunktion (`SpeechSynthesis`), Schritt-für-Schritt-Befehlen und 4-Fragen-Selbsttest.

## Starten im Unterricht (Linux / macOS & Windows)

- **Linux / macOS:** `./start.sh` → dann **`http://127.0.0.1:8760`** öffnen.
- **Windows:** Doppelklick auf **`start.bat`** (bindet ausschließlich lokal auf `127.0.0.1:8760` und öffnet den Browser automatisch).

## Tests & Offline-ZIP-Pakete bauen

```bash
./run_tests.sh
./scripts/package_suite.sh
```

Erzeugt zwei reproduzierbare Offline-Archive in `dist/`:
- `dist/informatik-lern-suite-standard.zip` (komplett inkl. MP4/M4A)
- `dist/informatik-lern-suite-lite.zip` (kompakt ~10 MB ohne MP4/M4A, 0 Browser-404s)
