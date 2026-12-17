# Linux-Dateirechte: Spickzettel & Kompakthandbuch für Einsteiger

## 1. Einleitung & Identifikation: Das Bürogebäude-Prinzip

Ein Linux-System funktioniert wie ein **großes Bürogebäude** mit mehreren Raumnutzern:

* **Benutzer (User / `u`):** Person mit **Hausausweis** und eindeutiger Nummer (**UID** = User ID), z. B. `anna` (UID 1000), `ben` (UID 1001) oder `gast` (UID 1002). Auch Systemdienste besitzen eigene Ausweise (z. B. `www-data` mit UID 33).
* **Gruppen (Group / `g`):** Zusammenschluss in **Abteilungen** (**GID** = Group ID), z. B. `devs` oder `admins`. Ein Benutzer kann Mitglied mehrerer Abteilungen gleichzeitig sein.
* **root (UID 0):** Der Systemadministrator mit Generalschlüssel. **Wichtige Grundregel:** Einzig die **UID 0** verleiht Root-Rechte. Die bloße Mitgliedschaft in einer Gruppe namens `admins` gewährt **keine** Root-Rechte!
* **Dateitypen:**
  * **Datei (`-`):** Ein einzelnes Dokument oder Blatt Papier (z. B. `entwurf.txt`).
  * **Ordner / Verzeichnis (`d`):** Ein Raum oder Aktenschrank (z. B. `/srv/projekt/`), der Objekte enthält.
  * **Symbolischer Link (`l`):** Ein Wegweiser-Zettel auf eine Zieldatei (z. B. `aktuell.txt -> ausgabe.txt`). Zugriffsrechte gelten beim Öffnen immer an der Zieldatei.

### Befehlsübersicht zur Identifikation

| Befehl | Funktion | Beispielausgabe / Beschreibung |
| --- | --- | --- |
| `whoami` | Zeigt den aktuellen Benutzernamen. | `anna` |
| `groups` | Zeigt alle Gruppenzugehörigkeiten. | `anna devs admins` |
| `id` | Zeigt den vollständigen Ausweis (UID, GID und Zusatzgruppen). | `uid=1000(anna) gid=1000(anna) groups=1000(anna),2000(devs)` |
| `su <benutzer>` | Wechselt das aktive Benutzerkonto im Terminal. | `su ben` oder `su root` |

---

## 2. Das 10-Zeichen-Türschild lesen (`ls -l` Zerlegung)

Die Befehlsausgabe von `ls -l` stellt allen Dateien und Ordnern ein 10-zeiliges Rechte-Türschild voran.

### Konkretes Beispiel einer `ls -l`-Ausgabezeile:

```text
-rw-rw---- 1 anna devs 60 Nov 23 10:00 entwurf.txt
```

### Der Merksatz zur Zerlegung: 1 + 3 + 3 + 3

| Position | Zeichen im Beispiel | Zuordnung | Bedeutung |
| --- | --- | --- | --- |
| **Zeichen 1** | `-` | Dateityp | `-` = Reguläre Datei, `d` = Ordner, `l` = Symlink. |
| **Zeichen 2–4** | `rw-` | Eigentümer (**u** = User) | Rechte des besitzenden Benutzers (`anna`). |
| **Zeichen 5–7** | `rw-` | Gruppe (**g** = Group) | Rechte der zugewiesenen Gruppe (`devs`). |
| **Zeichen 8–10** | `---` | Andere (**o** = Other) | Rechte für alle übrigen Konten. |

*Hinweis:* Ein Bindestrich (`-`) an den Positionen 2 bis 10 bedeutet: **Dieses Recht ist ausgeschaltet.**

---

## 3. Die Grundrechte r, w, x – Datei vs. Ordner (Kritische Trennung)

Die drei Rechte-Buchstaben `r`, `w` und `x` unterscheiden sich in ihrer Wirkung fundamental zwischen Dateien und Ordnern:

| Buchstabe & Punkte | Bedeutung bei Datei (`-`) | Bedeutung bei Ordner (`d`) |
| --- | --- | --- |
| **r** (Read / 4 Punkte) | Dateiinhalt **lesen** (z. B. mit `cat`). | **Namensliste sehen** (z. B. mit `ls`). |
| **w** (Write / 2 Punkte) | Dateiinhalt **ändern oder überschreiben**. | Einträge **anlegen, umbenennen oder löschen** (benötigt zwingend auch **x**!). |
| **x** (Execute / 1 Punkt) | Datei als **Programm / Skript starten** (z. B. `./backup.sh`). | Ordner **betreten** (z. B. mit `cd`) und Pfad durchqueren. |

### Fünf Praxis-Regeln & Entscheider-Überraschungen

