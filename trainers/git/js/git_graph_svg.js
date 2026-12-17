/**
 * Pure DOM Inline-SVG Commit Graph Renderer (zero innerHTML).
 * Visualizes Commits, multi-branch lanes, 3-way merge arrows, HEAD & Remote magnets.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function renderGitGraphSVG(sandbox) {
  const list = Array.from(sandbox.commits.values());
  // Also include remote-only commits so pupils see when origin is ahead!
  const remoteOnly = [];
  for (const [id, c] of sandbox.remoteCommits.entries()) {
    if (!sandbox.commits.has(id)) remoteOnly.push(c);
  }
  const all = [...list, ...remoteOnly];

  const colSpacing = 96;
  const laneY = [86, 152, 218];
  const width = Math.max(480, all.length * colSpacing + 120);
  const height = 266;

  const svg = el('svg', {
    viewBox: `0 0 ${width} ${height}`,
    width: String(width),
    height: String(height),
    preserveAspectRatio: 'xMinYMin meet',
    class: 'git-svg',
  });

  // Assign deterministic coordinates
  const pos = new Map();
  const branchLaneMap = new Map([['main', 0]]);
  let nextLane = 1;
  for (const b of sandbox.branches.keys()) {
    if (!branchLaneMap.has(b)) {
      branchLaneMap.set(b, Math.min(2, nextLane++));
    }
  }

  all.forEach((c, idx) => {
    const lane = Math.min(2, c.lane || 0);
    pos.set(c.id, { x: 48 + idx * colSpacing, y: laneY[lane], isRemoteOnly: !sandbox.commits.has(c.id) });
  });

  // Draw edges (child -> parent)
  for (const c of all) {
    const p1 = pos.get(c.id);
    for (let i = 0; i < c.parents.length; i++) {
      const p2 = pos.get(c.parents[i]);
      if (!p2) continue;
      const midX = (p1.x + p2.x) / 2;
      const d = `M ${p2.x} ${p2.y} C ${midX} ${p2.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
      svg.appendChild(
        el('path', {
          d,
          fill: 'none',
          stroke: i === 1 ? '#fb923c' : p1.isRemoteOnly ? '#38bdf8' : '#64748b',
          'stroke-width': i === 1 ? 2.6 : 2.2,
          'stroke-dasharray': p1.isRemoteOnly ? '5 3' : 'none',
        })
      );
    }
  }

  const headCid = sandbox.headCommitId();

  // Draw commit nodes & labels
  for (const c of all) {
    const p = pos.get(c.id);
    const isHead = c.id === headCid;
    const fill = p.isRemoteOnly ? '#0ea5e9' : c.parents.length > 1 ? '#f97316' : c.lane === 0 ? '#3b82f6' : '#a855f7';

    if (isHead) {
      svg.appendChild(el('circle', { cx: p.x, cy: p.y, r: 21, fill: 'none', stroke: '#facc15', 'stroke-width': 2.5 }));
    }

    svg.appendChild(
      el('circle', {
        cx: p.x,
        cy: p.y,
        r: 15,
        fill,
        stroke: '#0f172a',
        'stroke-width': 2.2,
      })
    );

    const idTxt = el('text', {
      x: p.x,
      y: p.y + 4,
      'text-anchor': 'middle',
      fill: '#ffffff',
      'font-size': '10.5',
      'font-weight': 'bold',
      'font-family': 'monospace',
    });
    idTxt.textContent = c.id;
    svg.appendChild(idTxt);

    // Commit message below node
    const msgTxt = el('text', {
      x: p.x,
      y: p.y + 30,
      'text-anchor': 'middle',
      fill: '#94a3b8',
      'font-size': '9',
      'font-family': 'sans-serif',
    });
    msgTxt.textContent = c.message.length > 15 ? c.message.slice(0, 14) + '…' : c.message;
    svg.appendChild(msgTxt);

    // Collect magnetic tags on this commit
    const tags = [];
    for (const [b, bid] of sandbox.branches.entries()) {
      if (bid === c.id) {
        const isActive = sandbox.head.type === 'branch' && sandbox.head.ref === b;
        tags.push({ text: isActive ? `HEAD→${b}` : b, bg: isActive ? '#facc15' : '#2563eb', fg: isActive ? '#0f172a' : '#fff' });
      }
    }
    if (sandbox.head.type === 'detached' && sandbox.head.ref === c.id) {
      tags.push({ text: 'DETACHED HEAD', bg: '#f87171', fg: '#0f172a' });
    }
    for (const [rb, rbid] of sandbox.remoteBranches.entries()) {
      if (rbid === c.id) {
        tags.push({ text: `☁ origin/${rb}`, bg: '#0284c7', fg: '#fff' });
      }
    }

    tags.forEach((t, ti) => {
      const ty = p.y - 26 - ti * 18;
      const w = Math.max(46, t.text.length * 6.4 + 10);
      svg.appendChild(el('rect', { x: p.x - w / 2, y: ty - 11, width: w, height: 15, rx: 4, fill: t.bg }));
      const txt = el('text', {
        x: p.x,
        y: ty,
        'text-anchor': 'middle',
        fill: t.fg,
        'font-size': '9',
        'font-weight': 'bold',
        'font-family': 'monospace',
      });
      txt.textContent = t.text;
      svg.appendChild(txt);
    });
  }

  return svg;
}
