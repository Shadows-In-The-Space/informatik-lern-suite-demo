# 🚗 OOP Fahrzeug-Fabrik – Kompletter Theorie-Teil (ELI5 für Erwachsene & IHK FIAE)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende ohne Programmier-Vorkenntnisse.  
**Leitmetapher:** **„Bauplan (Klasse), Familienstammbaum (Vererbung) & Garage/Teststrecke (Objekte)“**

---

## 0. Keine Angst vor Objektorientierter Programmierung (OOP)

Stell dir vor, du baust eine Software für eine Fahrzeug-Fabrik. Ohne OOP müsstest du für jedes einzelne Auto, jeden Bus und jeden LKW alle Daten und Funktionen immer wieder neu aufschreiben. **Objektorientierte Programmierung (OOP)** ordnet Programme genau so, wie Menschen die echte Welt sehen: in **Baupläne (Klassen)** und **fertig gebaute Exemplare (Objekte)**.

---

## 1. Klasse vs. Objekt (Instanz)

- **Klasse (`class`):** Der **Bauplan / Stempel**. Er legt fest, welche **Attribute** (Eigenschaften/Daten, z. B. `marke`, `farbe`, `geschwindigkeit`) und welche **Methoden** (Fähigkeiten/Aktionen, z. B. `starten()`, `bremsen()`, `tanken()`) jedes Exemplar besitzt. *Mit einem Bauplan allein kann man noch nicht fahren!*
- **Objekt / Instanz:** Das **fertig gebaute Fahrzeug** in der Garage (`cabrio_1`, `cabrio_2`). Jedes Objekt hat seinen eigenen Speicherplatz und eigenen Zustand: Öffnest du bei `cabrio_1` das Verdeck (`verdeckOffen = true`) und lackierst es rot, bleibt `cabrio_2` geschlossen und blau!
- **Konstruktor (`__init__` in Python / `constructor` in JS / Klassenname in Java & C#):** Die Bau-Anleitung beim Erzeugen eines neuen Objekts, die Startwerte (wie `marke`, `farbe`) festlegt.

---

## 2. Abstrakte Klasse (`abstract`)

- **Abstrakte Klasse (`Fahrzeug`):** Ein **unvollständiger Grund-Bauplan**. Er sammelt alles, was **alle** Fahrzeuge gemeinsam haben (`marke`, `geschwindigkeit`, `_tankstand`, `bremsen()`, `tanken()`), lässt aber spezielle Fähigkeiten wie `starten()` bewusst offen (`abstract`).
- **Wichtige Regel:** Aus einer abstrakten Klasse darf man **kein direktes Objekt** bauen (`new Fahrzeug()` wird blockiert!). Man baut immer konkrete Unterklassen (`Auto`, `Rennauto`, `Cabrio`, `Motorrad`, `Linienbus`, `Kipper` …).

---

## 3. Vererbung (`extends` / `:`), Method-Lookup & `super()`

- **Vererbung:** Eine Unterklasse (Kindklasse) übernimmt automatisch alle Attribute und Methoden ihrer Elternklasse und fügt eigene hinzu. Beispiel: `Fahrzeug` → `Auto` → `Rennauto` / `Cabrio` / `Limousine`.
  - **Geerbt (Grau):** z. B. `bremsen()` und `tanken()` kommen von `Fahrzeug` – nichts muss doppelt programmiert werden!
  - **Neu (Grün):** z. B. `verdeckOffen` und `verdeckUmschalten()` nur bei `Cabrio`, `turboZuenden()` nur bei `Rennauto`.
- **Überschreiben (Override ⚡, Orange):** Eine Unterklasse ersetzt eine geerbte Methode durch eine eigene Version mit **demselben Namen** – z. B. `LKW.hupen()` macht „HOOOONK!!“, `Auto.hupen()` macht „Moep Moep!“.
- **Method-Lookup (Suche den Stammbaum hoch):** Ruft man `rennauto_1.bremsen()` auf, sucht die Sprache zuerst in `Rennauto` → nicht gefunden → weiter in `Auto` → nicht gefunden → Treffer in `Fahrzeug.bremsen()`!
- **`super()` (Elternmethode bewusst mitnutzen):** In `Rennauto.starten()` ruft `super().starten()` zuerst kurz den normalen Motorstart aus `Auto` auf und ergänzt danach den Sportauspuff-Sound – kein Copy-Paste!

---

## 4. Kapselung (Encapsulation · `private` 🔒)

- **Alltagsbild:** Der Tank eines Autos liegt hinter einem abschließbaren Tankdeckel. Niemand darf einfach „999 % Sprit“ oder „-50 Liter“ hineinschreiben.
- **Im Code:** Wichtige interne Attribute wie `_tankstand` sind **privat (`private`)**. Ein direkter Schreibzugriff (`auto_1._tankstand = 999`) wird blockiert! Stattdessen ändert man den Wert nur über eine **geprüfte Methode (Setter)** wie `auto_1.tanken(30)`, die ungültige Werte (negativ oder über 100 %) sicher abfängt.

---

## 5. Polymorphie („Viele Formen“)

- **Alltagsbild:** Ein einziger Startbefehl („Alle Motoren an!“) an eine gemischte Garage aus `Rennauto`, `Linienbus`, `Enduro` und `Kipper`.
- **Im Code:** Eine Schleife `for f in garage: f.starten()` behandelt alle Objekte einheitlich als `Fahrzeug` – zur Laufzeit führt dennoch **jedes Objekt automatisch seine eigene, passende `starten()`-Implementierung** aus!

---

## 6. Vier Programmiersprachen im Vergleich (Python, JavaScript, Java, C#)

| OOP-Konzept | Python | JavaScript | Java | C# |
| :--- | :--- | :--- | :--- | :--- |
| Vererbung | `class Auto(Fahrzeug):` | `class Auto extends Fahrzeug` | `class Auto extends Fahrzeug` | `class Auto : Fahrzeug` |
| Elternaufruf | `super().starten()` | `super.starten()` | `super.starten();` | `base.Starten();` |
| Kapselung | `self._tankstand` / `__` | `#tankstand` | `private int tankstand;` | `private int tankstand;` |
| Abstrakt | `ABC` + `@abstractmethod` | Konvention / Throw | `abstract class` | `abstract class` |

---

## 7. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Klasse vs. Objekt:** Wenn ich `cabrio_1.verdeckUmschalten()` aufrufe, öffnet sich dann auch das Dach von `cabrio_2`? → **Nein!** Beide nutzen denselben Bauplan (`Cabrio`), besitzen aber völlig getrennte eigene Attributwerte im Speicher.
2. **Abstrakte Klasse:** Warum scheitert `new Fahrzeug("Test")`? → **`Fahrzeug` ist abstrakt (`abstract`)** und dient nur als unvollständige Grundvorlage für konkrete Kindklassen.
3. **Vererbung:** Woher kennt ein `Rennauto` die Methode `bremsen()`, obwohl sie in `Rennauto` nicht programmiert wurde? → **Durch Vererbung** über `Auto` von der Wurzelklasse `Fahrzeug` (Method-Lookup den Stammbaum hoch).
4. **Override vs. Overload:** Was bedeutet **Override (Überschreiben)**? → Eine Unterklasse ersetzt eine geerbte Methode mit exakt gleicher Signatur durch spezielleres Verhalten (z. B. `LKW.hupen()`).
5. **`super()`:** Wozu dient `super().starten()` in `Rennauto`? → Um die Logik der Elternklasse `Auto.starten()` auszuführen und sie danach um Rennauto-Verhalten zu ergänzen, ohne Code zu duplizieren.
6. **Kapselung:** Warum ist `_tankstand` privat geschützt? → Damit keine ungültigen Zustände (z. B. `999 %` oder `-20 %`) direkt gesetzt werden können; Änderungen laufen geprüft über `tanken(liter)`.
7. **Polymorphie:** Was passiert bei `for f in garage: f.starten()` mit einem `Rennauto`, einem `Bus` und einem `Kipper`? → Jedes Objekt führt zur Laufzeit **seine eigene überschriebene `starten()`-Methode** aus (dynamische Bindung).
8. **Design-Vorteil:** Wenn sich die Bremslogik für alle 13 Fahrzeugtypen ändert, wo muss man sie ändern? → **Nur einmal zentral in `Fahrzeug.bremsen()`** (solange keine Unterklasse sie überschrieben hat).
