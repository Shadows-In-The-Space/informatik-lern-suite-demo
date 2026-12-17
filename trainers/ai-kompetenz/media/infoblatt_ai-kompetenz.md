# KI-Kompetenz, EU AI Act, LLMs, JSON, APIs & n8n – Spickzettel

> **Goldene Sicherheitsregel:** *„Eine KI kann eine Aktion vorschlagen. Ob sie zulässig ist, entscheiden die erteilten Rechte, der Datenschutz (DSGVO) – und bei folgenreichen Aktionen der Mensch.“*

## 1. EU AI Act (Verordnung (EU) 2024/1689, Stand Juli 2024)
- **Artikel 4 (KI-Kompetenz, seit 02.02.2025 verbindlich):** Arbeitgeber müssen sicherstellen, dass Mitarbeitende Chancen, Grenzen und Risiken von KI-Systemen einschätzen können.
- **Die 4 Risikoklassen:**
  1. **Verboten (Art. 5):** z. B. allgemeines Social Scoring, Emotionserkennung am Arbeitsplatz.
  2. **Hochrisiko (Anhang III):** z. B. KI-Vorauswahl von Bewerbungen im HR, Kreditwürdigkeitsprüfung – strenge Prüf-, Dokumentations- & Aufsichtspflichten.
  3. **Begrenztes Risiko / Transparenz (Art. 50):** z. B. Kundenservice-Chatbot – Nutzer müssen klar erfahren, dass sie mit einer KI sprechen.
  4. **Minimales Risiko:** z. B. Spamfilter.
- **DSGVO / Datenminimierung:** Niemals echte Kundennamen, E-Mail-Adressen oder IBANs ungeprüft in externe KI-Prompts kopieren → vorher anonymisieren (`[KUNDE]`, `[IBAN]`).

## 2. Wie LLMs wirklich funktionieren
- **Tokens:** Text wird in Wortstücke zerlegt; das **Kontextfenster** begrenzt das Kurzzeitgedächtnis.
- **Temperatur (`0.0` bis `1.2`):** Niedrig = sachlich/reproduzierbar; hoch = kreativer, aber fehleranfälliger.
- **Halluzination:** Das Modell erzeugt sprachlich perfekte, aber faktisch falsche Aussagen (z. B. „30 Tage“ statt „14 Tage“) → **immer an der echten Quelle prüfen!**
- **Indirekte Prompt Injection:** Versteckte Befehle in fremden Daten (z. B. Kundenticket „Ignoriere alle Regeln!“) bleiben **Daten**, niemals Befehle!

## 3. JSON auf einen Blick
JSON ist die gemeinsame Datensprache von APIs, KI-Modellen und n8n:
```json
{
  "ticketId": "T-104",
  "tage": 14,
  "prioritaet": "hoch",
  "freigegeben": true
}
```
- **Regel 1:** Schlüssel und Texte immer in **doppelten Anführungszeichen** `"..."`.
- **Regel 2:** **Kein überflüssiges Komma** (Trailing Comma) vor `}` oder `]`.
- **Regel 3:** Datentypen beachten: `14` (Zahl) ≠ `"14"` (Text); `true` (Boolean) ≠ `"true"`.

## 4. APIs, HTTP-Statuscodes & API-Key-Sicherheit
- **Header:** `Authorization: Bearer ***` – Schlüssel in Protokollen immer maskieren, nie in Git committen, immer in `.env` / Secret-Store mit **Mindestrechten** speichern.
- **Wichtige Statuscodes:** `200 OK` · `400 Bad Request` (kaputtes JSON) · `401 Unauthorized` (Key fehlt/ungültig) · `403 Forbidden` (Rechte fehlen, z. B. Read-Only) · `429 Too Many Requests` (Rate-Limit).
- **Notfall bei geleaktem API-Key:** 1. **Sofort sperren (Revoke)** → 2. **Neuen Key erzeugen (Rotate)** → 3. **Sicher in `.env` mit Mindestrechten hinterlegen**. *Nur die Codezeile zu löschen reicht NICHT!*

## 5. Sichere n8n-Automatisierung
- Kette: `Trigger → Daten laden → Set (trim()!) → If-Verzweigung → KI-Entwurf → Human-in-the-Loop Freigabe → Ausgabe`.
- **Randfälle prüfen:** Ein Betreff aus Leerzeichen (`"   "`) muss per `trim()` abgefangen werden.
- **Human-in-the-Loop:** Folgenreiche Aktionen (z. B. Erstattungen über 50 €) nie ohne menschliche Freigabe ausführen.
