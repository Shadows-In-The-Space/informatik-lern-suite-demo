# 🔐 Linux Rechte-Trainer – Kompletter Theorie-Teil (ELI5 für Erwachsene ohne Computer-Erfahrung)

**Zielgruppe:** Erwachsene Einsteiger, Kursteilnehmer & Umschüler (auch komplett ohne Computer-Vorkenntnisse) sowie Auszubildende in IT-Berufen (IHK FIAE / FISI).  
**Ton & Didaktik:** Ruhig, respektvoll, ermutigend, ohne vorausgesetztes Fachwissen – jedes Konzept beginnt mit einem klaren Alltagsbild (**das Bürogebäude mit Hausausweisen, Abteilungen & Aktenschränken**) und verknüpft es direkt mit dem exakten Linux-Fachbegriff.

---

## 0. Keine Angst vor Linux-Rechten – das Bürogebäude-Bild

Stell dir einen Linux-Computer nicht als geheimnisvolle Technik-Kiste vor, sondern wie ein **großes Bürogebäude**, in dem mehrere Menschen gleichzeitig arbeiten:

- **Benutzer (`User`):** Jede Person hat einen eigenen **Hausausweis** mit Namen und eindeutiger Nummer (**`UID`** = *User ID*), z. B. `anna` (UID 1000), `ben` (UID 1001) oder `gast` (UID 1002). Auch Programme haben eigene Dienst-Ausweise (z. B. `www-data` für den Webserver).
- **Gruppen (`Group`):** Mitarbeiter gehören zu **Abteilungen** mit eigener Gruppennummer (**`GID`** = *Group ID*), z. B. `devs` (Redaktion) oder `admins` (Technik). Eine Person kann gleichzeitig in mehreren Abteilungen sein (z. B. Anna ist in `anna`, `devs` und `admins`).
- **`root` (UID 0):** Das Konto mit der Ausweisnummer **0** ist der Systemadministrator mit Generalschlüssel. **Wichtige Regel:** Nur **UID 0** ist `root`. Wer einfach Mitglied in einer Gruppe namens `admins` ist, erhält allein durch diesen Gruppennamen **keine** Root-Rechte!
- **Datei (`-`):** Ein einzelnes **Dokument / Blatt Papier** (z. B. `entwurf.txt`).
- **Ordner / Verzeichnis (`d`):** Ein **abgeschlossener Raum oder Aktenschrank** (z. B. `/srv/projekt/`), in dem Dokumente liegen.
- **Symbolischer Link (`l`):** Ein **Wegweiser-Zettel**, der auf eine andere Datei zeigt (z. B. `aktuell.txt -> ausgabe.txt`). Die Zugriffsrechte beim Öffnen gelten immer an der Zieldatei!

### Warum gibt es überhaupt Dateirechte?
Wenn mehrere Menschen und Programme denselben Rechner nutzen, soll:
1. niemand fremde private Briefe oder Schlüssel lesen (`~/.ssh/id_ed25519`),
2. ein Team trotzdem gemeinsam an Texten arbeiten können (`/srv/projekt/entwurf.txt`),
3. ein Webserver (`www-data`) die Website zwar ausliefern (lesen), aber im Fehlerfall nicht überschreiben können (`/var/www/html/index.html`),
4. niemand versehentlich fremde Dateien im Gemeinschaftsordner `/tmp` wegwerfen können.

---

## 1. Wer bin ich gerade? (`id`, `groups`, `whoami`, `su`)

Im Terminal kannst du jederzeit prüfen, welchen Hausausweis du trägst:
- **`whoami`** – Zeigt deinen aktuellen Benutzernamen (z. B. `anna`).
- **`groups`** – Zeigt alle Abteilungen (Gruppen), in denen du bist (z. B. `anna devs admins`).
- **`id`** – Zeigt deinen vollständigen Ausweis inkl. Nummern: `uid=1000(anna) gid=1000(anna) groups=1000(anna),2000(devs),2001(admins)`.
- **`su <benutzer>`** – Wechselt im Kurs-Simulator das aktive Benutzerkonto (z. B. `su ben` oder `su root`).

