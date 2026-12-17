/**
 * Pure DOM / Inline-SVG Renderers (Zero innerHTML) for:
 * 1) Nassi-Shneiderman Struktogramm (DIN 66261)
 * 2) Programmablaufplan / PAP (DIN 66001)
 * 3) Binary Search Tree (BST)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

/**
 * Renders a Nassi-Shneiderman Struktogramm using semantic DOM blocks (crisp & resizable).
 */
export function renderStruktogramm(nodes, activeStmtId) {
  const root = document.createElement('div');
  root.className = 'ns-root';

  const buildList = (list) => {
    const frag = document.createDocumentFragment();
    for (const n of list || []) {
      const isAct = n.id === activeStmtId;
      if (n.kind === 'if') {
        const box = document.createElement('div');
        box.className = 'ns-if' + (isAct ? ' ns-active' : '');

        const head = document.createElement('div');
        head.className = 'ns-if-head';
        const q = document.createElement('span');
        q.textContent = n.label;
        const yn = document.createElement('div');
        yn.className = 'ns-if-yn';
        const yLbl = document.createElement('span');
        yLbl.textContent = 'Ja ✓';
        const nLbl = document.createElement('span');
        nLbl.textContent = 'Nein ✕';
        yn.append(yLbl, nLbl);
        head.append(q, yn);

        const cols = document.createElement('div');
        cols.className = 'ns-if-cols';
        const left = document.createElement('div');
        left.className = 'ns-branch';
        left.appendChild(buildList(n.yes));
        const right = document.createElement('div');
        right.className = 'ns-branch';
        right.appendChild(buildList(n.no));
        cols.append(left, right);

        box.append(head, cols);
        frag.appendChild(box);
      } else if (n.kind === 'loop') {
        const box = document.createElement('div');
        box.className = 'ns-loop' + (isAct ? ' ns-active' : '');
        const head = document.createElement('div');
        head.className = 'ns-loop-head';
        head.textContent = `🔁 ${n.label}`;
        const body = document.createElement('div');
        body.className = 'ns-loop-body';
        body.appendChild(buildList(n.body));
        box.append(head, body);
        frag.appendChild(box);
      } else {
        const blk = document.createElement('div');
        blk.className =
          'ns-block' +
          (n.kind === 'start' || n.kind === 'end' ? ' ns-term' : '') +
          (isAct ? ' ns-active' : '');
        blk.textContent = n.label;
        frag.appendChild(blk);
      }
    }
    return frag;
  };

  root.appendChild(buildList(nodes));
  return root;
}

/**
 * Renders a DIN 66001 Programmablaufplan (PAP) as crisp inline SVG.
 */
