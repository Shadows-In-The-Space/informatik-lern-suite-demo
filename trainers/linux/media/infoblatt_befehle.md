# Linux Terminal: Infoblatt & Befehls-Spickzettel

---

## 1. Mutmacher-Einstieg: Keine Angst vor dem schwarzen Fenster

Das Linux-Terminal (auch Konsole, Kommandozeile oder Bash genannt) zeigt nach dem Öffnen ein einfaches Fenster mit einem blinkenden Strich. Statt mit der Maus auf grafische Symbole zu klicken, werden dem Computer kurze Text-Aufträge erteilt und mit der Enter-Taste bestätigt. Das System führt den Befehl aus und zeigt das Ergebnis direkt darunter an.

*   **Der Prompt:** Die Textzeile vor dem blinkenden Strich (z. B. `alex@ubuntu:~$`) ist die Eingabeaufforderung des Computers. Sie bedeutet im übertragenen Sinne: *„Hallo Alex (Benutzer), du befindest dich auf dem Rechner ubuntu in deinem Home-Ordner (~) und bist ein normaler Benutzer ($) – welchen Befehl soll ich als Nächstes ausführen?“*
*   **Datei vs. Ordner (Directory):** 
    *   Eine **Datei** ist wie ein einzelnes Blatt Papier (z. B. `notizen.txt` oder ein Foto `urlaub.jpg`).
    *   Ein **Ordner** ist wie ein Aktenordner oder ein Zimmer, das mehrere Blätter Papier und weitere Unterordner enthalten kann.
*   **Die 3 wichtigsten Helfer-Tasten:**
    1.  **Enter-Taste (Eingabetaste):** Schickt den eingegebenen Befehl zur Ausführung ab.
    2.  **Tab-Taste (links über der Feststelltaste):** Vervollständigt angefangene Ordner- oder Dateinamen automatisch nach den ersten Buchstaben (z. B. wird `cd pr` durch Drücken der Tab-Taste zu `cd projekte/` ergänzt, was Tippfehler zuverlässig verhindert).
    3.  **Pfeiltaste nach oben (↑):** Ruft den zuletzt eingegebenen Befehl wieder auf, um ihn schnell zu korrigieren oder erneut auszuführen.
*   **Wichtige Regel zu Leerzeichen:** Leerzeichen trennen die einzelnen Teile eines Befehls voneinander. Enthält ein Text oder ein Name selbst Leerzeichen (z. B. `Hallo Welt`), muss dieser zwingend in Anführungszeichen gesetzt werden (`"Hallo Welt"`).

---

## 2. Das Linux-Dateisystem: Das Haus mit Zimmern & Pfade

### 2.1. Das Linux-Haus & wichtige Zimmer
Das gesamte Linux-Dateisystem lässt sich wie ein Haus mit verschiedenen Zimmern verstehen:

