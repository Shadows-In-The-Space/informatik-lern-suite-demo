# 🐧 Linux Terminal Trainer – Kompletter Theorie-Teil (Für absolute Anfänger & Umschüler)

**Zielgruppe:** Absolute Einsteiger & Umschüler mit sehr wenig Computer-Erfahrung.  
**Ton & Didaktik:** Ruhig, ermutigend, ohne vorausgesetztes Fachwissen – jeder Begriff wird erst mit einem einfachen Alltagsbild erklärt und Schritt für Schritt aufgebaut.

---

## 0. Keine Angst vor dem schwarzen Fenster (Start ohne Vorkenntnisse)

Wenn man zum ersten Mal ein **Linux-Terminal** (oft auch „Konsole“, „Kommandozeile“ oder „Bash“ genannt) öffnet, sieht man nur ein schwarzes Fenster mit blinkendem Strich – keine bunten Symbole, keine Maus-Knöpfe. Das wirkt am Anfang ungewohnt, ist aber eigentlich ganz einfach:

- **Was ist ein Terminal?** Statt mit der Maus auf Symbole zu klicken, **schreibst du dem Computer kurze Text-Aufträge** und drückst danach die **Enter-Taste (Eingabetaste)**. Der Computer führt den Auftrag aus und schreibt dir das Ergebnis direkt darunter.
- **Was ist der „Prompt“?** Die Textzeile vor dem blinkenden Strich (z. B. `alex@ubuntu:~$`) ist wie die Frage: *„Hallo Alex, du bist gerade in deinem Home-Ordner (`~`) – was soll ich als Nächstes tun?“*
- **Was ist eine Datei vs. ein Ordner?**
  - Eine **Datei** ist wie ein einzelnes **Blatt Papier** (z. B. `notizen.txt` oder ein Foto `urlaub.jpg`).
  - Ein **Ordner** (engl. *Directory*) ist wie ein **Aktenordner oder ein Zimmer**, in dem mehrere Blätter Papier – und sogar weitere kleinere Ordner – liegen können.
- **3 Tasten, die dir das Leben sofort leichter machen:**
  1. **Enter-Taste:** Schickt deinen getippten Befehl ab.
  2. **Tab-Taste (links über Feststelltaste):** Dein bester Freund! Tippe nur die ersten 2 Buchstaben eines Ordners (z. B. `cd pr`) und drücke **Tab** – das Terminal schreibt `projekte/` automatisch zu Ende (keine Tippfehler!).
  3. **Pfeiltaste nach oben (`↑`):** Holt deinen zuletzt getippten Befehl sofort wieder zurück, falls du etwas korrigieren möchtest.
- **Wichtig zu Leerzeichen:** Im Terminal trennen Leerzeichen die einzelnen Teile eines Befehls. Wenn ein Text Leerzeichen enthält (z. B. `"Hallo Welt"`), setzt man ihn in **Anführungszeichen**.

---

## 1. Das Linux-Dateisystem wie ein Haus mit Zimmern

Im grafischen Datei-Explorer klickt man auf gelbe Ordner-Symbole. Im **Linux-Terminal (Bash)** sind diese Ordner unsichtbar – deshalb hilft ein einfaches Bild: **Das gesamte Linux-System ist ein großes Haus.**