---

## 2. Das 10-Zeichen-Türschild lesen (`ls -l`)

Tippt man `ls -l` ein, zeigt Linux zu jeder Datei eine übersichtliche Informationszeile:

```text
-rw-rw----  1  anna   devs   60  Nov 23 10:00  entwurf.txt
│└┬┘└┬┘└┬┘  │   │      │      │       │             │
│ │  │  │   │   │      │      │       │             └── Dateiname
│ │  │  │   │   │      │      │       └── Letzte Änderungszeit
│ │  │  │   │   │      │      └── Größe in Bytes
│ │  │  │   │   │      └── Zugeordnete Gruppe (Abteilung: devs)
│ │  │  │   │   └── Eigentümer / Besitzer (User: anna)
│ │  │  │   └── Link-Zähler (bei Ordnern: 2 + Anzahl Unterordner)
│ │  │  └── Zeichen 8–10: Rechte für ALLE ANDEREN (o = other) -> ---
│ │  └── Zeichen 5–7: Rechte für die GRUPPE (g = group) -> rw-
│ └── Zeichen 2–4: Rechte für den EIGENTÜMER (u = user) -> rw-
└── Zeichen 1: Dateityp ('-' Datei, 'd' Ordner, 'l' Symlink)
```

**Merksatz für Einsteiger:** Zerlege die 10 Zeichen immer gedanklich in **1 + 3 + 3 + 3**:
- **1 Zeichen:** Was ist es? (`-` = Blatt/Datei, `d` = Schrank/Ordner, `l` = Wegweiser/Symlink)
- **Erste 3 Zeichen (`u`):** Eigentümer (*User*)
- **Mittlere 3 Zeichen (`g`):** Gruppe (*Group*)
- **Letzte 3 Zeichen (`o`):** Alle übrigen Konten (*Other*)

Ein Bindestrich `-` an einer der 9 Stellen bedeutet einfach: **„Dieses Recht ist ausgeschaltet.“**

---

## 3. Die drei Grundrechte `r`, `w`, `x` – Datei vs. Ordner!

Das ist der wichtigste Aha-Moment im ganzen Kurs: **Die drei Buchstaben `r`, `w`, `x` bedeuten bei einer Datei (Blatt) etwas anderes als bei einem Ordner (Aktenschrank / Raum)!**

| Buchstabe | Punktzahl | Bedeutung bei einer **Datei (`-`)** (Blatt Papier) | Bedeutung bei einem **Ordner (`d`)** (Raum / Aktenschrank) |
| :---: | :---: | :--- | :--- |
| **`r`** (*Read*) | **4** | Inhalt der Datei **lesen** (z. B. `cat`). | **Namensliste sehen** (`ls`), also welche Zettel im Schrank liegen. |
| **`w`** (*Write*) | **2** | Inhalt der Datei **ändern / überschreiben**. | **Einträge anlegen, umbenennen oder löschen** (`touch`, `mkdir`, `rm`) – **funktioniert aber nur zusammen mit `x`!** |
| **`x`** (*Execute*) | **1** | Datei direkt als **Programm / Skript starten** (`./backup.sh`). | **Raum betreten / Tür aufschließen** (`cd`) und bekannte Dateinamen darin nachschlagen (`stat` / Pfad-Durchgang). |

### Drei berühmte Praxis-Überraschungen bei Ordnern:
1. **Ordner mit nur `r--` (kein `x`):** Du siehst zwar die Dateinamen (`ls`), kommst aber **nicht** in den Raum hinein (`cd` scheitert, `cat` scheitert, `ls -l` zeigt nur Fragezeichen!).
2. **Ordner mit nur `--x` (kein `r`):** Du kannst **keine Liste** anzeigen (`ls` scheitert), aber wenn du den genauen Dateinamen kennst und die Datei selbst lesbar (`r`) ist, kannst du sie direkt öffnen (`cat /ordner/ausgabe.txt` gelingt!).
3. **Schreibschutz an einer Datei ist KEIN Löschschutz!** Steht Annas Datei auf `0444` (nur lesbar, kein `w`), darf Kollege Ben den **Inhalt nicht ändern** – hat Ben aber **`w + x` am Elternordner** (ohne Sticky Bit), darf er den **Eintrag entfernen (`rm`)**, weil das Löschen den **Ordner** verändert, nicht den Dateiinhalt!

