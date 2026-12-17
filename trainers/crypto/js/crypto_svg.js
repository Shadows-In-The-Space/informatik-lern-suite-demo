/**
 * Pure DOM Inline-SVG Visualizers (Zero innerHTML) for Cryptography Trainer:
 * 1) Diffie-Hellman Color Mixing & Number Exchange (Alice <-> Eve <-> Bob)
 * 2) TLS / HTTPS Handshake Sequence Diagram (Browser <-> Eve <-> Server)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function renderDiffieHellmanSVG(dh) {
  const w = 680;
  const h = 235;
  const svg = el('svg', {
    viewBox: `0 0 ${w} ${h}`,
    width: String(w),
    height: String(h),
    preserveAspectRatio: 'xMidYMin meet',
    class: 'crypto-svg',
  });

  // 3 Lanes: Alice (left), Public Channel + Eve (middle), Bob (right)
  svg.appendChild(el('rect', { x: 8, y: 10, width: 190, height: h - 20, rx: 10, fill: '#102033', stroke: '#38bdf8', 'stroke-width': 1.6 }));
  svg.appendChild(el('rect', { x: 218, y: 10, width: 244, height: h - 20, rx: 10, fill: '#22141a', stroke: '#f87171', 'stroke-dasharray': '5 3', 'stroke-width': 1.5 }));
  svg.appendChild(el('rect', { x: 482, y: 10, width: 190, height: h - 20, rx: 10, fill: '#10261f', stroke: '#4ade80', 'stroke-width': 1.6 }));

  const addText = (x, y, txt, fill = '#e2e8f0', size = 10.5, bold = false, anchor = 'middle') => {
    const t = el('text', { x, y, fill, 'font-size': String(size), 'font-weight': bold ? 'bold' : 'normal', 'text-anchor': anchor, 'font-family': 'monospace' });
    t.textContent = txt;
    svg.appendChild(t);
  };

  addText(103, 30, '👩 Alice (privat)', '#bae6fd', 11, true);
  addText(340, 30, '🕵️ Öffentlicher Kanal (Eve)', '#fecaca', 11, true);
  addText(577, 30, '👨 Bob (privat)', '#bbf7d0', 11, true);

  // Step 1: Common Public Paint (Yellow) & Numbers (p, g)
  svg.appendChild(el('circle', { cx: 340, cy: 58, r: 14, fill: '#facc15', stroke: '#fef08a', 'stroke-width': 2 }));
  addText(340, 86, `Öffentlich: Gelb (p=${dh.p}, g=${dh.g})`, '#fde68a', 9.2, true);

  // Step 2: Secret Paints
  svg.appendChild(el('circle', { cx: 66, cy: 74, r: 13, fill: '#ef4444' }));
  addText(134, 78, `Geheim a=${dh.a}`, '#fca5a5', 9.5, true);

  svg.appendChild(el('circle', { cx: 540, cy: 74, r: 13, fill: '#3b82f6' }));
  addText(610, 78, `Geheim b=${dh.b}`, '#93c5fd', 9.5, true);

  // Step 3: Public Mixed Colors flying across Eve's channel
  svg.appendChild(el('line', { x1: 185, y1: 118, x2: 495, y2: 118, stroke: '#fb923c', 'stroke-width': 2.5 }));
  svg.appendChild(el('circle', { cx: 340, cy: 118, r: 12, fill: '#f97316' }));
  addText(340, 102, `Alice sendet Orange: A = ${dh.g}^${dh.a} mod ${dh.p} = ${dh.A} →`, '#fdba74', 8.8, true);

  svg.appendChild(el('line', { x1: 495, y1: 152, x2: 185, y2: 152, stroke: '#22c55e', 'stroke-width': 2.5 }));
  svg.appendChild(el('circle', { cx: 340, cy: 152, r: 12, fill: '#10b981' }));
  addText(340, 174, `← Bob sendet Grün: B = ${dh.g}^${dh.b} mod ${dh.p} = ${dh.B}`, '#86efac', 8.8, true);

  // Step 4: Identical Shared Secret (Brown) at Alice & Bob – Eve CANNOT compute it!
  svg.appendChild(el('rect', { x: 22, y: 184, width: 162, height: 32, rx: 7, fill: '#451a03', stroke: '#f59e0b', 'stroke-width': 1.8 }));
  addText(103, 204, `🤎 Schlüssel K = ${dh.sharedAlice}`, '#fde68a', 10, true);

  svg.appendChild(el('rect', { x: 496, y: 184, width: 162, height: 32, rx: 7, fill: '#451a03', stroke: '#f59e0b', 'stroke-width': 1.8 }));
  addText(577, 204, `🤎 Schlüssel K = ${dh.sharedBob}`, '#fde68a', 10, true);

  addText(340, 204, '❌ Eve kann Farben nicht trennen!', '#f87171', 9.2, true);

  return svg;
}

export function renderTlsHandshakeSVG(activeStep) {
  const w = 680;
  const h = 235;
  const svg = el('svg', {
    viewBox: `0 0 ${w} ${h}`,
    width: String(w),
    height: String(h),
    preserveAspectRatio: 'xMidYMin meet',
    class: 'crypto-svg',
  });

  const addText = (x, y, txt, fill = '#e2e8f0', size = 10, bold = false, anchor = 'middle') => {
    const t = el('text', { x, y, fill, 'font-size': String(size), 'font-weight': bold ? 'bold' : 'normal', 'text-anchor': anchor, 'font-family': 'monospace' });
    t.textContent = txt;
    svg.appendChild(t);
  };

  // Actors
  svg.appendChild(el('rect', { x: 24, y: 10, width: 136, height: 30, rx: 7, fill: '#1e3a5f', stroke: '#38bdf8', 'stroke-width': 1.5 }));
  addText(92, 29, '🧑 Browser (Client)', '#e0f2fe', 10.5, true);

  svg.appendChild(el('rect', { x: 280, y: 10, width: 120, height: 30, rx: 7, fill: '#33161e', stroke: '#f87171', 'stroke-width': 1.5 }));
  addText(340, 29, '🕵️ Spion Eve', '#fecaca', 10.5, true);

  svg.appendChild(el('rect', { x: 520, y: 10, width: 136, height: 30, rx: 7, fill: '#0f2f24', stroke: '#4ade80', 'stroke-width': 1.5 }));
  addText(588, 29, '🖥️ Server (HTTPS)', '#d1fae5', 10.5, true);

  // Lifelines
  svg.appendChild(el('line', { x1: 92, y1: 42, x2: 92, y2: h - 10, stroke: '#334155', 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }));
  svg.appendChild(el('line', { x1: 340, y1: 42, x2: 340, y2: h - 10, stroke: '#7f1d1d', 'stroke-dasharray': '3 4', 'stroke-width': 1.2 }));
  svg.appendChild(el('line', { x1: 588, y1: 42, x2: 588, y2: h - 10, stroke: '#334155', 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }));

  const rows = [
    { step: 1, y: 72, label: '1. ClientHello (TLS 1.3, AES, SHA-256) →', color: '#38bdf8', type: 'arrow' },
    { step: 2, y: 108, label: '← 2. ServerHello + Zertifikat (Public Key + CA)', color: '#a855f7', type: 'arrow' },
    { step: 3, y: 142, label: '3. Browser prüft CA-Siegel → 🔒 Schloss OK!', color: '#4ade80', type: 'client' },
    { step: 4, y: 176, label: '↔ 4. Asymmetrischer Schlüsseltausch (Session-Key)', color: '#facc15', type: 'arrow' },
    { step: 5, y: 212, label: '🔒 5. Schneller AES-Datentunnel (Eve sieht nur Rauschen!)', color: '#10b981', type: 'tunnel' },
  ];

  for (const r of rows) {
    const isAct = r.step === activeStep;
    const isPast = r.step < activeStep;
    const op = isAct ? 1 : isPast ? 0.65 : 0.25;

    const g = el('g', { opacity: String(op) });
    if (r.type === 'client') {
      g.appendChild(el('rect', { x: 18, y: r.y - 14, width: 250, height: 24, rx: 6, fill: isAct ? '#064e3b' : '#111827', stroke: r.color, 'stroke-width': isAct ? 2.2 : 1.2 }));
      const t = el('text', { x: 143, y: r.y + 2, fill: '#d1fae5', 'font-size': '9.2', 'font-weight': 'bold', 'text-anchor': 'middle', 'font-family': 'monospace' });
      t.textContent = r.label;
      g.appendChild(t);
    } else if (r.type === 'tunnel') {
      g.appendChild(el('rect', { x: 92, y: r.y - 14, width: 496, height: 24, rx: 12, fill: isAct ? 'rgba(16,185,129,0.28)' : 'rgba(16,185,129,0.12)', stroke: '#4ade80', 'stroke-width': isAct ? 2.4 : 1.4 }));
      const t = el('text', { x: 340, y: r.y + 2, fill: '#bbf7d0', 'font-size': '9.5', 'font-weight': 'bold', 'text-anchor': 'middle', 'font-family': 'monospace' });
      t.textContent = r.label;
      g.appendChild(t);
    } else {
      g.appendChild(el('line', { x1: 92, y1: r.y, x2: 588, y2: r.y, stroke: r.color, 'stroke-width': isAct ? 3 : 1.8 }));
      g.appendChild(el('rect', { x: 175, y: r.y - 18, width: 330, height: 16, rx: 4, fill: '#0c111b' }));
      const t = el('text', { x: 340, y: r.y - 6, fill: isAct ? '#fef08a' : r.color, 'font-size': '9.2', 'font-weight': 'bold', 'text-anchor': 'middle', 'font-family': 'monospace' });
      t.textContent = r.label;
      g.appendChild(t);
    }
    svg.appendChild(g);
  }

  return svg;
}