- **Wurzelverzeichnis `/` (Root):** Das gesamte Haus bzw. der oberste Eingang. Alles unter Linux beginnt bei `/`. Es gibt keine Laufwerksbuchstaben wie `C:\` unter Windows!
- **Home-Ordner `~` (z. B. `/home/alex`):** Dein eigenes Wohnzimmer im Haus. Die Tilde `~` ist die Blitz-Abkürzung für deinen persönlichen Ordner. Mit `cd ~` (oder einfach `cd`) bist du von überall in 1 Sekunde wieder zuhause.
- **Aktueller Standort (Working Directory):** Das Zimmer, in dem du gerade stehst. Du siehst ihn im Prompt (`alex@ubuntu:~/projekte$`) oder erfragst ihn mit `pwd`.
- **Punkt `.` und Doppelpunkt `..`:**
  - `.` bedeutet: **„Genau dieses Zimmer hier“** (aktueller Ordner).
  - `..` bedeutet: **„Eine Tür raus in den Flur / eine Ebene höher“** (Elternordner).
- **Versteckte Dateien (`.name`):** Alles, was unter Linux mit einem Punkt beginnt (z. B. `.geheim.txt`, `.bashrc`), ist standardmäßig unsichtbar – wie Konfigurations-Zettel hinter einem Bild. Erst `ls -a` macht sie sichtbar.

### Wichtige Standard-Zimmer im Linux-Haus (IHK-Wissen)
- `/home` – Die persönlichen Zimmer aller normalen Benutzer (z. B. `/home/alex`).
- `/etc` – Der Sicherungskasten mit allen Konfigurationsdateien des Systems.
- `/var/log` – Das Tagebuch (Logdateien) von Servern und Programmen.
- `/bin` & `/usr/bin` – Der Werkzeugkasten mit den ausführbaren Programmen (`ls`, `cp`, `grep`).
- `/tmp` – Die Ablage für temporäre Zettel, die beim Neustart oft gelöscht werden.

---

## 2. Relativer vs. Absoluter Pfad (Die Wegbeschreibung)

Jeder Befehl (`cd`, `cp`, `mv`, `cat`) braucht oft einen **Pfad** – also eine Wegbeschreibung zu einem Ordner oder einer Datei:

1. **Absoluter Pfad (beginnt immer mit `/`):**
   - Wie eine vollständige Postadresse mit Straße und Hausnummer: `/home/alex/projekte/webapp/index.html`
   - Funktioniert **egal, in welchem Zimmer du gerade stehst!**
2. **Relativer Pfad (beginnt OHNE `/`):**
   - Wie eine Wegbeschreibung ab deinem aktuellen Standort: `projekte/webapp` („geh hier rein“) oder `../bilder` („geh 1 Zimmer raus und dann ins Zimmer bilder“).
   - Kürzer zum Tippen – aber nur richtig, wenn du weißt, wo du gerade stehst (`pwd`!).

**Anfänger-Goldregel:** Immer zuerst mit `pwd` und `ls` prüfen, wo man steht – und mit der **Tab-Taste** Namen automatisch vervollständigen, damit man sich nicht vertippt!

---

## 3. Aufbau eines Linux-Befehls (Befehls-Anatomie)

Fast jeder Bash-Befehl besteht aus denselben 3 Bausteinen:

```text
  BEFEHL   [OPTIONEN / FLAGS]   ARGUMENTE (Pfade / Texte)
    cp             -r           bilder/   projekte/backup/
