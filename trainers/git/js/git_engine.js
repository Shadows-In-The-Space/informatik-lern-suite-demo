/**
 * Deterministic in-memory Git Simulation Engine (Zero eval, 100 % safe).
 * Models all 4 Git zones: Working Directory -> Staging Area -> Local Repo (DAG) -> Remote (origin).
 */

export class GitSandbox {
  constructor() {
    this.undoStack = [];
    this.reset();
  }

  reset() {
    this.nextCommitNum = 2;
    const initFiles = {
      'README.md': '# Mein Schulprojekt\nStartversion\n',
      'app.js': 'console.log("Hallo Welt");\n',
    };
    this.commits = new Map([
      [
        'c1',
        {
          id: 'c1',
          parents: [],
          message: 'Initial commit',
          files: structuredClone(initFiles),
          lane: 0,
        },
      ],
    ]);
    this.branches = new Map([['main', 'c1']]);
    this.head = { type: 'branch', ref: 'main' }; // or { type: 'detached', ref: 'c1' }
    this.working = structuredClone(initFiles);
    this.staging = structuredClone(initFiles);
    this.conflicts = new Map(); // filename -> { ours, theirs, branchName }
    this.mergingBranch = null;

    // Remote origin starts synced at c1
    this.remoteCommits = new Map([['c1', structuredClone(this.commits.get('c1'))]]);
    this.remoteBranches = new Map([['main', 'c1']]);

    this.undoStack = [];
    this.eventLog = [];
    this.history = [];
  }

  snapshot() {
    return {
      nextCommitNum: this.nextCommitNum,
      commits: Array.from(this.commits.entries()).map(([k, v]) => [k, structuredClone(v)]),
      branches: Array.from(this.branches.entries()),
      head: structuredClone(this.head),
      working: structuredClone(this.working),
      staging: structuredClone(this.staging),
      conflicts: Array.from(this.conflicts.entries()).map(([k, v]) => [k, structuredClone(v)]),
      mergingBranch: this.mergingBranch,
      remoteCommits: Array.from(this.remoteCommits.entries()).map(([k, v]) => [k, structuredClone(v)]),
      remoteBranches: Array.from(this.remoteBranches.entries()),
      eventLog: [...this.eventLog],
    };
  }

