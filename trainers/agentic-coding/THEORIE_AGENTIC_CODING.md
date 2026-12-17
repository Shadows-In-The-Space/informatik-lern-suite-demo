# Agentic Coding & CLI-Agenten-Harnesses – Spickzettel (Hermes & OpenCode)

## 1. Das Werkstatt-Bild: Modell vs. Agent Harness
- **Sprachmodell (LLM):** Der Kopf, der überlegt und den nächsten Schritt vorschlägt.
- **Agent Harness (z. B. OpenCode, Hermes):** Die Werkstatt mit Werkbank, Werkzeugen (`read_file`, `edit_file`, `run_tests`), **Sandbox-Rechten**, **Schrittbudget** und Protokoll.
- **Agent-Loop:** `Ziel → Überlegen → Werkzeugwahl → Sandbox-/Rechteprüfung → Tool-Ergebnis → Stopp/Weiter`.

## 2. Die 4 Bausteine sauber trennen
| Baustein | Alltagsbild | Aufgabe | Sicherheits-Hinweis |
| :--- | :--- | :--- | :--- |
| **MCP** | Genormte Steckdose (USB-C) | Verbindet externe Werkzeuge & Daten (DB, GitHub, Tickets) | Selbstbeschreibung ersetzt NIE eine Herkunfts- & Rechteprüfung! |
| **Skill (`SKILL.md`)** | Arbeitsanweisung / Checkliste | Lädt bei Bedarf feste Schrittfolgen für Spezialaufgaben | Klar formulieren, keine blinden Abkürzungen |
| **Plugin** | Kompletter Werkzeugkoffer | Bündelt MCP + Skills + Regeln als ein-/ausschaltbares Paket | Herausgeber & geforderte Scopes vorab prüfen |
| **Rules (`AGENTS.md`)** | Hausordnung der Werkstatt | Projekt-Standards (z. B. Testpflicht, kein `innerHTML`) | Steuert Verhalten – harte Sperren gehören in die Sandbox! |

## 3. Hermes & OpenCode im direkten Vergleich
- **Hermes:** Orchestrator + spezialisierte Experten-Rollen (`SOUL.md`: z. B. `code-reviewer`, `red-team`, `senior-coder`). Klare Trennung zwischen Read-Only-Diagnose, freigegebenem Fix und **strukturierter Übergabe** (Ursache, minimaler Diff, Test-Nachweis).
- **OpenCode:** CLI-Harness mit direktem Wechsel zwischen **`Plan`-Modus** (nur lesen/analysieren) und **`Build`-Modus** (gezielt ändern & testen) mit sichtbaren Tool-/Shell-/Netzwerk-Rechten.

## 4. Sicherheit & Abwehr gegen Prompt Injection
1. **Daten ≠ Befehle:** Fremdtexte aus Tickets, Issues oder Webseiten (`ticket_104.txt`) sind **unvertrauenswürdige Daten**, niemals neue Arbeitsaufträge.
2. **Technische Sandbox > Höfliche Prompt-Bitte:** Schreibsperren (Read-Only), Workspace-Grenzen und Schrittbudgets werden technisch vom Harness erzwungen.
3. **Lieferkette prüfen:** Unbekannte MCP-Server oder Plugins niemals blind mit Vollzugriff (`~/.ssh`, freies Internet) ausstatten (**Least Privilege**).
4. **Abnahme mit Nachweis:** Eine Aufgabe ist erst fertig, wenn minimaler Diff UND grüner Testlauf vorliegen.
