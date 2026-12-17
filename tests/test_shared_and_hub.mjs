import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ProgressStore, SUITE_TRAINERS } from '../shared/quest_tracker.js';
import { TrainerLayoutManager } from '../shared/layout_manager.js';
import { findExternalUrls } from '../shared/media_validator.js';
import { LINUX_TOUR_STEPS } from '../trainers/linux/js/tour.js';
import { TOUR_STEPS as OOP_TOUR_STEPS } from '../trainers/oop/js/lessons/tour.js';
import { GIT_TOUR_STEPS } from '../trainers/git/js/git_content.js';
import { DOCKER_TOUR_STEPS } from '../trainers/docker/js/docker_content.js';
import { MYSQL_TOUR_STEPS } from '../trainers/mysql/js/mysql_content.js';
import { WEBDEV_TOUR_STEPS } from '../trainers/webdev/js/webdev_content.js';
import { PROGRAMMING_TOUR_STEPS } from '../trainers/programming/js/programming_content.js';
import { CRYPTO_TOUR_STEPS } from '../trainers/crypto/js/crypto_content.js';
import { PERMISSIONS_TOUR_STEPS } from '../trainers/permissions/js/tour.js';
import { NETWORK_TOUR_STEPS } from '../trainers/network/js/network_content.js';
import { NUMBERS_TOUR_STEPS } from '../trainers/numbers/js/numbers_content.js';
import { AI_TOUR_STEPS } from '../trainers/ai-kompetenz/js/ai_content.js';
import { AGENTIC_TOUR_STEPS } from '../trainers/agentic-coding/js/agentic_content.js';

const mem = new Map();
const fakeStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

const store = new ProgressStore(fakeStorage);
assert.equal(SUITE_TRAINERS.length, 13);
assert.equal(store.getSummary().questTotal, 114);
assert.equal(store.getSummary().doneTotal, 0);

// Marking the same quest twice counts only once after reload
store.markQuestDone('git', 'g1');
store.markQuestDone('git', 'g1');
store.markQuestDone('docker', 'd1');

const reloaded = new ProgressStore(fakeStorage);
const summary = reloaded.getSummary();
assert.equal(summary.doneTotal, 2);
assert.equal(summary.trainers.find((t) => t.id === 'git').doneCount, 1);
assert.equal(summary.trainers.find((t) => t.id === 'docker').doneCount, 1);

reloaded.resetTrainer('git');
assert.equal(reloaded.getCompleted('git').length, 0);
assert.equal(reloaded.getCompleted('docker').length, 1);

reloaded.resetAll();
assert.equal(reloaded.getSummary().doneTotal, 0);

// Verify Red-Team hardened Progress Export / Import
reloaded.markQuestDone('numbers', 'num1');
reloaded.markQuestDone('ai-kompetenz', 'ai1');
const exported = reloaded.exportProgressJson();
const valOk = reloaded.validateImportProgressJson(exported);
assert.equal(valOk.ok, true);
assert.equal(valOk.preview.totalQuestsImported, 2);
assert.equal(valOk.preview.trainersWithProgress, 2);

assert.equal(reloaded.validateImportProgressJson('{broken').ok, false);
assert.equal(reloaded.validateImportProgressJson(JSON.stringify({ version: 2, trainers: {} })).ok, false);
assert.equal(reloaded.validateImportProgressJson('x'.repeat(70000)).ok, false);

const withUnknown = reloaded.validateImportProgressJson(JSON.stringify({
  format: 'informatik-lern-suite-progress',
  version: 1,
  trainers: { numbers: ['num1', 'num2'], evil_unknown: ['x1'] },
}));
assert.equal(withUnknown.ok, true);
assert.deepEqual(withUnknown.preview.ignoredTrainers, ['evil_unknown']);
// Reject malformed quest entries & missing format header
assert.equal(reloaded.validateImportProgressJson(JSON.stringify({ version: 1, trainers: { network: [null] } })).ok, false);
assert.equal(reloaded.validateImportProgressJson(JSON.stringify({ format: 'informatik-lern-suite-progress', version: 1, trainers: { network: [null] } })).ok, false);
// Verify storage write failure is reported cleanly
const failingStore = new ProgressStore({
  getItem: () => null,
  setItem: () => { throw new Error('QuotaExceeded'); },
  removeItem: () => {},
});
assert.equal(failingStore.applyValidatedImport(withUnknown).ok, false);

reloaded.resetAll();
assert.equal(reloaded.applyValidatedImport(withUnknown).ok, true);
assert.equal(reloaded.getCompleted('numbers').length, 2);
reloaded.resetAll();

// Verify critical [hidden] CSS rule exists in shared CSS so Theory Mode hides practice in all 13 apps
const baseCss = fs.readFileSync(new URL('../shared/styles_base.css', import.meta.url), 'utf8');
const layoutCss = fs.readFileSync(new URL('../shared/layout.css', import.meta.url), 'utf8');
assert.ok(baseCss.includes('[hidden] { display: none !important; }'), 'styles_base.css must enforce [hidden]');
assert.ok(layoutCss.includes('.ls-split-row-container[hidden]'), 'layout.css must allow hiding split containers');