export function renderPapSVG(nodes, activeStmtId) {
  // Flatten into visual PAP flow steps (clean vertical flow with branch diamonds)
  const items = [];
  const walk = (list, depth = 0) => {
    for (const n of list || []) {
      items.push({ ...n, depth });
      if (n.kind === 'if') {
        walk(n.yes, depth + 1);
        walk(n.no, depth + 1);
      } else if (n.kind === 'loop') {
        walk(n.body, depth + 1);
      }
    }
  };
  walk(nodes);

  const stepH = 54;
  const w = 420;
  const h = Math.max(160, items.length * stepH + 34);
  const svg = svgEl('svg', {
    viewBox: `0 0 ${w} ${h}`,
    width: String(w),
    height: String(h),
    class: 'pap-svg',
  });

  // Arrowhead marker
  const defs = svgEl('defs');
  const marker = svgEl('marker', {
    id: 'pap-arrow',
    viewBox: '0 0 10 10',
    refX: '8',
    refY: '5',
    markerWidth: '6',
    markerHeight: '6',
    orient: 'auto-start-reverse',
  });
  marker.appendChild(svgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#64748b' }));
  defs.appendChild(marker);
  svg.appendChild(defs);

  items.forEach((it, idx) => {
    const cx = 210 + Math.min(2, it.depth) * 18;
    const cy = 28 + idx * stepH;
    const isAct = it.id === activeStmtId;
    const stroke = isAct ? '#facc15' : it.kind === 'if' || it.kind === 'loop' ? '#38bdf8' : '#475569';
    const fill = isAct ? 'rgba(250,204,21,0.22)' : it.kind === 'start' || it.kind === 'end' ? '#1e293b' : '#0f172a';

    if (idx > 0) {
      const prevCx = 210 + Math.min(2, items[idx - 1].depth) * 18;
      const prevCy = 28 + (idx - 1) * stepH;
      svg.appendChild(
        svgEl('line', {
          x1: prevCx,
          y1: prevCy + 19,
          x2: cx,
          y2: cy - 19,
          stroke: '#64748b',
          'stroke-width': 1.6,
          'marker-end': 'url(#pap-arrow)',
        })
      );
    }

    if (it.kind === 'start' || it.kind === 'end') {
      svg.appendChild(svgEl('rect', { x: cx - 135, y: cy - 16, width: 270, height: 32, rx: 16, fill, stroke, 'stroke-width': isAct ? 2.4 : 1.5 }));
    } else if (it.kind === 'if' || it.kind === 'loop') {
      const pts = `${cx},${cy - 20} ${cx + 150},${cy} ${cx},${cy + 20} ${cx - 150},${cy}`;
      svg.appendChild(svgEl('polygon', { points: pts, fill, stroke, 'stroke-width': isAct ? 2.4 : 1.5 }));
    } else {
      svg.appendChild(svgEl('rect', { x: cx - 145, y: cy - 16, width: 290, height: 32, rx: 4, fill, stroke, 'stroke-width': isAct ? 2.4 : 1.5 }));
    }

    const txt = svgEl('text', {
      x: cx,
      y: cy + 4,
      'text-anchor': 'middle',
      fill: isAct ? '#fef08a' : '#e2e8f0',
      'font-size': '10',
      'font-weight': isAct ? 'bold' : 'normal',
      'font-family': 'monospace',
    });
    const label = it.label.length > 36 ? it.label.slice(0, 35) + '…' : it.label;
    txt.textContent = label;
    svg.appendChild(txt);
  });

  return svg;
}

/**
 * Renders a Binary Search Tree (BST) inline SVG with highlighted visited path.
 */
export function renderBstSVG(rootNode, highlightPath = [], foundVal = null) {
  const w = 440;
  const h = 210;
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: String(w), height: String(h), class: 'bst-svg' });

  if (!rootNode) {
    const empty = svgEl('text', { x: w / 2, y: h / 2, 'text-anchor': 'middle', fill: '#64748b', 'font-size': '12' });
    empty.textContent = 'Baum ist leer – füge eine Zahl ein!';
    svg.appendChild(empty);
    return svg;
  }

  const hlSet = new Set(highlightPath);
  const draw = (node, x, y, dx) => {
    if (!node) return;
    if (node.left) {
      svg.appendChild(svgEl('line', { x1: x, y1: y, x2: x - dx, y2: y + 48, stroke: '#475569', 'stroke-width': 2 }));
      draw(node.left, x - dx, y + 48, Math.max(26, dx * 0.54));
    }
    if (node.right) {
      svg.appendChild(svgEl('line', { x1: x, y1: y, x2: x + dx, y2: y + 48, stroke: '#475569', 'stroke-width': 2 }));
      draw(node.right, x + dx, y + 48, Math.max(26, dx * 0.54));
    }
    const isFound = foundVal !== null && node.val === foundVal;
    const isHl = hlSet.has(node.val);
    svg.appendChild(
      svgEl('circle', {
        cx: x,
        cy: y,
        r: 17,
        fill: isFound ? '#059669' : isHl ? '#0284c7' : '#1e293b',
        stroke: isFound ? '#4ade80' : isHl ? '#facc15' : '#38bdf8',
        'stroke-width': isFound || isHl ? 2.5 : 1.6,
      })
    );
    const t = svgEl('text', {
      x,
      y: y + 4,
      'text-anchor': 'middle',
      fill: '#f8fafc',
      'font-size': '11.5',
      'font-weight': 'bold',
      'font-family': 'monospace',
    });
    t.textContent = String(node.val);
    svg.appendChild(t);
  };

  draw(rootNode, w / 2, 28, 96);
  return svg;
}
