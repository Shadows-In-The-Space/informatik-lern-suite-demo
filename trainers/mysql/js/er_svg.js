/**
 * Pure DOM Inline-SVG ER-Diagram for the "Schul-AGs" Database (Schueler <-> Anmeldung <-> AG).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function renderERSvg(sb) {
  const svg = el('svg', { viewBox: '0 0 600 132', class: 'er-svg' });

  const boxes = [
    { name: 'Schueler', x: 10, w: 158, cols: ['🔑 id (PK)', 'name', 'klasse'] },
    { name: 'Anmeldung', x: 214, w: 172, cols: ['🔑🔗 schueler_id (FK)', '🔑🔗 ag_id (FK)'] },
    { name: 'AG', x: 432, w: 158, cols: ['🔑 id (PK)', 'titel', 'raum'] },
  ];

  // Relationship lines (1:N from Schueler & AG into Anmeldung)
  svg.appendChild(el('line', { x1: 168, y1: 58, x2: 214, y2: 58, stroke: '#38bdf8', 'stroke-width': 2.4 }));
  svg.appendChild(el('line', { x1: 386, y1: 58, x2: 432, y2: 58, stroke: '#10b981', 'stroke-width': 2.4 }));

  const c1 = el('text', { x: 191, y: 49, 'text-anchor': 'middle', fill: '#bae6fd', 'font-size': '9.5', 'font-family': 'monospace' });
  c1.textContent = '1 : N';
  const c2 = el('text', { x: 409, y: 49, 'text-anchor': 'middle', fill: '#a7f3d0', 'font-size': '9.5', 'font-family': 'monospace' });
  c2.textContent = 'N : 1';
  svg.append(c1, c2);

  for (const b of boxes) {
    const tbl = sb.db.tables[b.name];
    const extraIdx = sb.db.indexes.filter((ix) => ix.table === b.name && ix.name !== 'PRIMARY');

    svg.appendChild(el('rect', { x: b.x, y: 12, width: b.w, height: 106, rx: 8, fill: '#111a2b', stroke: '#334155', 'stroke-width': 1.6 }));
    svg.appendChild(el('rect', { x: b.x, y: 12, width: b.w, height: 24, rx: 8, fill: '#1e293b' }));

    const title = el('text', { x: b.x + 8, y: 28, fill: '#f8fafc', 'font-size': '10.5', 'font-weight': 'bold', 'font-family': 'monospace' });
    title.textContent = `${b.name} (${tbl.rows.length})`;
    svg.appendChild(title);

    b.cols.forEach((colTxt, idx) => {
      const t = el('text', { x: b.x + 9, y: 52 + idx * 17, fill: colTxt.includes('🔑') ? '#fde68a' : '#cbd5e1', 'font-size': '9.5', 'font-family': 'monospace' });
      t.textContent = colTxt;
      svg.appendChild(t);
    });

    if (extraIdx.length > 0) {
      const ixT = el('text', { x: b.x + 9, y: 108, fill: '#4ade80', 'font-size': '8.5', 'font-family': 'monospace' });
      ixT.textContent = `⚡ Index: ${extraIdx.map((i) => i.column).join(',')}`;
      svg.appendChild(ixT);
    }
  }

  return svg;
}
