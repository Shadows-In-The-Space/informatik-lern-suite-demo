import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ProgressStore } from '../shared/quest_tracker.js';
import { formatModePermissions, formatModeString, buildLslAnatomy } from '../trainers/permissions/js/mode/format.js';
import { parseChmod, applyMode } from '../trainers/permissions/js/mode/chmod.js';
import { parseUmask, creationMode } from '../trainers/permissions/js/mode/umask.js';
import { checkAccess } from '../trainers/permissions/js/access/evaluator.js';
import { createCourseWorld, findInodeBySimplePath, addPathNode } from '../trainers/permissions/js/model/world.js';
import { getUserByName } from '../trainers/permissions/js/model/types.js';
import { createInitialState, dispatch } from '../trainers/permissions/js/session/store.js';
import { runCommand } from '../trainers/permissions/js/terminal/shell.js';
import { QUESTS, getQuestById } from '../trainers/permissions/js/course/quests.js';
import { PERMISSIONS_GLOSSARY, PERMISSIONS_TOUR_STEPS } from '../trainers/permissions/js/tour.js';
import {
  findExternalUrls,
  validateFlashcards,
  validateMarkdownSheet,
  validateMindmap,
  validateQuiz,
} from '../shared/media_validator.js';

// 1. Mode & umask engine (all 4096 modes + GNU chmod parity)
for (let m = 0; m <= 0o7777; m += 1) {
  const s = formatModePermissions(m);
  assert.equal(s.length, 9);
}
assert.equal(formatModeString('-', 0o4755), '-rwsr-xr-x');
assert.equal(formatModeString('d', 0o2775), 'drwxrwsr-x');
assert.equal(formatModeString('d', 0o1777), 'drwxrwxrwt');
assert.equal(parseChmod('0788').ok, false);
assert.equal(parseChmod('').ok, false);
assert.equal(applyMode(parseChmod('=r').spec, { type: '-', mode: 0o777 }, 0o022), 0o444);
assert.equal(applyMode(parseChmod('a-x,a+X').spec, { type: '-', mode: 0o755 }, 0o022), 0o644);
assert.equal(applyMode(parseChmod('0755').spec, { type: 'd', mode: 0o2775 }, 0o022), 0o2755);
assert.equal(applyMode(parseChmod('g=rx').spec, { type: 'd', mode: 0o2775 }, 0o022), 0o2755);
assert.equal(applyMode(parseChmod('g-s').spec, { type: 'd', mode: 0o2775 }, 0o022), 0o0775);
assert.equal(parseUmask('').ok, false);
assert.equal(creationMode(0o666, 0o111, { isDir: false }).finalMode, 0o666);
assert.equal(creationMode(0o777, 0o111, { isDir: true }).finalMode, 0o666);

// 2. POSIX access rules (Owner-trap 0044, dir r vs x, Sticky, SUID Binary vs Script, ELOOP, "." & "..")
const w = createCourseWorld();
const anna = getUserByName(w, 'anna');
const ben = getUserByName(w, 'ben');
const gast = getUserByName(w, 'gast');
const root = getUserByName(w, 'root');

findInodeBySimplePath(w, '/srv/projekt/entwurf.txt').mode = 0o0044;
assert.equal(checkAccess(w, anna, 'read', '/srv/projekt/entwurf.txt').allowed, false);
assert.equal(checkAccess(w, ben, 'read', '/srv/projekt/entwurf.txt').allowed, true);

findInodeBySimplePath(w, '/srv/freigabe').mode = 0o2774;
assert.equal(checkAccess(w, gast, 'list', '/srv/freigabe/.').allowed, false);
assert.equal(checkAccess(w, gast, 'read', '/srv/freigabe/ausgabe.txt').allowed, false);
findInodeBySimplePath(w, '/srv/freigabe').mode = 0o2771;
assert.equal(checkAccess(w, gast, 'list', '/srv/freigabe').allowed, false);
assert.equal(checkAccess(w, gast, 'read', '/srv/freigabe/ausgabe.txt').allowed, true);

