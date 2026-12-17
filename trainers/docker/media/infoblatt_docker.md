# 🐳 Docker-Trainer – Kompletter Theorie-Teil (ELI5 für Erwachsene & IHK FIAE/FISI)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende.  
**Leitmetapher:** **„Rezept (`Dockerfile`) → Tiefkühl-Vorlage (`Image`) → Laufende Küche (`Container`) → Hafen (`Compose` & Netzwerke)“**

---

## 0. Welches Problem löst Docker?

Der berühmteste Satz der IT lautet: *„Auf meinem Rechner lief es aber!“* Oft fehlt auf dem Server die richtige Node-/Python-Version, eine Bibliothek oder eine Einstellung. **Docker** verpackt eine Anwendung samt **aller** benötigten Bibliotheken in eine normierte, isolierte Box (**Container**), die auf Laptop, Testserver und Cloud exakt identisch läuft.

### Container vs. Virtuelle Maschine (VM) – IHK-Klassiker!
- **Virtuelle Maschine (VM):** Simuliert komplette Hardware und startet ein **eigenes, vollständiges Gast-Betriebssystem** → braucht Gigabyte RAM und Minuten zum Starten.
- **Docker-Container:** Teilt sich den **Linux-Kernel des Host-Systems** und isoliert nur Prozesse, Dateisystem und Netzwerk → startet in **Sekunden** und braucht nur Megabyte!

---

## 1. `Dockerfile`, Image & Layer-Cache

- **`Dockerfile` (📜 Rezeptkarte):** Textdatei mit festen Bau-Anweisungen:
  - `FROM node:20-alpine` – Basis-Image wählen
  - `WORKDIR /app` – Arbeitsordner im Image
  - `COPY package.json .` & `RUN npm install` – Abhängigkeiten installieren
  - `COPY app.js .` – Eigenen App-Code kopieren
  - `EXPOSE 80` – Dokumentiert den internen Port
  - `CMD ["node", "app.js"]` – Startbefehl für laufende Container
- **Docker Image (🧊 Tiefkühl-Vorlage):** Unveränderliche (read-only) Vorlage, gebaut mit `docker build -t meine-app .`. Aus **einem** Image kannst du 1 oder 100 identische Container starten.
- **Layer-Cache (⚡ `CACHED`):** Jede Zeile im `Dockerfile` erzeugt eine Schicht (Layer). Docker prüft von oben nach unten: Solange eine Zeile unverändert ist, wird der fertige Layer blitzschnell aus dem Cache geladen! **Best Practice:** Immer zuerst `package.json` + `RUN npm install` kopieren/ausführen und erst **danach** `COPY app.js .` – sonst baut jede winzige Code-Änderung alle Pakete unnötig neu!

---

## 2. Container, Port-Mapping (`-p`) & Volumes (`-v`)

- **Container (🐳 Laufende Box):** Eine gestartete Instanz eines Images (`docker run -d --name web meine-app`). Im Vergleich zu OOP: **Image = Klasse, Container = Objekt!**
- **Port-Mapping (`-p 8080:80` · 🔌 Port-Tunnel):**
  - Container sind standardmäßig von außen abgeschottet.
  - **Merkregel `Host:Container`:** Links steht der Port auf **deinem Rechner** (`localhost:8080`), rechts der Port **im Container** (`80`). Erst mit `-p 8080:80` erreicht `curl localhost:8080` deine Webapp!
- **Volumes (`-v meinvol:/data` · 🧊 Daten-Kühlschrank):**
  - **Gefahr ohne Volume:** Löschst du einen Container (`docker rm`), sind alle Dateien *innerhalb* seiner Schreibschicht dauerhaft verloren!
  - **Lösung mit Volume:** Ein Volume speichert Daten **außerhalb** des Containers auf dem Host. Datenbanken (z. B. MySQL/PostgreSQL) in Docker **müssen** immer ein Volume nutzen, damit Daten jeden Neustart und jedes Update überleben!

---

## 3. Container-Netzwerke & Docker Compose

- **Eigenes Bridge-Netzwerk (`docker network create schul-net`):** In einem benutzerdefinierten Bridge-Netzwerk können Container sich automatisch über ihren **Container-Namen** per eingebautem DNS erreichen (`docker exec api ping db`) – ganz ohne feste IP-Adressen!
- **Docker Compose (`docker-compose.yml` · 🎼 Orchester):** Beschreibt einen gesamten Multi-Container-Stack (z. B. Webapp + MySQL-Datenbank + Volume + privates Netzwerk) in einer YAML-Datei und startet alles gemeinsam mit **`docker compose up -d`** (und räumt mit `docker compose down` sauber auf).

---

## 4. Wichtige Docker-Befehle (Spickzettel)

| Befehl | Wirkung |
| :--- | :--- |
| `docker build -t meine-app .` | Baut ein Image aus dem `Dockerfile` im aktuellen Ordner |
| `docker run -d -p 8080:80 --name web meine-app` | Startet einen Container im Hintergrund mit Port-Tunnel |
| `docker ps` / `docker ps -a` | Zeigt laufende Container / alle Container (auch gestoppte) |
| `docker logs <name>` | Liest die Konsolen-Ausgaben eines Containers |
| `docker exec <name> <befehl>` | Führt einen Befehl im laufenden Container aus |
| `docker stop <name>` / `docker rm <name>` | Stoppt bzw. entfernt einen Container |
| `docker network create <netz>` | Erstellt ein isoliertes Bridge-Netzwerk mit Namensauflösung |
| `docker compose up -d` | Startet den kompletten Multi-Container-Stack |

---

## 5. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Container vs. VM:** Warum starten Container in Sekunden und brauchen viel weniger RAM als VMs? → Container teilen sich den **Host-Linux-Kernel** und starten kein eigenes Gast-Betriebssystem.
2. **Image vs. Container:** Was ist der Unterschied? → Das **Image** ist die unveränderliche Bau-Vorlage (Read-Only-Layer); der **Container** ist eine laufende Instanz davon mit dünner eigener Schreibschicht.
3. **Layer-Cache:** Warum kopiert man `package.json` und führt `npm install` VOR `COPY . .` aus? → Damit die teuren Paket-Layer bei Änderungen am App-Code im Cache (`CACHED ⚡`) bleiben.
4. **Port-Mapping `-p 8080:80`:** Welche Zahl ist Host, welche Container? → Links (`8080`) = Host-Port (`localhost:8080`), rechts (`80`) = Port im Container.
5. **Volumes:** Was passiert mit Dateien in einem Volume nach `docker rm -f container`? → Sie **bleiben vollständig erhalten**, weil das Volume außerhalb des Containers gespeichert ist.
6. **Container-DNS:** Warum klappt `ping db` im eigenen Bridge-Netzwerk? → Docker bietet in benutzerdefinierten Bridge-Netzwerken automatische Namensauflösung über den Container-Namen.
7. **`CMD` vs. `RUN`:** Wann wird `RUN` ausgeführt, wann `CMD`? → `RUN` beim **Bauen des Images** (`docker build`), `CMD` erst beim **Starten eines Containers** (`docker run`).
8. **Docker Compose:** Welchen Vorteil bringt `docker compose up -d`? → Alle zusammengehörigen Dienste, Netzwerke und Volumes werden reproduzierbar in einer YAML-Datei definiert und mit einem Befehl gestartet.