*   **Wurzelverzeichnis `/` (Root):** Stellt das gesamte Haus bzw. den Haupteingang dar. Alle Ordner und Dateien beginnen bei `/`. Unter Linux gibt es keine Laufwerksbuchstaben wie `C:\`.
*   **Home-Ordner `~` (z. B. `/home/alex`):** Das persönliche Wohnzimmer des jeweiligen Benutzers. Die Tilde `~` dient als Abkürzung. Der Befehl `cd ~` führt von jedem beliebigen Ort direkt dorthin zurück.
*   **Aktueller Standort (Working Directory):** Das Zimmer, in dem man sich aktuell befindet (abfragbar über den Befehl `pwd`).
*   **Punkt `.` und Doppelpunkt `..`:**
    *   `.` (einzelner Punkt) = Genau das aktuelle Zimmer (aktueller Ordner).
    *   `..` (Doppelpunkt) = Eine Tür raus in den Flur bzw. eine Ebene höher (Elternordner).
*   **Versteckte Dateien (`.name`):** Dateien, deren Name mit einem Punkt beginnt (z. B. `.geheim.txt` oder `.bashrc`), sind standardmäßig unsichtbar – wie Konfigurationszettel hinter einem Bild. Sie werden erst durch den Befehl `ls -a` sichtbar gemacht.

**Wichtige Standard-Zimmer (Systemordner):**
*   `/home` – Die persönlichen Zimmer aller normalen Benutzer (z. B. `/home/alex`).
*   `/etc` – Der Sicherungskasten des Systems mit allen Konfigurationsdateien.
*   `/var/log` – Das Tagebuch (Logdateien) von Servern und Programmen.
*   `/bin` und `/usr/bin` – Der Werkzeugkasten mit den ausführbaren Programmen (z. B. `ls`, `cp`, `grep`).
*   `/tmp` – Die Ablage für temporäre Zettel und Daten, die beim Systemneustart meist gelöscht werden.

### 2.2. Relativer vs. Absoluter Pfad (Die Wegbeschreibung)
*   **Absoluter Pfad:** Beginnt immer mit dem Wurzelverzeichnis `/`. Er entspricht einer vollständigen Postadresse (z. B. `/home/alex/projekte/webapp/index.html`) und funktioniert unabhängig vom aktuellen Standort.
*   **Relativer Pfad:** Beginnt OHNE `/`. Er entspricht einer Wegbeschreibung ab dem aktuellen Standort (z. B. `projekte/webapp` für „geh in diesen Unterordner“ oder `../bilder` für „geh eine Ebene höher und dort in den Ordner bilder“). Er erfordert das Wissen über den aktuellen Standort (`pwd`).

---

## 3. Komplette Übersicht: Alle 33 Bash-Befehle

Ein klassischer Linux-Befehl setzt sich aus drei Bausteinen zusammen: `BEFEHL [OPTIONEN/FLAGS] [ARGUMENTE]`.

| Befehl & Syntax | Kinderleichte Erklärung | Wichtigste Flags / Optionen | Praxis-Beispiel |
| :--- | :--- | :--- | :--- |
| `pwd` | Zeigt den exakten aktuellen Standort im Dateisystem an (Print Working Directory). | *Keine* | `pwd` |
| `ls [Optionen] [Ordner]` | Listet den Inhalt eines Ordners auf. | `-a` (versteckte Dateien); `-l` (lange Liste mit Rechte/Größe); `-la` (kombiniert); `-R` (rekursiv) | `ls -la` |
| `cd [Zielordner]` | Wechselt den aktuellen Ordner. | *Keine* | `cd projekte` / `cd ..` / `cd ~` |
| `tree [Ordner]` | Stellt die Ordnerstruktur als übersichtlichen Text-Baum dar. | `-a` (inklusive versteckter Dateien) | `tree -a` |
| `mkdir [-p] <Ordner>` | Erstellt einen neuen Ordner. | `-p` (erstellt fehlende Zwischenordner automatisch mit) | `mkdir -p urlaub/2026/fotos` |
| `touch <Datei>` | Erstellt eine neue, leere Datei oder aktualisiert deren Zeitstempel. | *Keine* | `touch notiz.txt` |
| `cp [-r] <Quelle> <Ziel>` | Kopiert Dateien oder Ordner (das Original bleibt erhalten). | `-r` (rekursiv; Pflicht zum Kopieren von Ordnern) | `cp -r bilder projekte/backup/` |
| `mv <Quelle> <Ziel>` | Verschiebt eine Datei/einen Ordner ODER benennt sie/ihn um. | *Keine* | `mv todo.txt archiv/` / `mv alt.txt neu.txt` |
| `rm [-r] [-f] <Pfad>` | Löscht Dateien oder Ordner dauerhaft (ohne Papierkorb). | `-r` (rekursiv für Ordner samt Inhalt); `-f` (erzwingt Löschung) | `rm -r alt_ordner` |
| `rmdir <Ordner>` | Löscht einen Ordner, jedoch nur, wenn dieser vollkommen leer ist. | *Keine* | `rmdir leerer_ordner` |
| `cat [-n] <Datei>` | Gibt den gesamten Inhalt einer Datei direkt im Terminal aus. | `-n` (nummeriert alle Zeilen fortlaufend) | `cat -n notiz.txt` |
| `head [-n Anzahl] <Datei>` | Zeigt die ersten Zeilen (den Anfang) einer Datei an. | `-n <Zahl>` (Anzahl der Zeilen) | `head -n 3 logs/server.log` |
| `tail [-n Anzahl] <Datei>` | Zeigt die letzten Zeilen (das Ende) einer Datei an. | `-n <Zahl>` (Anzahl der Zeilen) | `tail -n 3 logs/server.log` |
| `echo "Text"` | Gibt den angegebenen Text im Terminal aus. | *Keine* | `echo "Hallo" > notiz.txt` |
| `grep [-i] [-n] [-r] <Muster> [Datei/Ordner]` | Filtert Textzeilen heraus, die das Suchwort enthalten. | `-i` (ignoriert Groß-/Kleinschreibung); `-n` (Zeilennummern); `-r` (durchsucht Ordner) | `grep -in error logs/server.log` |
| `find [Startordner] [-name "Muster"] [-type f\|d]` | Durchsucht den Ordnerbaum gezielt nach Dateinamen oder Typen. | `-name` (Suchmuster); `-type f` (nur Dateien); `-type d` (nur Ordner) | `find . -name "*.txt"` |
| `wc [-l|-w|-c] [Datei]` | Zählt Inhalt einer Datei (Word Count). | `-l` (zählt Zeilen); `-w` (zählt Wörter); `-c` (zählt Zeichen/Bytes) | `wc -l notiz.txt` |
| `sort [-r] [Datei]` | Sortiert Textzeilen einer Datei alphabetisch. | `-r` (kehrt Sortierung um: Z bis A) | `sort liste.txt` |
| `uniq [-c]` | Entfernt aufeinanderfolgende, doppelte Zeilen. | `-c` (zählt Häufigkeit der Zeilen) | `sort liste.txt \| uniq` |
| `chmod <Modus> <Datei>` | Ändert die Zugriffsrechte einer Datei oder eines Ordners. | `+x` (macht ausführbar); `644` (Lesen/Schreiben Besitzer, Rest Lesen); `755` (Vollzugriff Besitzer, Rest Lesen/Ausführen) | `chmod +x start.sh` |
| `whoami` | Zeigt den Benutzernamen des aktuell angemeldeten Kontos an. | *Keine* | `whoami` |
| `history` | Gibt eine Liste der zuletzt im Terminal eingegebenen Befehle aus. | *Keine* | `history` |
| `man <Befehl>` | Öffnet das offizielle Handbuch (Manual) zu einem Befehl. | *Keine* | `man grep` |
| `clear` | Säubert das Terminal-Fenster von bisherigen Textausgaben. | *Keine* | `clear` |
| `tar -[c\|x\|t][z\|j\|J][v]f <Archiv> [Ziele]` | Bündelt Dateien/Ordner in ein Archiv („Umzugskarton“) und komprimiert optional mit gzip/bzip2/xz. | `-c` (erstellen); `-x` (entpacken); `-t` (auflisten); `-v` (anzeigen); `-f` (Archivname); `-z` (gzip); `-j` (bzip2); `-J` (xz); `-C` (Zielordner) | `tar -czvf backup.tar.gz webapp/` |
| `gzip [-k] [-d] <Datei>` | Komprimiert eine einzelne Datei schnell zu `.gz` (ersetzt Original ohne `-k`). | `-k` (Original behalten); `-d` (entpacken) | `gzip -k logs/server.log` |
| `gunzip [-k] <Datei.gz>` | Entpackt eine `.gz`-Datei wieder in den Ursprungszustand. | `-k` (Archiv behalten) | `gunzip logs/server.log.gz` |
| `bzip2 [-k] [-d] <Datei>` | Komprimiert eine einzelne Datei stärker zu `.bz2`. | `-k` (Original behalten); `-d` (entpacken) | `bzip2 -k logs/server.log` |
| `bunzip2 [-k] <Datei.bz2>` | Entpackt eine `.bz2`-Datei wieder zum Original. | `-k` (Archiv behalten) | `bunzip2 logs/server.log.bz2` |
| `xz [-k] [-d] <Datei>` | Komprimiert eine einzelne Datei maximal zu `.xz`. | `-k` (Original behalten); `-d` (entpacken) | `xz -k logs/server.log` |
| `unxz [-k] <Datei.xz>` | Entpackt eine `.xz`-Datei wieder zum Original. | `-k` (Archiv behalten) | `unxz logs/server.log.xz` |
| `zip [-r] <Archiv.zip> <Quellen>` | Erstellt ein plattformübergreifendes `.zip`-Archiv (Windows/macOS/Linux). | `-r` (rekursiv für ganze Ordner) | `zip -r dokumente.zip dokumente` |
| `unzip [-l] [-d Ziel] <Archiv.zip>` | Listet oder entpackt `.zip`-Archive. | `-l` (nur auflisten); `-d` (Zielordner) | `unzip -l dokumente.zip` |

---

## 4. Archive & Kompression (`tar`, `gzip`, `bzip2`, `xz`, `zip`)

Unter Linux sind **Archivieren (Bündeln)** und **Komprimieren (Schrumpfen)** zwei getrennte Aufgaben:

*   **`tar` = Der Umzugskarton:** Bündelt viele Dateien und Ordner samt Rechten zu einer einzigen `.tar`-Datei – macht die Daten aber allein **noch nicht kleiner**!
*   **`gzip`, `bzip2`, `xz` = Der Vakuumbeutel:** Schrumpfen jeweils nur **eine einzelne Datei**. Kombiniert man sie mit `tar` (`-z`, `-j`, `-J`), entstehen `.tar.gz`, `.tar.bz2` oder `.tar.xz`.
*   **`zip` / `unzip` = Der Reisekoffer:** Bündelt und komprimiert gleichzeitig in einem Schritt – ideal für den Austausch mit Windows und macOS.

| Verfahren | Endung | `tar`-Flag | Einzel-Tool | Tempo | Platzersparnis | Typischer Einsatz |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **tar (ohne)** | `.tar` | *keins* | `tar` | Sehr schnell | 0 % (nur Bündel) | Dateien unverändert zusammenfassen |
| **gzip** | `.tar.gz` / `.tgz` / `.gz` | `-z` | `gzip` / `gunzip` | Sehr schnell | Gut (Standard) | Tägliche Backups, Logs, Web-Pakete |
| **bzip2** | `.tar.bz2` / `.tbz2` / `.bz2` | `-j` | `bzip2` / `bunzip2` | Mittel | Stark | Quellcode, Hotfix-Archive |
| **xz** | `.tar.xz` / `.txz` / `.xz` | `-J` | `xz` / `unxz` | Langsamer | Maximal | Linux-Kernel & große Komplettbackups |
| **zip** | `.zip` | *eigenes Tool* | `zip` / `unzip` | Schnell | Gut (DEFLATE) | Austausch mit Windows/macOS |

**Merksatz zu `-f` bei `tar`:** Das `-f` muss immer **direkt vor dem Archivnamen** stehen (`tar -czvf archiv.tar.gz quelle/`, niemals `-cfz`!). Vor dem Entpacken großer Archive empfiehlt sich immer ein Blick mit `-t` (z. B. `tar -tjvf hotfix.tar.bz2`), und mit `-C <Zielordner>` wird sauber in einen bestimmten Ordner entpackt.

---

## 5. Das Fließband & Dateiumleitungen: Pipes (|) und Symbole (> / >>)

Werkzeuge lassen sich im Terminal flexibel wie Bausteine miteinander kombinieren:

*   **Fließband / Pipe (`|`):** Leitet die Textausgabe des linken Befehls direkt als Eingabe an den rechten Befehl weiter.
    *   *Beispiel 1:* `grep ERROR logs/server.log | wc -l` (Filtert alle Fehlerzeilen heraus und zählt diese anschließend).
    *   *Beispiel 2:* `sort notizen.txt | uniq` (Sortiert die Zeilen alphabetisch und entfernt doppelte Einträge).
*   **Umleitung überschreiben (`>`):** Leitet eine Ausgabe in eine Datei um. Ist die Datei vorhanden, wird deren Inhalt vollständig überschrieben.
    *   *Beispiel:* `echo "Hallo" > datei.txt`
*   **Umleitung anhängen (`>>`):** Hängt eine Ausgabe unten an eine bestehende Datei an, ohne den bisherigen Inhalt zu löschen.
    *   *Beispiel:* `echo "Zeile 2" >> datei.txt`

---

## 6. Linux-Berechtigungen kurz erklärt (rwx & chmod)

Bei der detaillierten Ordnerauflistung (`ls -l`) werden vor jeder Datei 10 Zeichen angezeigt (z. B. `-rwxr-xr--`):

*   **Zeichen 1 (Dateityp):** `-` steht für eine normale Datei, `d` steht für einen Ordner (Directory).
*   **Zeichen 2–4 (`rwx`):** Rechte für den **Besitzer (User / u)**.
*   **Zeichen 5–7 (`r-x`):** Rechte für die **Gruppe (Group / g)**.
*   **Zeichen 8–10 (`r--`):** Rechte für **alle anderen (Others / o)**.

### Bedeutung & Zahlenwerte (Oktal-Code)
Jedes Recht besitzt einen festen Zahlenwert:
*   `r` (Read / Lesen) = **4** (Datei lesen / Ordnerinhalt auflisten)
*   `w` (Write / Schreiben) = **2** (Datei bearbeiten / Dateien im Ordner anlegen oder löschen)
*   `x` (Execute / Ausführen) = **1** (Skript/Programm ausführen oder Ordner mit `cd` betreten)

**Berechnungsbeispiele:**
*   `rwx` = 4 + 2 + 1 = **7** (Alle Rechte gewährt)
*   `rw-` = 4 + 2 + 0 = **6** (Lesen und Schreiben)
*   `r-x` = 4 + 0 + 1 = **5** (Lesen und Ausführen)
*   `r--` = 4 + 0 + 0 = **4** (Nur Lesen)

**Die zwei wichtigsten Standardwerte der Praxis:**
*   `chmod 644 datei.txt` (`rw-r--r--`): Standard für normale Textdateien (Besitzer darf lesen und schreiben, alle anderen dürfen nur lesen).
*   `chmod 755 start.sh` (`rwxr-xr-x`) oder `chmod +x start.sh`: Standard für Skripte und Programme, um diese ausführbar zu machen.

---

## 7. 5 Goldene Rettungs-Tipps für Anfänger

1.  **Groß- und Kleinschreibung beachten:** Linux unterscheidet strikt zwischen Groß- und Kleinschreibung. `Notizen.txt` und `notizen.txt` sind zwei völlig verschiedene Dateien.
2.  **Ordner benötigen die Option `-r`:** Das Kopieren (`cp`) oder Löschen (`rm`) von Ordnern samt Inhalt scheitert ohne die Option `-r` (rekursiv).
3.  **Verschachtelte Ordner mit `-p` erstellen:** Das Erstellen mehrerer Ordnerebenen auf einmal (z. B. `mkdir a/b/c`) funktioniert nur, wenn der Schalter `-p` verwendet wird (`mkdir -p a/b/c`).
4.  **Vorsicht bei `>` vs. `>>`:** Der einfache Pfeil `>` überschreibt den gesamten Dateiinhalt unwiderruflich. Zum sicheren Ergänzen von Text muss immer der doppelte Pfeil `>>` genutzt werden.
5.  **Orientierung verloren?** Über den Befehl `pwd` lässt sich jederzeit der aktuelle Standort abfragen. Die Eingabe von `cd ~` bringt den Benutzer stets sofort zurück in den eigenen Home-Ordner.