// Sticky bit & deleting 0444 file
findInodeBySimplePath(w, '/tmp/anna-cache.tmp').mode = 0o0444;
findInodeBySimplePath(w, '/tmp').mode = 0o0777;
assert.equal(checkAccess(w, ben, 'delete', '/tmp/anna-cache.tmp').allowed, true);
findInodeBySimplePath(w, '/tmp').mode = 0o1777;
assert.equal(checkAccess(w, ben, 'delete', '/tmp/anna-cache.tmp').allowed, false);
assert.equal(checkAccess(w, anna, 'delete', '/tmp/anna-cache.tmp').allowed, true);

// SUID ignored on #! script, active on ELF binary
findInodeBySimplePath(w, '/opt/scripts/backup.sh').mode = 0o4750;
assert.equal(checkAccess(w, anna, 'execute', '/opt/scripts/backup.sh').effectiveUser, 'anna');
assert.equal(checkAccess(w, anna, 'execute', '/usr/bin/passwd').effectiveUser, 'root');
assert.equal(checkAccess(w, root, 'execute', '/home/anna/.ssh/id_ed25519').allowed, false);

// Prototype safety & ELOOP
findInodeBySimplePath(w, '/srv/freigabe').mode = 0o2775;
assert.equal(checkAccess(w, gast, 'read', '/srv/freigabe/toString').errno, 'ENOENT');
const freigabe = findInodeBySimplePath(w, '/srv/freigabe');
addPathNode(w, freigabe.id, 'la', { type: 'l', ownerUid: 0, groupGid: 0, mode: 0o777, target: 'lb' });
addPathNode(w, freigabe.id, 'lb', { type: 'l', ownerUid: 0, groupGid: 0, mode: 0o777, target: 'la' });
assert.equal(checkAccess(w, gast, 'read', '/srv/freigabe/la').errno, 'ELOOP');

// 3. Session, Terminal, Undo, Trailing Slash & chown(2)
let st = createInitialState({ activeUid: 0, cwd: '/srv/freigabe' });
assert.equal(runCommand(st, 'rm ausgabe.txt/').result.ok, false);
assert.equal(runCommand(st, 'touch neu/').result.ok, false);
assert.equal(runCommand(st, 'chmod 644 ausgabe.txt extra.txt').result.ok, false);
const lslLink = runCommand(st, 'ls -l aktuell.txt');
assert.equal(lslLink.result.ok, true);
assert.match(lslLink.result.output, /^lrwxrwxrwx/);
const chRes = dispatch(st, { type: 'CHMOD', path: '/srv/projekt', modeText: 'g-x' });
assert.equal(chRes.result.ok, true);
const undoRes = dispatch(chRes.state, { type: 'UNDO' });
assert.equal(findInodeBySimplePath(undoRes.state.world, '/srv/projekt').mode, 0o2770);
assert.ok(buildLslAnatomy(w, findInodeBySimplePath(w, '/usr/bin/passwd'), 'passwd').chars.length === 10);

