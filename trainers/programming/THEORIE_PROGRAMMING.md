# 🧠 Programmier- & Algorithmen-Trainer (IHK FIAE) – Kompletter Theorie-Teil (ELI5 bis Prüfungsreif)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IHK-FIAE-Prüflinge (AP1 & AP2).  
**Leitmetaphern:** **„Schubladen (Variablen), Schließfächer ab 0 (Arrays), Cola/Fanta im 3. Glas (temp-Tausch) & Schatzsucher mit Kompass (A-Stern)“**

---

## 1. Grundlagen: Variablen, Datentypen, Kontrollstrukturen & Baupläne

- **Variable (Schublade):** Ein benannter Speicherplatz für einen Wert mit festem **Datentyp**:
  - `int` (Ganze Zahl, z. B. `42`), `float`/`double` (Kommazahl, `49.99`), `string` (Text, `"Hallo"`), `bool` (Wahrheitswert `true`/`false`).
- **Modulo (`%` – Rest beim Teilen):** `7 % 2 = 1` (ungerade), `8 % 2 = 0` (gerade).
- **PAP vs. Struktogramm (IHK-Pflicht!):**
  - **PAP (Programmablaufplan, DIN 66001):** Ovale (Start/Ende), Rechtecke (Anweisung), Rauten (Verzweigung/Bedingung) verbunden mit Pfeilen.
  - **Struktogramm (Nassi-Shneiderman, DIN 66261):** Ineinander gestapelte Blöcke **ohne Pfeile** – erzwingt saubere strukturierte Programmierung!
- **Schreibtischtest (Tracetabelle):** Man spielt selbst Computer und trägt Schritt für Schritt jede Änderung jeder Variable in eine Tabelle ein – die sicherste Methode, um Logikfehler ohne PC zu finden!

---

## 2. Funktionen, Call-by-Value vs. Call-by-Reference & Rekursion

- **Funktion (Saftpresse):** Nimmt Eingaben (**Parameter**), rechnet mit lokalen Variablen auf dem **Call-Stack** und liefert ein Ergebnis per **`return`**.
- **Call-by-Value vs. Call-by-Reference:**
  - **Call-by-Value (Kopie):** Bei einfachen Werten (z. B. `int`) bekommt die Funktion nur eine Kopie – Änderungen drinnen lassen das Original unverändert!
  - **Call-by-Reference (Zimmerschlüssel):** Bei Objekten/Arrays zeigt der Parameter auf **denselben Speicherbereich im Heap** – Änderungen drinnen verändern das Original!
- **Rekursion (Matroschka-Puppen):** Eine Funktion ruft sich selbst mit einem kleineren Teilproblem auf (z. B. Fakultät `4! = 4 * 3!`). **Pflicht:** Jede Rekursion braucht eine erreichbare **Abbruchbedingung (Basisfall)**, sonst droht ein **Stack Overflow**!

---

## 3. Arrays (0-Index!), 2D-Matrizen & zentrale Datenstrukturen

- **Array / Liste (Schließfächer ab 0):** Bei Länge `5` existieren **nur die Indizes `0, 1, 2, 3, 4`**! Zugriff auf Index `5` führt zum berühmten **Off-by-One / Index-Out-of-Bounds**-Fehler.
- **2D-Array / Matrix (Kinosaal):** `saal[reihe][platz]` – durchlaufen mit zwei verschachtelten Schleifen (äußere = Reihe, innere = Spalte).
- **Lineare vs. Binäre Suche:**
  - **Lineare Suche:** Prüft Element für Element → `O(n)`.
  - **Binäre Suche (Halbier-Trick):** Funktioniert **nur auf sortierten Listen**, halbiert in jedem Schritt den Suchbereich → blitzschnell in **`O(log n)`**!
- **Die 4 IHK-Datenstrukturen:**
  - **Stack (Pfannkuchen-Stapel · LIFO):** *Last-In-First-Out* (`push`/`pop`) – Basis für Tiefensuche (DFS) & Funktionsaufrufe (Call-Stack).
  - **Queue (Eis-Schlange · FIFO):** *First-In-First-Out* (`enqueue`/`dequeue`) – Basis für Breitensuche (BFS) & Druckerwarteschlangen.
  - **HashMap / Dictionary (Garderobenmarke):** Schlüssel-Wert-Paare (`Key → Value`) mit durchschnittlich **`O(1)`**-Zugriff.
  - **Binärer Suchbaum (BST):** Links immer kleiner, rechts immer größer; **In-Order-Durchlauf (Links → Mitte → Rechts)** liefert alle Werte sortiert!