---

## 4. Rechte berechnen & vergeben (`chmod`, `chown`, `chgrp`)

### A. Die Punktekarte (Oktal-Schreibweise `4-2-1`)
Statt Buchstaben rechnet man für jede der 3 Gruppen einfach drei Zahlen zusammen:
- **`r` = 4**
- **`w` = 2**
- **`x` = 1**
- **`-` = 0**

| Buchstaben | Rechnung | Ziffer | Bedeutung |
| :---: | :---: | :---: | :--- |
| `---` | `0 + 0 + 0` | **0** | Gar keine Rechte |
| `--x` | `0 + 0 + 1` | **1** | Nur betreten / ausführen |
| `r--` | `4 + 0 + 0` | **4** | Nur lesen / auflisten |
| `r-x` | `4 + 0 + 1` | **5** | Lesen + betreten/ausführen |
| `rw-` | `4 + 2 + 0` | **6** | Lesen + schreiben |
| `rwx` | `4 + 2 + 1` | **7** | Alle Rechte |

Beispiele:
- `chmod 600 id_ed25519` → `rw-------` (Nur Eigentümer liest & schreibt – Pflicht für private SSH-Schlüssel!)
- `chmod 644 index.html` → `rw-r--r--` (Eigentümer schreibt, alle anderen lesen – Standard für Webdateien)
- `chmod 660 entwurf.txt` → `rw-rw----` (Eigentümer & Team schreiben, Gäste ausgesperrt)
- `chmod 750 backup.sh` → `rwxr-x---` (Eigentümer voll, Admin-Gruppe darf ausführen, Andere gesperrt)
- `chmod 755 /var/www/html` → `rwxr-xr-x` (Standard-Ordner: Eigentümer voll, alle dürfen lesen & betreten)

### B. Symbolische Schreibweise (`chmod`)
Wenn du nur ein einzelnes Recht gezielt hinzufügen (`+`), wegnehmen (`-`) oder genau festlegen (`=`) willst, ohne die anderen anzufassen:
- Wer? **`u`** (Eigentümer), **`g`** (Gruppe), **`o`** (Andere), **`a`** (Alle)
- Was? **`+`** (dazu), **`-`** (weg), **`=`** (exakt setzen)
- Beispiele:
  - `chmod g+w entwurf.txt` → Gruppe bekommt Schreibrecht dazu (`0640` wird zu `0660`; ein zweites `chmod g+w` bleibt einfach `0660`!).
  - `chmod o-rwx entwurf.txt` → Alle Rechte für Andere entfernen.
  - `chmod u=rw,g=r,o= datei.txt` → Exakt `0640` setzen.
  - `chmod +t /tmp` → Sticky Bit einschalten.

### C. Eigentümer & Gruppe wechseln (`chown` & `chgrp`)
- **`chmod`** darf nur der **Eigentümer** der Datei oder **`root`** ausführen.
- **`chown anna entwurf.txt`** (Eigentümer wechseln) oder **`chown anna:devs entwurf.txt`** (Eigentümer + Gruppe gleichzeitig) erfordert **`root`**-Rechte.
- **`chgrp devs entwurf.txt`** (Gruppe wechseln) darf `root` immer – und der Eigentümer selbst, **wenn er Mitglied in der Zielgruppe ist** (z. B. Anna darf ihre Datei an `devs` übergeben, aber nicht an `www-data`).
- **Sicherheitsregel (`chown(2)`):** Ändert man Eigentümer/Gruppe einer regulären Datei, löscht Linux automatisch SUID (wenn ein `x`-Bit gesetzt ist) bzw. SGID (wenn `g+x` gesetzt ist), damit niemand übernommene Programme missbrauchen kann.