// 4. All 10 Quests: AGENTS.md contract (`goal` & `check`), start unsolved, solvable, anti-777 & anti-0000 verified
assert.equal(QUESTS.length, 10);
for (const q of QUESTS) {
  assert.equal(typeof q.goal, 'string', `Quest ${q.id} must expose goal string`);
  assert.equal(typeof q.check, 'function', `Quest ${q.id} must expose check(state)`);
  assert.ok(q.ticketId && q.reporter && q.story && q.nudge && q.debrief, `Quest ${q.id} missing gamification metadata`);
  assert.ok(Number.isFinite(q.baseXp) && q.baseXp >= 80, `Quest ${q.id} invalid baseXp`);
  const qs = createInitialState({ ...q.setup(), questId: q.id });
  assert.equal(q.check(qs, {}), false, `Quest ${q.id} must start unsolved`);
}
// Quest 1
assert.equal(
  getQuestById(1).evaluate(createInitialState(getQuestById(1).setup()), {
    inspectedFields: new Set(['char:1', 'char:4']),
    simulated: new Set(['ben:write:/srv/projekt/entwurf.txt', 'gast:read:/srv/projekt/entwurf.txt']),
  }).passed,
  true
);
// Quest 2 & 3 reject 777
assert.equal(getQuestById(2).evaluate(runCommand(createInitialState(getQuestById(2).setup()), 'chmod 777 id_ed25519').state).passed, false);
assert.equal(getQuestById(2).evaluate(runCommand(createInitialState(getQuestById(2).setup()), 'chmod 600 id_ed25519').state).passed, true);
assert.equal(getQuestById(3).evaluate(runCommand(createInitialState(getQuestById(3).setup()), 'chmod g+w entwurf.txt').state).passed, true);
// Quest 4..10
assert.equal(getQuestById(4).evaluate(runCommand(createInitialState(getQuestById(4).setup()), 'chown anna:devs entwurf.txt').state).passed, true);
assert.equal(getQuestById(5).evaluate(runCommand(createInitialState(getQuestById(5).setup()), 'chmod o+x /srv/freigabe').state).passed, true);
assert.equal(getQuestById(6).evaluate(runCommand(createInitialState(getQuestById(6).setup()), 'chmod 660 entwurf.txt').state).passed, true);
let q7s = createInitialState(getQuestById(7).setup());
q7s = runCommand(q7s, 'chmod 2775 /srv/freigabe').state;
q7s = runCommand(q7s, 'su ben').state;
q7s = runCommand(q7s, 'umask 0000').state;
q7s = runCommand(q7s, 'touch /srv/freigabe/bad.txt').state;
assert.equal(getQuestById(7).evaluate(q7s).passed, false);
q7s = runCommand(q7s, 'umask 0002').state;
q7s = runCommand(q7s, 'touch /srv/freigabe/ok.txt').state;
assert.equal(getQuestById(7).evaluate(q7s).passed, true);
assert.equal(getQuestById(8).evaluate(runCommand(createInitialState(getQuestById(8).setup()), 'chmod +t /tmp').state).passed, true);
let q9s = createInitialState(getQuestById(9).setup());
q9s = runCommand(q9s, 'umask 0007').state;
q9s = runCommand(q9s, 'touch plan.txt').state;
q9s = runCommand(q9s, 'mkdir archiv').state;
assert.equal(getQuestById(9).evaluate(q9s).passed, true);
let q10s = createInitialState(getQuestById(10).setup());
q10s = runCommand(q10s, 'chmod 600 /home/anna/.ssh/id_ed25519').state;
q10s = runCommand(q10s, 'chmod 2770 /srv/projekt').state;
q10s = runCommand(q10s, 'chown root:root /var/www/html/index.html').state;
q10s = runCommand(q10s, 'chmod 1777 /tmp').state;
assert.equal(getQuestById(10).evaluate(q10s).passed, true);

// 5. Tour (9 ELI5 steps) & Glossary (12 entries) & DOM ID Integrity
assert.equal(PERMISSIONS_TOUR_STEPS.length, 9);
assert.equal(PERMISSIONS_GLOSSARY.length, 12);
for (const g of PERMISSIONS_GLOSSARY) {
  assert.ok(g.id && g.term && g.badge && g.simple && g.analogy && g.inApp, `Glossary ${g.id} incomplete`);
}
const htmlText = fs.readFileSync(new URL('../trainers/permissions/index.html', import.meta.url), 'utf8');
const appText = fs.readFileSync(new URL('../trainers/permissions/js/app.js', import.meta.url), 'utf8');
for (const step of PERMISSIONS_TOUR_STEPS) {
  assert.ok(step.id && step.title && step.explanation && step.targetSelector);
  if (step.demoKey) {
    assert.ok(appText.includes(`'${step.demoKey}'`), `Tour demoKey "${step.demoKey}" missing in app.js`);
  }
  if (step.targetSelector.startsWith('#')) {
    const id = step.targetSelector.slice(1);
    assert.ok(htmlText.includes(`id="${id}"`), `Tour spotlight target ${step.targetSelector} missing in index.html`);
  }
}
// Every getElementById(...) in app.js must exist in index.html
for (const m of appText.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)) {
  assert.ok(htmlText.includes(`id="${m[1]}"`), `Missing DOM ID "${m[1]}" in permissions/index.html`);
}

