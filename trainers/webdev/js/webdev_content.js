/**
 * Webdev-Trainer Starter Code, Bootstrap Snippets, 8 Quests, 6-Step Guided Tour & Glossary.
 */

export const STARTER_CODE = {
  html: `<nav class="navbar bg-dark text-white">
  <span class="navbar-brand">🚀 Meine Schul-Webseite</span>
  <span class="badge bg-info" id="status-badge">Bereit</span>
</nav>

<div class="container">
  <div class="row g-3">
    <div class="col-12 col-md-6">
      <div class="card highlight-card">
        <div class="card-body">
          <h3 class="card-title" id="titel">Hallo Webentwicklung!</h3>
          <p class="card-text">HTML baut das Skelett, CSS stylt das Aussehen, Bootstrap macht es responsive und JS sorgt fuer Interaktion.</p>
          <button id="klick-btn" class="btn btn-primary">Klick mich! (0)</button>
        </div>
      </div>
    </div>

    <div class="col-12 col-md-6">
      <div class="card">
        <div class="card-body">
          <h3 class="card-title">📝 Aufgabenliste</h3>
          <div class="d-flex gap-2 mb-2">
            <input id="todo-input" class="form-control" placeholder="Neuer Eintrag..." />
            <button id="add-btn" class="btn btn-success">+</button>
          </div>
          <ul id="todo-list" class="list-group">
            <li class="list-group-item">HTML lernen</li>
            <li class="list-group-item">CSS Box-Model testen</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</div>`,
  css: `.highlight-card {
  border: 2px solid #2563eb;
  padding: 6px;
  margin-bottom: 10px;
}

#titel {
  color: #1d4ed8;
}`,
  js: `let klicks = 0;
const btn = document.getElementById('klick-btn');
const badge = document.getElementById('status-badge');

if (btn) {
  btn.addEventListener('click', () => {
    klicks++;
    btn.textContent = 'Geklickt! (' + klicks + ')';
    if (badge) {
      badge.textContent = klicks + ' Klicks';
      badge.className = 'badge bg-success';
    }
    console.log('Button wurde geklickt! Zaehler = ' + klicks);
  });
}

const addBtn = document.getElementById('add-btn');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
if (addBtn && input && list) {
  addBtn.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    const li = document.createElement('li');
    li.className = 'list-group-item';
    li.textContent = text;
    list.appendChild(li);
    input.value = '';
    console.log('Neuer Eintrag hinzugefuegt: ' + text);
  });
}`,
};

export const BOOTSTRAP_SNIPPETS = [
  {
    label: '+ Grid (3 Spalten)',
    target: 'html',
    code: `\n<div class="row g-3 mt-3">\n  <div class="col-12 col-md-4"><div class="card"><div class="card-body">Spalte 1</div></div></div>\n  <div class="col-12 col-md-4"><div class="card"><div class="card-body">Spalte 2</div></div></div>\n  <div class="col-12 col-md-4"><div class="card"><div class="card-body">Spalte 3</div></div></div>\n</div>`,
  },
  {
    label: '+ Alert-Box',
    target: 'html',
    code: `\n<div class="alert alert-success mt-2">✅ Geschafft! Eine fertige Bootstrap-Alert-Box.</div>`,
  },
  {
    label: '+ Flexbox-Zeile',
    target: 'css',
    code: `\n.flex-demo {\n  display: flex;\n  justify-content: space-between;\n  gap: 12px;\n}`,
  },
];

