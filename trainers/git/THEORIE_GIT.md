# 🌿 Git-Trainer – Kompletter Theorie-Teil (ELI5 für Erwachsene & IHK FIAE)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende ohne Versionsverwaltungs-Erfahrung.  
**Leitmetapher:** **„Die 4 Stationen: Werkbank → Versandkarton → Tresor → Cloud“**

---

## 0. Warum braucht man überhaupt Git?

Jeder kennt Dateinamen wie `projekt_final.docx`, `projekt_final_v2.docx`, `projekt_final_JETZT_WIRKLICH.docx`. Sobald mehrere Menschen gleichzeitig am selben Projekt arbeiten, entsteht Chaos. **Git** ist eine verteilte Versionsverwaltung: Es speichert **lückenlose, datierte Schnappschüsse (Commits)** deiner Arbeit, erlaubt risikofreie Experimente auf **Zweigen (Branches)** und führt Teamarbeit sauber zusammen.

---

## 1. Die 4 Zonen von Git (Das Fundament)

1. **Working Directory (🛠️ Werkbank):** Die echten Dateien auf deiner Festplatte, die du gerade bearbeitest. Git bemerkt Änderungen, speichert sie aber noch nicht automatisch.
2. **Staging Area (📦 Versandkarton – `git add`):** Die bewusste Zwischenablage für deinen nächsten Schnappschuss. Nur Dateien, die du mit `git add <datei>` (oder `git add .`) in den Karton legst, landen im nächsten Commit!
3. **Local Repository (🔒 Tresor – `git commit`):** Der dauerhafte, lokale Verlauf aus unveränderlichen Schnappschüssen (**Commits** mit eindeutiger Hash-ID wie `c1`, `c2` und einer Commit-Nachricht `-m "..."`).
4. **Remote Repository (☁️ Cloud – `origin`, `git push` / `git pull`):** Die gemeinsame Kopie eures Projekts auf einem Server (z. B. GitHub, GitLab, Gitea).

---

## 2. Branches & der `HEAD`-Magnet

- **Branch (🌿 Entwicklungszweig):** Ein leichter, beweglicher Namens-Zeiger auf einen Commit (z. B. `main` für die stabile Hauptversion, `feature` für eine neue Idee).
- **`HEAD` (🧲 Standort-Magnet):** Zeigt immer an, auf welchem Branch (bzw. Commit) du gerade stehst (`HEAD -> main`).
- **Wichtige Befehle:**
  - `git switch -c feature` (oder klassisch `git checkout -b feature`) – Erstellt neuen Branch und bewegt `HEAD` dorthin.
  - `git switch main` – Wechselt zurück auf den Hauptzweig.
  - `git status` & `git log --oneline` – Zeigen jederzeit, was auf der Werkbank/im Karton liegt und welche Commits existieren.

---

## 3. Zusammenführen (`merge`, `rebase`) & Merge-Konflikte

- **Fast-Forward-Merge:** Wenn auf `main` inzwischen nichts Neues passiert ist, schiebt `git merge feature` den `main`-Zeiger einfach nach vorne – ganz ohne extra Merge-Commit.
- **3-Way-Merge:** Wenn sowohl `main` als auch `feature` neue Commits haben, erstellt `git merge feature` einen **Merge-Commit mit zwei Elternpfeilen**, der beide Stränge vereint.
- **Merge-Konflikt (⚔️ Keine Panik!):** Entsteht **nur**, wenn zwei Branches **exakt dieselbe Zeile derselben Datei** unterschiedlich geändert haben. Git stoppt höflich, markiert beide Varianten (`<<<<<<<`, `=======`, `>>>>>>>`) und lässt **dich** entscheiden – danach `git add` + `git commit` und fertig!
- **Rebase (`git rebase main`):** Hängt deine lokalen Feature-Commits sauber an die neueste Spitze von `main`, sodass eine gerade Historie entsteht. *(Goldregel: Niemals bereits geteilte/gepushte Team-Commits auf `main` rebasen!)*

---

## 4. Zeitreise: `git revert` vs. `git reset`

- **`git revert <commit>` (Sicher im Team!):** Erstellt einen **neuen Korrektur-Commit**, der die Änderungen des alten Commits umkehrt. Wie ein Storno-Eintrag im Kassenbuch – die Historie bleibt sauber nachvollziehbar!
- **`git reset --soft / --mixed / --hard HEAD~1` (Nur lokal!):** Schiebt den Branch-Zeiger rückwärts.
  - `--soft`: Änderungen bleiben im Karton (Staging).
  - `--mixed`: Änderungen bleiben auf der Werkbank (Working Dir).
  - `--hard`: Verwirft lokale Änderungen unwiederbringlich!

---

## 5. Teamarbeit mit Remote (`origin`)

- **`git push`:** Lädt deine neuen lokalen Commits in die Cloud (`origin/main`) hoch.
- **Push abgelehnt (`non-fast-forward`):** Wenn ein Kollege vorher gepusht hat, lehnt Git deinen Push zum Schutz ab! Lösung: Erst **`git pull`** (holt & integriert Team-Commits), dann erneut **`git push`**.
- **`git fetch` vs. `git pull`:** `fetch` lädt neue Infos aus der Cloud herunter, ändert aber noch nichts an deinem Branch; `pull` entspricht `fetch` + `merge` (bzw. `rebase`).

---

## 6. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Warum braucht man `git add` vor `git commit`?** → Damit man über die Staging Area gezielt auswählen kann, welche geänderten Dateien zusammen in einen sauberen, thematischen Commit gehören.
2. **Was genau ist ein Branch in Git?** → Kein kopierter Ordner, sondern nur ein **leichtgewichtiger beweglicher Zeiger auf einen Commit**.
3. **Wohin zeigt `HEAD`?** → Auf den aktuell ausgecheckten Branch bzw. Commit (dein aktueller Standort im Commit-Graph).
4. **Wann entsteht ein Merge-Konflikt?** → Wenn zwei zusammengeführte Branches **dieselbe Textstelle derselben Datei** widersprüchlich geändert haben und Git nicht raten darf.
5. **Wann nutzt man `git revert` statt `git reset --hard`?** → Sobald Commits bereits mit dem Team geteilt (`git push`) wurden, weil `revert` die Historie nicht umschreibt, sondern einen neuen Rückgängig-Commit ergänzt.
6. **Warum scheitert `git push` nach einem Team-Commit?** → Weil `origin/main` neue Commits enthält, die dir lokal noch fehlen (`non-fast-forward`). Zuerst `git pull`, danach `git push`.
7. **Unterschied Fast-Forward vs. 3-Way-Merge?** → Bei Fast-Forward gab es keine parallelen Commits auf dem Zielbranch (Zeiger wandert vor); bei 3-Way-Merge wurden beide Zweige verändert und erhalten einen Merge-Commit mit zwei Eltern.
8. **Warum sollte man `.env`-Dateien oder Passwörter nie committen?** → Weil Commits dauerhaft im Tresor (und in der Git-Historie auf `origin`) erhalten bleiben, selbst wenn man die Datei später wieder löscht (`.gitignore` nutzen!).
