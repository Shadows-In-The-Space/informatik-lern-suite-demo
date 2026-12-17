import { buildLslAnatomy, formatOctalCompact } from '../mode/format.js';
import { getGroupByGid, getUserByUid } from '../model/types.js';
import { listAllPaths } from '../session/store.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createLslView({ treeEl, anatomyEl, explainEl, onSelectPath, onInspectField }) {
  let activeInspectKey = 'ownerPerms';

  function renderTree(state) {
    treeEl.textContent = '';
    const entries = listAllPaths(state.world);

    for (const { path, inode } of entries) {
      const depth = path === '/' ? 0 : path.split('/').filter(Boolean).length;
      const name = path === '/' ? '/' : path.split('/').filter(Boolean).pop();
      const isSelected = path === state.selectedPath;
      const isCwd = path === state.cwd;

      const row = el('button', `tree-row${isSelected ? ' is-selected' : ''}${isCwd ? ' is-cwd' : ''}`);
      row.type = 'button';
      row.style.paddingLeft = `${10 + depth * 14}px`;
      row.setAttribute('aria-pressed', String(isSelected));
      row.addEventListener('click', () => onSelectPath(path));

      const iconText = inode.type === 'd' ? '📁' : inode.type === 'l' ? '🔗' : '📄';
      const icon = el('span', 'tree-icon', iconText);

      const labelWrap = el('span', 'tree-name-wrap');
      const nameEl = el('span', `tree-name type-${inode.type === 'd' ? 'dir' : inode.type === 'l' ? 'link' : 'file'}`, name);
      labelWrap.appendChild(nameEl);

      if (inode.type === 'l') {
        labelWrap.appendChild(el('span', 'tree-link-target', ` → ${inode.target}`));
      }
      if (isCwd) {
        labelWrap.appendChild(el('span', 'badge-cwd', 'cwd'));
      }

      const owner = getUserByUid(state.world, inode.ownerUid)?.name ?? inode.ownerUid;
      const group = getGroupByGid(state.world, inode.groupGid)?.name ?? inode.groupGid;

      const meta = el('span', 'tree-meta');
      const oct = formatOctalCompact(inode.mode);
      const octBadge = el('span', `oct-chip${(inode.mode & 0o7000) ? ' has-special' : ''}`, oct);
      const og = el('span', 'tree-og', `${owner}:${group}`);
      meta.append(octBadge, og);

      row.append(icon, labelWrap, meta);
      treeEl.appendChild(row);
    }
  }

  function renderAnatomy(state, selectedInode, selectedName) {
    anatomyEl.textContent = '';
    explainEl.textContent = '';

    if (!selectedInode) {
      anatomyEl.appendChild(el('p', 'muted', 'Waehle links eine Datei oder einen Ordner aus.'));
      return;
    }

    const anatomy = buildLslAnatomy(state.world, selectedInode, selectedName);

    // Top bar: path & octal summary
    const header = el('div', 'lsl-header');
    header.appendChild(el('code', 'lsl-path', state.selectedPath));
    const badges = el('div', 'lsl-badges');
    badges.appendChild(el('span', 'pill pill-octal', `Oktal ${anatomy.octal4}`));
    badges.appendChild(el('span', 'pill pill-bin', `Binär ${anatomy.binary.rwx}`));
    header.appendChild(badges);
    anatomyEl.appendChild(header);

    // Interactive 10-char permission ribbon + metadata fields
    const lineBox = el('div', 'lsl-line');
    lineBox.setAttribute('role', 'group');
    lineBox.setAttribute('aria-label', 'Interaktive ls -l Zeile');

    const charGroup = el('div', 'lsl-char-group');
    const inspectMap = new Map();

    for (const chInfo of anatomy.chars) {
      const key = `char:${chInfo.index}`;
      inspectMap.set(key, {
        title: `Zeichen ${chInfo.index + 1}: "${chInfo.char}" — ${chInfo.label}`,
        detail: chInfo.detail,
        zone: chInfo.isSpecial ? 'special' : chInfo.zone,
      });

      const btn = el(
        'button',
        `lsl-char zone-${chInfo.isSpecial ? 'special' : chInfo.zone}${activeInspectKey === key ? ' is-active' : ''}`,
        chInfo.char
      );
      btn.type = 'button';
      btn.title = chInfo.label;
      btn.addEventListener('click', () => {
        activeInspectKey = key;
        onInspectField(key);
        renderExplain(inspectMap.get(key));
        highlightActive(lineBox, key);
      });
      btn.dataset.inspectKey = key;
      charGroup.appendChild(btn);
    }
    lineBox.appendChild(charGroup);

    // Remaining ls -l columns (links, owner, group, size, mtime, name)
    for (const field of anatomy.fields.slice(4)) {
      const key = `field:${field.id}`;
      inspectMap.set(key, {
        title: field.label,
        detail: field.detail,
        zone: field.zone,
      });
      const btn = el(
        'button',
        `lsl-field zone-${field.zone}${activeInspectKey === key ? ' is-active' : ''}`,
        field.text
      );
      btn.type = 'button';
      btn.dataset.inspectKey = key;
      btn.addEventListener('click', () => {
        activeInspectKey = key;
        onInspectField(key);
        renderExplain(inspectMap.get(key));
        highlightActive(lineBox, key);
      });
      lineBox.appendChild(btn);
    }

    anatomyEl.appendChild(lineBox);

    // Bracket legend under the 10 chars
    const legend = el('div', 'lsl-legend');
    legend.appendChild(el('span', 'legend-chip zone-type', 'Typ (1)'));
    legend.appendChild(el('span', 'legend-chip zone-owner', 'Eigentümer u (2–4)'));
    legend.appendChild(el('span', 'legend-chip zone-group', 'Gruppe g (5–7)'));
    legend.appendChild(el('span', 'legend-chip zone-other', 'Andere o (8–10)'));
    if (selectedInode.mode & 0o7000) {
      legend.appendChild(el('span', 'legend-chip zone-special', 'Sonderbit aktiv!'));
    }
    anatomyEl.appendChild(legend);

    if (!inspectMap.has(activeInspectKey)) {
      activeInspectKey = 'char:1';
    }
    highlightActive(lineBox, activeInspectKey);
    renderExplain(inspectMap.get(activeInspectKey));

    if (selectedInode.note) {
      anatomyEl.appendChild(el('p', 'node-note', `Kurs-Kontext: ${selectedInode.note}`));
    }
  }

  function highlightActive(container, key) {
    for (const btn of container.querySelectorAll('[data-inspect-key]')) {
      btn.classList.toggle('is-active', btn.dataset.inspectKey === key);
    }
  }

  function renderExplain(info) {
    explainEl.textContent = '';
    if (!info) return;
    const card = el('div', `explain-card zone-${info.zone}`);
    card.appendChild(el('div', 'explain-title', info.title));
    card.appendChild(el('div', 'explain-detail', info.detail));
    explainEl.appendChild(card);
  }

  return {
    render(state, selectedInode, selectedName) {
      renderTree(state);
      renderAnatomy(state, selectedInode, selectedName);
    },
  };
}
