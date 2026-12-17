# 🗄️ MySQL- & SQL-Trainer – Kompletter Theorie-Teil (ELI5 für Erwachsene & IHK FIAE)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende.  
**Leitmetapher:** **„Die Schul-AGs Datenbank (Tabellen-Netz, Anmeldezettel & SQL-Fließband)“**

---

## 0. Warum Relationale Datenbanken (und nicht einfach eine Excel-Tabelle)?

Stell dir vor, in einer Excel-Liste steht jeder Schülername und jeder AG-Raum zwanzigmal wiederholt. Ändert die Robotik-AG den Raum, musst du 20 Zeilen korrigieren – vergisst du eine, widersprechen sich die Daten (**Änderungsanomalie**). **Relationale Datenbanken (wie MySQL)** teilen Daten sauber in verknüpfte **Tabellen** auf:
- `Schueler (id, name, klasse)`
- `AG (id, titel, raum)` *(Besonderheit im Kurs: die AG „Schach“ hat absichtlich 0 Anmeldungen!)*
- `Anmeldung (schueler_id, ag_id)` *(Verbindungstabelle für die n:m-Beziehung)*

---

## 1. Primärschlüssel (`PRIMARY KEY`) & Fremdschlüssel (`FOREIGN KEY`)

- **Primärschlüssel (`PRIMARY KEY` · 🔑):** Identifiziert jede Zeile einer Tabelle eindeutig (`Schueler.id`, `AG.id`). Kein Wert darf doppelt vorkommen oder `NULL` sein!
- **Fremdschlüssel (`FOREIGN KEY` · 🔗):** Verweist auf den Primärschlüssel einer anderen Tabelle (`Anmeldung.ag_id → AG.id`) und schützt die **referenzielle Integrität**: Versuchst du `INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 99)`, blockiert MySQL das automatisch, weil es keine AG 99 gibt!

---

## 2. Die echte SQL-Ausführungs-Pipeline (Das Fließband)

Obwohl wir `SELECT` ganz am Anfang schreiben, verarbeitet MySQL jede Abfrage intern in einer festen Reihenfolge:

```text
1. FROM       -> Ausgangstabelle laden
2. JOIN       -> Zweite Tabelle über Schlüssel verbinden
3. WHERE      -> Einzelne Zeilen filtern (VOR dem Gruppieren!)
4. GROUP BY   -> Zeilen mit gleichem Wert in Körbe/Gruppen packen
5. HAVING     -> Ganze Gruppen filtern (z. B. HAVING COUNT(...) >= 2)
6. SELECT     -> Gewünschte Spalten & Berechnungen auswählen
7. ORDER BY   -> Ergebnis sortieren (ASC / DESC)
8. LIMIT      -> Anzahl der ausgegebenen Zeilen begrenzen
```

**Der häufigste Prüfungsfehler:** `WHERE` darf **keine** Aggregatfunktionen wie `COUNT()` filtern, weil `WHERE` *vor* `GROUP BY` läuft! Für Gruppenfilter nutzt man immer **`HAVING`**.

---

## 3. `INNER JOIN` vs. `LEFT JOIN` (Wo ist die Schach-AG?)

- **`INNER JOIN` (🤝 Nur passende Paare):** Liefert **nur** Zeilen, die auf beiden Seiten einen Partner finden. Da sich niemand für „Schach“ angemeldet hat, fällt „Schach“ beim `INNER JOIN` komplett weg!
- **`LEFT JOIN` (⬅️ Alle Links + `NULL`):** Behält **alle** Zeilen der linken Tabelle (`AG`) – auch wenn rechts keine Anmeldung existiert! In den rechten Spalten steht dann **`NULL`**.
- **Wichtiger Zähl-Trick (`COUNT`):** `COUNT(*)` zählt Zeilen (und würde bei „Schach“ fälschlich `1` zählen!). **`COUNT(Anmeldung.schueler_id)`** ignoriert `NULL` und liefert für „Schach“ korrekt **`0`**!

---

## 4. Transaktionen (ACID: `BEGIN`, `COMMIT`, `ROLLBACK`)

- **Alltagsbild:** Eine Banküberweisung besteht aus zwei Schritten: Abbuchen und Gutschreiben. Beide müssen gemeinsam klappen – oder gar nicht!
- **`BEGIN`:** Startet eine geschützte Transaktion.
- **`ROLLBACK`:** Macht alle Änderungen seit `BEGIN` komplett rückgängig.
- **`COMMIT`:** Speichert alle Änderungen dauerhaft ab.
- **ACID-Prinzip (IHK):** **A**tomicity (Alles oder Nichts), **C**onsistency (Regeln bleiben gültig), **I**solation (parallele Zugriffe stören sich nicht), **D**urability (nach `COMMIT` dauerhaft sicher).

---

## 5. Performance: Index & `EXPLAIN`

- **Ohne Index (Full Table Scan 🐢):** MySQL muss jede einzelne Zeile von oben bis unten durchlesen.
- **Mit Index (`CREATE INDEX idx_ag ON Anmeldung(ag_id)` · ⚡):** Wie ein sortiertes Stichwortverzeichnis (B-Baum) hinten im Buch – MySQL springt direkt zu den gesuchten Treffern (**Index Lookup**).
- **`EXPLAIN SELECT ...`:** Zeigt dir vorab den Ausführungsplan von MySQL (Full Table Scan vs. Index-Nutzung).

---

## 6. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Warum braucht `Anmeldung` einen Fremdschlüssel auf `AG.id`?** → Zur Sicherung der **referenziellen Integrität**, damit keine ungültigen Anmeldungen auf nicht existierende AGs (`ag_id = 99`) entstehen.
2. **Wann läuft `WHERE`, wann `HAVING`?** → `WHERE` filtert **einzelne Zeilen vor `GROUP BY`**, `HAVING` filtert **ganze Gruppen nach `GROUP BY`** (z. B. `HAVING COUNT(...) >= 2`).
3. **Unterschied `INNER JOIN` vs. `LEFT JOIN` bei leerer Schach-AG?** → `INNER JOIN` lässt „Schach“ weg; `LEFT JOIN` ab `AG` behält „Schach“ mit `NULL` in den Anmeldungsspalten.
4. **Warum liefert `COUNT(Anmeldung.schueler_id)` für Schach `0`, aber `COUNT(*)` liefert `1`?** → `COUNT(spalte)` ignoriert `NULL`-Werte, während `COUNT(*)` die gesamte Ergebniszeile zählt.
5. **Was bewirkt `ROLLBACK` nach `BEGIN` und `UPDATE`?** → Alle Änderungen seit `BEGIN` werden verworfen und die Tabelle kehrt exakt in den Ausgangszustand zurück.
6. **Wofür steht das „A“ in ACID?** → **Atomicity (Unteilbarkeit)**: Eine Transaktion wird entweder vollständig (`COMMIT`) oder gar nicht (`ROLLBACK`) ausgeführt.
7. **Was zeigt `EXPLAIN` nach `CREATE INDEX`?** → Statt eines langsamen *Full Table Scan* nutzt MySQL einen schnellen *Index Lookup*.
8. **Haben Indizes auch einen Nachteil?** → Ja: Sie benötigen zusätzlichen Speicherplatz und machen Schreibvorgänge (`INSERT`/`UPDATE`/`DELETE`) minimal langsamer, weil der Index mitgepflegt werden muss.
