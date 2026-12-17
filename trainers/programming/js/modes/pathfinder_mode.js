/**
 * Mode 4: Interactive 2D Grid Pathfinding Lab (A* / A-Stern, Dijkstra, BFS, DFS).
 * - Editable 2D array grid[y][x]: 0 = free (cost 1), 1 = wall, 5 = mud/swamp (cost 5)
 * - Full step-by-step snapshots with g, h, f = g + h, parent arrows, Open List & Closed List!
 * - Deterministic neighbor order (Up, Right, Down, Left) & tie-breaking.
 */

export const PATH_PRESETS = {
  meadow: {
    name: '1. Start-Wiese (U-Mauer)',
    rows: 6,
    cols: 8,
    start: [1, 1],
    goal: [1, 6],
    walls: [
      [0, 3], [1, 3], [2, 3], [3, 3], [4, 3],
      [4, 2], [4, 4],
    ],
    swamps: [],
  },
  swamp: {
    name: '2. Sumpf vs. Umweg (Gewichtet)',
    rows: 6,
    cols: 8,
    start: [2, 1],
    goal: [2, 6],
    walls: [
      [0, 4], [1, 4], [4, 4],
    ],
    swamps: [
      [2, 3], [2, 4], [3, 3], [3, 4], [1, 3],
    ],
  },
  maze: {
    name: '3. IHK-Labyrinth (BFS vs. DFS vs. A*)',
    rows: 6,
    cols: 8,
    start: [0, 0],
    goal: [5, 7],
    walls: [
      [0, 2], [1, 2], [2, 2], [3, 2],
      [2, 4], [3, 4], [4, 4], [5, 4],
      [0, 6], [1, 6], [2, 6], [3, 6],
    ],
    swamps: [[4, 2], [1, 4]],
  },
};

export function createGridFromPreset(presetKey = 'swamp') {
  const p = PATH_PRESETS[presetKey] || PATH_PRESETS.swamp;
  const grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(0));
  for (const [r, c] of p.walls) grid[r][c] = 1;
  for (const [r, c] of p.swamps) grid[r][c] = 5;
  return {
    rows: p.rows,
    cols: p.cols,
    start: [...p.start],
    goal: [...p.goal],
    grid,
  };
}

function keyOf(r, c) { return `${r},${c}`; }

function heuristic(r, c, gr, gc, mode) {
  const dr = Math.abs(r - gr);
  const dc = Math.abs(c - gc);
  if (mode === 'euclidean') return Number(Math.hypot(dr, dc).toFixed(1));
  if (mode === 'overestimate') return (dr + dc) * 3; // Deliberately inadmissible to show why A* can lose optimality!
  return dr + dc; // Admissible Manhattan distance
}

const DIRS = [
  [-1, 0, '↑'],
  [0, 1, '→'],
  [1, 0, '↓'],
  [0, -1, '←'],
];

function dirArrowFromParent(parent, child) {
  if (!parent) return '';
  const dr = parent[0] - child[0];
  const dc = parent[1] - child[1];
  if (dr === -1) return '↑';
  if (dr === 1) return '↓';
  if (dc === -1) return '←';
  if (dc === 1) return '→';
  return '';
}

