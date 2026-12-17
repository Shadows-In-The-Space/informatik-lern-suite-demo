import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  GAMIFICATION_STORAGE_KEY,
  GamificationStore,
  TRAINER_CAMPAIGNS,
  computeQuestXp,
  computeStars,
} from '../shared/gamification.js';
import { QUESTS as LINUX_QUESTS } from '../trainers/linux/js/quests.js';
import { QUESTS as PERM_QUESTS } from '../trainers/permissions/js/course/quests.js';
import { findExternalUrls } from '../shared/media_validator.js';

function createMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

// 1. Star & XP calculation
assert.equal(computeStars({ usedSolutionHint: false, cleanRun: true }), 3);
assert.equal(computeStars({ usedSolutionHint: false, cleanRun: false }), 2);
assert.equal(computeStars({ usedSolutionHint: true, cleanRun: true }), 2);
assert.equal(computeStars({ usedSolutionHint: true, cleanRun: false }), 1);

assert.equal(computeQuestXp({ baseXp: 80, stars: 1, bonusXp: 0 }), 80);
assert.equal(computeQuestXp({ baseXp: 80, stars: 2, bonusXp: 0 }), 105);
assert.equal(computeQuestXp({ baseXp: 80, stars: 3, bonusXp: 20 }), 150);

// 2. Linux campaign progression, replay best-value preservation & all 7 badges
const store = new GamificationStore(createMemStorage());
assert.equal(store.getPrefs().soundEnabled, false);
store.setSoundEnabled(true);
store.setLearnerName('Ada Lovelace');
assert.equal(store.getPrefs().soundEnabled, true);
assert.equal(store.getPrefs().learnerName, 'Ada Lovelace');

let r1 = store.recordCompletion('linux', 'q1-orientierung', { usedSolutionHint: false, cleanRun: true });
assert.equal(r1.isFirstSolve, true);
assert.equal(r1.attemptStars, 3);
assert.equal(r1.summary.serverStatus.label, 'Chaos');
assert.ok(r1.newBadges.some((b) => b.id === 'first_ticket'));

// Replay with worse score (1 star) must NOT downgrade best stars or XP
const r1ReplayWorse = store.recordCompletion('linux', 'q1-orientierung', { usedSolutionHint: true, cleanRun: false });
assert.equal(r1ReplayWorse.isFirstSolve, false);
assert.equal(r1ReplayWorse.starsImproved, false);
assert.equal(r1ReplayWorse.bestStars, 3);

// q2 with assist resets currentStreak to 0, unlocks pathfinder
const r2 = store.recordCompletion('linux', 'q2-navigation', { usedSolutionHint: false, cleanRun: false });
assert.equal(r2.attemptStars, 2);
assert.equal(r2.summary.currentStreak, 0);
assert.ok(r2.newBadges.some((b) => b.id === 'pathfinder'));

// q3..q10 clean without hint
for (const q of LINUX_QUESTS.slice(2)) {
  store.recordCompletion('linux', q.id, { baseXp: q.baseXp, usedSolutionHint: false, cleanRun: true });
}
let linuxSum = store.getSummary('linux');
assert.equal(linuxSum.solvedCount, 10);
assert.equal(linuxSum.isComplete, true);
assert.equal(linuxSum.serverStatus.label, 'Startklar');
assert.equal(linuxSum.bestStreak, 8);
assert.equal(linuxSum.totalStars, 29);
assert.ok(linuxSum.unlockedBadges.some((b) => b.id === 'freehand_coder'));
assert.ok(linuxSum.unlockedBadges.some((b) => b.id === 'pipe_pro'));
assert.ok(linuxSum.unlockedBadges.some((b) => b.id === 'archive_pro'));
assert.ok(linuxSum.unlockedBadges.some((b) => b.id === 'clean_streak'));
assert.ok(linuxSum.unlockedBadges.some((b) => b.id === 'webapp_hero'));
assert.equal(linuxSum.unlockedBadges.some((b) => b.id === 'perfectionist'), false);