1. **Ordner nur mit `r--` (kein `x`):** Die Dateinamen lassen sich zwar auflisten (`ls`), der Ordner kann jedoch nicht betreten werden (`cd` scheitert, `cat` auf Dateien scheitert, `ls -l` zeigt Fragezeichen).
2. **Ordner nur mit `--x` (kein `r`):** Der Inhaltsübersicht-Befehl `ls` scheitert. Ist der genaue Dateiname bekannt und die Datei lesbar (`r`), gelingt der direkte Zugriff (z. B. `cat /ordner/datei.txt`).
3. **Schreibschutz an Datei ≠ Löschschutz:** Ein Dateimodus wie `0444` schützt nur den Dateiinhalt. Besitzt ein Dritter `w+x` am Elternordner (ohne Sticky Bit), darf er die Datei dennoch mit `rm` entfernen, da Löschen eine Ordneränderung ist.
4. **Pfad-Durchquerung:** Fehlt an einem einzigen Ordner entlang eines Pfades das Ausführungsrecht (`x`), wird jeglicher Zugriff auf tiefere Ebenen komplett blockiert.
5. **First-Match-Wins:** Linux prüft Zugriffsrechte strikt von links nach rechts (`u → g → o`) und bricht beim ersten Treffer ab.

> **Wichtige Praxis-Falle: Die Eigentümerfalle `0044` (First-Match-Wins)**  
> Besitzt eine Datei mit dem Modus `0044` (`----r--r--`) den Eigentümer `anna` und die Gruppe `devs`, darf **Anna die Datei nicht lesen**! Linux matcht Anna auf die `u`-Spalte (`---`) und bricht die Prüfung ab. Gruppenmitglieder (`ben`) und Externe (`gast`) fallen in `g` bzw. `o` und dürfen die Datei lesen.

---

## 4. Rechte berechnen, vergeben & umask

### A. Oktal-Tabelle (0 bis 7 & 4-2-1 System)

Jede Rechte-Dreiergruppe (`u`, `g`, `o`) wird durch Addition berechnet: **r = 4**, **w = 2**, **x = 1**, **- = 0**.

| Symbolisch | Rechnung | Oktal-Ziffer | Wirkung |
| --- | --- | --- | --- |
| `---` | 0 + 0 + 0 | **0** | Keine Rechte |
| `--x` | 0 + 0 + 1 | **1** | Nur betreten / ausführen |
| `-w-` | 0 + 2 + 0 | **2** | Nur schreiben |
| `r--` | 4 + 0 + 0 | **4** | Nur lesen / auflisten |
| `r-x` | 4 + 0 + 1 | **5** | Lesen und betreten / ausführen |
| `rw-` | 4 + 2 + 0 | **6** | Lesen und schreiben |
| `rwx` | 4 + 2 + 1 | **7** | Alle Rechte (Lesen, Schreiben, Ausführen/Betreten) |

### B. Steuerungs-Befehle (`chmod`, `chown`, `chgrp`)

#### 1. `chmod` (Rechte ändern)
* **Oktale Syntax:** `chmod <modus> <ziel>`
  * `chmod 644 datei.txt` → Modus `rw-r--r--`
  * `chmod 755 ordnername` → Modus `rwxr-xr-x`
* **Symbolische Syntax:** `chmod <wer><operator><recht> <ziel>`
  * **Wer:** `u` (User), `g` (Group), `o` (Other), `a` (All)
  * **Operator:** `+` (hinzufügen), `-` (entfernen), `=` (exakt setzen)
  * **Beispiele:** 
    * `chmod g+w datei.txt` (Fügt Gruppe Schreibrecht hinzu; Befehl ist idempotent).
    * `chmod o-rwx datei.txt` (Entfernt alle Rechte für Andere).
    * `chmod u=rw,g=r,o= datei.txt` (Setzt exakt Modus `0640`).

#### 2. `chown` & `chgrp` (Eigentum & Gruppe ändern)
* **`chown anna datei.txt`** → Wechselt Eigentümer (benötigt `root`).
* **`chown anna:devs datei.txt`** → Wechselt Eigentümer und Gruppe gleichzeitig (benötigt `root`).
* **`chgrp devs datei.txt`** → Wechselt Gruppe (ausführbar durch `root` oder den Eigentümer, wenn er Mitglied der Zielgruppe ist).
* **Sicherheitsregel (`chown(2)`):** Beim Ändern von Eigentümer oder Gruppe einer regulären Datei löscht Linux automatisch das SUID- bzw. SGID-Bit.

### C. umask (Standard-Schutzfilter)

Die `umask` bestimmt die Zugriffsrechte neu erzeugter Dateien und Ordner. Sie filtert Rechte ausgehend von maximalen Basiswerten heraus:
* **Basis neue Datei:** `0666` (grundsätzlich ohne `x`).
* **Basis neuer Ordner:** `0777` (inklusive `x` zum Betreten).

#### Berechnungslogik & Beweis
Die Maskierung erfolgt bitweise über die Formel `Basis & ~umask` (keine einfache mathematische Subtraktion!).
* **Beweis gegen Subtraktion bei `umask 0111`:** `0111` entfernt ausschließlich `x`-Rechte. Eine neue Datei mit Basis `0666` besitzt kein `x`-Bit. Das Ergebnis lautet `0666` (eine einfache Subtraktion würde fälschlich `0555` berechnen).