  pushSnapshot(snap) {
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  restoreSnapshot(snap) {
    this.nextCommitNum = snap.nextCommitNum;
    this.commits = new Map(snap.commits.map(([k, v]) => [k, structuredClone(v)]));
    this.branches = new Map(snap.branches);
    this.head = structuredClone(snap.head);
    this.working = structuredClone(snap.working);
    this.staging = structuredClone(snap.staging);
    this.conflicts = new Map(snap.conflicts.map(([k, v]) => [k, structuredClone(v)]));
    this.mergingBranch = snap.mergingBranch;
    this.remoteCommits = new Map(snap.remoteCommits.map(([k, v]) => [k, structuredClone(v)]));
    this.remoteBranches = new Map(snap.remoteBranches);
    this.eventLog = [...snap.eventLog];
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    this.restoreSnapshot(this.undoStack.pop());
    return true;
  }

  headCommitId() {
    return this.head.type === 'branch' ? this.branches.get(this.head.ref) : this.head.ref;
  }

  headCommit() {
    return this.commits.get(this.headCommitId());
  }

  resolveRef(ref) {
    if (!ref || ref === 'HEAD') return this.headCommitId();
    if (ref === 'HEAD~1' || ref === 'HEAD^') {
      const hc = this.headCommit();
      return hc && hc.parents[0] ? hc.parents[0] : null;
    }
    if (this.branches.has(ref)) return this.branches.get(ref);
    if (ref.startsWith('origin/') && this.remoteBranches.has(ref.slice(7))) {
      return this.remoteBranches.get(ref.slice(7));
    }
    if (this.commits.has(ref)) return ref;
    return null;
  }

  isAncestor(ancestorId, descId) {
    const visited = new Set();
    const stack = [descId];
    while (stack.length) {
      const cur = stack.pop();
      if (cur === ancestorId) return true;
      if (visited.has(cur)) continue;
      visited.add(cur);
      const c = this.commits.get(cur);
      if (c) for (const p of c.parents) stack.push(p);
    }
    return false;
  }

  findCommonAncestor(aId, bId) {
    const ancA = new Set();
    const qA = [aId];
    while (qA.length) {
      const cur = qA.shift();
      if (!cur || ancA.has(cur)) continue;
      ancA.add(cur);
      const c = this.commits.get(cur);
      if (c) for (const p of c.parents) qA.push(p);
    }
    const qB = [bId];
    const seenB = new Set();
    while (qB.length) {
      const cur = qB.shift();
      if (!cur || seenB.has(cur)) continue;
      if (ancA.has(cur)) return cur;
      seenB.add(cur);
      const c = this.commits.get(cur);
      if (c) for (const p of c.parents) qB.push(p);
    }
    return 'c1';
  }

  getStatus() {
    const headFiles = this.headCommit()?.files || {};
    const staged = [];
    const unstaged = [];
    const untracked = [];

    const allNames = new Set([
      ...Object.keys(headFiles),
      ...Object.keys(this.staging),
      ...Object.keys(this.working),
    ]);

    for (const f of Array.from(allNames).sort()) {
      const inH = Object.prototype.hasOwnProperty.call(headFiles, f);
      const inS = Object.prototype.hasOwnProperty.call(this.staging, f);
      const inW = Object.prototype.hasOwnProperty.call(this.working, f);

      if (inS && (!inH || this.staging[f] !== headFiles[f])) {
        staged.push({ file: f, status: inH ? 'modified' : 'new' });
      } else if (inH && !inS) {
        staged.push({ file: f, status: 'deleted' });
      }

      if (inW && !inS && !inH) {
        untracked.push(f);
      } else if (inW && inS && this.working[f] !== this.staging[f]) {
        unstaged.push({ file: f, status: 'modified' });
      } else if (!inW && inS) {
        unstaged.push({ file: f, status: 'deleted' });
      }
    }

    return {
      branch: this.head.type === 'branch' ? this.head.ref : `DETACHED (${this.head.ref})`,
      staged,
      unstaged,
      untracked,
      conflicts: Array.from(this.conflicts.keys()),
    };
  }

  editWorkingFile(filename, newContent) {
    const clean = (filename || '').trim();
    if (!/^[a-zA-Z0-9._-]{1,40}$/.test(clean)) {
      return { ok: false, error: 'Ungueltiger Dateiname (z. B. notiz.txt oder app.js).' };
    }
    const snap = this.snapshot();
    this.working[clean] = newContent;
    this.eventLog.push(`edit:${clean}`);
    this.pushSnapshot(snap);
    return {
      ok: true,
      output: `Datei "${clean}" auf der Werkbank bearbeitet.`,
      coach: `Die Aenderung liegt jetzt im Working Directory (Werkbank). Mit "git add ${clean}" legst du sie in den Versandkarton (Staging).`,
    };
  }

  resolveConflict(filename, choice) {
    const cf = this.conflicts.get(filename);
    if (!cf) return { ok: false, error: `Kein Konflikt fuer "${filename}".` };
    const snap = this.snapshot();
    if (choice === 'ours') this.working[filename] = cf.ours;
    else if (choice === 'theirs') this.working[filename] = cf.theirs;
    else this.working[filename] = `${cf.ours.trimEnd()}\n${cf.theirs.trimEnd()}\n`;

    this.staging[filename] = this.working[filename];
    this.conflicts.delete(filename);
    this.eventLog.push(`resolve_conflict:${filename}`);
    this.pushSnapshot(snap);
    return {
      ok: true,
      output: `Konflikt in "${filename}" geloest (${choice}) und automatisch gestaged!`,
      coach: this.conflicts.size === 0
        ? 'Alle Konflikte geloest! Schliesse den Merge jetzt mit `git commit -m "Konflikt geloest"` ab.'
        : `Noch ${this.conflicts.size} Konflikt(e) offen.`,
    };
  }

  simulateRemoteCommit() {
    const snap = this.snapshot();
    const curRemoteHead = this.remoteBranches.get('main');
    const base = this.remoteCommits.get(curRemoteHead);
    const id = `c${this.nextCommitNum++}`;
    const files = structuredClone(base.files);
    files['team_update.txt'] = 'Aenderung von Teammitglied auf origin/main!\n';
    const commit = {
      id,
      parents: [curRemoteHead],
      message: 'Team-Update auf Remote (origin)',
      files,
      lane: 0,
    };
    this.remoteCommits.set(id, commit);
    this.remoteBranches.set('main', id);
    this.eventLog.push(`remote_ahead:${id}`);
    this.pushSnapshot(snap);
    return {
      ok: true,
      output: `Teammitglied hat Commit ${id} auf origin/main gepusht!`,
      coach: 'Deine Cloud (origin/main) ist jetzt voraus. Hole die Aenderungen mit "git pull"!',
    };
  }

  execute(rawLine) {
    const line = (rawLine || '').trim();
    if (!line) return { ok: true, output: '' };
    this.history.push(line);

    if (line === 'clear') return { ok: true, clear: true, output: '' };
    if (line === 'help') {
      return {
        ok: true,
        output: [
          'Verfuegbare Befehle:',
          '  edit <datei> "<text>"       → Datei auf der Werkbank aendern/anlegen',
          '  git status                  → Zustand von Werkbank & Staging anzeigen',
          '  git add <datei | .>         → Aenderung in den Versandkarton (Staging) legen',
          '  git commit -m "<text>"      → Schnappschuss (Commit) im Tresor sichern',
          '  git log                     → Commit-Verlauf anzeigen',
          '  git branch [name]           → Branches anzeigen oder neuen Branch anlegen',
          '  git switch [-c] <branch>    → Branch wechseln (oder neu erstellen & wechseln)',
          '  git merge <branch>          → Anderen Branch in aktuellen Branch einfuegen',
          '  git rebase <branch>         → Eigene Commits auf neuen Stand umhaengen',
          '  git revert <hash>           → Sicheren Rueckgaengig-Commit erzeugen',
          '  git reset --soft|--hard <r> → Branch-Zeiger zuruecksetzen',
          '  git push / git pull         → Mit Cloud-Remote (origin) abgleichen',
        ].join('\n'),
      };
    }

    // Helper: edit <file> "<content>"
    const editM = line.match(/^edit\s+([^\s]+)\s+["']([\s\S]+)["']$/);
    if (editM) {
      return this.editWorkingFile(editM[1], editM[2].replace(/\\n/g, '\n') + '\n');
    }

    const tokens = line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cleanTok = (t) => ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) ? t.slice(1, -1) : t);

    if (tokens[0] !== 'git') {
      return {
        ok: false,
        error: `Befehl "${tokens[0]}" nicht erkannt.`,
        coach: 'Starte Befehle mit "git ..." (z. B. git status, git add .) oder nutze edit datei.txt "Inhalt".',
      };
    }

    const sub = tokens[1];
    const args = tokens.slice(2).map(cleanTok);

    switch (sub) {
      case 'init':
        return {
          ok: true,
          output: 'Repository ist bereits initialisiert (.git vorhanden).',
          coach: 'Dein lokales Repository startet bereit auf Branch "main" mit Commit c1.',
        };

      case 'status': {
        const st = this.getStatus();
        const lines = [`Auf Branch ${st.branch}`];
        if (st.conflicts.length) {
          lines.push(`⚠ Merge-Konflikte: ${st.conflicts.join(', ')}`);
        }
        if (st.staged.length) {
          lines.push('Zum Commit vorgemerkt (Staging / Karton):');
          for (const s of st.staged) lines.push(`  + ${s.status}: ${s.file}`);
        }
        if (st.unstaged.length) {
          lines.push('Geaendert, aber nicht vorgemerkt (Werkbank):');
          for (const u of st.unstaged) lines.push(`  * ${u.status}: ${u.file}`);
        }
        if (st.untracked.length) {
          lines.push('Unbeobachtete neue Dateien (Werkbank):');
          for (const u of st.untracked) lines.push(`  ? ${u}`);
        }
        if (!st.staged.length && !st.unstaged.length && !st.untracked.length && !st.conflicts.length) {
          lines.push('Nichts zu committen, Arbeitsverzeichnis unveraendert.');
        }
        this.eventLog.push('git:status');
        return { ok: true, output: lines.join('\n') };
      }

      case 'log': {
        const lines = [];
        const seen = new Set();
        const q = [this.headCommitId()];
        while (q.length) {
          const id = q.shift();
          if (!id || seen.has(id)) continue;
          seen.add(id);
          const c = this.commits.get(id);
          if (!c) continue;
          const refs = [];
          if (this.headCommitId() === id) refs.push(this.head.type === 'branch' ? `HEAD -> ${this.head.ref}` : 'HEAD');
          for (const [b, bid] of this.branches.entries()) {
            if (bid === id && !(this.head.type === 'branch' && this.head.ref === b)) refs.push(b);
          }
          const refStr = refs.length ? ` (${refs.join(', ')})` : '';
          lines.push(`* ${c.id}${refStr} - ${c.message}`);
          for (const p of c.parents) q.push(p);
        }
        return { ok: true, output: lines.join('\n') };
      }

      case 'add': {
        if (args.length === 0) {
          return { ok: false, error: 'git add: Dateiname oder "." fehlt.', coach: 'Beispiel: git add app.js oder git add .' };
        }
        const snap = this.snapshot();
        const targets = args[0] === '.' || args[0] === '-A'
          ? Array.from(new Set([...Object.keys(this.working), ...Object.keys(this.staging)]))
          : args;
        let added = 0;
        for (const f of targets) {
          if (this.conflicts.has(f)) this.conflicts.delete(f);
          if (Object.prototype.hasOwnProperty.call(this.working, f)) {
            this.staging[f] = this.working[f];
            added++;
          } else if (Object.prototype.hasOwnProperty.call(this.staging, f)) {
            delete this.staging[f];
            added++;
          } else {
            this.restoreSnapshot(snap);
            return { ok: false, error: `Datei "${f}" existiert nicht auf der Werkbank.` };
          }
        }
        this.eventLog.push(`git:add:${added}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `${added} Datei(en) in die Staging Area gelegt.`,
          coach: 'Die Aenderungen liegen jetzt im Versandkarton (Staging). Mit git commit -m "Nachricht" machst du den Schnappschuss!',
        };
      }

      case 'commit': {
        if (this.conflicts.size > 0) {
          return {
            ok: false,
            error: `Commit blockiert: Noch offene Merge-Konflikte in ${Array.from(this.conflicts.keys()).join(', ')}.`,
            coach: 'Loese zuerst den Konflikt im visuellen Konflikt-Loeser rechts (oder mit git add), dann erneut committen!',
          };
        }
        const mIdx = args.indexOf('-m');
        const msg = mIdx >= 0 ? args[mIdx + 1] : '';
        if (!msg) {
          return {
            ok: false,
            error: 'git commit benoetigt eine Nachricht: git commit -m "Beschreibung"',
            coach: 'Jeder Schnappschuss braucht eine kurze Beschreibung, z. B.: git commit -m "Login eingebaut"',
          };
        }
        const st = this.getStatus();
        if (st.staged.length === 0 && !this.mergingBranch) {
          return {
            ok: false,
            error: 'Nichts in der Staging Area zum Committen!',
            coach: 'Wichtiges Git-Prinzip: Nur vorgemerkte Dateien im Karton werden committet. Nutze zuerst "git add <datei>" oder "git add ."!',
          };
        }
        const snap = this.snapshot();
        const curHead = this.headCommitId();
        const parents = this.mergingBranch
          ? [curHead, this.branches.get(this.mergingBranch)]
          : [curHead];
        const curLane = this.head.type === 'branch' && this.head.ref === 'main' ? 0 : (this.headCommit()?.lane || 1);
        const id = `c${this.nextCommitNum++}`;
        this.commits.set(id, {
          id,
          parents,
          message: msg,
          files: structuredClone(this.staging),
          lane: curLane,
        });
        if (this.head.type === 'branch') {
          this.branches.set(this.head.ref, id);
        } else {
          this.head.ref = id;
        }
        const wasMergeConflict = Boolean(this.mergingBranch);
        this.mergingBranch = null;
        this.eventLog.push(wasMergeConflict ? `git:merge_commit:${id}` : `git:commit:${id}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `[${this.head.ref} ${id}] ${msg}`,
          coach: wasMergeConflict
            ? `Merge-Commit ${id} erstellt (verbindet beide Eltern-Branches im Graph)!`
            : `Neuer Schnappschuss ${id} im Tresor gespeichert! Schau rechts in den Commit-Graph.`,
        };
      }

      case 'branch': {
        if (args.length === 0) {
          const out = Array.from(this.branches.keys())
            .map((b) => (this.head.type === 'branch' && this.head.ref === b ? `* ${b}` : `  ${b}`))
            .join('\n');
          return { ok: true, output: out };
        }
        const name = args[0];
        if (!/^[a-zA-Z0-9._/-]{1,32}$/.test(name)) {
          return { ok: false, error: `Ungueltiger Branch-Name "${name}".` };
        }
        if (this.branches.has(name)) {
          return { ok: false, error: `Branch "${name}" existiert bereits.` };
        }
        const snap = this.snapshot();
        this.branches.set(name, this.headCommitId());
        this.eventLog.push(`git:branch:${name}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Branch "${name}" bei Commit ${this.headCommitId()} angelegt.`,
          coach: `Du bist aber noch auf "${this.head.ref}". Wechsle mit "git switch ${name}" auf den neuen Branch!`,
        };
      }

      case 'switch':
      case 'checkout': {
        const createFlag = args[0] === '-c' || args[0] === '-b';
        const target = createFlag ? args[1] : args[0];
        if (!target) {
          return { ok: false, error: `git ${sub}: Ziel-Branch fehlt.`, coach: 'Beispiel: git switch -c feature-login oder git switch main' };
        }
        if (this.conflicts.size > 0) {
          return { ok: false, error: 'Wechsel blockiert: Loese zuerst deine offenen Merge-Konflikte.' };
        }
        const snap = this.snapshot();
        if (createFlag) {
          if (this.branches.has(target)) {
            return { ok: false, error: `Branch "${target}" existiert bereits.` };
          }
          const curId = this.headCommitId();
          this.branches.set(target, curId);
          // Give new feature branch its own visual lane when next commit is created
          const curC = this.commits.get(curId);
          if (curC && target !== 'main') {
            this.head = { type: 'branch', ref: target };
          } else {
            this.head = { type: 'branch', ref: target };
          }
          this.eventLog.push(`git:switch_create:${target}`);
          this.pushSnapshot(snap);
          return {
            ok: true,
            output: `Neuer Branch "${target}" erstellt und darauf gewechselt.`,
            coach: `Der HEAD-Magnet klebt jetzt an "${target}"! Neue Commits verzweigen ab hier sicher von main.`,
          };
        }

        if (this.branches.has(target)) {
          const cid = this.branches.get(target);
          this.head = { type: 'branch', ref: target };
          const snapFiles = structuredClone(this.commits.get(cid).files);
          this.working = structuredClone(snapFiles);
          this.staging = structuredClone(snapFiles);
          this.eventLog.push(`git:switch:${target}`);
          this.pushSnapshot(snap);
          return {
            ok: true,
            output: `Gewechselt zu Branch "${target}" (Commit ${cid}).`,
            coach: 'Schau auf die Werkbank: Deine Dateien wurden automatisch auf den Stand dieses Branches umgeschaltet!',
          };
        }

        if (this.commits.has(target)) {
          this.head = { type: 'detached', ref: target };
          const snapFiles = structuredClone(this.commits.get(target).files);
          this.working = structuredClone(snapFiles);
          this.staging = structuredClone(snapFiles);
          this.eventLog.push(`git:detached:${target}`);
          this.pushSnapshot(snap);
          return {
            ok: true,
            output: `Hinweis: Du bist im "Detached HEAD"-Zustand auf Commit ${target}.`,
            coach: 'HEAD zeigt direkt auf einen alten Commit statt auf einen Branch. Mit "git switch main" kommst du jederzeit sicher zurueck!',
          };
        }

        return { ok: false, error: `Branch oder Commit "${target}" nicht gefunden.` };
      }

      case 'merge': {
        const srcBranch = args[0];
        if (!srcBranch || !this.branches.has(srcBranch)) {
          return { ok: false, error: `Branch "${srcBranch || ''}" existiert nicht.` };
        }
        if (this.head.type !== 'branch') {
          return { ok: false, error: 'Merge nur auf einem Branch moeglich (nicht im Detached HEAD).' };
        }
        const curBranch = this.head.ref;
        if (curBranch === srcBranch) {
          return { ok: false, error: 'Du kannst einen Branch nicht mit sich selbst mergen.' };
        }
        const curId = this.branches.get(curBranch);
        const srcId = this.branches.get(srcBranch);
        if (this.isAncestor(srcId, curId)) {
          return { ok: true, output: 'Bereits aktuell (Already up to date).' };
        }

        const snap = this.snapshot();
        // Fast-forward merge
        if (this.isAncestor(curId, srcId)) {
          this.branches.set(curBranch, srcId);
          const files = structuredClone(this.commits.get(srcId).files);
          this.working = structuredClone(files);
          this.staging = structuredClone(files);
          this.eventLog.push(`git:merge_ff:${srcBranch}`);
          this.pushSnapshot(snap);
          return {
            ok: true,
            output: `Fast-Forward Merge: "${curBranch}" wurde einfach auf ${srcId} vorgerueckt!`,
            coach: 'Da auf main keine eigenen Commits dazwischenkamen, musste Git keinen neuen Merge-Commit bauen – der Zeiger rutscht einfach vor!',
          };
        }

        // 3-Way Merge
        const baseId = this.findCommonAncestor(curId, srcId);
        const baseFiles = this.commits.get(baseId).files;
        const oursFiles = this.commits.get(curId).files;
        const theirsFiles = this.commits.get(srcId).files;

        const allKeys = new Set([
          ...Object.keys(baseFiles),
          ...Object.keys(oursFiles),
          ...Object.keys(theirsFiles),
        ]);
        const merged = {};
        const newConflicts = new Map();

        for (const f of allKeys) {
          const b = baseFiles[f];
          const o = oursFiles[f];
          const t = theirsFiles[f];
          if (o === t) {
            if (o !== undefined) merged[f] = o;
          } else if (o === b) {
            if (t !== undefined) merged[f] = t;
          } else if (t === b) {
            if (o !== undefined) merged[f] = o;
          } else {
            // Real conflict!
            const oText = o || '';
            const tText = t || '';
            merged[f] = `<<<<<<< ${curBranch}\n${oText.trimEnd()}\n=======\n${tText.trimEnd()}\n>>>>>>> ${srcBranch}\n`;
            newConflicts.set(f, { ours: oText, theirs: tText, branchName: srcBranch });
          }
        }

        if (newConflicts.size > 0) {
          this.working = structuredClone(merged);
          // Stage all conflict-free merged files; keep ours for conflicting files until resolved
          const nextStaging = {};
          for (const [f, content] of Object.entries(merged)) {
            nextStaging[f] = newConflicts.has(f) ? oursFiles[f] : content;
          }
          this.staging = nextStaging;
          this.conflicts = newConflicts;
          this.mergingBranch = srcBranch;
          this.eventLog.push(`git:conflict:${srcBranch}`);
          this.pushSnapshot(snap);
          return {
            ok: false,
            error: `KONFLIKT in ${Array.from(newConflicts.keys()).join(', ')}! Automatischer Merge gestoppt.`,
            coach: 'Keine Panik – ein Merge-Konflikt ist ganz normal! Beide Branches haben dieselbe Datei veraendert. Nutze den visuellen Konflikt-Loeser rechts und schliesse mit git commit ab.',
          };
        }

        const id = `c${this.nextCommitNum++}`;
        this.commits.set(id, {
          id,
          parents: [curId, srcId],
          message: `Merge branch '${srcBranch}' into ${curBranch}`,
          files: structuredClone(merged),
          lane: curBranch === 'main' ? 0 : 1,
        });
        this.branches.set(curBranch, id);
        this.working = structuredClone(merged);
        this.staging = structuredClone(merged);
        this.eventLog.push(`git:merge_3way:${srcBranch}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `3-Way-Merge erfolgreich! Neuer Merge-Commit ${id} verbindet ${curId} und ${srcId}.`,
          coach: 'Schau rechts in den Graph: Der neue Commit hat ZWEI Elternpfeile – beide Entwicklungsstraenge wurden sauber vereint!',
        };
      }

      case 'rebase': {
        const ontoBranch = args[0];
        if (!ontoBranch || !this.branches.has(ontoBranch) || this.head.type !== 'branch') {
          return { ok: false, error: `git rebase: Ziel-Branch "${ontoBranch || ''}" ungueltig.` };
        }
        const curBranch = this.head.ref;
        const curId = this.branches.get(curBranch);
        const ontoId = this.branches.get(ontoBranch);
        if (this.isAncestor(ontoId, curId)) return { ok: true, output: 'Branch ist bereits aktuell.' };
        const baseId = this.findCommonAncestor(curId, ontoId);
        // Collect linear commits from baseId..curId
        const toReplay = [];
        let p = curId;
        while (p && p !== baseId) {
          const c = this.commits.get(p);
          if (!c) break;
          toReplay.unshift(c);
          p = c.parents[0];
        }
        const snap = this.snapshot();
        let newParent = ontoId;
        let curFiles = structuredClone(this.commits.get(ontoId).files);
        for (const orig of toReplay) {
          const origParentFiles = orig.parents[0] ? this.commits.get(orig.parents[0]).files : {};
          const keys = new Set([...Object.keys(origParentFiles), ...Object.keys(orig.files)]);
          for (const f of keys) {
            const b = origParentFiles[f];
            const cVal = orig.files[f];
            const tVal = curFiles[f];
            if (cVal === b) continue; // unchanged in replayed commit
            if (tVal !== b && tVal !== cVal) {
              this.restoreSnapshot(snap);
              return {
                ok: false,
                error: `Rebase-Konflikt in "${f}" beim Umhaengen von ${orig.id} auf ${ontoId}! Rebase sauber abgebrochen.`,
                coach: `Beide Branches haben "${f}" unterschiedlich geaendert. Nutze fuer Konflikte am besten "git merge ${ontoBranch}" mit dem visuellen Konflikt-Loeser!`,
              };
            }
            if (cVal === undefined) delete curFiles[f];
            else curFiles[f] = cVal;
          }
          const nid = `c${this.nextCommitNum++}`;
          this.commits.set(nid, {
            id: nid,
            parents: [newParent],
            message: `${orig.message} (rebased)`,
            files: structuredClone(curFiles),
            lane: curBranch === 'main' ? 0 : 1,
          });
          newParent = nid;
        }
        this.branches.set(curBranch, newParent);
        this.working = structuredClone(curFiles);
        this.staging = structuredClone(curFiles);
        this.eventLog.push(`git:rebase:${ontoBranch}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Rebase erfolgreich: ${toReplay.length} Commit(s) von "${curBranch}" wurden neu auf ${ontoId} aufgehaengt.`,
          coach: 'Rebase erzeugt NEUE Commits mit gerader Historie – nutze es nur auf eigenen, noch nicht gepushten Branches!',
        };
      }

      case 'revert': {
        const ref = args[0] || 'HEAD';
        const cid = this.resolveRef(ref);
        const target = cid ? this.commits.get(cid) : null;
        if (!target || target.parents.length === 0) {
          return { ok: false, error: `Commit "${ref}" kann nicht reverted werden.` };
        }
        const snap = this.snapshot();
        const prevFiles = structuredClone(this.commits.get(target.parents[0]).files);
        const id = `c${this.nextCommitNum++}`;
        const curId = this.headCommitId();
        this.commits.set(id, {
          id,
          parents: [curId],
          message: `Revert "${target.message}"`,
          files: prevFiles,
          lane: this.head.type === 'branch' && this.head.ref === 'main' ? 0 : 1,
        });
        if (this.head.type === 'branch') this.branches.set(this.head.ref, id);
        else this.head.ref = id;
        this.working = structuredClone(prevFiles);
        this.staging = structuredClone(prevFiles);
        this.eventLog.push(`git:revert:${cid}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Sicherer Revert-Commit ${id} erstellt (macht ${cid} rueckgaengig, ohne Geschichte zu loeschen).`,
          coach: 'Profi-Tipp: "git revert" ist im Team viel sicherer als "git reset --hard", weil die Historie erhalten bleibt!',
        };
      }

      case 'reset': {
        const mode = args.includes('--hard') ? 'hard' : 'soft';
        const ref = args.find((a) => !a.startsWith('-')) || 'HEAD';
        const cid = this.resolveRef(ref);
        if (!cid || !this.commits.has(cid)) {
          return { ok: false, error: `Ziel-Commit "${ref}" nicht gefunden.` };
        }
        const snap = this.snapshot();
        if (this.head.type === 'branch') this.branches.set(this.head.ref, cid);
        else this.head.ref = cid;
        if (mode === 'hard') {
          const f = structuredClone(this.commits.get(cid).files);
          this.working = structuredClone(f);
          this.staging = structuredClone(f);
        }
        this.eventLog.push(`git:reset_${mode}:${cid}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `git reset --${mode} auf Commit ${cid} ausgefuehrt.`,
          coach: mode === 'hard'
            ? 'Mit --hard wurden Zeiger, Staging UND Werkbank zurueckgesetzt (Undo rettet dich hier jederzeit!).'
            : 'Mit --soft wanderte nur der Branch-Zeiger zurueck – deine Dateien auf der Werkbank blieben erhalten!',
        };
      }

      case 'push': {
        if (this.head.type !== 'branch') {
          return { ok: false, error: 'Push im Detached HEAD nicht moeglich.' };
        }
        const b = this.head.ref;
        const localId = this.branches.get(b);
        const remoteId = this.remoteBranches.get(b);
        if (remoteId && !this.isAncestor(remoteId, localId)) {
          return {
            ok: false,
            error: `Push abgelehnt (non-fast-forward): origin/${b} (${remoteId}) hat neuere Commits!`,
            coach: 'Jemand im Team war schneller. Hole zuerst die neuen Commits mit "git pull", dann erneut "git push"!',
          };
        }
        const snap = this.snapshot();
        for (const [k, v] of this.commits.entries()) {
          if (!this.remoteCommits.has(k)) this.remoteCommits.set(k, structuredClone(v));
        }
        this.remoteBranches.set(b, localId);
        this.eventLog.push(`git:push:${b}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Erfolgreich gepusht: ${b} → origin/${b} (${localId}).`,
          coach: 'Dein lokaler Stand ist jetzt sicher in der Cloud (origin) synchronisiert!',
        };
      }

      case 'pull': {
        if (this.head.type !== 'branch') {
          return { ok: false, error: 'Pull im Detached HEAD nicht moeglich.' };
        }
        const b = this.head.ref;
        const remoteId = this.remoteBranches.get(b);
        if (!remoteId) {
          return { ok: false, error: `Auf origin gibt es noch keinen Branch "${b}".` };
        }
        const localId = this.branches.get(b);
        if (localId === remoteId) {
          return { ok: true, output: 'Bereits auf dem neuesten Stand mit origin.' };
        }
        const snap = this.snapshot();
        for (const [k, v] of this.remoteCommits.entries()) {
          if (!this.commits.has(k)) this.commits.set(k, structuredClone(v));
        }
        if (this.isAncestor(localId, remoteId)) {
          this.branches.set(b, remoteId);
          const f = structuredClone(this.commits.get(remoteId).files);
          this.working = structuredClone(f);
          this.staging = structuredClone(f);
        } else {
          // Create merge commit bringing remote into local
          const merged = {
            ...this.commits.get(localId).files,
            ...this.commits.get(remoteId).files,
          };
          const nid = `c${this.nextCommitNum++}`;
          this.commits.set(nid, {
            id: nid,
            parents: [localId, remoteId],
            message: `Merge origin/${b} into ${b}`,
            files: merged,
            lane: b === 'main' ? 0 : 1,
          });
          this.branches.set(b, nid);
          this.working = structuredClone(merged);
          this.staging = structuredClone(merged);
        }
        this.eventLog.push(`git:pull:${b}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `git pull abgeschlossen: Neuer Stand von origin/${b} uebernommen!`,
          coach: 'Deine lokale Werkbank und der Tresor enthalten jetzt auch die Team-Aenderungen aus der Cloud.',
        };
      }

      default:
        return {
          ok: false,
          error: `git: Unbekannter Unterbefehl "${sub || ''}".`,
          coach: 'Tippe "help" fuer alle unterstuetzten Git-Befehle.',
        };
    }
  }
}