---

## 5. Wie der „Türsteher“ Linux wirklich entscheidet

Bei jedem Dateizugriff prüft Linux **zwei goldene Regeln**:

### Regel 1: Der komplette Weg von `/` bis zum Ziel
Für `/srv/projekt/entwurf.txt` prüft Linux nacheinander:
1. Darf ich `/` durchqueren (`x`)?
2. Darf ich `/srv` durchqueren (`x`)?
3. Darf ich `/srv/projekt` durchqueren (`x`)?
4. Darf ich auf `entwurf.txt` die gewünschte Aktion (`r`, `w` oder `x`) ausführen?

Fehlt unterwegs an **einem einzigen Ordner** das `x`-Recht, scheitert der Zugriff sofort an dieser Tür – selbst wenn die Zieldatei `0644` hat!

### Regel 2: First-Match-Wins (Nur EINE Klasse zählt – kein Rückfall!)
An jedem Objekt schaut Linux von links nach rechts und **bricht beim ersten Treffer ab**:
1. Bist du der **Eigentümer** (`uid == ownerUid`)? → **Nur die `u`-Spalte zählt!**
2. Sonst: Bist du in der **Gruppe** (`groupGid` in deiner Primär- oder Zusatzgruppe)? → **Nur die `g`-Spalte zählt!**
3. Sonst: **Nur die `o`-Spalte zählt!**

**Die berühmte Eigentümerfalle (`0044`):** Gehört `entwurf.txt` `anna:devs` mit Modus `0044` (`----r--r--`), dann darf **Anna NICHT lesen** (ihre Eigentümerzeile ist `---`!), obwohl Anna in der Gruppe `devs` ist – während **Ben (`devs`) und Gast (`o`) lesen dürfen**!

---

## 6. Die drei Sonderrechte (`SUID`, `SGID`, `Sticky Bit`) & `umask`

Eine 4-stellige Oktalzahl trägt ganz links die Sonderbits: **SUID = 4**, **SGID = 2**, **Sticky = 1**.

| Sonderbit | Ziffer | Zeichen in `ls -l` | Wo sinnvoll? | Genaue Wirkung im Alltag & unter Linux |
| :--- | :---: | :---: | :--- | :--- |
| **SUID** | `4000` | `s` / `S` bei `u` | Ausführbares **Binärprogramm** (z. B. `/usr/bin/passwd`, `4755`) | Der Prozess läuft mit der **effektiven UID des Dateieigentümers** (z. B. `root`, um das eigene Passwort in `/etc/shadow` zu ändern). **Wichtig:** Bei `#!`-Shellskripten ignoriert Linux SUID/SGID aus Sicherheitsgründen! |
| **SGID** | `2000` | `s` / `S` bei `g` | **Teamordner** (z. B. `/srv/projekt` `2770`, `/srv/freigabe` `2775`) | **Team-Stempel:** Neue Dateien und Unterordner im Ordner erben automatisch die **Gruppe des Ordners** (z. B. `devs`), neue Unterordner zusätzlich das SGID-Bit! (Auf ausführbaren Binärdateien mit `g+x`: effektive GID der Datei.) |
| **Sticky Bit** | `1000` | `t` / `T` bei `o` | **Gemeinschaftsordner** (z. B. `/tmp`, `1777`) | **Schwarzes Brett:** Alle dürfen eigene Zettel anlegen, aber einen Eintrag **löschen oder umbenennen** darf nur der Eigentümer der Datei, der Eigentümer des Ordners oder `root`. (Lesen/Inhalt ändern regeln weiter die Dateirechte!) |

