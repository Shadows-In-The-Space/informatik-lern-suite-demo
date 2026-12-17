import { getUserByUid } from '../model/types.js';
import { SUPPORTED_COMMANDS } from '../terminal/shell.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const QUICK_SNIPPETS = [
  'ls -l',
  'id',
  'chmod g+w entwurf.txt',
  'su ben',
  'umask 0007',
  'help',
];

export function createTerminalView({
  outputEl,
  promptEl,
  inputEl,
  chipsEl,
  onRunCommand,
}) {
  const cmdHistory = [];
  let historyIndex = -1;

  function appendEntry(kind, text) {
    if (!text) return;
    const pre = el('pre', `term-line term-${kind}`, text);
    outputEl.appendChild(pre);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  function clearOutput() {
    outputEl.textContent = '';
  }

  function renderPrompt(state) {
    const actor = getUserByUid(state.world, state.activeUid);
    const symbol = actor && actor.uid === 0 ? '#' : '$';
    promptEl.textContent = `${actor?.name ?? 'user'}@kurs:${state.cwd}${symbol}`;
    promptEl.classList.toggle('is-root', Boolean(actor && actor.uid === 0));
  }

  function submit(cmdText, stateGetter) {
    const trimmed = cmdText.trim();
    if (!trimmed) return;
    const state = stateGetter();
    const actor = getUserByUid(state.world, state.activeUid);
    const symbol = actor && actor.uid === 0 ? '#' : '$';

    cmdHistory.push(trimmed);
    historyIndex = cmdHistory.length;

    appendEntry('cmd', `${actor?.name ?? 'user'}@kurs:${state.cwd}${symbol} ${trimmed}`);
    const res = onRunCommand(trimmed);
    if (res.clear) {
      clearOutput();
      return;
    }
    if (res.output) {
      appendEntry(res.ok ? 'out' : 'err', res.output);
    }
    if (res.message && res.message !== res.output) {
      appendEntry(res.ok ? 'coach-ok' : 'coach-err', `${res.ok ? '✓' : 'Fehler-Coach:'} ${res.message}`);
    }
  }

  function init(stateGetter) {
    chipsEl.textContent = '';
    for (const snippet of QUICK_SNIPPETS) {
      const btn = el('button', 'term-chip', snippet);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        inputEl.value = snippet;
        inputEl.focus();
      });
      chipsEl.appendChild(btn);
    }

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = inputEl.value;
        inputEl.value = '';
        submit(val, stateGetter);
      } else if (e.key === 'ArrowUp') {
        if (cmdHistory.length > 0 && historyIndex > 0) {
          e.preventDefault();
          historyIndex -= 1;
          inputEl.value = cmdHistory[historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        if (historyIndex < cmdHistory.length - 1) {
          e.preventDefault();
          historyIndex += 1;
          inputEl.value = cmdHistory[historyIndex];
        } else {
          historyIndex = cmdHistory.length;
          inputEl.value = '';
        }
      } else if (e.key === 'Tab') {
        const val = inputEl.value.trim();
        if (val && !val.includes(' ')) {
          const match = SUPPORTED_COMMANDS.find((c) => c.startsWith(val));
          if (match) {
            e.preventDefault();
            inputEl.value = `${match} `;
          }
        }
      }
    });

    appendEntry('coach-ok', 'Willkommen im sicheren Linux Rechte-Terminal! Tippe "help" oder klicke rechts/oben in der Matrix – alles ist live gekoppelt.');
  }

  return { init, renderPrompt, appendEntry, clearOutput };
}
