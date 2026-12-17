/**
 * Interactive Archive & Compression Lab ("tar, gzip, bzip2, xz, zip")
 * Pure ES module with DOM-free helpers (Node.js testable) and Zero-innerHTML UI.
 */

export const ARCHIVE_FORMATS = [
  {
    id: 'tar',
    name: 'tar (unkomprimiert)',
    extensions: '.tar',
    tarFlag: '—',
    singleTool: 'tar',
    packCmd: 'tar -cvf archiv.tar ordner/',
    unpackCmd: 'tar -xvf archiv.tar',
    speedRating: 5,
    speedLabel: 'Sehr schnell (keine Kompression)',
    compressionRating: 0,
    compressionLabel: '0 % (nur Bündelung)',
    metaphor: 'Umzugskarton: packt viele Einzelteile ordentlich zusammen, schrumpft sie aber nicht.',
    useCase: 'Viele Dateien bündeln, bevor man sie komprimiert oder überträgt.',
    ratioByType: { log: 1.04, code: 1.06, media: 1.02 },
  },
  {
    id: 'gzip',
    name: 'gzip (.tar.gz / .gz)',
    extensions: '.tar.gz, .tgz, .gz',
    tarFlag: '-z',
    singleTool: 'gzip / gunzip',
    packCmd: 'tar -czvf archiv.tar.gz ordner/',
    unpackCmd: 'tar -xzvf archiv.tar.gz',
    speedRating: 5,
    speedLabel: 'Sehr schnell',
    compressionRating: 3,
    compressionLabel: 'Gut (Standard)',
    metaphor: 'Schneller Vakuumbeutel: spart sofort viel Platz und ist auf jedem Linux sofort verfügbar.',
    useCase: 'Tägliche Backups, Logs, Web-Pakete und CI/CD-Artefakte.',
    ratioByType: { log: 0.24, code: 0.38, media: 0.99 },
  },
  {
    id: 'bzip2',
    name: 'bzip2 (.tar.bz2 / .bz2)',
    extensions: '.tar.bz2, .tbz2, .bz2',
    tarFlag: '-j',
    singleTool: 'bzip2 / bunzip2',
    packCmd: 'tar -cjvf archiv.tar.bz2 ordner/',
    unpackCmd: 'tar -xjvf archiv.tar.bz2',
    speedRating: 3,
    speedLabel: 'Mittel',
    compressionRating: 4,
    compressionLabel: 'Stark (kompakter als gzip)',
    metaphor: 'Starke Vakuumpumpe: braucht etwas länger beim Saugen, spart bei Texten aber spürbar mehr Platz.',
    useCase: 'Quellcode-Archive, Hotfix-Pakete, Log-Langzeitablage.',
    ratioByType: { log: 0.17, code: 0.30, media: 0.99 },
  },
  {
    id: 'xz',
    name: 'xz (.tar.xz / .xz)',
    extensions: '.tar.xz, .txz, .xz',
    tarFlag: '-J',
    singleTool: 'xz / unxz',
    packCmd: 'tar -cJvf archiv.tar.xz ordner/',
    unpackCmd: 'tar -xJvf archiv.tar.xz',
    speedRating: 2,
    speedLabel: 'Langsamer (viel CPU beim Packen)',
    compressionRating: 5,
    compressionLabel: 'Maximal',
    metaphor: 'Industrie-Vakuumpresse: presst auf Minimalgröße für Downloads – Entpacken geht trotzdem fix.',
    useCase: 'Linux-Kernel-Releases, große Distribution-Archive, seltene Komplettbackups.',
    ratioByType: { log: 0.13, code: 0.23, media: 0.99 },
  },
  {
    id: 'zip',
    name: 'zip (.zip)',
    extensions: '.zip',
    tarFlag: '— (eigenes Tool)',
    singleTool: 'zip / unzip',
    packCmd: 'zip -r archiv.zip ordner/',
    unpackCmd: 'unzip archiv.zip',
    speedRating: 4,
    speedLabel: 'Schnell',
    compressionRating: 3,
    compressionLabel: 'Gut (DEFLATE)',
    metaphor: 'Reisekoffer mit Reißverschluss: bündelt und komprimiert zugleich – passt auf Windows, macOS & Linux.',
    useCase: 'Austausch mit Windows/macOS-Nutzern und E-Mail-Anhänge.',
    ratioByType: { log: 0.28, code: 0.42, media: 0.99 },
  },
];