*Hinweis zu Groß-/Kleinschreibung:* Kleines `s`/`t` bedeutet: Sonderbit **und** das zugehörige `x`-Bit sind gesetzt. Großes `S`/`T` warnt: Sonderbit ist gesetzt, aber `x` fehlt!

### Die `umask` (Standard-Schutzfilter für neue Dateien & Ordner)
Wenn du eine **neue** Datei (`touch`) oder einen **neuen** Ordner (`mkdir`) erstellst, fordert Linux zunächst Basisrechte an:
- Neue Datei: Basis **`0666`** (bewusst **ohne** `x` – neue Textdateien sind nie automatisch Programme!)
- Neuer Ordner: Basis **`0777`** (Ordner brauchen `x`, damit man sie betreten kann)

Die **`umask`** streicht danach **bitweise** die unerwünschten Häkchen heraus:
**Formel:** `Ergebnis = Basis & ~umask` *(bitweises UND mit der umgekehrten Maske – KEINE normale Subtraktion!)*

- Standard `umask 0022` (streicht `w` bei Gruppe & Andere):
  - Neue Datei: `0666 & ~0022 = 0644` (`-rw-r--r--`)
  - Neuer Ordner: `0777 & ~0022 = 0755` (`drwxr-xr-x`)
- Team-Arbeit `umask 0002` (lässt Gruppe schreiben, schützt vor Andere):
  - Neue Datei: `0666 & ~0002 = 0664` (`-rw-rw-r--`)
- Vertrauliches Team `umask 0007` (Andere bekommen gar nichts):
  - Neue Datei: `0666 & ~0007 = 0660` · Neuer Ordner (im SGID-Ordner): `2770`
- **Beweis gegen Subtraktion – `umask 0111` (streicht nur `x`):**
  - Neue Datei `0666`: Kein `x` da → Ergebnis bleibt **`0666`** (bei falscher Subtraktion käme `555` raus – falsch!).
  - Neuer Ordner `0777`: Alle `x` gestrichen → Ergebnis **`0666`**.
- **Wichtig:** `umask` wirkt **nur auf neu erstellte** Objekte – bereits vorhandene Dateien behalten ihren Modus!

---

## 7. Goldene Sicherheitsregel: Least Privilege (und warum `chmod 777` gefährlich ist)

**Least Privilege** (*Prinzip der minimalen Rechte*) bedeutet: **Vergib immer nur genau die Rechte, die für die konkrete Aufgabe nötig sind – niemals mehr!**

- **Warum ist `chmod 777` fast immer ein schwerer Fehler?** Mit `777` darf **jedes** Benutzer- und Dienstkonto auf dem Server die Datei lesen, manipulieren, als Programm ausführen oder (in einem Ordner ohne Sticky Bit) fremde Dateien löschen.
- **Praktische Leitfrage bei jeder Datei:** *„Wer genau muss hier lesen, schreiben oder ausführen dürfen – und wer ausdrücklich nicht?“*

### Bewährte Praxis-Presets (Spickzettel)
- **`600` / `700`** – Privat (SSH-Schlüssel `id_ed25519`, privates Home `/home/anna`)
- **`644` / `755`** – Öffentlich lesbare Datei / Standard-Ordner (`/var/www/html/index.html`)
- **`660` / `2770`** – Geschlossene Team-Datei / interner Teamordner mit SGID (`/srv/projekt/`)
- **`664` / `2775`** – Freigegebener Text / einsehbarer Teamordner mit SGID (`/srv/freigabe/`)
- **`750`** – Admin-Skript oder Admin-Ordner (`/opt/scripts/backup.sh`)
- **`1777`** – Gemeinsamer Temp-Ordner mit Sticky-Löschschutz (`/tmp/`)

---

## 8. Zehn Kontrollfragen für Unterricht, Quiz & Prüfung (mit Sollantworten)

*(Alle Fälle gelten für klassische Linux-Modusbits ohne ACLs und gewöhnliche Konten ohne Zusatzprivilegien, bei durchsuchbarem Pfad sofern nicht anders angegeben.)*

