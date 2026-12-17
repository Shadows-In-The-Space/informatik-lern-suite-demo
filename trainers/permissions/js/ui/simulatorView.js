import { checkAccess } from '../access/evaluator.js';
import { getGroupByGid, getUserByUid, getUserGids } from '../model/types.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const OPERATIONS = [
  { id: 'read', label: 'Lesen (cat)', forTypes: ['-', 'l'] },
  { id: 'write', label: 'Ändern (write)', forTypes: ['-', 'l'] },
  { id: 'execute', label: 'Ausführen (./)', forTypes: ['-', 'l'] },
  { id: 'list_long', label: 'Auflisten (ls -l)', forTypes: ['d'] },
  { id: 'enter', label: 'Betreten (cd)', forTypes: ['d'] },
  { id: 'create', label: 'Anlegen (touch)', forTypes: ['d'] },
  { id: 'delete', label: 'Löschen (rm)', forTypes: ['-', 'l'] },
];

export function createSimulatorView({
  containerEl,
  onSelectPreview,
  onSimulated,
}) {
  let quizMode = false;
  let revealed = false;
  let lastQuizKey = '';

  function setQuizMode(enabled) {
    quizMode = enabled;
    revealed = false;
  }

  function render(state, selectedInode) {
    containerEl.textContent = '';
    const previewUser = getUserByUid(state.world, state.previewUid) ?? getUserByUid(state.world, 1001);

    // 1. User picker
    const userSection = el('div', 'sim-section');
    userSection.appendChild(el('div', 'sim-label', '1. Wer versucht den Zugriff?'));
    const userRow = el('div', 'user-pills');
    for (const u of Object.values(state.world.users)) {
      const isSelected = u.uid === previewUser.uid;
      const btn = el('button', `user-pill${isSelected ? ' is-active' : ''}${u.uid === 0 ? ' is-root' : ''}`);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.appendChild(el('span', 'up-name', u.name));
      const gNames = getUserGids(u).map((gid) => getGroupByGid(state.world, gid)?.name ?? gid);
      btn.appendChild(el('span', 'up-groups', gNames.join(', ')));
      btn.addEventListener('click', () => {
        revealed = false;
        onSelectPreview({ previewUid: u.uid });
      });
      userRow.appendChild(btn);
    }
    userSection.appendChild(userRow);
    containerEl.appendChild(userSection);

    // 2. Operation picker
    const opSection = el('div', 'sim-section');
    opSection.appendChild(el('div', 'sim-label', '2. Welche Aktion auf dem gewählten Pfad?'));
    const opRow = el('div', 'op-pills');
    const selectedType = selectedInode?.type ?? '-';

    for (const op of OPERATIONS) {
      const isRelevant = op.forTypes.includes(selectedType);
      const isSelected = state.previewOp === op.id;
      const btn = el('button', `op-pill${isSelected ? ' is-active' : ''}${!isRelevant ? ' is-secondary-op' : ''}`, op.label);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.addEventListener('click', () => {
        revealed = false;
        onSelectPreview({ previewOp: op.id });
      });
      opRow.appendChild(btn);
    }
    opSection.appendChild(opRow);
    containerEl.appendChild(opSection);

    // 3. Evaluate access (for create on directory, test creating a sample file inside it!)
    const effectivePath = state.previewOp === 'create' && selectedType === 'd'
      ? (state.selectedPath === '/' ? '/probe.txt' : `${state.selectedPath}/probe.txt`)
      : state.selectedPath;

    const trace = checkAccess(state.world, previewUser, state.previewOp, effectivePath, { cwd: state.cwd });
    onSimulated(`${previewUser.name}:${state.previewOp}:${state.selectedPath}`);

    const quizKey = `${previewUser.uid}|${state.previewOp}|${effectivePath}|${selectedInode?.mode}|${selectedInode?.ownerUid}|${selectedInode?.groupGid}`;
    if (quizKey !== lastQuizKey) {
      lastQuizKey = quizKey;
      revealed = false;
    }

    // Quiz / Reveal curtain in Dozenten-Aufdeckmodus
    if (quizMode && !revealed) {
      const curtain = el('div', 'quiz-curtain');
      curtain.appendChild(el(
        'div',
        'quiz-prompt',
        `🗳️ Kurs-Frage: Darf "${previewUser.name}" die Aktion "${OPERATIONS.find((o) => o.id === state.previewOp)?.label ?? state.previewOp}" auf "${state.selectedPath}" ausführen?`
      ));
      const revealBtn = el('button', 'btn btn-reveal', '👁️ Ergebnis & Pfad-Trace aufdecken');
      revealBtn.type = 'button';
      revealBtn.addEventListener('click', () => {
        revealed = true;
        render(state, selectedInode);
      });
      curtain.appendChild(revealBtn);
      containerEl.appendChild(curtain);
      return;
    }

    // Verdict banner
    const verdict = el('div', `verdict-card ${trace.allowed ? 'is-allowed' : 'is-denied'}`);
    const verdictTop = el('div', 'verdict-top');
    verdictTop.appendChild(el('span', 'verdict-badge', trace.allowed ? '✅ ERLAUBT' : `⛔ VERWEIGERT (${trace.errno || 'EACCES'})`));
    verdictTop.appendChild(el('code', 'verdict-summary', `${previewUser.name} → ${state.previewOp} ${effectivePath}`));
    verdict.appendChild(verdictTop);
    verdict.appendChild(el('p', 'verdict-reason', trace.reason));
    containerEl.appendChild(verdict);

    // Step-by-step path trace
    const traceBox = el('div', 'trace-list');
    traceBox.appendChild(el('div', 'sim-label', '3. Schritt-für-Schritt-Prüfung (von / bis zum Ziel)'));

    if (trace.steps.length === 0) {
      traceBox.appendChild(el('p', 'muted', 'Keine Einzelschritte protokolliert.'));
    } else {
      trace.steps.forEach((step, idx) => {
        const item = el('div', `trace-step ${step.allowed ? 'is-ok' : 'is-fail'}`);

        const head = el('div', 'trace-step-head');
        head.appendChild(el('span', 'trace-num', `${idx + 1}.`));
        head.appendChild(el('code', 'trace-path', step.path));
        head.appendChild(el('code', 'trace-mode', step.modeStr));
        head.appendChild(el('span', `trace-class zone-${step.matchedClass}`, step.matchedClassLabel));
        head.appendChild(el('span', `trace-status ${step.allowed ? 'ok' : 'fail'}`, step.allowed ? 'OK' : 'STOP'));
        item.appendChild(head);

        const body = el('div', 'trace-step-body');
        body.appendChild(el('div', 'trace-rule', `${step.rule} · benötigt: ${step.requiredText} · vorhanden: ${step.presentText}`));
        body.appendChild(el('div', 'trace-reason', step.reason));
        item.appendChild(body);

        traceBox.appendChild(item);
      });
    }
    containerEl.appendChild(traceBox);
  }

  return { render, setQuizMode };
}