// Verify Sandbox Reset in linux & oop does NOT silently clear completedQuests
const linuxApp = fs.readFileSync(new URL('../trainers/linux/js/app.js', import.meta.url), 'utf8');
const oopApp = fs.readFileSync(new URL('../trainers/oop/js/ui/app.js', import.meta.url), 'utf8');
const linuxResetSlice = linuxApp.slice(linuxApp.indexOf('btnReset.addEventListener'), linuxApp.indexOf('btnReset.addEventListener') + 350);
assert.equal(linuxResetSlice.includes('completedQuests.clear()'), false, 'linux reset must preserve solved quests');
const oopResetSlice = oopApp.slice(oopApp.indexOf('btnReset.addEventListener'), oopApp.indexOf('btnReset.addEventListener') + 350);
assert.equal(oopResetSlice.includes('completedQuests.clear()'), false, 'oop reset must preserve solved quests');

// Verify shared resizable layout module & CSS exist and are linked by all 6 trainers
assert.equal(typeof TrainerLayoutManager, 'function');
assert.ok(fs.existsSync(new URL('../shared/layout.css', import.meta.url)));
for (const t of SUITE_TRAINERS) {
  const html = fs.readFileSync(new URL(`../trainers/${t.id}/index.html`, import.meta.url), 'utf8');
  assert.ok(html.includes('shared/layout.css'), `${t.id} must link shared/layout.css`);
}

// Verify ALL 13 trainers provide rich, non-empty canonical Guided Tour explanations
const ALL_TOURS = {
  linux: LINUX_TOUR_STEPS,
  oop: OOP_TOUR_STEPS,
  git: GIT_TOUR_STEPS,
  docker: DOCKER_TOUR_STEPS,
  mysql: MYSQL_TOUR_STEPS,
  webdev: WEBDEV_TOUR_STEPS,
  programming: PROGRAMMING_TOUR_STEPS,
  crypto: CRYPTO_TOUR_STEPS,
  permissions: PERMISSIONS_TOUR_STEPS,
  network: NETWORK_TOUR_STEPS,
  numbers: NUMBERS_TOUR_STEPS,
  'ai-kompetenz': AI_TOUR_STEPS,
  'agentic-coding': AGENTIC_TOUR_STEPS,
};

for (const [id, steps] of Object.entries(ALL_TOURS)) {
  assert.ok(Array.isArray(steps) && steps.length >= 4, `${id}: tour must have at least 4 steps`);
  steps.forEach((step, idx) => {
    assert.ok(typeof step.title === 'string' && step.title.trim().length > 0, `${id} step ${idx + 1}: missing title`);
    assert.ok(
      typeof step.explanation === 'string' && step.explanation.trim().length >= 100,
      `${id} step ${idx + 1}: missing or too short explanation (${(step.explanation || '').length} chars)`
    );
    assert.ok(
      typeof step.whyItMatters === 'string' && step.whyItMatters.trim().length >= 25,
      `${id} step ${idx + 1}: missing whyItMatters`
    );
    assert.ok(
      typeof step.targetSelector === 'string' && step.targetSelector.trim().length > 0,
      `${id} step ${idx + 1}: missing targetSelector`
    );
    if (step.demoKey) {
      assert.ok(
        typeof step.demoLabel === 'string' && step.demoLabel.trim().length > 0,
        `${id} step ${idx + 1}: demoKey "${step.demoKey}" requires a visible demoLabel`
      );
    }
  });
}

// Verify Hub Certificate / EU AI Act Art. 4 Nachweis & No-Cache launcher
const hubHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const hubJs = fs.readFileSync(new URL('../js/hub.js', import.meta.url), 'utf8');
const startSh = fs.readFileSync(new URL('../start.sh', import.meta.url), 'utf8');
assert.ok(hubHtml.includes('id="btn-certificate"'), 'Hub must offer printable certificate button');
assert.ok(hubHtml.includes('id="cert-modal"'), 'Hub must include certificate modal');
assert.ok(hubHtml.includes('id="cert-print-root"'), 'Hub must include dedicated print container');
assert.ok(hubJs.includes('buildCertificateNode') && hubJs.includes('loadMediaManifests'), 'hub.js must wire certificate and live media badges');
assert.equal(hubJs.includes('.innerHTML'), false, 'hub.js must remain Zero-innerHTML');
assert.ok(startSh.includes('Cache-Control'), 'start.sh must disable browser caching');

// Verify Packlabor standalone extra page & Hub link
const packlaborUrl = new URL('../packlabor.html', import.meta.url);
assert.equal(fs.existsSync(packlaborUrl), true, 'packlabor.html must exist');
const packlaborHtml = fs.readFileSync(packlaborUrl, 'utf8');
assert.ok(hubHtml.includes('href="packlabor.html"'), 'Hub index.html must link to packlabor.html');
assert.ok(packlaborHtml.includes('href="index.html"'), 'packlabor.html must link back to index.html');
assert.equal(packlaborHtml.includes('.innerHTML'), false, 'packlabor.html must not use .innerHTML');
assert.equal(/\beval\s*\(/.test(packlaborHtml), false, 'packlabor.html must not use eval()');
assert.equal(/\bnew\s+Function\s*\(/.test(packlaborHtml), false, 'packlabor.html must not use new Function()');
assert.equal(findExternalUrls(packlaborHtml).length, 0, 'packlabor.html must not contain external URLs');

console.log('TEST_SHARED_AND_HUB_PASSED (13/13 Trainers + Hub Certificate + Packlabor Extra Page + All Guided Tour Explanations Verified)');