1. **Eigentümerfalle `0044`:** `entwurf.txt` gehört `anna:devs`, Modus `0044`. Anna und Ben sind in `devs`, Gast ist außerhalb. Wer darf lesen?  
   → **Anna nein, Ben ja, Gast ja.** Für Anna gilt wegen First-Match-Wins nur `u=0` (kein Rückfall auf `devs`), für Ben `g=4`, für Gast `o=4`.
2. **Ordner nur `x` (`--x`) + Datei `r`:** Ben kennt den genauen Dateinamen. Am Ordner hat er nur `x`, an der Datei `r`. Was gelingt?  
   → **Datei über bekannten Namen lesen gelingt; Ordner auflisten (`ls`) scheitert**, weil dafür `r` am Ordner fehlt. Fehlt an einem Vorordner `x`, scheitert auch der bekannte Pfad.
3. **Schreibschutz ≠ Löschschutz:** Annas Datei hat `0444`. Ben hat `w+x` am Elternordner, Sticky Bit ist aus. Darf Ben den Inhalt ändern oder den Eintrag entfernen?  
   → **Inhalt ändern nein, Eintrag entfernen (`rm`) ja!** Beim Löschen ändert Ben das Verzeichnis, nicht die Datei.
4. **Sticky Bit (`1777`):** Derselbe Ordner gehört `root` und hat nun `1777`. Darf Ben Annas Datei löschen oder im selben Ordner umbenennen?  
   → **Beides nein.** Das Sticky Bit verlangt zusätzlich, dass Ben Datei- oder Ordnereigentümer (oder `root`) ist. Lesen/Ändern des Inhalts bestimmen weiterhin die Dateirechte.
5. **Gruppe `admins` ≠ `root`:** Ben ist Mitglied der Gruppe `admins`. Darf er dadurch Annas private Datei `0600` lesen oder deren Rechte ändern?  
   → **Beides nein.** Der bloße Gruppenname verleiht weder UID 0 noch Root-Rechte.
6. **SUID bei Binary vs. Skript:** Ein ausführbares SUID-Binärprogramm gehört Anna. Welche effektive UID erhält der Prozess? Und was gilt für ein gleich markiertes `#!`-Shellskript?  
   → Beim **Binärprogramm** erhält der Prozess **Annas effektive UID** (sofern kein `nosuid` greift). Beim **`#!`-Shellskript ignoriert Linux das SUID-Bit** komplett.
7. **SGID-Teamordner + `umask 0022`:** Eine Datei wird im Teamordner `2775` (`root:devs`) angelegt. Basis `0666`, `umask 0022`. Was erbt sie?  
   → **Gruppe `devs` (durch SGID) und Modus `0644`** (Teammitglieder können hier nur lesen; für gemeinsames Schreiben bräuchte man `umask 0002` → `0664`).
8. **Bitweise `umask 0111` (keine Subtraktion!):** Die `umask` ist `0111`. Was entsteht bei neuer Datei (`0666`) und neuem Ordner (`0777`)?  
   → **Datei `0666`, Ordner `0666`.** `0111` streicht nur `x`-Häkchen; bei `0666` war kein `x` vorhanden (`angeforderter Modus & ~umask`).
9. **Idempotenz von `chmod g+w`:** Anna wendet auf ihre Datei `0640` zweimal hintereinander `chmod g+w` an. Welche Modi entstehen?  
   → Erst **`0660`**, beim zweiten Mal erneut **`0660`** (ein bereits gesetztes Bit bleibt einfach gesetzt).
10. **Minimalprinzip + Pfad-`x`:** Ben (`devs`) soll Annas Entwurf lesen, Gäste bleiben draußen. Was braucht Ben außer `devs`-Mitgliedschaft und Dateimodus `0640`?  
    → **`x` (Durchquerungsrecht) an jedem übergeordneten Verzeichnis im Pfad** (weder Ordner-`r` noch Ordner-`w` sind für den reinen Lesezugriff auf einen bekannten Namen nötig).
