import assert from 'node:assert/strict';
import { GitSandbox } from '../trainers/git/js/git_engine.js';
import { GIT_GLOSSARY, GIT_QUESTS, GIT_TOUR_STEPS } from '../trainers/git/js/git_content.js';

const sb = new GitSandbox();

// Unstaged file must NOT be committed
assert.equal(sb.execute('edit app.js "v2"').ok, true);
assert.equal(sb.execute('edit unstaged.txt "nicht im karton"').ok, true);
assert.equal(sb.execute('git add app.js').ok, true);
assert.equal(sb.execute('git commit -m "Nur app.js"').ok, true);
assert.equal(sb.headCommit().files['app.js'].trim(), 'v2');
assert.equal(sb.headCommit().files['unstaged.txt'], undefined);
assert.equal(GIT_QUESTS[0].check(sb), true);

// Branching & switching restores clean tree (Quest 2 & 3)
assert.equal(sb.execute('git switch -c feat').ok, true);
assert.equal(GIT_QUESTS[1].check(sb), true);
assert.equal(sb.execute('edit login.js "login"').ok, true);
assert.equal(sb.execute('git add login.js').ok, true);
assert.equal(sb.execute('git commit -m "Login"').ok, true);
assert.equal(GIT_QUESTS[2].check(sb), true);

// Fast-forward merge onto main (Quest 4)
assert.equal(sb.execute('git switch main').ok, true);
assert.equal(sb.working['login.js'], undefined);
assert.equal(sb.execute('git merge feat').ok, true);
assert.ok(sb.working['login.js']);
assert.equal(GIT_QUESTS[3].check(sb), true);

// Real Merge Conflict + visual resolution + merge commit (Quest 5)
assert.equal(sb.execute('git switch -c branch-a').ok, true);
assert.equal(sb.execute('edit app.js "Version A"').ok, true);
assert.equal(sb.execute('git add app.js').ok, true);
assert.equal(sb.execute('git commit -m "A"').ok, true);
assert.equal(sb.execute('git switch main').ok, true);
assert.equal(sb.execute('edit app.js "Version B"').ok, true);
assert.equal(sb.execute('git add app.js').ok, true);
assert.equal(sb.execute('git commit -m "B"').ok, true);
const mergeCf = sb.execute('git merge branch-a');
assert.equal(mergeCf.ok, false);
assert.equal(sb.conflicts.has('app.js'), true);
assert.equal(sb.resolveConflict('app.js', 'both').ok, true);
assert.equal(sb.execute('git commit -m "Konflikt geloest"').ok, true);
assert.equal(GIT_QUESTS[4].check(sb), true);

// Revert (Quest 6)
assert.equal(sb.execute('git revert HEAD').ok, true);
assert.equal(GIT_QUESTS[5].check(sb), true);

// Push & Pull (Quest 7 & 8)
assert.equal(sb.execute('git push').ok, true);
assert.equal(GIT_QUESTS[6].check(sb), true);
assert.equal(sb.simulateRemoteCommit().ok, true);
assert.equal(sb.execute('git pull').ok, true);
assert.ok(sb.working['team_update.txt']);
assert.equal(GIT_QUESTS[7].check(sb), true);

assert.ok(GIT_TOUR_STEPS.length >= 6);
assert.ok(GIT_GLOSSARY.length >= 9);

// Regression checks from code-reviewer:
// 1. Conflict merge preserves non-conflicting incoming files in staging & final merge commit
const sb2 = new GitSandbox();
assert.equal(sb2.execute('git switch -c feat-x').ok, true);
assert.equal(sb2.execute('edit app.js "feat version"').ok, true);
assert.equal(sb2.execute('edit extra.txt "incoming extra"').ok, true);
assert.equal(sb2.execute('git add .').ok, true);
assert.equal(sb2.execute('git commit -m "feat x"').ok, true);
assert.equal(sb2.execute('git switch main').ok, true);
assert.equal(sb2.execute('edit app.js "main version"').ok, true);
assert.equal(sb2.execute('git add app.js').ok, true);
assert.equal(sb2.execute('git commit -m "main edit"').ok, true);
assert.equal(sb2.execute('git merge feat-x').ok, false);
assert.equal(sb2.resolveConflict('app.js', 'ours').ok, true);
assert.equal(sb2.execute('git commit -m "merge done"').ok, true);
assert.ok(sb2.headCommit().files['extra.txt'], 'Non-conflicting incoming file must survive conflict merge');

// 2. Rebase conflict aborts cleanly without overwriting target
const sb3 = new GitSandbox();
assert.equal(sb3.execute('git switch -c rb').ok, true);
assert.equal(sb3.execute('edit app.js "rb change"').ok, true);
assert.equal(sb3.execute('git add app.js').ok, true);
assert.equal(sb3.execute('git commit -m "rb"').ok, true);
assert.equal(sb3.execute('git switch main').ok, true);
assert.equal(sb3.execute('edit app.js "main change"').ok, true);
assert.equal(sb3.execute('git add app.js').ok, true);
assert.equal(sb3.execute('git commit -m "main"').ok, true);
assert.equal(sb3.execute('git switch rb').ok, true);
assert.equal(sb3.execute('git rebase main').ok, false);
assert.equal(sb3.headCommit().files['app.js'].trim(), 'rb change');

// 3. git reset --hard without ref resets to HEAD (not HEAD~1)
const headBefore = sb3.headCommit().id;
assert.equal(sb3.execute('edit app.js "dirty"').ok, true);
assert.equal(sb3.execute('git reset --hard').ok, true);
assert.equal(sb3.headCommit().id, headBefore);
assert.equal(sb3.working['app.js'].trim(), 'rb change');

console.log('TEST_GIT_TRAINER_PASSED (8/8 Quests + Staging Isolation + Conflict + Revert + Push/Pull + Regressions)');
