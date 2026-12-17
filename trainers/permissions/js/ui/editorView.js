import {
  decomposeModeBits,
  formatBinary,
  formatModeString,
  formatOctal4,
  formatSymbolicAbsolute,
} from '../mode/format.js';
import { parseChmod, applyMode } from '../mode/chmod.js';
import { creationMode } from '../mode/umask.js';
import { getUserByUid } from '../model/types.js';
import { checkAccess, resolvePath } from '../access/evaluator.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createEditorView({
  containerEl,
  onDispatch,
  onToast,
}) {
  let draftMode = null;
  let draftForTargetId = null;
  let draftForInodeMode = null;
  let symInputValue = '';
  let octalInputValue = '';
  let lastEditedSource = 'matrix'; // 'matrix' | 'octal' | 'symbolic'
  let inputError = null;
  let activeSubTab = 'chmod'; // 'chmod' | 'owner' | 'umask'

  function resetDraft() {
    draftMode = null;
    draftForTargetId = null;
    draftForInodeMode = null;
    symInputValue = '';
    octalInputValue = '';
    lastEditedSource = 'matrix';
    inputError = null;
  }

  function resolveEditableTarget(state, selectedInode) {
    if (!selectedInode) return { targetInode: null, targetPath: state.selectedPath, viaSymlink: false, brokenSymlink: false };
    if (selectedInode.type !== 'l') {
      return { targetInode: selectedInode, targetPath: state.selectedPath, viaSymlink: false, brokenSymlink: false };
    }
    const rootUser = getUserByUid(state.world, 0);
    const resolved = resolvePath(state.world, rootUser, state.selectedPath, {
      cwd: '/',
      followFinalSymlink: true,
    });
    if (!resolved.ok || !resolved.inode) {
      return {
        targetInode: null,
        targetPath: state.selectedPath,
        viaSymlink: true,
        brokenSymlink: true,
        brokenReason: resolved.reason || 'Ziel des Symlinks existiert nicht.',
      };
    }
    return {
      targetInode: resolved.inode,
      targetPath: resolved.canonicalPath,
      viaSymlink: true,
      brokenSymlink: false,
    };
  }

  function syncDraftFromInode(targetInode) {
    if (!targetInode) {
      resetDraft();
      return;
    }
    if (draftForTargetId !== targetInode.id || draftForInodeMode !== targetInode.mode) {
      draftMode = targetInode.mode;
      draftForTargetId = targetInode.id;
      draftForInodeMode = targetInode.mode;
      octalInputValue = formatOctal4(targetInode.mode);
      symInputValue = '';
      lastEditedSource = 'matrix';
      inputError = null;
    }
  }

  function syncMatrixAndPreview(body, targetInode) {
    const bits = decomposeModeBits(draftMode);
    const hasPending = draftMode !== targetInode.mode;

    // Update matrix bit buttons in-place
    const bitMap = {
      '400': [bits.owner.r, 'r'],
      '200': [bits.owner.w, 'w'],
      '100': [bits.owner.x, 'x'],
      '40': [bits.group.r, 'r'],
      '20': [bits.group.w, 'w'],
      '10': [bits.group.x, 'x'],
      '4': [bits.other.r, 'r'],
      '2': [bits.other.w, 'w'],
      '1': [bits.other.x, 'x'],
    };
    for (const btn of body.querySelectorAll('.bit-btn[data-mask]')) {
      const [on, ch] = bitMap[btn.dataset.mask] || [false, '-'];
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
      const letter = btn.querySelector('.bit-letter');
      if (letter) letter.textContent = on ? ch : '-';
    }

    // Update octal sums per row
    const sums = {
      owner: [bits.owner.octal, `${bits.owner.r ? 4 : 0}+${bits.owner.w ? 2 : 0}+${bits.owner.x ? 1 : 0}`],
      group: [bits.group.octal, `${bits.group.r ? 4 : 0}+${bits.group.w ? 2 : 0}+${bits.group.x ? 1 : 0}`],
      other: [bits.other.octal, `${bits.other.r ? 4 : 0}+${bits.other.w ? 2 : 0}+${bits.other.x ? 1 : 0}`],
    };
    for (const [k, [num, calc]] of Object.entries(sums)) {
      const numEl = body.querySelector(`.sum-num[data-cls="${k}"]`);
      const calcEl = body.querySelector(`.sum-calc[data-cls="${k}"]`);
      if (numEl) numEl.textContent = String(num);
      if (calcEl) calcEl.textContent = calc;
    }

    // Update special bit buttons
    const spState = { '4000': bits.suid, '2000': bits.sgid, '1000': bits.sticky };
    for (const btn of body.querySelectorAll('.special-btn[data-mask]')) {
      const on = Boolean(spState[btn.dataset.mask]);
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }

    // Update non-focused inputs
    const octInput = body.querySelector('.octal-input');
    if (octInput && document.activeElement !== octInput) {
      octInput.value = octalInputValue;
    }
    const symInput = body.querySelector('.sym-input');
    if (symInput && document.activeElement !== symInput) {
      symInput.value = symInputValue;
      symInput.placeholder = formatSymbolicAbsolute(draftMode);
    }

    // Error banner
    const slot = body.querySelector('.input-error-slot');
    if (slot) {
      slot.textContent = inputError || '';
      slot.hidden = !inputError;
    }

    // Preview bar & Apply button
    const previewBar = body.querySelector('.preview-bar');
    if (previewBar) previewBar.classList.toggle('has-pending', hasPending && !inputError);

    const modeEl = body.querySelector('.preview-mode');
    if (modeEl) modeEl.textContent = `${formatModeString(targetInode.type, draftMode)} (${formatOctal4(draftMode)})`;

    const binEl = body.querySelector('.preview-bin');
    if (binEl) binEl.textContent = `Binär: ${formatBinary(draftMode).full}`;

    const diffEl = body.querySelector('.preview-diff');
    if (diffEl) {
      diffEl.hidden = !hasPending || Boolean(inputError);
      diffEl.textContent = `Vorschau: ${formatOctal4(targetInode.mode)} → ${formatOctal4(draftMode)}`;
    }

    const cancelBtn = body.querySelector('.btn-cancel-draft');
    if (cancelBtn) {
      cancelBtn.hidden = !hasPending && !inputError && !symInputValue;
    }

    const applyBtn = body.querySelector('.btn-apply-chmod');
    if (applyBtn) {
      applyBtn.disabled = Boolean(inputError);
      applyBtn.textContent = `chmod ${formatOctal4(draftMode)} anwenden`;
    }
  }

  function applyDraft(state, targetInode, targetPath) {
    // Re-validate the last edited source strictly before dispatch!
    let modeText;
    if (lastEditedSource === 'octal') {
      const trimmed = octalInputValue.trim();
      const parsed = parseChmod(trimmed);
      if (!parsed.ok || parsed.spec.kind !== 'octal') {
        inputError = parsed.ok ? 'Bitte gültige Oktalziffern (0–7) eingeben.' : parsed.error;
        onToast(inputError, 'err');
        syncMatrixAndPreview(containerEl, targetInode);
        return;
      }
      draftMode = applyMode(parsed.spec, targetInode, state.umask);
      modeText = trimmed;
    } else if (lastEditedSource === 'symbolic' && symInputValue.trim()) {
      const trimmed = symInputValue.trim();
      const parsed = parseChmod(trimmed);
      if (!parsed.ok) {
        inputError = parsed.error;
        onToast(inputError, 'err');
        syncMatrixAndPreview(containerEl, targetInode);
        return;
      }
      draftMode = applyMode(parsed.spec, targetInode, state.umask);
      modeText = trimmed;
    } else {
      // When Matrix explicitly toggled off SUID/SGID on a directory, use 5-digit leading-0 octal (00xxx) per GNU chmod
      const clearedDirSpecial = targetInode.type === 'd'
        && ((targetInode.mode & 0o6000) & ~(draftMode & 0o6000)) !== 0;
      modeText = clearedDirSpecial ? `0${formatOctal4(draftMode)}` : formatOctal4(draftMode);
    }

    if (inputError) {
      onToast(inputError, 'err');
      return;
    }

    // Always dispatch against state.selectedPath (original path!) so symlink path traversal is checked identically to Terminal!
    const res = onDispatch({ type: 'CHMOD', path: state.selectedPath, modeText });
    if (res && res.ok) {
      symInputValue = '';
      lastEditedSource = 'matrix';
      inputError = null;
      onToast(res.message, 'ok');
    } else if (res) {
      onToast(res.message, 'err');
    }
  }

  function renderChmodTab(body, state, targetInfo) {
    if (targetInfo.brokenSymlink) {
      body.appendChild(el('div', 'perm-gate-warn', `Defekter Symlink: ${targetInfo.brokenReason} – Modus kann nicht bearbeitet werden.`));
      return;
    }

    const inode = targetInfo.targetInode;
    const isDir = inode.type === 'd';
    const bits = decomposeModeBits(draftMode);
    const hasPending = draftMode !== inode.mode;
    const actor = getUserByUid(state.world, state.activeUid);
    const permCheck = checkAccess(state.world, actor, 'chmod', state.selectedPath, { cwd: state.cwd });

    if (targetInfo.viaSymlink) {
      body.appendChild(el(
        'div',
        'info-banner',
        `Symlink → Ziel "${targetInfo.targetPath}": Die Matrix zeigt und ändert direkt den Modus der Zieldatei (${formatOctal4(inode.mode)}).`
      ));
    }

    // Semantik-Spiegel Hinweis
    const semBar = el('div', 'semantic-bar');
    semBar.appendChild(el('strong', '', isDir ? 'Ordner-Semantik (d): ' : 'Datei-Semantik (-): '));
    semBar.appendChild(el(
      'span',
      '',
      isDir
        ? 'r (4) = Namen auflisten · w (2) = Einträge anlegen/löschen (mit x) · x (1) = Betreten/Durchqueren'
        : 'r (4) = Inhalt lesen · w (2) = Inhalt ändern · x (1) = Direkt ausführen'
    ));
    body.appendChild(semBar);

    // 3x3 rwx Matrix
    const matrix = el('div', 'perm-matrix');
    const head = el('div', 'matrix-row matrix-head');
    head.append(
      el('div', 'matrix-col-label', 'Klasse'),
      el('div', 'matrix-col-bit', 'r (4)'),
      el('div', 'matrix-col-bit', 'w (2)'),
      el('div', 'matrix-col-bit', 'x (1)'),
      el('div', 'matrix-col-sum', 'Summe')
    );
    matrix.appendChild(head);

    const rows = [
      { key: 'owner', label: 'Eigentümer (u)', zone: 'owner', rBit: 0o400, wBit: 0o200, xBit: 0o100, data: bits.owner },
      { key: 'group', label: 'Gruppe (g)', zone: 'group', rBit: 0o040, wBit: 0o020, xBit: 0o010, data: bits.group },
      { key: 'other', label: 'Andere (o)', zone: 'other', rBit: 0o004, wBit: 0o002, xBit: 0o001, data: bits.other },
    ];

    for (const row of rows) {
      const rEl = el('div', `matrix-row zone-${row.zone}`);
      rEl.appendChild(el('div', 'matrix-col-label', row.label));

      const toggles = [
        { mask: row.rBit, active: row.data.r, ch: 'r', hint: isDir ? 'Auflisten' : 'Lesen' },
        { mask: row.wBit, active: row.data.w, ch: 'w', hint: isDir ? 'Anlegen/Löschen' : 'Ändern' },
        { mask: row.xBit, active: row.data.x, ch: 'x', hint: isDir ? 'Betreten' : 'Ausführen' },
      ];

      for (const t of toggles) {
        const cell = el('div', 'matrix-col-bit');
        const btn = el('button', `bit-btn${t.active ? ' is-on' : ''}`);
        btn.type = 'button';
        btn.dataset.mask = t.mask.toString(8);
        btn.setAttribute('aria-pressed', String(t.active));
        btn.appendChild(el('span', 'bit-letter', t.active ? t.ch : '-'));
        btn.appendChild(el('span', 'bit-sub', t.hint));
        btn.addEventListener('click', () => {
          draftMode = draftMode ^ t.mask;
          octalInputValue = formatOctal4(draftMode);
          symInputValue = '';
          lastEditedSource = 'matrix';
          inputError = null;
          syncMatrixAndPreview(body, inode);
        });
        cell.appendChild(btn);
        rEl.appendChild(cell);
      }

      const sumCell = el('div', 'matrix-col-sum');
      const sumNum = el('strong', 'sum-num', String(row.data.octal));
      sumNum.dataset.cls = row.key;
      const sumCalc = el('span', 'sum-calc', `${row.data.r ? 4 : 0}+${row.data.w ? 2 : 0}+${row.data.x ? 1 : 0}`);
      sumCalc.dataset.cls = row.key;
      sumCell.append(sumNum, sumCalc);
      rEl.appendChild(sumCell);
      matrix.appendChild(rEl);
    }
    body.appendChild(matrix);

    // Special bits row
    const specialBox = el('div', 'special-row');
    const specials = [
      { bit: 0o4000, on: bits.suid, name: 'SUID (4)', desc: 'Effektiver Eigentümer (nur Binaries)' },
      { bit: 0o2000, on: bits.sgid, name: 'SGID (2)', desc: isDir ? 'Gruppe an neue Einträge vererben' : 'Effektive Gruppe (nur Binaries)' },
      { bit: 0o1000, on: bits.sticky, name: 'Sticky (1)', desc: isDir ? 'Nur Eigentümer darf löschen' : 'Auf Dateien wirkungslos' },
    ];
    for (const sp of specials) {
      const btn = el('button', `special-btn${sp.on ? ' is-on' : ''}`);
      btn.type = 'button';
      btn.dataset.mask = sp.bit.toString(8);
      btn.setAttribute('aria-pressed', String(sp.on));
      btn.appendChild(el('span', 'sp-name', sp.name));
      btn.appendChild(el('span', 'sp-desc', sp.desc));
      btn.addEventListener('click', () => {
        draftMode = draftMode ^ sp.bit;
        octalInputValue = formatOctal4(draftMode);
        symInputValue = '';
        lastEditedSource = 'matrix';
        inputError = null;
        syncMatrixAndPreview(body, inode);
      });
      specialBox.appendChild(btn);
    }
    body.appendChild(specialBox);

    // Quick Best-Practice Preset Strip right inside the Matrix
    const presetStrip = el('div', 'preset-strip');
    presetStrip.appendChild(el('span', 'preset-strip-label', 'Presets:'));
    for (const [oct, title] of [
      ['600', '600 (Privat-Datei)'],
      ['644', '644 (Öffentlich lesbar)'],
      ['660', '660 (Team-Datei)'],
      ['750', '750 (Admin-Skript)'],
      ['755', '755 (Standard-Ordner)'],
      ['2770', '2770 (Team-Ordner SGID)'],
      ['2775', '2775 (Freigabe SGID)'],
      ['1777', '1777 (/tmp Sticky)'],
    ]) {
      const pb = el('button', 'chip-btn', oct);
      pb.type = 'button';
      pb.title = `Preset ${title} als Vorschau laden`;
      pb.addEventListener('click', () => {
        const parsed = parseChmod(oct);
        if (parsed.ok) {
          draftMode = applyMode(parsed.spec, inode, state.umask);
          octalInputValue = formatOctal4(draftMode);
          symInputValue = '';
          lastEditedSource = 'matrix';
          inputError = null;
          syncMatrixAndPreview(body, inode);
        }
      });
      presetStrip.appendChild(pb);
    }
    body.appendChild(presetStrip);

    // Live converters: Octal + Symbolic (update in-place, never losing focus!)
    const calcGrid = el('div', 'calc-grid');

    const octWrap = el('label', 'field-wrap');
    octWrap.appendChild(el('span', 'field-label', 'Oktal (z. B. 600, 2775)'));
    const octInput = el('input', 'mono-input octal-input');
    octInput.type = 'text';
    octInput.maxLength = 4;
    octInput.value = octalInputValue;
    octInput.placeholder = '0644';
    octInput.addEventListener('input', () => {
      octalInputValue = octInput.value;
      lastEditedSource = 'octal';
      symInputValue = '';
      const trimmed = octalInputValue.trim();
      if (!trimmed) {
        inputError = 'Bitte eine 3- oder 4-stellige Oktalzahl eingeben.';
        syncMatrixAndPreview(body, inode);
        return;
      }
      const p = parseChmod(trimmed);
      if (p.ok && p.spec.kind === 'octal') {
        draftMode = applyMode(p.spec, inode, state.umask);
        inputError = null;
      } else {
        inputError = p.ok ? 'Bitte nur Oktalziffern 0–7 eingeben.' : p.error;
      }
      syncMatrixAndPreview(body, inode);
    });
    octInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyDraft(state, inode, targetInfo.targetPath);
    });
    octWrap.appendChild(octInput);
    calcGrid.appendChild(octWrap);

    const symWrap = el('label', 'field-wrap');
    symWrap.appendChild(el('span', 'field-label', 'Symbolisch (z. B. g+w, o+x)'));
    const symInput = el('input', 'mono-input sym-input');
    symInput.type = 'text';
    symInput.value = symInputValue;
    symInput.placeholder = formatSymbolicAbsolute(draftMode);
    symInput.addEventListener('input', () => {
      symInputValue = symInput.value;
      lastEditedSource = 'symbolic';
      const trimmed = symInputValue.trim();
      if (!trimmed) {
        draftMode = inode.mode;
        octalInputValue = formatOctal4(draftMode);
        inputError = null;
        syncMatrixAndPreview(body, inode);
        return;
      }
      const p = parseChmod(trimmed);
      if (p.ok) {
        draftMode = applyMode(p.spec, inode, state.umask);
        octalInputValue = formatOctal4(draftMode);
        inputError = null;
      } else {
        inputError = p.error;
      }
      syncMatrixAndPreview(body, inode);
    });
    symInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyDraft(state, inode, targetInfo.targetPath);
    });
    symWrap.appendChild(symInput);
    calcGrid.appendChild(symWrap);
    body.appendChild(calcGrid);

    const errSlot = el('div', 'input-error-slot', inputError || '');
    errSlot.hidden = !inputError;
    body.appendChild(errSlot);

    // Live Preview Bar + Apply Button
    const previewBar = el('div', `preview-bar${hasPending && !inputError ? ' has-pending' : ''}`);
    const bin = formatBinary(draftMode);
    const previewInfo = el('div', 'preview-info');
    previewInfo.appendChild(el('code', 'preview-mode', `${formatModeString(inode.type, draftMode)} (${formatOctal4(draftMode)})`));
    previewInfo.appendChild(el('span', 'preview-bin', `Binär: ${bin.full}`));
    const diffEl = el('span', 'preview-diff', `Vorschau: ${formatOctal4(inode.mode)} → ${formatOctal4(draftMode)}`);
    diffEl.hidden = !hasPending || Boolean(inputError);
    previewInfo.appendChild(diffEl);
    previewBar.appendChild(previewInfo);

    const actions = el('div', 'preview-actions');
    const cancelBtn = el('button', 'btn btn-ghost btn-cancel-draft', 'Verwerfen');
    cancelBtn.type = 'button';
    cancelBtn.hidden = !hasPending && !inputError && !symInputValue;
    cancelBtn.addEventListener('click', () => {
      draftMode = inode.mode;
      octalInputValue = formatOctal4(inode.mode);
      symInputValue = '';
      lastEditedSource = 'matrix';
      inputError = null;
      syncMatrixAndPreview(body, inode);
    });
    actions.appendChild(cancelBtn);

    const applyBtn = el('button', 'btn btn-primary btn-apply-chmod', `chmod ${formatOctal4(draftMode)} anwenden`);
    applyBtn.type = 'button';
    applyBtn.disabled = Boolean(inputError);
    applyBtn.addEventListener('click', () => applyDraft(state, inode, targetInfo.targetPath));
    actions.appendChild(applyBtn);
    previewBar.appendChild(actions);
    body.appendChild(previewBar);

    if (!permCheck.allowed) {
      const warn = el('div', 'perm-gate-warn');
      warn.appendChild(el('span', '', `Aktive Identität "${actor.name}" darf hier kein chmod ausführen (nur Eigentümer oder root). `));
      const rootBtn = el('button', 'btn-inline', 'Als root wechseln');
      rootBtn.type = 'button';
      rootBtn.addEventListener('click', () => onDispatch({ type: 'SU', userName: 'root' }));
      warn.appendChild(rootBtn);
      body.appendChild(warn);
    }
  }

  function renderOwnerTab(body, state, targetInfo) {
    if (targetInfo.brokenSymlink) {
      body.appendChild(el('div', 'perm-gate-warn', `Defekter Symlink: ${targetInfo.brokenReason}`));
      return;
    }
    const inode = targetInfo.targetInode;
    const actor = getUserByUid(state.world, state.activeUid);
    body.appendChild(el('p', 'muted', 'Eigentümer (chown) darf nur root ändern. Gruppe (chgrp) darf der Eigentümer auf eine seiner eigenen Gruppen setzen. Bei regulären Dateien löscht chown/chgrp automatisch SUID/SGID (chown(2)).'));

    if (targetInfo.viaSymlink) {
      body.appendChild(el('div', 'info-banner', `Symlink → Ziel "${targetInfo.targetPath}": chown/chgrp wirkt auf die Zieldatei.`));
    }

    const form = el('div', 'owner-form');

    const userWrap = el('label', 'field-wrap');
    userWrap.appendChild(el('span', 'field-label', 'Eigentümer (User)'));
    const userSel = el('select', 'select-input');
    for (const u of Object.values(state.world.users)) {
      const opt = el('option', '', `${u.name} (UID ${u.uid})`);
      opt.value = u.name;
      if (u.uid === inode.ownerUid) opt.selected = true;
      userSel.appendChild(opt);
    }
    userWrap.appendChild(userSel);

    const grpWrap = el('label', 'field-wrap');
    grpWrap.appendChild(el('span', 'field-label', 'Gruppe (Group)'));
    const grpSel = el('select', 'select-input');
    for (const g of Object.values(state.world.groups)) {
      const opt = el('option', '', `${g.name} (GID ${g.gid})`);
      opt.value = g.name;
      if (g.gid === inode.groupGid) opt.selected = true;
      grpSel.appendChild(opt);
    }
    grpWrap.appendChild(grpSel);

    form.append(userWrap, grpWrap);
    body.appendChild(form);

    const btnRow = el('div', 'owner-actions');
    const chownBtn = el('button', 'btn btn-primary', 'chown user:gruppe anwenden');
    chownBtn.type = 'button';
    chownBtn.addEventListener('click', () => {
      const res = onDispatch({
        type: 'CHOWN',
        path: state.selectedPath,
        ownerName: userSel.value,
        groupName: grpSel.value,
      });
      onToast(res.message, res.ok ? 'ok' : 'err');
    });

    const chgrpBtn = el('button', 'btn btn-secondary', 'Nur chgrp anwenden');
    chgrpBtn.type = 'button';
    chgrpBtn.addEventListener('click', () => {
      const res = onDispatch({
        type: 'CHGRP',
        path: state.selectedPath,
        groupName: grpSel.value,
      });
      onToast(res.message, res.ok ? 'ok' : 'err');
    });

    btnRow.append(chownBtn, chgrpBtn);
    body.appendChild(btnRow);

    if (actor.uid !== 0) {
      const note = el('div', 'perm-gate-warn');
      note.appendChild(el('span', '', `Du bist aktuell "${actor.name}". Für chown ist root erforderlich. `));
      const rootBtn = el('button', 'btn-inline', 'Als root wechseln');
      rootBtn.type = 'button';
      rootBtn.addEventListener('click', () => onDispatch({ type: 'SU', userName: 'root' }));
      note.appendChild(rootBtn);
      body.appendChild(note);
    }
  }

  function renderUmaskTab(body, state, targetInfo) {
    const inode = targetInfo.targetInode;
    const parentInode = inode && inode.type === 'd' ? inode : null;
    const fileCalc = creationMode(0o666, state.umask, { parentInode, isDir: false });
    const dirCalc = creationMode(0o777, state.umask, { parentInode, isDir: true });

    body.appendChild(el('p', 'muted', 'umask maskiert Bits bitweise heraus: Ergebnis = Basis & ~umask (keine Dezimalsubtraktion!). Neue Dateien starten mit 0666 (nie x!), Ordner mit 0777.'));

    const presets = el('div', 'umask-presets');
    for (const mask of ['0022', '0027', '0002', '0007', '0077', '0000']) {
      const active = formatOctal4(state.umask) === mask;
      const btn = el('button', `chip-btn${active ? ' is-active' : ''}`, `umask ${mask}`);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        const res = onDispatch({ type: 'UMASK', maskText: mask });
        onToast(res.message, res.ok ? 'ok' : 'err');
      });
      presets.appendChild(btn);
    }
    body.appendChild(presets);

    const grid = el('div', 'umask-grid');
    for (const [title, calc, typeChar] of [
      ['Neue Datei (Basis 0666)', fileCalc, '-'],
      ['Neuer Ordner (Basis 0777)', dirCalc, 'd'],
    ]) {
      const card = el('div', 'umask-card');
      card.appendChild(el('div', 'umask-card-title', title));
      card.appendChild(el('div', 'umask-row', `Basis:     ${calc.requestedOctal}  (${calc.requestedBin})`));
      card.appendChild(el('div', 'umask-row', `umask:     ${calc.umaskOctal.slice(1)}  (${calc.umaskBin})`));
      card.appendChild(el('div', 'umask-row', `~umask:         (${calc.invertedBin})`));
      card.appendChild(el(
        'div',
        'umask-result',
        `Ergebnis:  ${calc.finalOctal}  ${formatModeString(typeChar, calc.finalMode)}`
      ));
      if (calc.inheritedSgid) {
        card.appendChild(el('div', 'umask-sgid', '+ SGID vom gewählten Ordner geerbt!'));
      }
      grid.appendChild(card);
    }
    body.appendChild(grid);

    const quick = el('div', 'umask-quick');
    const nameInput = el('input', 'mono-input');
    nameInput.type = 'text';
    nameInput.placeholder = 'demo.txt oder unterordner';
    nameInput.value = 'neu.txt';

    const mkFileBtn = el('button', 'btn btn-secondary', `touch in ${state.cwd}`);
    mkFileBtn.type = 'button';
    mkFileBtn.addEventListener('click', () => {
      const res = onDispatch({ type: 'TOUCH', path: nameInput.value.trim() || 'neu.txt' });
      onToast(res.message, res.ok ? 'ok' : 'err');
    });

    const mkDirBtn = el('button', 'btn btn-secondary', `mkdir in ${state.cwd}`);
    mkDirBtn.type = 'button';
    mkDirBtn.addEventListener('click', () => {
      const res = onDispatch({ type: 'MKDIR', path: nameInput.value.trim() || 'unterordner' });
      onToast(res.message, res.ok ? 'ok' : 'err');
    });

    quick.append(nameInput, mkFileBtn, mkDirBtn);
    body.appendChild(quick);
  }

  function render(state, selectedInode) {
    const targetInfo = resolveEditableTarget(state, selectedInode);
    syncDraftFromInode(targetInfo.targetInode);
    containerEl.textContent = '';

    const tabs = el('div', 'subtabs');
    for (const [id, label] of [
      ['chmod', 'Rechte-Matrix & chmod'],
      ['owner', 'Eigentümer (chown/chgrp)'],
      ['umask', 'umask-Labor'],
    ]) {
      const btn = el('button', `subtab-btn${activeSubTab === id ? ' is-active' : ''}`, label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        activeSubTab = id;
        render(state, selectedInode);
      });
      tabs.appendChild(btn);
    }
    containerEl.appendChild(tabs);

    const body = el('div', 'editor-body');
    containerEl.appendChild(body);

    if (!selectedInode) {
      body.appendChild(el('p', 'muted', 'Kein Eintrag ausgewählt.'));
      return;
    }

    if (activeSubTab === 'chmod') renderChmodTab(body, state, targetInfo);
    else if (activeSubTab === 'owner') renderOwnerTab(body, state, targetInfo);
    else renderUmaskTab(body, state, targetInfo);
  }

  function applyPresetMode(octalText, state, selectedInode) {
    activeSubTab = 'chmod';
    const targetInfo = resolveEditableTarget(state, selectedInode);
    const p = parseChmod(octalText);
    if (p.ok && targetInfo.targetInode) {
      draftMode = applyMode(p.spec, targetInfo.targetInode, state.umask);
      octalInputValue = formatOctal4(draftMode);
      symInputValue = '';
      lastEditedSource = 'matrix';
      inputError = null;
      render(state, selectedInode);
    }
  }

  return { render, applyPresetMode, resetDraft };
}