export const WEBDEV_GLOSSARY = [
  {
    id: 'html',
    term: 'HTML & DOM-Baum',
    badge: '🦴 Skelett',
    simple: 'HTML beschreibt den Inhalt und die Struktur (Überschriften, Listen, Buttons). Der Browser baut daraus den DOM-Baum.',
    analogy: 'Das Skelett eines Gebäudes: Wände, Türen, Fenster – noch ohne Farbe.',
    inApp: 'Schalte oben CSS & Bootstrap aus, um das nackte HTML-Skelett zu sehen!',
  },
  {
    id: 'css',
    term: 'CSS & Selektoren (.klasse, #id)',
    badge: '🎨 Kleidung',
    simple: 'CSS bestimmt Farben, Schriftgrößen und Abstände. Punkt (.karte) trifft Klassen, Raute (#titel) trifft eine eindeutige ID.',
    analogy: 'Farbe, Tapete und Möbel für dein HTML-Gebäude.',
    inApp: 'Wechsle zum CSS-Tab und ändere #titel { color: ... }!',
  },
  {
    id: 'boxmodel',
    term: 'CSS Box-Model',
    badge: '📦 Schichten',
    simple: 'Jedes HTML-Element ist ein Rechteck aus 4 Schichten: Content (Inhalt) → Padding (Innenabstand) → Border (Rahmen) → Margin (Außenabstand).',
    analogy: 'Ein Paket: Inhalt im Inneren, Luftpolster (Padding), Kartonwand (Border) und Abstand zum nächsten Paket (Margin).',
    inApp: 'Aktiviere „📦 Box-Model“ und fahre mit der Maus über Elemente in der Vorschau!',
  },
  {
    id: 'flexbox',
    term: 'Flexbox (display: flex)',
    badge: '↔️ Ausrichten',
    simple: 'Ein modernes CSS-Layout, das Kind-Elemente flexibel in einer Reihe oder Spalte anordnet (mit gap und justify-content).',
    analogy: 'Magnetische Schiene, auf der Elemente sich automatisch gleichmäßig verteilen.',
    inApp: 'Teste „display: flex“ im CSS-Tab oder Bootstrap „d-flex gap-2“!',
  },
  {
    id: 'bootstrap',
    term: 'Bootstrap & 12-Spalten-Grid',
    badge: '🧱 Baukasten',
    simple: 'Ein fertiges CSS-Framework mit Komponenten (card, btn, navbar) und einem 12-Spalten-Raster (col-12 auf Handy, col-md-6 ab Tablet).',
    analogy: 'Ein LEGO-Technik-Kasten statt jeden Baustein selbst zu gießen.',
    inApp: 'Schalte „# 12-Spalten-Grid“ an und wechsle oben zwischen Handy-, Tablet- und Desktop-Ansicht!',
  },
  {
    id: 'js_dom',
    term: 'JavaScript & DOM-Events',
    badge: '⚡ Muskeln',
    simple: 'JavaScript reagiert auf Benutzeraktionen (addEventListener("click", ...)) und ändert live Texte, Klassen oder neue HTML-Elemente.',
    analogy: 'Lichtschalter und Motoren: Ein Klick löst eine Reaktion im Haus aus.',
    inApp: 'Klicke in der Vorschau auf „Klick mich!“ – im DOM-Baum & Event-Log blitzt der Klick sofort auf!',
  },
  {
    id: 'sandbox',
    term: 'iframe-Sandbox & CSP',
    badge: '🛡️ Sicherheit',
    simple: 'Dein Schüler-Code läuft in einem abgeschotteten iframe ohne Zugriff auf Hauptseite oder fremde Server.',
    analogy: 'Ein Labor mit Schutzscheibe: Alles darf getestet werden, ohne die Lern-App zu gefährden.',
    inApp: 'Mit „⏹ Stopp / Neu laden“ kannst du die Vorschau jederzeit sofort zurücksetzen.',
  },
];

export const WEBDEV_TOUR_STEPS = [
  {
    id: 'wt1-layers',
    title: 'Willkommen: Die 4 Schichten einer Webseite!',
    badge: '🦴🎨🧱⚡',
    targetSelector: '#layer-toggles',
    explanation:
      'Jede moderne Webseite besteht aus 4 Schichten: HTML (Skelett), CSS (Kleidung), Bootstrap (Profi-Baukasten) und JavaScript (Muskeln). Oben kannst du jede Schicht einzeln an- und ausschalten!',
    whyItMatters: 'Schalte einmal CSS & Bootstrap aus – sofort verstehst du, was HTML allein eigentlich leistet.',
    demoLabel: '▶ Nur HTML-Skelett zeigen (CSS & BS aus)',
    demoKey: 'demo_html_only',
  },
  {
    id: 'wt2-boxmodel',
    title: 'Schritt 1: CSS Box-Model-Röntgenblick',
    badge: '📦 Box-Model',
    targetSelector: '#preview-wrap',
    explanation:
      'Jedes Element auf einer Webseite ist eine Box mit Margin (orange, außen), Border (Rahmen), Padding (grün, innen) und Content. Mit dem Schalter „📦 Box-Model“ siehst du die genauen Pixel beim Drüberfahren!',
    whyItMatters: 'Wer Margin vs. Padding einmal gesehen hat, verwechselt sie nie wieder.',
    demoLabel: '▶ Box-Model-Röntgenblick aktivieren',
    demoKey: 'demo_boxmodel',
  },
  {
    id: 'wt3-bootstrap',
    title: 'Schritt 2: Bootstrap 12-Spalten-Grid & Handy-Vorschau',
    badge: '📱 Responsive',
    targetSelector: '#viewport-controls',
    explanation:
      'Bootstrap teilt jede Zeile in 12 Spalten: „col-12 col-md-6“ bedeutet: auf dem Handy volle Breite (12), ab Tablet halbe Breite (6 = zwei Karten nebeneinander)!',
    whyItMatters: 'Klicke auf die Buttons „📱 Handy (375px)“ und „🖥️ Desktop (100%)“ – die Karten springen automatisch um!',
    demoLabel: '▶ 12-Spalten-Grid + Handy-Modus testen',
    demoKey: 'demo_responsive',
  },
  {
    id: 'wt4-js-dom',
    title: 'Schritt 3: JavaScript-Events & Live-DOM-Baum',
    badge: '⚡ JS + DOM',
    targetSelector: '#dom-panel',
    explanation:
      'Klicke in der Vorschau auf „Klick mich!“ oder füge einen Todo-Eintrag hinzu: Unten im Live-DOM-Baum siehst du sofort, wie JavaScript neue Elemente erzeugt und Klassen ändert!',
    whyItMatters: 'Das verbindet deinen JS-Code direkt mit dem sichtbaren Ergebnis im Browser.',
    demoLabel: '▶ Alle Schichten wieder an',
    demoKey: 'demo_all_on',
  },
];