// 6. Media Validator (positive + negative security cases)
assert.equal(validateFlashcards({ cards: [{ front: 'A', back: 'B' }] }).ok, true);
assert.equal(validateFlashcards({ cards: [{ front: '', back: 'B' }] }).ok, false);
assert.equal(validateQuiz({ questions: [{ question: 'Q?', answerOptions: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }] }] }).ok, true);
assert.equal(validateQuiz({ questions: [{ question: 'Q?', answerOptions: [{ text: 'A', isCorrect: false }, { text: 'B', isCorrect: false }] }] }).ok, false);
assert.equal(validateMindmap({ name: 'Root', children: [{ name: 'A' }] }).ok, true);
assert.equal(validateMindmap({ name: '' }).ok, false);
// Too deep mindmap rejected
let deep = { name: 'L0' };
let cur = deep;
for (let i = 1; i <= 10; i += 1) {
  cur.children = [{ name: `L${i}` }];
  cur = cur.children[0];
}
assert.equal(validateMindmap(deep).ok, false);
assert.equal(validateMarkdownSheet('Hallo Welt ohne externe Links, laenger als 20 Zeichen.').ok, true);
assert.equal(validateMarkdownSheet('Siehe https://evil.example/track.png fuer mehr Infos.').ok, false);
assert.equal(findExternalUrls('http://127.0.0.1:8760/ok').length, 0);

// 7. ProgressStore string-ID roundtrip, hub reset + atomic markQuestDone without resurrecting old quests
const mem = new Map();
const fakeStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const ps = new ProgressStore(fakeStorage);
ps.setCompleted('permissions', ['p1', 'p2', 'p2']);
assert.deepEqual(ps.getCompleted('permissions'), ['p1', 'p2']);
ps.resetAll();
assert.deepEqual(ps.getCompleted('permissions'), []);
// Next completion after Hub reset adds ONLY the newly completed quest (p3), never resurrects p1/p2!
ps.markQuestDone('permissions', 'p3');
assert.deepEqual(ps.getCompleted('permissions'), ['p3']);
// Concurrent completion from another tab (p4) is preserved when marking p5!
ps.markQuestDone('permissions', 'p4');
ps.markQuestDone('permissions', 'p5');
assert.deepEqual(ps.getCompleted('permissions'), ['p3', 'p4', 'p5']);

// 8. ALL 7 Offline NotebookLM Media files are strictly mandatory, non-empty, and schema-valid!
const mediaDir = new URL('../trainers/permissions/media/', import.meta.url);
const expectedMedia = [
  'mindmap.json',
  'flashcards.json',
  'quiz.json',
  'infoblatt_rechte.md',
  'infoblatt_poster.png',
  'podcast.m4a',
  'erklaervideo.mp4',
];
for (const file of expectedMedia) {
  const fileUrl = new URL(file, mediaDir);
  assert.equal(fs.existsSync(fileUrl), true, `Pflicht-Medium fehlt: ${file}`);
  assert.ok(fs.statSync(fileUrl).size > 0, `Media file ${file} must not be empty`);
}
const mmJson = JSON.parse(fs.readFileSync(new URL('mindmap.json', mediaDir), 'utf8'));
assert.equal(validateMindmap(mmJson).ok, true, 'mindmap.json must pass schema validation');
const fcJson = JSON.parse(fs.readFileSync(new URL('flashcards.json', mediaDir), 'utf8'));
assert.equal(validateFlashcards(fcJson).ok, true, 'flashcards.json must pass schema validation');
const qzJson = JSON.parse(fs.readFileSync(new URL('quiz.json', mediaDir), 'utf8'));
assert.equal(validateQuiz(qzJson).ok, true, 'quiz.json must pass schema validation');
const mdText = fs.readFileSync(new URL('infoblatt_rechte.md', mediaDir), 'utf8');
assert.equal(validateMarkdownSheet(mdText).ok, true, 'infoblatt_rechte.md must have 0 external URLs');
// Verify no external URLs inside quiz/flashcards/mindmap JSON either
assert.equal(findExternalUrls(JSON.stringify(mmJson)).length, 0, 'mindmap.json must have 0 external URLs');
assert.equal(findExternalUrls(JSON.stringify(fcJson)).length, 0, 'flashcards.json must have 0 external URLs');
assert.equal(findExternalUrls(JSON.stringify(qzJson)).length, 0, 'quiz.json must have 0 external URLs');

console.log('TEST_PERMISSIONS_TRAINER_PASSED');