---

## 4. Sortieren (Bubblesort & Dreieckstausch) & Big-O-Komplexität

- **Dreieckstausch mit `temp` (Cola & Fanta):** Um zwei Gläser zu tauschen, braucht man ein 3. leeres Glas: `temp = a; a = b; b = temp;` (Ohne `temp` geht ein Wert verloren!).
- **Bubblesort:** Vergleicht Nachbarn; die größte Zahl „blubbert“ nach rechts.
  - Mit **`getauscht`-Flag (Optimierung):** Bricht ab, sobald ein Durchlauf ohne Tausch bleibt → **Best Case `O(n)`** (bei bereits sortierter Liste!), **Worst/Average Case `O(n²)`**.
- **Big-O-Übersicht:** `O(1)` konstant < `O(log n)` logarithmisch < `O(n)` linear < `O(n log n)` < `O(n²)` quadratisch.

---

## 5. Wegsuche (Pathfinding): A-Stern (`A*`), Dijkstra, BFS & DFS

- **A-Stern (`A*` – Schatzsucher mit Kompass):** Bewertet jedes Feld mit **`f(n) = g(n) + h(n)`**:
  - **`g(n)`:** Tatsächliche bisherige Wegkosten vom Start (z. B. Sumpf kostet mehr als Wiese!).
  - **`h(n)` (Heuristik):** Geschätzte Restdistanz zum Ziel (z. B. Manhattan-Distanz).
  - **Open List:** Noch zu prüfende Felder (kleinstes `f` wird zuerst gewählt!) · **Closed List:** Bereits abgehakte Felder.
- **Vergleich:**
  - **Dijkstra:** Wie A*, aber ohne Kompass (`h = 0`) – findet immer den billigsten Weg, prüft aber in alle Richtungen.
  - **BFS (Breitensuche · Queue):** Wie eine Wasserwelle – findet kürzesten Weg bei **gleichen** Schrittkosten.
  - **DFS (Tiefensuche · Stack):** Wie ein Wollfaden – geht erst tief in einen Gang, garantiert **nicht** den kürzesten Weg!

---

## 6. Software-Testen & IHK-Bug-Jagd

- **Fehlerarten:** **Syntaxfehler** (Grammatik, startet gar nicht), **Laufzeitfehler** (Absturz z. B. Division durch 0 / Index-Out-of-Bounds), **Logikfehler** (läuft durch, rechnet aber falsch – z. B. `>` statt `>=` am Grenzwert `50 €`!).
- **Grenzwertanalyse & Äquivalenzklassen (Black-Box-Test):** Bei „Ab 50 € versandkostenfrei“ testet man zwingend genau `49.99`, **`50.00`** und `50.01`!

---

## 7. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Warum scheitert `arr[5]` bei einem Array der Länge 5?** → Indizes beginnen bei `0` (`0..4`), Index `5` liegt außerhalb (**Off-by-One / Index-Out-of-Bounds**).
2. **Warum braucht ein Tausch zweier Variablen `temp`?** → Ohne Hilfsvariable überschreibt `a = b` den ursprünglichen Wert von `a` unwiederbringlich.
3. **Welche Voraussetzung braucht die Binäre Suche?** → Eine **sortierte** Liste! Laufzeit ist dann `O(log n)`.
4. **Unterschied Stack vs. Queue?** → Stack = **LIFO** (zuletzt rein, zuerst raus), Queue = **FIFO** (zuerst rein, zuerst raus).
5. **Was passiert bei einer Rekursion ohne Abbruchbedingung?** → Unendliche Selbstaufrufe führen zum **Stack Overflow**.
6. **Wofür stehen `g`, `h` und `f` beim A*-Algorithmus?** → `g` = echte Kosten ab Start, `h` = geschätzte Restkosten zum Ziel (Heuristik), `f = g + h` = Gesamtschätzung.
7. **Was ist der Best Case von optimiertem Bubblesort (mit `getauscht`-Flag)?** → **`O(n)`** bei einer bereits sortierten Liste (1 Durchlauf ohne Tausch → Abbruch).
8. **Welche Testwerte prüft die Grenzwertanalyse bei „versandkostenfrei ab 50 €“?** → Direkt unterhalb (`49,99 €`), exakt am Grenzwert (`50,00 €`) und direkt darüber (`50,01 €`).