export function buildPathfinderSteps(mapState, { algo = 'astar', heuristicMode = 'manhattan' } = {}) {
  const { rows, cols, start, goal, grid } = mapState;
  const [sr, sc] = start;
  const [gr, gc] = goal;
  const sKey = keyOf(sr, sc);
  const gKey = keyOf(gr, gc);

  const gScore = new Map([[sKey, 0]]);
  const hScore = new Map([[sKey, algo === 'astar' ? heuristic(sr, sc, gr, gc, heuristicMode) : 0]]);
  const fScore = new Map([[sKey, gScore.get(sKey) + hScore.get(sKey)]]);
  const parent = new Map();
  const closed = new Set();
  const open = [sKey];
  const openSet = new Set([sKey]);
  const steps = [];

  const cellCost = (r, c) => (grid[r][c] === 5 ? 5 : 1);

  const buildCellsInfo = (pathKeys = new Set(), currentKey = null) => {
    const info = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = keyOf(r, c);
        if (gScore.has(k) || closed.has(k) || openSet.has(k)) {
          const pKey = parent.get(k);
          const pCoords = pKey ? pKey.split(',').map(Number) : null;
          info[k] = {
            g: gScore.has(k) ? gScore.get(k) : null,
            h: hScore.has(k) ? hScore.get(k) : null,
            f: fScore.has(k) ? fScore.get(k) : null,
            inOpen: openSet.has(k),
            inClosed: closed.has(k),
            isCurrent: k === currentKey,
            inPath: pathKeys.has(k),
            arrow: dirArrowFromParent(pCoords, [r, c]),
          };
        }
      }
    }
    return info;
  };

  const formatOpenList = () =>
    open
      .map((k) => ({
        key: k,
        g: gScore.get(k) ?? 0,
        h: hScore.get(k) ?? 0,
        f: fScore.get(k) ?? 0,
      }))
      .sort((a, b) => (algo === 'astar' || algo === 'dijkstra' ? a.f - b.f || a.h - b.h : 0))
      .slice(0, 12);

  const snap = (stmtId, eli10, currentKey = null, pathList = []) => {
    const pathKeys = new Set(pathList);
    const pathCost = pathList.length > 0 && gScore.has(gKey) ? gScore.get(gKey) : null;
    steps.push({
      nr: steps.length,
      template: 'astar',
      algo,
      heuristicMode,
      stmtId,
      eli10,
      rows,
      cols,
      start: [...start],
      goal: [...goal],
      grid: grid.map((r) => [...r]),
      currentKey,
      cells: buildCellsInfo(pathKeys, currentKey),
      openList: formatOpenList(),
      closedCount: closed.size,
      visitedCount: closed.size,
      pathLength: pathList.length > 0 ? pathList.length - 1 : 0,
      pathCost,
      found: pathList.length > 0,
      traceCols: ['Feld', 'g (gelaufen)', 'h (Kompass)', 'f = g+h', 'Open / Closed'],
      traceRow: {
        Feld: currentKey ? `(${currentKey})` : `(${sKey})`,
        'g (gelaufen)': currentKey && gScore.has(currentKey) ? gScore.get(currentKey) : 0,
        'h (Kompass)': currentKey && hScore.has(currentKey) ? hScore.get(currentKey) : hScore.get(sKey),
        'f = g+h': currentKey && fScore.has(currentKey) ? fScore.get(currentKey) : fScore.get(sKey),
        'Open / Closed': `${open.length} / ${closed.size}`,
      },
    });
  };

  const algoNames = {
    astar: `A-Stern (A*, Heuristik: ${heuristicMode})`,
    dijkstra: 'Dijkstra (nur echte Kosten g, ohne Kompass h=0)',
    bfs: 'BFS Breitensuche (Wasserwelle / Warteschlange Queue)',
    dfs: 'DFS Tiefensuche (Wollfaden / Stapel Stack)',
  };

  snap(
    'pf_init',
    `🧭 Start ${algoNames[algo]}: Start (${sKey}) landet auf dem Merkzettel (Open List). Ziel-Schatz liegt bei (${gKey}).`,
    sKey
  );

  let guard = 0;
  while (open.length > 0 && ++guard < 400) {
    // Select next node based on algorithm
    let pickIdx = 0;
    if (algo === 'astar' || algo === 'dijkstra') {
      for (let i = 1; i < open.length; i++) {
        const ka = open[i];
        const kb = open[pickIdx];
        const fa = fScore.get(ka);
        const fb = fScore.get(kb);
        if (fa < fb || (fa === fb && (hScore.get(ka) || 0) < (hScore.get(kb) || 0))) {
          pickIdx = i;
        }
      }
    } else if (algo === 'dfs') {
      pickIdx = open.length - 1; // LIFO Stack
    } else {
      pickIdx = 0; // BFS FIFO Queue
    }

    const curKey = open.splice(pickIdx, 1)[0];
    openSet.delete(curKey);
    if (closed.has(curKey)) continue;

    const [cr, cc] = curKey.split(',').map(Number);
    const cg = gScore.get(curKey);
    const ch = hScore.get(curKey) || 0;
    const cf = fScore.get(curKey);

    const whyPick =
      algo === 'astar'
        ? `kleinstes f = ${cg} + ${ch} = ${cf}`
        : algo === 'dijkstra'
          ? `kleinste bisherige Kosten g = ${cg}`
          : algo === 'bfs'
            ? 'stand am längsten vorn in der Warteschlange (FIFO)'
            : 'lag ganz oben auf dem Stapel (LIFO)';

    snap('pf_pop', `🔎 Wir holen Feld (${curKey}) vom Merkzettel (${whyPick}).`, curKey);

    if (curKey === gKey) {
      const path = [];
      let trace = gKey;
      while (trace) {
        path.unshift(trace);
        trace = parent.get(trace);
      }
      closed.add(curKey);
      const warn =
        algo === 'astar' && heuristicMode === 'overestimate'
          ? ' ⚠️ Achtung: Mit übertreibendem Kompass (h×3) ist der Pfad evtl. NICHT der billigste!'
          : '';
      snap(
        'pf_found',
        `🏆 SCHATZ GEFUNDEN! Weglänge: ${path.length - 1} Schritte · Gesamtkosten: ${cg} · Geprüfte Felder: ${closed.size}.${warn}`,
        curKey,
        path
      );
      return steps;
    }

    closed.add(curKey);
    const updated = [];
    for (const [dr, dc] of DIRS) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc] === 1) continue; // wall
      const nk = keyOf(nr, nc);
      if (closed.has(nk)) continue;

      const stepCost = algo === 'bfs' || algo === 'dfs' ? 1 : cellCost(nr, nc);
      const tentativeG = cg + stepCost;

      if (algo === 'bfs' || algo === 'dfs') {
        if (!openSet.has(nk)) {
          gScore.set(nk, cg + cellCost(nr, nc));
          hScore.set(nk, 0);
          fScore.set(nk, cg + cellCost(nr, nc));
          parent.set(nk, curKey);
          open.push(nk);
          openSet.add(nk);
          updated.push(`(${nk})`);
        }
      } else {
        if (!gScore.has(nk) || tentativeG < gScore.get(nk)) {
          const nh = algo === 'astar' ? heuristic(nr, nc, gr, gc, heuristicMode) : 0;
          gScore.set(nk, tentativeG);
          hScore.set(nk, nh);
          fScore.set(nk, Number((tentativeG + nh).toFixed(1)));
          parent.set(nk, curKey);
          if (!openSet.has(nk)) {
            open.push(nk);
            openSet.add(nk);
          }
          updated.push(`(${nk}: f=${Number((tentativeG + nh).toFixed(1))})`);
        }
      }
    }

    snap(
      updated.length > 0 ? 'pf_relax' : 'pf_close',
      updated.length > 0
        ? `✅ (${curKey}) abgehakt (Closed List). Neue/bessere Nachbarn auf dem Merkzettel: ${updated.join(', ')}.`
        : `✅ (${curKey}) abgehakt (Closed List). Alle Nachbarn sind Mauern oder schon besser bekannt.`,
      curKey
    );
  }

  snap('pf_fail', '🧱 Kein Weg zum Schatz! Der Schatz ist komplett eingemauert.');
  return steps;
}