export const TAR_FLAG_META = {
  c: { label: 'Erstellen (create)', desc: 'Packt Dateien/Ordner in ein neues Archiv.' },
  x: { label: 'Entpacken (extract)', desc: 'Holt alle Dateien wieder aus dem Archiv heraus.' },
  t: { label: 'Inhalt testen (list)', desc: 'Zeigt die Dateiliste im Archiv, ohne etwas zu entpacken.' },
  v: { label: 'Geschwätzig (verbose)', desc: 'Listet jeden einzelnen Arbeitsschritt im Terminal auf.' },
  f: { label: 'Archivdatei (file)', desc: 'Muss direkt vor dem Archivnamen stehen!' },
  z: { label: 'gzip-Kompression', desc: 'Schneller Standard (.tar.gz / .tgz).' },
  j: { label: 'bzip2-Kompression', desc: 'Stärkere Kompression (.tar.bz2 / .tbz2).' },
  J: { label: 'xz-Kompression', desc: 'Maximale Kompression (.tar.xz / .txz).' },
  C: { label: 'Zielordner (-C)', desc: 'Wechselt zum Entpacken in einen anderen Zielordner.' },
};

const COMP_META = {
  none: { flag: '', ext: '.tar', explain: 'keine Kompression (.tar)' },
  gzip: { flag: 'z', ext: '.tar.gz', explain: 'gzip (.tar.gz)' },
  bzip2: { flag: 'j', ext: '.tar.bz2', explain: 'bzip2 (.tar.bz2)' },
  xz: { flag: 'J', ext: '.tar.xz', explain: 'xz (.tar.xz)' },
};

export function buildTarCommand({
  action = 'c',
  compression = 'gzip',
  verbose = true,
  archiveName = 'projekte/backup/webapp.tar.gz',
  sourcePath = 'projekte/webapp',
  destDir = '',
} = {}) {
  const act = ['c', 'x', 't'].includes(action) ? action : 'c';
  const compInfo = COMP_META[compression] || COMP_META.gzip;
  const flagLetters = `${act}${compInfo.flag}${verbose ? 'v' : ''}f`;
  const flagToken = `-${flagLetters}`;

  const parts = [
    { token: 'tar', role: 'cmd', explain: 'Archiv-Werkzeug (Umzugskarton)' },
    {
      token: flagToken,
      role: 'flag',
      explain: flagLetters
        .split('')
        .map((ch) => `${ch}: ${TAR_FLAG_META[ch]?.label || ch}`)
        .join(' · '),
    },
    {
      token: archiveName,
      role: 'archive',
      explain: act === 'c' ? `Ziel-Archivdatei (${compInfo.explain})` : `Vorhandenes Archiv (${compInfo.explain})`,
    },
  ];

  if (act === 'c' && sourcePath) {
    parts.push({
      token: sourcePath,
      role: 'source',
      explain: 'Quelle, die eingepackt wird',
    });
  }

  if (act === 'x' && destDir && destDir.trim()) {
    parts.push({ token: '-C', role: 'flag', explain: TAR_FLAG_META.C.desc });
    parts.push({ token: destDir.trim(), role: 'dest', explain: 'Zielordner für die entpackten Dateien' });
  }

  return {
    command: parts.map((p) => p.token).join(' '),
    parts,
  };
}

