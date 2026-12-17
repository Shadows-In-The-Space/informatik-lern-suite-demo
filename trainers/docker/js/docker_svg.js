/**
 * Pure DOM Inline-SVG Harbor & Architecture Visualizer for Docker-Trainer.
 * Shows Host Port Tunnels -> Full Container Cards -> Bridge Networks -> Persistent Volumes.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function trunc(str, max) {
  const s = String(str || '');
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function renderDockerHarborSVG(sb) {
  const containers = Array.from(sb.containers.values());
  const volumes = Array.from(sb.volumes.values());

  const cardH = 74;
  const rowStep = 86;
  const volStep = 78;
  const rowsH = Math.max(containers.length * rowStep, volumes.length * volStep, 130);
  const h = Math.max(210, rowsH + 62);
  const w = 740;

  const svg = el('svg', {
    viewBox: `0 0 ${w} ${h}`,
    width: String(w),
    height: String(h),
    preserveAspectRatio: 'xMidYMin meet',
    class: 'docker-svg',
  });

  // Left: Host Browser / Port Wall
  svg.appendChild(
    el('rect', { x: 8, y: 10, width: 126, height: h - 20, rx: 10, fill: '#111b2e', stroke: '#38bdf8', 'stroke-width': 1.5 })
  );
  const hLbl = el('text', { x: 71, y: 30, 'text-anchor': 'middle', fill: '#bae6fd', 'font-size': '11', 'font-weight': 'bold' });
  hLbl.textContent = '🌐 Dein Rechner';
  svg.appendChild(hLbl);

  // Middle: Container Harbor
  svg.appendChild(
    el('rect', {
      x: 204,
      y: 10,
      width: 326,
      height: h - 20,
      rx: 10,
      fill: '#0d1626',
      stroke: '#475569',
      'stroke-dasharray': '5 3',
      'stroke-width': 1.5,
    })
  );
  const cLbl = el('text', { x: 367, y: 30, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': '11', 'font-weight': 'bold' });
  cLbl.textContent = `🐳 Container-Hafen (${containers.length})`;
  svg.appendChild(cLbl);

  // Right: Persistent Volumes (Data Fridge)
  svg.appendChild(
    el('rect', { x: 576, y: 10, width: 156, height: h - 20, rx: 10, fill: '#0f1f2c', stroke: '#0ea5e9', 'stroke-width': 1.5 })
  );
  const vLbl = el('text', { x: 654, y: 30, 'text-anchor': 'middle', fill: '#7dd3fc', 'font-size': '11', 'font-weight': 'bold' });
  vLbl.textContent = `🧊 Volumes (${volumes.length})`;
  svg.appendChild(vLbl);

  // Render Volumes
  const volPos = new Map();
  if (volumes.length === 0) {
    const ve = el('text', { x: 654, y: h / 2 + 6, 'text-anchor': 'middle', fill: '#64748b', 'font-size': '10' });
    ve.textContent = 'Kein Volume (-v)';
    svg.appendChild(ve);
  }
  volumes.forEach((v, idx) => {
    const y = 46 + idx * volStep;
    volPos.set(v.name, { x: 586, y: y + 31 });
    svg.appendChild(
      el('rect', { x: 586, y, width: 136, height: 62, rx: 8, fill: '#0c4a6e', stroke: '#38bdf8', 'stroke-width': 1.5 })
    );
    const t1 = el('text', {
      x: 654,
      y: y + 20,
      'text-anchor': 'middle',
      fill: '#e0f2fe',
      'font-size': '10.5',
      'font-weight': 'bold',
      'font-family': 'monospace',
    });
    t1.textContent = trunc(v.name, 16);
    const files = Object.keys(v.files);
    const t2 = el('text', { x: 654, y: y + 37, 'text-anchor': 'middle', fill: '#bae6fd', 'font-size': '9' });
    t2.textContent = files.length ? `${files.length} Datei(en) sicher ✓` : 'leer (bereit)';
    const t3 = el('text', {
      x: 654,
      y: y + 52,
      'text-anchor': 'middle',
      fill: '#7dd3fc',
      'font-size': '8.2',
      'font-family': 'monospace',
    });
    t3.textContent = files.length ? trunc(files.join(', '), 20) : 'überlebt docker rm';
    svg.append(t1, t2, t3);
  });

  if (containers.length === 0) {
    const empty = el('text', { x: 367, y: h / 2 + 6, 'text-anchor': 'middle', fill: '#64748b', 'font-size': '11.5' });
    empty.textContent = 'Noch keine Container – starte mit docker run!';
    svg.appendChild(empty);
  }

  // Render Containers + Port Tunnels + Volume Mounts
  containers.forEach((c, idx) => {
    const y = 46 + idx * rowStep;
    const running = c.status === 'running';
    const boxX = 216;
    const boxW = 302;

    svg.appendChild(
      el('rect', {
        x: boxX,
        y,
        width: boxW,
        height: cardH,
        rx: 9,
        fill: running ? '#132a24' : '#261b1e',
        stroke: running ? '#4ade80' : '#f87171',
        'stroke-width': 1.8,
      })
    );

    // Status pill top-right inside container card
    svg.appendChild(
      el('rect', {
        x: boxX + boxW - 66,
        y: y + 8,
        width: 56,
        height: 16,
        rx: 8,
        fill: running ? 'rgba(74,222,128,0.22)' : 'rgba(248,113,113,0.22)',
      })
    );
    const stTxt = el('text', {
      x: boxX + boxW - 38,
      y: y + 19,
      'text-anchor': 'middle',
      fill: running ? '#4ade80' : '#fca5a5',
      'font-size': '8.2',
      'font-weight': 'bold',
      'font-family': 'monospace',
    });
    stTxt.textContent = running ? 'RUNNING' : 'EXITED';

    // Line 1: Container name
    const nTxt = el('text', {
      x: boxX + 12,
      y: y + 20,
      fill: '#f8fafc',
      'font-size': '11.5',
      'font-weight': 'bold',
      'font-family': 'monospace',
    });
    nTxt.textContent = `${running ? '●' : '○'} ${trunc(c.name, 22)}`;

    // Line 2: Image + Network
    const mTxt = el('text', {
      x: boxX + 12,
      y: y + 40,
      fill: '#cbd5e1',
      'font-size': '9.4',
      'font-family': 'monospace',
    });
    mTxt.textContent = trunc(`Image: ${c.image}  ·  Netz: ${c.network}`, 40);

    // Line 3: Ports + Volume mount info
    const portInfo =
      c.ports.length > 0 ? c.ports.map((p) => `${p.host}→${p.container}`).join(', ') : 'isoliert (kein -p)';
    const volInfo = c.volume ? ` · Vol: ${c.volume.name}:${c.volume.mountPath}` : '';
    const dTxt = el('text', {
      x: boxX + 12,
      y: y + 58,
      fill: c.ports.length > 0 ? '#fde68a' : '#94a3b8',
      'font-size': '8.8',
      'font-family': 'monospace',
    });
    dTxt.textContent = trunc(`Ports: ${portInfo}${volInfo}`, 42);

    svg.append(stTxt, nTxt, mTxt, dTxt);

    // Port tunnel pipe from Host to Container
    if (c.ports.length > 0) {
      const p = c.ports[0];
      const midY = y + cardH / 2;
      svg.appendChild(
        el('rect', {
          x: 18,
          y: midY - 14,
          width: 106,
          height: 28,
          rx: 6,
          fill: running ? '#1e293b' : '#1f171a',
          stroke: running ? '#facc15' : '#64748b',
          'stroke-width': 1.2,
        })
      );
      const hostTxt = el('text', {
        x: 71,
        y: midY + 4,
        'text-anchor': 'middle',
        fill: running ? '#fde68a' : '#94a3b8',
        'font-size': '9',
        'font-weight': 'bold',
        'font-family': 'monospace',
      });
      hostTxt.textContent = `localhost:${p.host}`;
      svg.appendChild(hostTxt);

      svg.appendChild(
        el('line', {
          x1: 124,
          y1: midY,
          x2: boxX,
          y2: midY,
          stroke: running ? '#facc15' : '#64748b',
          'stroke-width': running ? 3 : 1.8,
          'stroke-dasharray': running ? 'none' : '4 3',
        })
      );
      svg.appendChild(
        el('rect', { x: 138, y: midY - 17, width: 64, height: 15, rx: 4, fill: running ? '#facc15' : '#475569' })
      );
      const pLbl = el('text', {
        x: 170,
        y: midY - 6,
        'text-anchor': 'middle',
        fill: running ? '#0f172a' : '#e2e8f0',
        'font-size': '8.5',
        'font-weight': 'bold',
        'font-family': 'monospace',
      });
      pLbl.textContent = `${p.host}→${p.container}`;
      svg.appendChild(pLbl);
    }

    // Volume mount pipe from Container to Volume
    if (c.volume && volPos.has(c.volume.name)) {
      const vp = volPos.get(c.volume.name);
      const midY = y + cardH / 2;
      svg.appendChild(
        el('path', {
          d: `M ${boxX + boxW} ${midY} C ${boxX + boxW + 28} ${midY}, ${vp.x - 28} ${vp.y}, ${vp.x} ${vp.y}`,
          fill: 'none',
          stroke: '#38bdf8',
          'stroke-width': 2.5,
        })
      );
    }
  });

  return svg;
}