// Replay q2 cleanly to reach 30/30 stars -> perfectionist & highest rank
const r2Upgrade = store.recordCompletion('linux', 'q2-navigation', { baseXp: 85, usedSolutionHint: false, cleanRun: true });
assert.equal(r2Upgrade.starsImproved, true);
assert.equal(r2Upgrade.bestStars, 3);
assert.ok(r2Upgrade.newBadges.some((b) => b.id === 'perfectionist'));
linuxSum = r2Upgrade.summary;
assert.equal(linuxSum.totalStars, 30);
assert.equal(linuxSum.rank.title, 'Senior Linux-Admin');

// 3. Permissions campaign: all 4 server stages, all 5 ranks, all 8 badges & syncWithCompleted
const permStore = new GamificationStore(createMemStorage());
assert.equal(permStore.getSummary('permissions').serverStatus.label, 'Kritisch');
assert.equal(permStore.getSummary('permissions').rank.title, 'Sicherheits-Praktikant:in');

for (let i = 0; i < PERM_QUESTS.length; i += 1) {
  const q = PERM_QUESTS[i];
  const res = permStore.recordCompletion('permissions', `p${q.id}`, {
    baseXp: q.baseXp,
    usedSolutionHint: false,
    cleanRun: true,
    bonusXp: i < 4 ? 20 : 0,
    usedBonus: i < 4,
  });
  if (i === 2) assert.equal(res.summary.serverStatus.label, 'Angreifbar');
  if (i === 5) assert.equal(res.summary.serverStatus.label, 'Härtung läuft');
}

const permSum = permStore.getSummary('permissions');
assert.equal(permSum.solvedCount, 10);
assert.equal(permSum.totalStars, 30);
assert.equal(permSum.serverStatus.label, 'Go-Live bereit');
assert.equal(permSum.rank.title, 'Chief Security Architect');
assert.equal(permSum.unlockedBadges.length, TRAINER_CAMPAIGNS.permissions.badges.length);

// syncWithCompleted: import adds fair 2-star defaults, hub reset clears all
permStore.resetTrainer('permissions');
const syncedImport = permStore.syncWithCompleted('permissions', ['p1', 'p2']);
assert.equal(syncedImport.solvedCount, 2);
assert.equal(syncedImport.quests.p1.stars, 2);
const syncedReset = permStore.syncWithCompleted('permissions', []);
assert.equal(syncedReset.solvedCount, 0);
assert.equal(syncedReset.bestStreak, 0);
assert.ok(GAMIFICATION_STORAGE_KEY.includes('gamification'));

// 4. Static security & DOM integrity checks
const filesToCheck = [
  '../shared/gamification.js',
  '../shared/gamification_ui.js',
  '../shared/gamification.css',
  '../trainers/linux/index.html',
  '../trainers/linux/js/quests.js',
  '../trainers/linux/js/app.js',
  '../trainers/permissions/index.html',
  '../trainers/permissions/js/course/quests.js',
  '../trainers/permissions/js/ui/questView.js',
  '../trainers/permissions/js/app.js',
];

for (const rel of filesToCheck) {
  const txt = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  assert.equal(txt.includes('.innerHTML'), false, `${rel} must not use .innerHTML`);
  assert.equal(/\beval\s*\(/.test(txt), false, `${rel} must not use eval()`);
  assert.equal(/\bnew\s+Function\s*\(/.test(txt), false, `${rel} must not use new Function()`);
  assert.equal(findExternalUrls(txt).length, 0, `${rel} must not contain external URLs`);
}

for (const htmlRel of ['../trainers/linux/index.html', '../trainers/permissions/index.html']) {
  const html = fs.readFileSync(new URL(htmlRel, import.meta.url), 'utf8');
  assert.ok(html.includes('shared/gamification.css'), `${htmlRel} must link shared/gamification.css`);
  assert.ok(html.includes('id="gamification-hud"'), `${htmlRel} must contain #gamification-hud`);
}

console.log('TEST_GAMIFICATION_PASSED (Stars, XP, Ranks, Streaks, All Badges, Sync & Security Verified)');
