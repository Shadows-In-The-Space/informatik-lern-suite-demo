# 🌐 Webentwicklung-Trainer – Kompletter Theorie-Teil (ELI5 für Erwachsene & IHK FIAE)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende ohne Web-Vorkenntnisse.  
**Leitmetapher:** **„Die 4 Schichten eines Hauses: Skelett (HTML) + Kleidung (CSS) + Baukasten (Bootstrap) + Muskeln (JavaScript)“**

---

## 0. Die 4 Schichten jeder modernen Webseite

Wenn du eine Webseite im Browser öffnest, arbeiten vier klare Schichten zusammen:
1. **HTML (🦴 Skelett):** Inhalt und Struktur – Überschriften (`<h1>`), Absätze (`<p>`), Listen (`<ul>`/`<li>`), Eingabefelder (`<input>`) und Knöpfe (`<button>`). Ohne CSS sieht HTML schlicht wie ein Textdokument aus!
2. **CSS (🎨 Kleidung & Farbe):** Farben, Schriftarten, Rahmen, Abstände und Layout.
3. **Bootstrap (🧱 Profi-Baukasten):** Ein fertiges CSS-Framework mit Komponenten (`card`, `btn`, `navbar`, `alert`) und einem **12-Spalten-Grid** für automatische Anpassung an Handy, Tablet und Desktop.
4. **JavaScript (⚡ Muskeln & Interaktion):** Reagiert auf Klicks und Eingaben und verändert die Seite live im Browser – ohne die Seite neu zu laden!

---

## 1. HTML & der DOM-Baum

- **Tags & Attribute:** HTML-Elemente bestehen meist aus Start- und End-Tag (`<h3 id="titel" class="card-title">Hallo</h3>`).
  - `id="titel"` ist **eindeutig** (darf auf der Seite nur 1× vorkommen!).
  - `class="card"` darf **beliebig oft** wiederverwendet werden.
- **DOM (Document Object Model):** Der Browser liest dein HTML und baut daraus im Speicher einen **Baum aus Knoten** (`div` → `ul` → `li`), den JavaScript live auslesen und umbauen kann.

---

## 2. CSS: Selektoren, Box-Model & Flexbox

### Selektoren (Wen style ich?)
- **Element:** `p { color: gray; }` (alle Absätze)
- **Klasse (Punkt `.`):** `.highlight-card { border: 2px solid blue; }` (alle Elemente mit dieser Klasse)
- **ID (Raute `#`):** `#titel { color: #1d4ed8; }` (genau das eine Element mit dieser ID – höhere Spezifität als Klasse!)

### Das CSS Box-Model (📦 4 Schichten wie ein Versandpaket)
Jedes HTML-Element ist ein Rechteck aus 4 Schichten von innen nach außen:
1. **Content:** Der eigentliche Inhalt (Text/Bild)
2. **Padding (Innenabstand):** Das Luftpolster *innerhalb* des Rahmens (zwischen Text und Rand)
3. **Border (Rahmen):** Die Kartonwand (`2px solid ...`)
4. **Margin (Außenabstand):** Der Abstand *außerhalb* des Rahmens zum Nachbarelement!

### Flexbox (`display: flex`)
Ordnet Kind-Elemente flexibel in einer Reihe oder Spalte an – mit `justify-content` (horizontale Verteilung), `align-items` (vertikale Ausrichtung) und `gap` (gleichmäßiger Abstand).

---

## 3. Responsive Design & Bootstrap 12-Spalten-Grid

Moderne Webseiten müssen auf dem **Handy (375 px)** genauso gut lesbar sein wie auf dem **Desktop (960+ px)**.
- Bootstrap teilt jede `.row` in **12 Spalten**.
- Beispiel `<div class="col-12 col-md-6">`:
  - Auf kleinen Bildschirmen (Handy): volle Breite (`12 / 12` → Karten stehen untereinander).
  - Ab mittleren Bildschirmen (`md` ≥ 768 px): halbe Breite (`6 / 12` → zwei Karten stehen nebeneinander!).
- Drei Spalten nebeneinander ab Tablet: dreimal `col-12 col-md-4` (`4 + 4 + 4 = 12`).

---

## 4. JavaScript, DOM-Events & Sicherheit (XSS / CSP)

- **Elemente finden:** `document.getElementById('klick-btn')` oder `document.querySelector('.card')`.
- **Auf Klicks reagieren:** `btn.addEventListener('click', () => { ... })`.
- **Neue Elemente sicher bauen:**
  ```js
  const li = document.createElement('li');
  li.textContent = text; // Sicher! Verhindert XSS!
  list.appendChild(li);
  ```
- **Sicherheitsregel gegen XSS (Cross-Site Scripting):** Benutze für Benutzereingaben **immer `textContent`** statt `innerHTML`! Würde man `innerHTML` mit `<img src=x onerror=...>` füttern, könnte fremder Code ausgeführt werden.
- **iframe-Sandbox & CSP (Content Security Policy):** Führt fremden/Schüler-Code in einem isolierten `<iframe sandbox="allow-scripts">` (ohne `allow-same-origin`) aus, sodass er keinen Zugriff auf die Hauptseite oder fremde Server hat.

---

## 5. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Unterschied `.klasse` vs. `#id` in CSS?** → `.klasse` gilt für beliebig viele Elemente, `#id` identifiziert genau **ein** eindeutiges Element und hat höhere CSS-Spezifität.
2. **Padding vs. Margin im Box-Model?** → **Padding** ist der Innenabstand zwischen Inhalt und Rahmen; **Margin** ist der Außenabstand jenseits des Rahmens zum nächsten Element.
3. **Was bedeutet `col-12 col-md-6` in Bootstrap?** → Auf schmalen Bildschirmen (Handy) nimmt das Element alle 12 Spalten (100 % Breite), ab Breakpoint `md` (Tablet/Desktop) 6 von 12 Spalten (50 %).
4. **Wie viele Spalten hat eine Bootstrap-Zeile (`.row`) insgesamt?** → Immer **12 Spalten** (z. B. `4 + 4 + 4` oder `6 + 6`).
5. **Warum ist `textContent` sicherer als `innerHTML`?** → `textContent` behandelt Eingaben strikt als reinen Text und verhindert, dass eingeschleuste HTML-/Script-Tags ausgeführt werden (**XSS-Schutz**).
6. **Was ist der DOM-Baum?** → Die lebende Baum-Darstellung des HTML-Dokuments im Arbeitsspeicher des Browsers, die JavaScript dynamisch verändern kann.
7. **Was bewirkt `display: flex; gap: 12px;`?** → Die direkten Kind-Elemente richten sich in einer flexiblen Reihe aus und erhalten automatisch 12 px Abstand zueinander.
8. **Warum lässt man Schüler-JS im `<iframe sandbox="allow-scripts">` OHNE `allow-same-origin` laufen?** → Weil der Code dadurch isoliert ist und weder auf das Host-DOM noch auf `localStorage` der Hauptanwendung zugreifen kann.