export const SAMPLE_DATASETS = [
  {
    id: 'log',
    label: '📄 Server-Logs (Text, 100 MB)',
    baseBytes: 100 * 1024 * 1024,
    baseLabel: '100 MB',
    note: 'Wiederkehrende Textzeilen (wie server.log) lassen sich extrem stark komprimieren – hier glänzen bzip2 und xz.',
  },
  {
    id: 'code',
    label: '💻 Webapp-Projekt (HTML/JS/SH, 10 MB)',
    baseBytes: 10 * 1024 * 1024,
    baseLabel: '10 MB',
    note: 'Quellcode schrumpft deutlich. Im Alltag ist .tar.gz der perfekte Mittelweg aus Tempo und Größe.',
  },
  {
    id: 'media',
    label: '🖼️ Urlaubsfotos (JPG/PNG, 100 MB)',
    baseBytes: 100 * 1024 * 1024,
    baseLabel: '100 MB',
    note: 'Aha-Effekt: JPG, PNG, MP4 oder ZIP sind schon komprimiert – nochmal packen bringt fast 0 % Ersparnis!',
  },
];

function formatHumanBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function compareCompressionSizes(sampleKey = 'log', customBaseBytes = null) {
  const ds = SAMPLE_DATASETS.find((d) => d.id === sampleKey) || SAMPLE_DATASETS[0];
  const baseBytes = Number.isFinite(customBaseBytes) && customBaseBytes > 0 ? customBaseBytes : ds.baseBytes;

  return ARCHIVE_FORMATS.map((fmt) => {
    const ratio = fmt.ratioByType[ds.id] ?? 1;
    const resultBytes = Math.round(baseBytes * ratio);
    const savedPct = Math.round((1 - ratio) * 100);
    return {
      id: fmt.id,
      name: fmt.name,
      extensions: fmt.extensions,
      tarFlag: fmt.tarFlag,
      resultBytes,
      resultLabel: formatHumanBytes(resultBytes),
      barPct: Math.min(100, Math.max(6, Math.round(ratio * 100))),
      savedPct,
      savedLabel: savedPct >= 0 ? `-${savedPct} % gespart` : `+${Math.abs(savedPct)} % Header`,
    };
  });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountArchiveLab({ containerEl, onRunInTerminal }) {
  if (!containerEl) return;
  containerEl.replaceChildren();

  const root = el('div', 'arch-lab');

  // Header
  const header = el('div', 'arch-hero');
  const heroTop = el('div', 'arch-cmd-line-wrap');
  heroTop.appendChild(el('h2', 'arch-hero-title', '📦 Archive & Kompression verstehen: tar, gzip, bzip2, xz & zip'));
  const packlaborLink = el('a', 'btn btn-primary', '📖 Extra-Seite „Packlabor“ (Einzellektion & Vorlesetext) öffnen →');
  packlaborLink.href = '../../packlabor.html';
  packlaborLink.style.textDecoration = 'none';
  heroTop.appendChild(packlaborLink);
  header.append(
    heroTop,
    el(
      'p',
      'arch-hero-sub',
      'Warum trennt Linux Packen und Schrumpfen? Entdecke das Prinzip mit Alltagsbildern, baue deinen eigenen tar-Befehl und teste jede Variante direkt in der Sandbox.'
    )
  );
  root.appendChild(header);

  // Section A: 3 Metaphor Cards
  const metaGrid = el('div', 'arch-metaphor-grid');
  const metaphors = [
    {
      badge: '📦 Schritt 1: Bündeln',
      title: 'tar = Der Umzugskarton',
      text: 'tar (Tape Archiver) legt beliebig viele Dateien und ganze Ordner inklusive Rechten sauber in eine einzige .tar-Datei – macht sie allein aber NICHT kleiner!',
      ihk: 'IHK-Merksatz: Archivierung ≠ Kompression',
    },
    {
      badge: '💨 Schritt 2: Schrumpfen',
      title: 'gzip / bzip2 / xz = Vakuumbeutel',
      text: 'Diese Werkzeuge komprimieren immer nur EINE einzelne Datei. Deshalb steckt man erst alles in den tar-Karton und saugt danach die Luft heraus (.tar.gz, .tar.bz2, .tar.xz).',
      ihk: 'Flags in tar: -z (gzip) · -j (bzip2) · -J (xz)',
    },
    {
      badge: '🧳 Alles in einem',
      title: 'zip / unzip = Der Reisekoffer',
      text: 'zip packt mehrere Dateien/Ordner (-r) und komprimiert sie gleichzeitig in einem Schritt. Praktisch für den Austausch mit Windows & macOS.',
      ihk: 'Plattformübergreifend (DEFLATE)',
    },
  ];
  for (const m of metaphors) {
    const card = el('article', 'arch-card');
    card.append(
      el('span', 'arch-badge', m.badge),
      el('h3', 'arch-card-title', m.title),
      el('p', 'arch-card-text', m.text),
      el('div', 'arch-ihk-note', m.ihk)
    );
    metaGrid.appendChild(card);
  }
  root.appendChild(metaGrid);

  // Section B: Interactive tar Builder
  const builderSection = el('section', 'arch-section');
  builderSection.appendChild(el('h3', 'arch-section-title', '🛠️ Interaktiver tar-Baukasten (Live-Syntax & Erklärung)'));

  const state = {
    action: 'c',
    compression: 'gzip',
    verbose: true,
    preset: 'webapp',
    destDir: '',
  };

  const PRESETS = {
    webapp: {
      label: 'Webapp-Ordner (projekte/webapp)',
      source: 'projekte/webapp',
      archiveBase: 'projekte/backup/webapp',
    },
    dokumente: {
      label: 'Dokumente-Ordner (dokumente)',
      source: 'dokumente',
      archiveBase: 'projekte/backup/dokumente',
    },
    hotfix: {
      label: 'Vorhandener Hotfix (downloads/hotfix.tar.bz2)',
      source: 'downloads/hotfix.tar.bz2',
      archiveBase: 'downloads/hotfix',
      fixedArchive: 'downloads/hotfix.tar.bz2',
      fixedComp: 'bzip2',
    },
  };

  const controls = el('div', 'arch-builder-controls');

  // Action select
  const actGroup = el('div', 'arch-ctrl-group');
  actGroup.appendChild(el('label', 'arch-ctrl-label', '1. Aktion'));
  const actBtns = el('div', 'arch-btn-row');
  const actionChoices = [
    { id: 'c', label: '-c Erstellen' },
    { id: 't', label: '-t Auflisten' },
    { id: 'x', label: '-x Entpacken' },
  ];
  const actBtnEls = new Map();
  for (const ch of actionChoices) {
    const b = el('button', 'arch-opt-btn', ch.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      state.action = ch.id;
      if (ch.id !== 'c' && state.preset === 'webapp') {
        state.preset = 'hotfix';
        state.compression = 'bzip2';
        state.destDir = 'projekte/webapp';
      } else if (ch.id === 'c' && state.preset === 'hotfix') {
        state.preset = 'webapp';
        state.destDir = '';
      }
      renderBuilder();
    });
    actBtnEls.set(ch.id, b);
    actBtns.appendChild(b);
  }
  actGroup.appendChild(actBtns);
  controls.appendChild(actGroup);

  // Compression select
  const compGroup = el('div', 'arch-ctrl-group');
  compGroup.appendChild(el('label', 'arch-ctrl-label', '2. Kompression (Vakuumbeutel)'));
  const compBtns = el('div', 'arch-btn-row');
  const compChoices = [
    { id: 'none', label: 'Keine (.tar)' },
    { id: 'gzip', label: '-z gzip (.tar.gz)' },
    { id: 'bzip2', label: '-j bzip2 (.tar.bz2)' },
    { id: 'xz', label: '-J xz (.tar.xz)' },
  ];
  const compBtnEls = new Map();
  for (const ch of compChoices) {
    const b = el('button', 'arch-opt-btn', ch.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      state.compression = ch.id;
      renderBuilder();
    });
    compBtnEls.set(ch.id, b);
    compBtns.appendChild(b);
  }
  compGroup.appendChild(compBtns);
  controls.appendChild(compGroup);

  // Preset & Destination
  const pathGroup = el('div', 'arch-ctrl-group');
  pathGroup.appendChild(el('label', 'arch-ctrl-label', '3. Beispiel-Objekt & Optionen'));
  const pathRow = el('div', 'arch-btn-row');
  const presetSelect = document.createElement('select');
  presetSelect.className = 'arch-select';
  for (const [k, v] of Object.entries(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = v.label;
    presetSelect.appendChild(opt);
  }
  presetSelect.addEventListener('change', () => {
    state.preset = presetSelect.value;
    if (PRESETS[state.preset].fixedComp) {
      state.compression = PRESETS[state.preset].fixedComp;
    }
    renderBuilder();
  });

  const verboseBtn = el('button', 'arch-opt-btn active', '-v Details anzeigen');
  verboseBtn.type = 'button';
  verboseBtn.addEventListener('click', () => {
    state.verbose = !state.verbose;
    renderBuilder();
  });

  const destInput = document.createElement('input');
  destInput.type = 'text';
  destInput.className = 'arch-input';
  destInput.placeholder = 'Optional: -C Zielordner (z. B. projekte/webapp)';
  destInput.addEventListener('input', () => {
    state.destDir = destInput.value;
    renderBuilder();
  });

  pathRow.append(presetSelect, verboseBtn, destInput);
  pathGroup.appendChild(pathRow);
  controls.appendChild(pathGroup);

  const previewBox = el('div', 'arch-cmd-preview');
  const cmdRow = el('div', 'arch-cmd-line-wrap');
  const cmdCode = el('code', 'arch-cmd-code', '');
  const runBtn = el('button', 'btn btn-primary', '▶ Im Terminal testen');
  runBtn.type = 'button';
  let currentCommand = '';
  runBtn.addEventListener('click', () => {
    if (currentCommand && typeof onRunInTerminal === 'function') {
      onRunInTerminal(currentCommand);
    }
  });
  cmdRow.append(cmdCode, runBtn);

  const breakdownRow = el('div', 'arch-breakdown');
  previewBox.append(cmdRow, breakdownRow);
  builderSection.append(controls, previewBox);
  root.appendChild(builderSection);

  function renderBuilder() {
    for (const [id, b] of actBtnEls) b.classList.toggle('active', id === state.action);
    for (const [id, b] of compBtnEls) {
      b.classList.toggle('active', id === state.compression);
      b.disabled = state.preset === 'hotfix' && state.action !== 'c' && id !== 'bzip2';
    }
    verboseBtn.classList.toggle('active', state.verbose);
    presetSelect.value = state.preset;
    destInput.hidden = state.action !== 'x';
    destInput.value = state.destDir;

    const p = PRESETS[state.preset];
    const ext = COMP_META[state.compression]?.ext || '.tar.gz';
    const archiveName = p.fixedArchive && state.action !== 'c' ? p.fixedArchive : `${p.archiveBase}${ext}`;
    const built = buildTarCommand({
      action: state.action,
      compression: state.compression,
      verbose: state.verbose,
      archiveName,
      sourcePath: p.source,
      destDir: state.action === 'x' ? state.destDir : '',
    });
    currentCommand = built.command;
    cmdCode.textContent = `$ ${built.command}`;

    breakdownRow.replaceChildren();
    for (const part of built.parts) {
      const chip = el('div', `arch-part-chip role-${part.role}`);
      chip.append(el('span', 'arch-part-tok', part.token), el('span', 'arch-part-exp', part.explain));
      breakdownRow.appendChild(chip);
    }
  }
  renderBuilder();

  // Section C: Interactive Compression Comparison + Table
  const compSection = el('section', 'arch-section');
  compSection.appendChild(el('h3', 'arch-section-title', '📊 Wie stark schrumpfen Dateien? (gzip vs. bzip2 vs. xz vs. zip)'));

  let activeSample = 'log';
  const dsTabs = el('div', 'arch-btn-row');
  const dsButtons = new Map();
  for (const ds of SAMPLE_DATASETS) {
    const b = el('button', 'arch-opt-btn', ds.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      activeSample = ds.id;
      renderComparison();
    });
    dsButtons.set(ds.id, b);
    dsTabs.appendChild(b);
  }
  const dsNote = el('p', 'arch-ds-note', '');
  const barsWrap = el('div', 'arch-bars-wrap');

  function renderComparison() {
    for (const [id, b] of dsButtons) b.classList.toggle('active', id === activeSample);
    const ds = SAMPLE_DATASETS.find((d) => d.id === activeSample) || SAMPLE_DATASETS[0];
    dsNote.textContent = ds.note;
    barsWrap.replaceChildren();

    const rows = compareCompressionSizes(activeSample);
    for (const r of rows) {
      const row = el('div', 'arch-bar-row');
      const lbl = el('div', 'arch-bar-label', r.name);
      const track = el('div', 'arch-bar-track');
      const fill = el('div', `arch-bar-fill arch-fill-${r.id}`);
      fill.style.width = `${r.barPct}%`;
      track.appendChild(fill);
      const val = el('div', 'arch-bar-val', `${r.resultLabel} (${r.savedLabel})`);
      row.append(lbl, track, val);
      barsWrap.appendChild(row);
    }
  }
  renderComparison();

  // Reference Table
  const tableWrap = el('div', 'arch-table-wrap');
  const table = document.createElement('table');
  table.className = 'arch-table';
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of ['Format', 'Endungen', 'tar-Option', 'Einzel-Befehl', 'Tempo', 'Kompression', 'Typischer Einsatz']) {
    headRow.appendChild(el('th', '', h));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const fmt of ARCHIVE_FORMATS) {
    const tr = document.createElement('tr');
    tr.append(
      el('td', 'arch-td-bold', fmt.name),
      el('td', 'arch-td-mono', fmt.extensions),
      el('td', 'arch-td-mono', fmt.tarFlag),
      el('td', 'arch-td-mono', fmt.singleTool),
      el('td', '', fmt.speedLabel),
      el('td', '', fmt.compressionLabel),
      el('td', '', fmt.useCase)
    );
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  tableWrap.appendChild(table);

  compSection.append(dsTabs, dsNote, barsWrap, tableWrap);
  root.appendChild(compSection);

  // Section D: Quick-Try Recipes (Single-file tools & 2-step vs 1-step)
  const quickSection = el('section', 'arch-section');
  quickSection.appendChild(el('h3', 'arch-section-title', '⚡ Sofort in der Sandbox ausprobieren (Einzeldatei-Tools & Rezepte)'));
  const quickGrid = el('div', 'arch-quick-grid');

  const recipes = [
    {
      title: '1. Einzeldatei mit gzip (-k behält Original)',
      cmd: 'gzip -k logs/server.log',
      desc: 'Erzeugt logs/server.log.gz und lässt server.log dank -k stehen. Danach mit ls -l logs prüfen!',
    },
    {
      title: '2. Maximal schrumpfen mit bzip2 oder xz',
      cmd: 'xz -k logs/server.log',
      desc: 'Erzeugt logs/server.log.xz. Vergleiche anschließend mit ls -l logs die Dateigrößen!',
    },
    {
      title: '3. Hotfix-Archiv sicher inspizieren (-tjvf)',
      cmd: 'tar -tjvf downloads/hotfix.tar.bz2',
      desc: 'Zeigt vor dem Entpacken alle enthaltenen Dateien im bzip2-Archiv an – sicher ohne Überschreiben!',
    },
    {
      title: '4. Plattformübergreifendes ZIP erstellen',
      cmd: 'zip -r dokumente.zip dokumente',
      desc: 'Packt den ganzen Ordner dokumente (inkl. Unterordner durch -r) in eine Windows/macOS-kompatible .zip-Datei.',
    },
  ];
  for (const rec of recipes) {
    const card = el('div', 'arch-quick-card');
    const top = el('div', 'arch-quick-top');
    top.appendChild(el('strong', '', rec.title));
    const btn = el('button', 'btn-mini', 'Testen →');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      if (typeof onRunInTerminal === 'function') onRunInTerminal(rec.cmd);
    });
    top.appendChild(btn);
    card.append(top, el('code', 'arch-quick-cmd', `$ ${rec.cmd}`), el('p', 'arch-quick-desc', rec.desc));
    quickGrid.appendChild(card);
  }
  quickSection.appendChild(quickGrid);
  root.appendChild(quickSection);

  containerEl.appendChild(root);
}