#### Standard-Praxisbeispiele für umask:
* **`umask 0022` (Standard):** Neue Datei: `0644` (`rw-r--r--`) | Neuer Ordner: `0755` (`rwxr-xr-x`)
* **`umask 0002` (Team-Arbeit):** Neue Datei: `0664` (`rw-rw-r--`) | Neuer Ordner: `0775` (`rwxrwxr-x`)
* **`umask 0007` (Vertraulich):** Neue Datei: `0660` (`rw-rw----`) | Neuer Ordner im SGID-Ordner: `2770`

---

## 5. Die drei Sonderbits (SUID, SGID, Sticky Bit)

Für erweiterte Systemanforderungen stellt Linux drei spezielle Rechte-Bits zur Verfügung, die der 3-stelligen Oktalzahl vorangestellt werden.

| Sonderbit | Oktal-Wert | Zeichen in `ls -l` | Haupt-Einsatzort | Wirkung |
| --- | --- | --- | --- | --- |
| **SUID** | 4000 | `s` (oder `S`) bei `u` | Ausführbare Binärprogramme (z. B. `/usr/bin/passwd`) | Der Prozess wird mit der **effektiven UID des Dateieigentümers** ausgeführt. |
| **SGID** | 2000 | `s` (oder `S`) bei `g` | Teamordner (z. B. `/srv/projekt/`) | Neue Dateien und Unterordner **erben automatisch die Gruppe des Elternordners**. |
| **Sticky Bit** | 1000 | `t` (oder `T`) bei `o` | Gemeinschaftsordner (z. B. `/tmp/`) | **Löschschutz:** Dateien dürfen nur vom Datei-Eigentümer, Ordner-Eigentümer oder `root` gelöscht/umbenannt werden. |

> **Wichtige Praxis-Falle: SUID bei Shellskripten**  
> SUID funktioniert zuverlässig bei kompilierten Binärprogrammen. Bei interpretierten `#!`-Shellskripten (z. B. `/opt/scripts/backup.sh`) ignoriert der Linux-Kernel das SUID-Bit aus Sicherheitsgründen vollkommen!

*Hinweis zur Schreibweise in `ls -l`:*
* **Kleines `s` / `t`:** Das Sonderbit ist gesetzt und das darunterliegende Ausführungsrecht (`x`) ist ebenfalls aktiv.
* **Großes `S` / `T`:** Warnung! Das Sonderbit ist gesetzt, aber das erforderliche `x`-Bit fehlt.

---

## 6. Praxis-Presets & Sicherheitsregeln (Least Privilege)

Das Sicherheitsprinzip des **Least Privilege** besagt: **Vergib stets nur die minimal erforderlichen Rechte, die für den regulären Betrieb zwingend notwendig sind.**

* **Sicherheitsrisiko `chmod 777`:** Die Vergabe von Vollzugriff (`777`) hebt das Sicherheitskonzept auf. Jedes Benutzerkonto und jeder kompromittierte Dienst erhält das Recht, Dateien zu lesen, zu modifizieren, auszuführen oder zu löschen.

### Spickzettel: 10 typische Praxis-Presets

| Oktal-Code | Anwendungsszenario | Pfadbeispiel | Sicherheitszweck / Rechteprofil |
| --- | --- | --- | --- |
| **`600`** | Privater SSH-Schlüssel | `~/.ssh/id_ed25519` | Nur der Eigentümer darf lesen und schreiben. |
| **`700`** | Privates Home-Verzeichnis | `/home/anna` | Vollzugriff nur für Eigentümer; Dritte ausgesperrt. |
| **`644`** | Öffentliche Webdatei | `/var/www/html/index.html` | Eigentümer schreibt, Webserver und Andere lesen. |
| **`755`** | Webserver- & Standard-Ordner | `/var/www/html` | Eigentümer verwaltet voll, Andere auflisten/betreten. |
| **`660`** | Geschlossene Team-Datei | `entwurf.txt` | Lese-/Schreibzugriff nur für Eigentümer und Gruppe. |
| **`2770`** | Interner Teamordner (SGID) | `/srv/projekt/` | Teamarbeit mit automatischer Gruppenvererbung. |
| **`664`** | Freigegebene Team-Datei | `ausgabe.txt` | Team schreibt, externe Konten lesen mit. |
| **`2775`** | Einsehbarer Teamordner (SGID) | `/srv/freigabe/` | Team arbeitet zusammen, Externe sehen Ordner ein. |
| **`750`** | Admin-Skript / Admin-Ordner | `/opt/scripts/backup.sh` | Eigentümer voll, Admin-Gruppe führt aus, Andere gesperrt. |
| **`1777`** | Temporärer Sammelordner | `/tmp/` | Schreibrecht für alle Nutzer mit Löschschutz für Fremde. |