```

- **Befehl:** Das Verb – WAS soll passieren? (z. B. `ls`, `mkdir`, `cp`, `grep`)
- **Optionen / Flags (beginnen mit `-`):** Wie genau? (z. B. `-a` = auch versteckte, `-l` = ausführlich, `-p` = Elternordner mitbauen, `-r` = rekursiv für ganze Ordner). Mehrere kurze Flags darf man zusammenziehen: `ls -la`.
- **Argumente:** Womit oder wohin? (Dateinamen, Ordnerpfade, Suchwörter).

---

## 4. Alle 33 Bash-Befehle im Überblick (Befehls-Infoblatt)

### Kategorie A: Navigation & Orientierung
1. **`pwd`** (*Print Working Directory*) – Zeigt deinen exakten aktuellen Standort (absoluter Pfad, z. B. `/home/alex`).
2. **`ls [Optionen] [Ordner]`** (*List*) – Listet Dateien und Unterordner auf.
   - `ls -a`: zeigt auch versteckte Punkt-Dateien (`.geheim.txt`).
   - `ls -l`: lange Liste mit Berechtigungen (`rwx`), Besitzer und Größe.
   - `ls -la`: beides kombiniert! `ls -R`: zeigt rekursiv alle Unterordner.
3. **`cd [Zielordner]`** (*Change Directory*) – Wechselt dein aktuelles Zimmer.
   - `cd projekte` (rein), `cd ..` (1 Ebene hoch), `cd ../bilder` (Nachbarzimmer), `cd ~` (nach Hause).
4. **`tree [Ordner]`** – Zeichnet die Ordnerstruktur als übersichtlichen Text-Baum im Terminal (`tree -a` inkl. versteckter Dateien).

### Kategorie B: Dateien & Ordner erstellen, kopieren, verschieben & löschen
5. **`mkdir [-p] <Ordner>`** (*Make Directory*) – Baut einen neuen Ordner.
   - Mit **`-p`** werden fehlende Zwischenordner automatisch mitgebaut: `mkdir -p urlaub/2026/fotos`.
6. **`touch <Datei>`** – Erstellt sofort eine neue, leere Datei (oder aktualisiert den Zeitstempel). Beispiel: `touch notiz.txt`.
7. **`cp [-r] <Quelle> <Ziel>`** (*Copy*) – Erstellt eine **Kopie** (das Original bleibt heil!).
   - Für ganze Ordner mit Inhalt ist **`-r`** (*rekursiv*) Pflicht: `cp -r bilder projekte/backup/`.
8. **`mv <Quelle> <Ziel>`** (*Move*) – Hat zwei Aufgaben:
   - **Verschieben** in einen anderen Ordner: `mv todo.txt archiv/` (Original zieht wirklich um!).
   - **Umbenennen** im selben Ordner: `mv alt.txt neu.txt`.
9. **`rm [-r] [-f] <Pfad>`** (*Remove*) – Löscht **dauerhaft ohne Papierkorb!**
   - `rm datei.txt` löscht eine Datei; `rm -r ordner` löscht einen Ordner samt Inhalt; `-f` erzwingt ohne Nachfrage (im echten Linux bei `rm -rf` extrem vorsichtig sein!).
10. **`rmdir <Ordner>`** – Sicheres Löschen: Entfernt einen Ordner **nur**, wenn er komplett leer ist.

### Kategorie C: Dateien lesen & schreiben
11. **`cat [-n] <Datei>`** (*Concatenate*) – Gibt den gesamten Inhalt einer Datei im Terminal aus (`-n` nummeriert jede Zeile).
12. **`head [-n Anzahl] <Datei>`** – Zeigt nur den **Anfang** (die ersten Zeilen) einer Datei – ideal für riesige Logdateien (`head -n 3 logs/server.log`).
13. **`tail [-n Anzahl] <Datei>`** – Zeigt das **Ende** (die neuesten Zeilen) einer Datei (`tail -n 3 logs/server.log`).
14. **`echo "Text"`** – Gibt Text aus. Zusammen mit Umleitung schreibt man direkt in Dateien:
    - `echo "Hallo" > datei.txt` (**`>` erstellt oder überschreibt** die Datei!)
    - `echo "Zeile 2" >> datei.txt` (**`>>` hängt hinten an**, ohne das Alte zu löschen!)

### Kategorie D: Suchen, Filtern, Sortieren & Pipes (`|`)
15. **`grep [-i] [-n] [-r] <Muster> [Datei/Ordner]`** – Filtert nur die Textzeilen heraus, die das Suchwort enthalten.
    - `-i` ignoriert Groß-/Kleinschreibung, `-n` zeigt Zeilennummern, `-r` durchsucht ganze Ordner.
    - Beispiel: `grep -in error logs/server.log`.
16. **`find [Startordner] [-name "*.txt"] [-type f|d]`** – Durchsucht den gesamten Ordnerbaum nach Dateinamen oder Typen (`f` = Datei, `d` = Ordner). Beispiel: `find . -name "*.txt"`.
17. **`wc [-l|-w|-c] [Datei]`** (*Word Count*) – Zählt Zeilen (`-l`), Wörter (`-w`) oder Zeichen/Bytes (`-c`).
18. **`sort [-r] [Datei]`** – Sortiert Textzeilen alphabetisch von A bis Z (`-r` umgekehrt von Z bis A).
19. **`uniq [-c]`** – Entfernt aufeinanderfolgende doppelte Zeilen (`-c` zählt Häufigkeit). Wird fast immer hinter `sort` per Pipe genutzt: `sort liste.txt | uniq`.

### Kategorie E: System, Hilfe & Berechtigungen
20. **`chmod <Modus> <Datei>`** (*Change Mode*) – Ändert Datei-Berechtigungen (siehe Abschnitt 6!). Beispiele: `chmod +x start.sh`, `chmod 644 notiz.txt`, `chmod 755 start.sh`.
21. **`whoami`** – Zeigt an, als welcher Linux-Benutzer du gerade angemeldet bist.
22. **`history`** – Listet deine zuletzt eingetippten Befehle auf (im Terminal auch mit Pfeiltaste `↑` / `↓` erreichbar).
23. **`man <Befehl>`** (*Manual*) – Öffnet die Hilfe / Anleitung zu einem Befehl (z. B. `man cp`, `man grep`).
24. **`clear`** – Wischt den Terminal-Bildschirm sauber (löscht aber **keine** Dateien!).

### Kategorie F: Archive & Kompression
25. **`tar -[c|x|t][z|j|J][v]f <Archiv> [Quellen] [-C Ziel]`** (*Tape Archiver*) – Bündelt Dateien und Ordner in einem Archiv („Umzugskarton“). Mit `-z` (`gzip`), `-j` (`bzip2`) oder `-J` (`xz`) wird zusätzlich komprimiert.
26. **`gzip [-k] [-d] <Datei>`** – Komprimiert einzelne Dateien schnell zu `.gz` (`-k` behält Original, `-d` entpackt).
27. **`gunzip [-k] <Datei.gz>`** – Entpackt `.gz`-Dateien wieder zum Original.
28. **`bzip2 [-k] [-d] <Datei>`** – Komprimiert einzelne Dateien stärker zu `.bz2`.
29. **`bunzip2 [-k] <Datei.bz2>`** – Entpackt `.bz2`-Dateien wieder zum Original.
30. **`xz [-k] [-d] <Datei>`** – Komprimiert einzelne Dateien maximal zu `.xz`.
31. **`unxz [-k] <Datei.xz>`** – Entpackt `.xz`-Dateien wieder zum Original.
32. **`zip [-r] <Archiv.zip> <Quellen>`** – Packt und komprimiert Dateien/Ordner (`-r`) plattformübergreifend zu `.zip`.
33. **`unzip [-l] [-d Ziel] <Archiv.zip>`** – Zeigt (`-l`) oder entpackt `.zip`-Archive (`-d` für Zielordner).

---

## 4b. Archive & Kompression verstehen (Umzugskarton vs. Vakuumbeutel)

- **Archivieren (`tar`):** Packt viele Dateien/Ordner inklusive Berechtigungen in eine `.tar`-Datei – ohne Platzersparnis.
- **Komprimieren (`gzip`, `bzip2`, `xz`):** Schrumpft eine **einzelne** Datei. Darum kombiniert man `tar` mit `-z` (`.tar.gz`, schnell), `-j` (`.tar.bz2`, kompakt) oder `-J` (`.tar.xz`, maximal).
- **2-Schritt vs. 1-Schritt:** `tar -cf paket.tar ordner/` + `gzip paket.tar` ergibt dasselbe `.tar.gz` wie `tar -czvf paket.tar.gz ordner/`.
- **Merksatz zu `-f`:** Das Flag `-f` muss immer als letztes Flag direkt vor dem Archivnamen stehen (`tar -czvf archiv.tar.gz ordner/`).
- **Merksatz zu Medien:** Bereits komprimierte Formate (`.jpg`, `.png`, `.mp4`, `.zip`) lassen sich kaum weiter schrumpfen.

---

## 5. Das Fließband: Pipes (`|`) & Umleitungen (`>` / `>>`)

Die wahre Superkraft der Linux-Kommandozeile ist das **Verketten kleiner Werkzeuge wie Lego-Steine**:

- **Pipe `|` (Fließband):** Die Ausgabe des linken Befehls wird direkt als Eingabe an den rechten Befehl geschickt!
  - Beispiel: `grep ERROR logs/server.log | wc -l` → Schritt 1 filtert alle Fehlerzeilen aus dem Server-Log, Schritt 2 zählt genau diese Zeilen!
  - Beispiel: `sort notizen.txt | uniq` → Erst alphabetisch ordnen, dann Duplikate entfernen!
- **Umleitung `>` (Überschreiben):** Leitet die Ausgabe nicht auf den Bildschirm, sondern in eine Datei (Achtung: alter Inhalt wird überschrieben!).
- **Umleitung `>>` (Anhängen):** Hängt die Ausgabe sicher unten an eine bestehende Datei an.

---

## 6. Linux-Berechtigungen einfach erklärt (`rwx` & `chmod`)

Bei `ls -l` siehst du vor jeder Datei 10 geheimnisvolle Zeichen, z. B. **`-rwxr-xr--`**:
- **Zeichen 1:** Dateityp (`-` = normale Datei, `d` = Ordner / Directory).
- **Zeichen 2–4 (`rwx`):** Rechte für den **Besitzer (User / u)**.
- **Zeichen 5–7 (`r-x`):** Rechte für die **Gruppe (Group / g)**.
- **Zeichen 8–10 (`r--`):** Rechte für **alle anderen (Others / o)**.

Jeder Buchstabe hat eine Bedeutung UND einen Zahlenwert (Oktal-Code, wichtig für die IHK!):
- **`r` (Read / Lesen) = `4`** – Datei lesen / Ordner-Inhalt anzeigen
- **`w` (Write / Schreiben) = `2`** – Datei ändern / Dateien im Ordner anlegen oder löschen
- **`x` (Execute / Ausführen) = `1`** – Programm/Skript starten oder einen Ordner mit `cd` betreten!

**So rechnest du die Zahlen einfach zusammen:**
- `rwx` = 4 + 2 + 1 = **`7`** (alles erlaubt)
- `r-x` = 4 + 0 + 1 = **`5`** (lesen & ausführen)
- `rw-` = 4 + 2 + 0 = **`6`** (lesen & schreiben)
- `r--` = 4 + 0 + 0 = **`4`** (nur lesen)

**Die 2 wichtigsten Zahlen der Praxis:**
- **`chmod 644 datei.txt`** (`rw-r--r--`): Standard für Textdateien (Besitzer darf lesen & schreiben, alle anderen nur lesen).
- **`chmod 755 start.sh`** (`rwxr-xr-x`) oder **`chmod +x start.sh`**: Standard für Skripte & Programme (ausführbar!).

---

## 7. Typische Anfänger-Fehler & Rettungs-Tipps

1. **Groß-/Kleinschreibung (Case Sensitivity):** Unter Linux sind `Notizen.txt` und `notizen.txt` **zwei völlig verschiedene Dateien**!
2. **Ordner kopieren/löschen ohne `-r`:** `cp bilder backup/` scheitert – ganze Ordner brauchen immer `cp -r` bzw. `rm -r`.
3. **Unterordner bauen ohne `-p`:** `mkdir a/b/c` scheitert, wenn `a` noch nicht existiert → mit `mkdir -p a/b/c` klappt es sofort.
4. **Überschreiben mit `>` statt `>>`:** Wer eine Zeile an ein Log anhängen will, nutzt `>>`, sonst ist der alte Inhalt weg!
5. **Verirrt im Dateibaum:** Immer `pwd` eintippen (zeigt Standort) oder `cd ~` (sofort zurück nach Hause).

---

## 8. Die 10 Praxis-Quests im Linux Terminal Trainer

1. **Orientierung im Haus:** Standort mit `pwd` prüfen und versteckte Datei `.geheim.txt` mit `ls -a` entdecken.
2. **Durch Zimmer wandern:** Mit `cd projekte/webapp` navigieren und mit `ls` hineinschauen.
3. **Neue Ordner bauen:** Mit `mkdir -p ~/urlaub/2026/fotos` und `touch` eine verschachtelte Struktur anlegen.
4. **Kopieren statt Verlieren:** Mit `cp ~/dokumente/notizen.txt ~/projekte/backup/` ein Backup erstellen (Original bleibt!).
5. **Aufräumen mit `mv`:** Datei `todo.txt` sauber in den Ordner `archiv/` umziehen.
6. **Lesen & Schreiben mit `>`:** Mit `echo "..." > ~/tagebuch.txt` schreiben und mit `cat` prüfen.
7. **Logs filtern mit `grep` & Pipe (`|`):** Mit `grep ERROR ~/logs/server.log | wc -l` Fehler zählen.
8. **Skript ausführbar machen:** Mit `chmod +x ~/projekte/webapp/start.sh` und `ls -l` das `x`-Recht aktivieren.
9. **Backup-Archiv mit `tar` & `gzip`:** Mit `tar -czvf ~/projekte/backup/webapp.tar.gz ~/projekte/webapp` ein Webapp-Backup erstellen.
10. **Hotfix (`.tar.bz2`) prüfen & entpacken:** Mit `tar -tjvf ~/downloads/hotfix.tar.bz2` hineinschauen und mit `tar -xjvf ~/downloads/hotfix.tar.bz2 -C ~/projekte/webapp` entpacken.
