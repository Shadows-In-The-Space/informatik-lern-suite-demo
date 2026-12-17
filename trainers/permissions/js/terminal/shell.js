import {
  MAX_COMMAND_LENGTH,
  getGroupByGid,
  getUserByUid,
  getUserGids,
} from '../model/types.js';
import { dispatch } from '../session/store.js';

export const SUPPORTED_COMMANDS = [
  'ls', 'cd', 'pwd', 'id', 'groups', 'whoami', 'su',
  'chmod', 'chown', 'chgrp', 'umask', 'cat', 'touch', 'mkdir', 'rm',
  'help', 'clear',
];

export function tokenizeCommand(input) {
  if (typeof input !== 'string') {
    return { ok: false, error: 'Befehl muss Text sein.' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: true, tokens: [] };
  }
  if (trimmed.length > MAX_COMMAND_LENGTH) {
    return { ok: false, error: `Befehl zu lang (max. ${MAX_COMMAND_LENGTH} Zeichen).` };
  }

  const tokens = [];
  let current = '';
  let quote = null;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }

  if (quote) {
    return { ok: false, error: `Nicht geschlossenes Anfuehrungszeichen (${quote}).` };
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return { ok: true, tokens };
}

export function runCommand(state, commandLine) {
  const parsed = tokenizeCommand(commandLine);
  if (!parsed.ok) {
    return {
      state,
      result: { ok: false, message: `Fehler-Coach: ${parsed.error}` },
    };
  }
  const tokens = parsed.tokens;
  if (tokens.length === 0) {
    return { state, result: { ok: true, output: '', message: '' } };
  }

  const [cmd, ...args] = tokens;
  const actor = getUserByUid(state.world, state.activeUid);

  if (cmd === 'help') {
    return {
      state,
      result: {
        ok: true,
        output: [
          'Verfuegbare Kurs-Befehle:',
          '  ls [-l] [-a] [pfad]       Dateien und Rechte anzeigen',
          '  cd [pfad] | pwd           Verzeichnis wechseln / aktueller Pfad',
          '  id | groups | whoami      Aktuelle Identitaet & Gruppen zeigen',
          '  su <benutzer>             Benutzerprofil wechseln (anna, ben, gast, www-data, root)',
          '  chmod <modus> <pfad>      Rechte aendern (z. B. chmod 600 ..., chmod g+w ...)',
          '  chown <u[:g]> <pfad>      Eigentuemer (und Gruppe) aendern (nur root)',
          '  chgrp <gruppe> <pfad>     Gruppe aendern',
          '  umask [oktal]             Erzeugungsmaske anzeigen oder setzen (z. B. umask 0027)',
          '  cat <datei>               Dateiinhalt lesen',
          '  touch <datei>             Neue Datei anlegen / Zeitstempel aktualisieren',
          '  mkdir <ordner>            Neues Verzeichnis anlegen',
          '  rm <datei|link>           Datei oder Symlink loeschen',
          '  ./skript | /pfad/programm Ausfuehrbare Datei testen',
          '  clear                     Terminalausgabe leeren',
        ].join('\n'),
        message: 'Befehlsuebersicht angezeigt.',
      },
    };
  }

  if (cmd === 'clear') {
    return { state, result: { ok: true, clear: true, output: '', message: 'Terminal geleert.' } };
  }

  if (cmd === 'pwd') {
    return { state, result: { ok: true, output: state.cwd, message: state.cwd } };
  }

  if (cmd === 'whoami') {
    return { state, result: { ok: true, output: actor.name, message: actor.name } };
  }

  if (cmd === 'groups') {
    const names = getUserGids(actor).map((gid) => getGroupByGid(state.world, gid)?.name ?? String(gid));
    return { state, result: { ok: true, output: names.join(' '), message: `Gruppen: ${names.join(', ')}` } };
  }

  if (cmd === 'id') {
    const primary = getGroupByGid(state.world, actor.primaryGid);
    const allGroups = getUserGids(actor)
      .map((gid) => `${gid}(${getGroupByGid(state.world, gid)?.name ?? gid})`)
      .join(',');
    const line = `uid=${actor.uid}(${actor.name}) gid=${actor.primaryGid}(${primary?.name ?? actor.primaryGid}) groups=${allGroups}`;
    return { state, result: { ok: true, output: line, message: line } };
  }

  if (cmd === 'su') {
    const hasDash = args[0] === '-';
    const expectedLen = hasDash ? 2 : 1;
    const targetUser = hasDash ? args[1] : args[0];
    if (!targetUser || args.length !== expectedLen) {
      return {
        state,
        result: { ok: false, message: 'Verwendung: su <benutzer> (genau ein Benutzername, z. B. su ben).' },
      };
    }
    return dispatch(state, { type: 'SU', userName: targetUser });
  }

  if (cmd === 'cd') {
    if (args.length > 1) {
      return { state, result: { ok: false, message: 'Verwendung: cd [pfad] (maximal ein Pfad).' } };
    }
    return dispatch(state, { type: 'CD', path: args[0] ?? '' });
  }

  if (cmd === 'ls') {
    let long = false;
    let all = false;
    let targetPath = null;
    for (const arg of args) {
      if (arg.startsWith('-') && arg.length > 1) {
        for (const flag of arg.slice(1)) {
          if (flag === 'l') long = true;
          else if (flag === 'a') all = true;
          else {
            return {
              state,
              result: { ok: false, message: `Unbekannte Option "-${flag}" bei ls (unterstuetzt: -l, -a, -la).` },
            };
          }
        }
      } else if (targetPath === null) {
        targetPath = arg;
      } else {
        return {
          state,
          result: { ok: false, message: 'Verwendung: ls [-l] [-a] [pfad] (maximal ein Zielpfad im Kurs-Terminal).' },
        };
      }
    }
    return dispatch(state, { type: 'LS', path: targetPath, long, all });
  }

  if (cmd === 'chmod') {
    if (args.length !== 2) {
      return {
        state,
        result: { ok: false, message: 'Verwendung: chmod <modus> <pfad> (genau ein Modus und ein Pfad, z. B. chmod g+w entwurf.txt).' },
      };
    }
    return dispatch(state, { type: 'CHMOD', modeText: args[0], path: args[1] });
  }

  if (cmd === 'chown') {
    if (args.length !== 2) {
      return {
        state,
        result: { ok: false, message: 'Verwendung: chown <benutzer[:gruppe]> <pfad> (genau zwei Argumente, z. B. chown anna:devs entwurf.txt).' },
      };
    }
    const spec = args[0];
    const colonIdx = spec.indexOf(':');
    let ownerName = null;
    let groupName = null;
    if (colonIdx === -1) {
      ownerName = spec;
    } else {
      ownerName = spec.slice(0, colonIdx) || null;
      groupName = spec.slice(colonIdx + 1) || null;
    }
    return dispatch(state, { type: 'CHOWN', ownerName, groupName, path: args[1] });
  }

  if (cmd === 'chgrp') {
    if (args.length !== 2) {
      return {
        state,
        result: { ok: false, message: 'Verwendung: chgrp <gruppe> <pfad> (genau zwei Argumente, z. B. chgrp devs entwurf.txt).' },
      };
    }
    return dispatch(state, { type: 'CHGRP', groupName: args[0], path: args[1] });
  }

  if (cmd === 'umask') {
    if (args.length > 1) {
      return { state, result: { ok: false, message: 'Verwendung: umask [oktal] (z. B. umask 0027).' } };
    }
    return dispatch(state, { type: 'UMASK', maskText: args[0] ?? '' });
  }

  if (cmd === 'cat') {
    if (args.length !== 1) {
      return { state, result: { ok: false, message: 'Verwendung: cat <datei> (genau eine Datei).' } };
    }
    return dispatch(state, { type: 'CAT', path: args[0] });
  }

  if (cmd === 'touch') {
    if (args.length !== 1) {
      return { state, result: { ok: false, message: 'Verwendung: touch <datei> (genau ein Pfad).' } };
    }
    return dispatch(state, { type: 'TOUCH', path: args[0] });
  }

  if (cmd === 'mkdir') {
    if (args.length !== 1) {
      return { state, result: { ok: false, message: 'Verwendung: mkdir <ordner> (genau ein Pfad).' } };
    }
    return dispatch(state, { type: 'MKDIR', path: args[0] });
  }

  if (cmd === 'rm') {
    if (args.length !== 1) {
      return { state, result: { ok: false, message: 'Verwendung: rm <datei-oder-link> (genau ein Pfad).' } };
    }
    return dispatch(state, { type: 'RM', path: args[0] });
  }

  // Executing a script/program by path: ./backup.sh or /opt/scripts/backup.sh
  if (cmd.startsWith('./') || cmd.startsWith('/') || cmd.includes('/')) {
    return dispatch(state, { type: 'EXEC', path: cmd });
  }

  return {
    state,
    result: {
      ok: false,
      message: `Unbekannter Befehl "${cmd}". Tippe "help" fuer alle unterstuetzten Kurs-Befehle.`,
    },
  };
}