export const WEBDEV_QUESTS = [
  {
    id: 'w1-html-structure',
    title: '1. HTML-Skelett erweitern',
    goal: 'Füge im HTML-Tab eine eigene Überschrift (`<h2>` oder `<h4>`) oder ein neues Listenelement (`<li>`) hinzu.',
    hint: 'Ergänze z. B. `<li class="list-group-item">Bootstrap bauen</li>` in der Liste `<ul id="todo-list">`.',
    check: (st) => (st.html.match(/<li[\s>]/gi) || []).length >= 3 || /<h[24][\s>]/i.test(st.html),
  },
  {
    id: 'w2-css-selector',
    title: '2. CSS-Farbe & Selektor ändern',
    goal: 'Schreibe im CSS-Tab eine eigene Regel mit `background` oder `color` (z. B. für `.card` oder `h3`).',
    hint: 'Füge im CSS-Tab z. B. `.card-title { color: #059669; }` hinzu.',
    check: (st) => st.css.trim() !== STARTER_CODE.css.trim() && /(color|background)\s*:/i.test(st.css),
  },
  {
    id: 'w3-box-model',
    title: '3. CSS Box-Model untersuchen',
    goal: 'Aktiviere den „📦 Box-Model“-Röntgenblick und fahre in der Vorschau über ein Element, um Margin/Padding zu sehen.',
    hint: 'Klicke oben bei der Vorschau auf „📦 Box-Model“ und bewege die Maus über eine Karte.',
    check: (st) => st.eventLog.includes('web:box_inspected'),
  },
  {
    id: 'w4-flexbox',
    title: '4. Flexbox einsetzen',
    goal: 'Nutze `display: flex` im CSS-Tab (oder klicke auf den Snippet-Button „+ Flexbox-Zeile“).',
    hint: 'Klicke im Editor auf „+ Flexbox-Zeile“ oder schreibe `display: flex;` ins CSS.',
    check: (st) => /display\s*:\s*flex/i.test(st.css),
  },
  {
    id: 'w5-bootstrap-grid',
    title: '5. Bootstrap 12-Spalten-Grid & Handy-Test',
    goal: 'Schalte das „# 12-Spalten-Grid“ ein und teste die Handy-Ansicht (375 px) über den Viewport-Button!',
    hint: 'Klicke auf „# 12-Spalten-Grid“ und wähle „📱 Handy (375px)“.',
    check: (st) => st.eventLog.includes('web:grid_on') && st.eventLog.includes('web:mobile_view'),
  },
  {
    id: 'w6-bootstrap-component',
    title: '6. Bootstrap-Komponente einbauen',
    goal: 'Füge eine Bootstrap-`alert` (oder ein 3-Spalten-Grid `col-md-4`) im HTML hinzu.',
    hint: 'Klicke im Editor einfach auf „+ Alert-Box“ oder „+ Grid (3 Spalten)“!',
    check: (st) => /class\s*=\s*["'][^"']*(alert-|col-md-4)/i.test(st.html),
  },
  {
    id: 'w7-js-event',
    title: '7. JavaScript-Klick-Event live auslösen',
    goal: 'Klicke in der Live-Vorschau auf den Button „Klick mich!“ und beobachte den JS-Event-Blitz & die Konsolenausgabe.',
    hint: 'Achte darauf, dass oben „⚡ JS: An“ aktiv ist, und klicke in der Vorschau auf den blauen Button!',
    check: (st) => st.eventLog.includes('web:js_click'),
  },
  {
    id: 'w8-dom-dynamic',
    title: '8. Dynamisch ein Element per JS hinzufügen',
    goal: 'Tippe in der Vorschau einen neuen Eintrag in das Aufgaben-Eingabefeld und klicke auf „+“, sodass ein neuer `<li>`-Knoten im Live-DOM-Baum erscheint!',
    hint: 'Schreibe rechts in der Vorschau z. B. „JS gemeistert“ ins Textfeld und klicke auf den grünen „+“-Button.',
    check: (st) => st.eventLog.includes('web:dom_grew'),
  },
];
