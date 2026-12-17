/**
 * Pure DOM Inline-SVG Vehicle Renderer (zero innerHTML -> 100 % XSS-safe).
 * Reacts live to object attributes:
 *  - farbe, motorAn (headlight cone), geschwindigkeit (spinning wheels)
 *  - Cabrio: verdeckOffen (roof folds away!)
 *  - Rennauto: turboAktiv (spoiler glow + exhaust flame!)
 *  - Motorrad/Sportler/Enduro: wheelieAktiv (tilts up onto rear wheel!)
 *  - Bus/Linienbus/Reisebus: fahrgaeste (passenger dots in windows) + linie badge
 *  - LKW/Sattelzug/Kipper: ladungTonnen (cargo blocks), muldeGekippt (tilted bed), anhaengerGekoppelt
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function safeColor(raw, fallback = '#38bdf8') {
  const c = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(c)) return c;
  return fallback;
}

function addWheel(group, cx, cy, r, spinning) {
  const g = el('g', spinning ? { class: 'wheel-spin', style: `transform-origin:${cx}px ${cy}px` } : {});
  g.appendChild(el('circle', { cx, cy, r, fill: '#111827', stroke: '#94a3b8', 'stroke-width': 2 }));
  g.appendChild(el('circle', { cx, cy, r: Math.max(2, r * 0.42), fill: '#cbd5e1' }));
  g.appendChild(el('line', { x1: cx - r + 2, y1: cy, x2: cx + r - 2, y2: cy, stroke: '#475569', 'stroke-width': 1.3 }));
  group.appendChild(g);
}

function addHeadlight(group, x, y, on) {
  if (!on) return;
  group.appendChild(
    el('polygon', {
      points: `${x},${y - 3} ${x + 34},${y - 13} ${x + 34},${y + 11} ${x},${y + 3}`,
      fill: 'rgba(250, 204, 21, 0.35)',
    })
  );
  group.appendChild(el('circle', { cx: x, cy: y, r: 3, fill: '#fef08a' }));
}

export function renderVehicleSVG(svgType, state = {}, isBlueprint = false) {
  const svg = el('svg', {
    viewBox: '0 0 180 76',
    class: isBlueprint ? 'veh-svg veh-blueprint' : 'veh-svg',
    role: 'img',
    'aria-label': svgType,
  });

  const color = isBlueprint ? 'rgba(56, 189, 248, 0.22)' : safeColor(state.farbe, '#38bdf8');
  const stroke = isBlueprint ? '#38bdf8' : '#0f172a';
  const strokeDash = isBlueprint && svgType === 'fahrzeug' ? '5 3' : 'none';
  const motorAn = !isBlueprint && Boolean(state.motorAn);
  const spinning = !isBlueprint && Number(state.geschwindigkeit || 0) > 0;

  const bodyGroup = el('g');
  svg.appendChild(bodyGroup);

  if (svgType === 'fahrzeug') {
    bodyGroup.appendChild(
      el('rect', {
        x: 24, y: 20, width: 112, height: 34, rx: 10,
        fill: color, stroke, 'stroke-width': 2, 'stroke-dasharray': strokeDash,
      })
    );
    const txt = el('text', { x: 80, y: 42, 'text-anchor': 'middle', fill: '#bae6fd', 'font-size': '11', 'font-family': 'monospace' });
    txt.textContent = '<<abstract>>';
    bodyGroup.appendChild(txt);
    addWheel(bodyGroup, 48, 57, 9, false);
    addWheel(bodyGroup, 114, 57, 9, false);
    return svg;
  }

  if (svgType === 'motorrad' || svgType === 'sportler' || svgType === 'enduro') {
    const wheelie = !isBlueprint && Boolean(state.wheelieAktiv);
    if (wheelie) {
      bodyGroup.setAttribute('transform', 'rotate(-24 52 56)');
    }
    // Frame & tank
    bodyGroup.appendChild(
      el('path', {
        d: svgType === 'sportler'
          ? 'M 48 52 L 76 30 L 112 30 L 126 42 L 106 50 L 66 52 Z'
          : 'M 46 52 L 72 34 L 106 32 L 122 44 L 98 52 Z',
        fill: color, stroke, 'stroke-width': 1.8,
      })
    );
    // Handlebars & fork
    bodyGroup.appendChild(el('line', { x1: 108, y1: 28, x2: 124, y2: 55, stroke: '#cbd5e1', 'stroke-width': 3 }));
    bodyGroup.appendChild(el('line', { x1: 102, y1: 26, x2: 115, y2: 26, stroke: '#e2e8f0', 'stroke-width': 2.5 }));
    // Rider seat
    bodyGroup.appendChild(el('path', { d: 'M 62 36 Q 74 39 86 35', stroke: '#1e293b', 'stroke-width': 4, fill: 'none' }));
    addHeadlight(bodyGroup, 124, 38, motorAn);
    addWheel(bodyGroup, 50, 56, 12, spinning);
    addWheel(bodyGroup, 124, 56, 12, spinning);
    return svg;
  }

  if (svgType === 'bus' || svgType === 'linienbus' || svgType === 'reisebus') {
    bodyGroup.appendChild(
      el('rect', { x: 16, y: 14, width: 132, height: 42, rx: 7, fill: color, stroke, 'stroke-width': 1.8 })
    );
    // Windows + live passenger silhouettes
    const pax = !isBlueprint ? Number(state.fahrgaeste || 0) : 0;
    const shownPax = Math.min(5, Math.ceil(pax / 4));
    for (let i = 0; i < 5; i++) {
      const wx = 24 + i * 22;
      bodyGroup.appendChild(el('rect', { x: wx, y: 21, width: 17, height: 14, rx: 2, fill: '#bae6fd', stroke: '#1e293b', 'stroke-width': 1 }));
      if (i < shownPax) {
        bodyGroup.appendChild(el('circle', { cx: wx + 8.5, cy: 28, r: 3.5, fill: '#1e293b' }));
      }
    }
    // Windshield
    bodyGroup.appendChild(el('rect', { x: 135, y: 20, width: 11, height: 18, rx: 2, fill: '#e0f2fe' }));
    if (state.linie && !isBlueprint) {
      const badge = el('text', { x: 82, y: 49, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': '9', 'font-weight': 'bold', 'font-family': 'monospace' });
      badge.textContent = String(state.linie).slice(0, 14);
      bodyGroup.appendChild(badge);
    }
    addHeadlight(bodyGroup, 148, 46, motorAn);
    addWheel(bodyGroup, 42, 59, 10, spinning);
    addWheel(bodyGroup, 124, 59, 10, spinning);
    return svg;
  }

  if (svgType === 'lkw' || svgType === 'sattelzug' || svgType === 'kipper') {
    const coupled = svgType !== 'sattelzug' || isBlueprint || Boolean(state.anhaengerGekoppelt);
    const dumped = svgType === 'kipper' && !isBlueprint && Boolean(state.muldeGekippt);
    const loadTons = !isBlueprint ? Number(state.ladungTonnen || 0) : 0;

    // Trailer / Bed
    if (coupled) {
      const bedG = el('g', dumped ? { transform: 'rotate(-26 24 46)' } : {});
      bedG.appendChild(
        el('rect', {
          x: 14, y: 20, width: 82, height: 32, rx: 3,
          fill: svgType === 'kipper' ? '#f59e0b' : '#475569',
          stroke, 'stroke-width': 1.8,
        })
      );
      // Cargo blocks grow with ladungTonnen
      const blocks = Math.min(4, Math.ceil(loadTons / 6));
      for (let i = 0; i < blocks; i++) {
        bedG.appendChild(
          el('rect', { x: 20 + i * 18, y: 12, width: 14, height: 10, rx: 2, fill: '#fbbf24', stroke: '#78350f', 'stroke-width': 1 })
        );
      }
      bodyGroup.appendChild(bedG);
    }

    // Truck cab
    bodyGroup.appendChild(
      el('path', {
        d: 'M 100 22 L 132 22 L 146 36 L 146 54 L 100 54 Z',
        fill: color, stroke, 'stroke-width': 1.8,
      })
    );
    bodyGroup.appendChild(el('polygon', { points: '112,26 130,26 141,37 112,37', fill: '#bae6fd' }));
    addHeadlight(bodyGroup, 146, 46, motorAn);
    if (coupled) addWheel(bodyGroup, 34, 58, 10, spinning);
    addWheel(bodyGroup, 84, 58, 10, spinning);
    addWheel(bodyGroup, 130, 58, 10, spinning);
    return svg;
  }

  // AUTO / RENNAUTO / LIMOUSINE / CABRIO
  const isRenn = svgType === 'rennauto';
  const isCabrio = svgType === 'cabrio';
  const isLimo = svgType === 'limousine';
  const openRoof = isCabrio && !isBlueprint && Boolean(state.verdeckOffen);
  const turbo = isRenn && !isBlueprint && Boolean(state.turboAktiv);

  // Turbo exhaust flame
  if (turbo) {
    bodyGroup.appendChild(
      el('polygon', { points: '20,47 2,42 10,49 0,54 20,53', fill: '#f97316' })
    );
    bodyGroup.appendChild(
      el('polygon', { points: '20,48 9,46 13,50 8,52 20,52', fill: '#fde047' })
    );
  }

  // Rear spoiler for Rennauto
  if (isRenn) {
    bodyGroup.appendChild(el('path', { d: 'M 22 36 L 14 25 L 28 27 L 28 36 Z', fill: '#0f172a', stroke: '#f8fafc', 'stroke-width': 1 }));
  }

  // Car body
  const bodyPath = isRenn
    ? 'M 20 52 L 24 37 L 136 37 L 152 46 L 152 54 L 20 54 Z'
    : isLimo
      ? 'M 14 54 L 18 36 L 144 36 L 154 44 L 154 54 Z'
      : 'M 22 54 L 26 36 L 136 36 L 148 44 L 148 54 Z';
  bodyGroup.appendChild(el('path', { d: bodyPath, fill: color, stroke, 'stroke-width': 1.8 }));

  // Roof (hidden when Cabrio roof is open!)
  if (!openRoof) {
    const roofPath = isRenn
      ? 'M 48 37 L 64 23 L 106 23 L 122 37 Z'
      : isLimo
        ? 'M 38 36 L 52 20 L 116 20 L 130 36 Z'
        : 'M 46 36 L 58 21 L 106 21 L 120 36 Z';
    bodyGroup.appendChild(el('path', { d: roofPath, fill: color, stroke, 'stroke-width': 1.6 }));
    bodyGroup.appendChild(el('path', { d: 'M 54 35 L 62 24 L 103 24 L 114 35 Z', fill: '#bae6fd' }));
  } else {
    // Open Cabrio windshield + driver silhouette
    bodyGroup.appendChild(el('line', { x1: 112, y1: 36, x2: 104, y2: 24, stroke: '#bae6fd', 'stroke-width': 3 }));
    bodyGroup.appendChild(el('circle', { cx: 82, cy: 29, r: 5, fill: '#fde68a' }));
  }

  if (isLimo && !isBlueprint && state.komfortModus) {
    bodyGroup.appendChild(el('circle', { cx: 84, cy: 45, r: 4, fill: '#fef08a', opacity: 0.85 }));
  }

  addHeadlight(bodyGroup, isLimo ? 154 : 148, 46, motorAn);
  addWheel(bodyGroup, 48, 56, 10, spinning);
  addWheel(bodyGroup, 124, 56, 10, spinning);
  return svg;
}
