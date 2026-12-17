import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VirtualFS, getFileByteSize, normalizePath, relativePath } from '../trainers/linux/js/vfs.js';
import { ShellEngine } from '../trainers/linux/js/shell.js';
import { COMMAND_DOCS, explainCommandTokens } from '../trainers/linux/js/commands_meta.js';
import { buildTarCommand, compareCompressionSizes } from '../trainers/linux/js/archive_lab.js';
import { QUESTS } from '../trainers/linux/js/quests.js';
import { LINUX_GLOSSARY, LINUX_TOUR_STEPS } from '../trainers/linux/js/tour.js';
import { findExternalUrls } from '../shared/media_validator.js';

assert.equal(normalizePath('../bilder', '/home/alex/dokumente'), '/home/alex/bilder');
assert.equal(relativePath('/home/alex/dokumente', '/home/alex/bilder'), '../bilder');

const vfs = new VirtualFS();
const sh = new ShellEngine(vfs);

assert.equal(sh.execute('pwd').stdout.trim(), '/home/alex');
assert.ok(sh.execute('ls -a').stdout.includes('.geheim.txt'));
assert.equal(QUESTS[0].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('cd projekte/webapp').ok, true);
assert.equal(sh.execute('ls').ok, true);
assert.equal(QUESTS[1].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('mkdir -p ~/urlaub/2026/fotos').ok, true);
assert.equal(sh.execute('touch ~/urlaub/2026/fotos/liste.txt').ok, true);
assert.equal(QUESTS[2].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('cp ~/dokumente/notizen.txt ~/projekte/backup/').ok, true);
assert.equal(QUESTS[3].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('mv ~/dokumente/todo.txt ~/dokumente/archiv/').ok, true);
assert.equal(QUESTS[4].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('echo "Hallo" > ~/tagebuch.txt').ok, true);
assert.equal(sh.execute('cat ~/tagebuch.txt').ok, true);
assert.equal(QUESTS[5].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('grep ERROR ~/logs/server.log | wc -l').stdout.trim(), '3');
assert.equal(QUESTS[6].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('chmod +x ~/projekte/webapp/start.sh').ok, true);
assert.equal(QUESTS[7].check(vfs, sh.executedCommands), true);

assert.equal(sh.execute('tar -czvf ~/projekte/backup/webapp.tar.gz ~/projekte/webapp').ok, true);
assert.equal(QUESTS[8].check(vfs, sh.executedCommands), true);

const hotfixList = sh.execute('tar -tjvf ~/downloads/hotfix.tar.bz2');
assert.equal(hotfixList.ok, true);
assert.ok(hotfixList.stdout.includes('hotfix/patch.conf'));
const hotfixExtract = sh.execute('tar -xjvf ~/downloads/hotfix.tar.bz2 -C ~/projekte/webapp');
assert.equal(hotfixExtract.ok, true);
assert.equal(QUESTS[9].check(vfs, sh.executedCommands), true);
assert.ok(vfs.getNode('/home/alex/projekte/webapp/hotfix/patch.conf').content.includes('PATCH_VERSION=2.1'));

assert.ok(LINUX_TOUR_STEPS.length >= 6);
assert.ok(LINUX_GLOSSARY.length >= 10);
assert.equal(Object.keys(COMMAND_DOCS).length, 33);

for (const q of QUESTS) {
  assert.ok(q.ticketId && q.reporter && q.story && q.nudge && q.debrief, `Linux Quest ${q.id} missing gamification metadata`);
  assert.ok(Number.isFinite(q.baseXp) && q.baseXp >= 80, `Linux Quest ${q.id} invalid baseXp`);
}

// Comprehensive Archive & Compression Engine Tests (isolated sandbox)
const avfs = new VirtualFS();
const ash = new ShellEngine(avfs);

// 1. tar error & edge cases
const badFOrder = ash.execute('tar -cfz bad.tar.gz dokumente');
assert.equal(badFOrder.ok, false);
assert.ok(badFOrder.coach.includes('-f'));

const mismatchFlag = ash.execute('tar -tzvf downloads/hotfix.tar.bz2');
assert.equal(mismatchFlag.ok, false);
assert.ok(mismatchFlag.coach.includes('bzip2'));

// 2. BSD style without leading '-' & plain .tar
assert.equal(ash.execute('tar cvf plain.tar dokumente').ok, true);
assert.equal(ash.execute('tar tf plain.tar').ok, true);

// 3. Size ordering in ls -l: tar > original > zip > gzip > bzip2 > xz
assert.equal(ash.execute('tar -cf logs/server.tar logs/server.log').ok, true);
assert.equal(ash.execute('gzip -k logs/server.log').ok, true);
assert.equal(ash.execute('bzip2 -k logs/server.log').ok, true);
assert.equal(ash.execute('xz -k logs/server.log').ok, true);
assert.equal(ash.execute('zip logs/server.zip logs/server.log').ok, true);

const szOrig = getFileByteSize(avfs.getNode('/home/alex/logs/server.log'));
const szTar = getFileByteSize(avfs.getNode('/home/alex/logs/server.tar'));
const szZip = getFileByteSize(avfs.getNode('/home/alex/logs/server.zip'));
const szGz = getFileByteSize(avfs.getNode('/home/alex/logs/server.log.gz'));
const szBz2 = getFileByteSize(avfs.getNode('/home/alex/logs/server.log.bz2'));
const szXz = getFileByteSize(avfs.getNode('/home/alex/logs/server.log.xz'));
assert.ok(szTar > szOrig && szOrig > szZip && szZip > szGz && szGz > szBz2 && szBz2 > szXz,
  `Expected tar(${szTar}) > orig(${szOrig}) > zip(${szZip}) > gz(${szGz}) > bz2(${szBz2}) > xz(${szXz})`);

const lslOut = ash.execute('ls -l logs').stdout;
assert.ok(lslOut.includes(` ${szXz} `));

// 4. Undo stack must NOT grow on read-only tar -t or unzip -l, and MUST undo mutations cleanly
const undoBeforeList = avfs.undoStack.length;
assert.equal(ash.execute('tar -tjvf downloads/hotfix.tar.bz2').ok, true);
assert.equal(ash.execute('unzip -l logs/server.zip').ok, true);
assert.equal(avfs.undoStack.length, undoBeforeList);

// 5. Two-step tar + gzip -> tar -tzvf & gunzip restore
assert.equal(ash.execute('gzip logs/server.tar').ok, true);
assert.equal(avfs.getNode('/home/alex/logs/server.tar'), null);
assert.ok(avfs.getNode('/home/alex/logs/server.tar.gz'));
const twoStepList = ash.execute('tar -tzvf logs/server.tar.gz');
assert.equal(twoStepList.ok, true);
assert.ok(twoStepList.stdout.includes('logs/server.log'));

// Wrong decompressor rejected
assert.equal(ash.execute('bunzip2 logs/server.tar.gz').ok, false);
assert.equal(ash.execute('gunzip logs/server.tar.gz').ok, true);
assert.ok(avfs.getNode('/home/alex/logs/server.tar'));
assert.equal(avfs.getNode('/home/alex/logs/server.tar.gz'), null);

// 6. Single-file dir error & decompress roundtrip
const dirGzip = ash.execute('gzip dokumente');
assert.equal(dirGzip.ok, false);
assert.ok(dirGzip.coach.includes('tar'));

const origLogContent = avfs.getNode('/home/alex/logs/server.log').content;
assert.equal(ash.execute('bzip2 -d -k logs/server.log.bz2').ok, true);
assert.equal(avfs.getNode('/home/alex/logs/server.log').content, origLogContent);

// Undo removes last mutation
assert.equal(avfs.undo(), true);

// 7. zip / unzip (-r required for dirs, -d extraction)
assert.equal(ash.execute('zip fail.zip dokumente').ok, false);
assert.equal(ash.execute('zip -r doks.zip dokumente').ok, true);
assert.equal(ash.execute('unzip -l doks.zip').ok, true);
assert.equal(ash.execute('unzip doks.zip -d tmp_unzip').ok, true);
assert.ok(avfs.getNode('/home/alex/tmp_unzip/dokumente/notizen.txt'));

// 8. Path-traversal sanitization on tar extract
avfs.writeArchiveFile('evil.tar', {
  format: 'tar',
  compression: 'none',
  originalBytes: 10,
  compressedBytes: 74,
  entries: [{ path: '../../etc/pwned.txt', type: 'file', perms: 'rw-r--r--', content: 'safe' }],
});
assert.equal(ash.execute('mkdir -p safe_out').ok, true);
assert.equal(ash.execute('tar -xvf evil.tar -C safe_out').ok, true);
assert.equal(avfs.getNode('/etc/pwned.txt'), null);
assert.ok(avfs.getNode('/home/alex/safe_out/etc/pwned.txt'));

// 9. Anatomy token explainer & Archive Lab pure helpers
const tokens = explainCommandTokens('tar -czvf backup.tar.gz dokumente', avfs);
assert.equal(tokens[0].kind, 'cmd');
assert.equal(tokens[1].kind, 'flag');
assert.ok(tokens[1].desc.includes('gzip'));
assert.equal(tokens[2].kind, 'path-new');

const builtCmd = buildTarCommand({ action: 'x', compression: 'bzip2', verbose: true, archiveName: 'downloads/hotfix.tar.bz2', destDir: 'projekte/webapp' });
assert.equal(builtCmd.command, 'tar -xjvf downloads/hotfix.tar.bz2 -C projekte/webapp');
const cmpLog = compareCompressionSizes('log');
assert.equal(cmpLog.length, 5);
assert.ok(cmpLog.find((r) => r.id === 'xz').resultBytes < cmpLog.find((r) => r.id === 'gzip').resultBytes);

// 10. Static security & DOM integrity checks
for (const rel of [
  '../trainers/linux/js/archive_lab.js',
  '../trainers/linux/js/shell.js',
  '../trainers/linux/js/vfs.js',
  '../trainers/linux/js/commands_meta.js',
]) {
  const txt = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  assert.equal(txt.includes('.innerHTML'), false, `${rel} must not use .innerHTML`);
  assert.equal(/\beval\s*\(/.test(txt), false, `${rel} must not use eval()`);
  assert.equal(/\bnew\s+Function\s*\(/.test(txt), false, `${rel} must not use new Function()`);
  assert.equal(findExternalUrls(txt).length, 0, `${rel} must not contain external URLs`);
}

const linuxHtml = fs.readFileSync(new URL('../trainers/linux/index.html', import.meta.url), 'utf8');
const linuxAppJs = fs.readFileSync(new URL('../trainers/linux/js/app.js', import.meta.url), 'utf8');
for (const m of linuxAppJs.matchAll(/document\.getElementById\(['"]([^'"]+)['"]\)/g)) {
  assert.ok(linuxHtml.includes(`id="${m[1]}"`), `index.html missing id="${m[1]}" referenced by app.js`);
}

// Verify integrated NotebookLM offline Theory & Media assets
const mediaDir = new URL('../trainers/linux/media/', import.meta.url);
const mm = JSON.parse(fs.readFileSync(new URL('mindmap.json', mediaDir), 'utf8'));
assert.ok(Array.isArray(mm.children) && mm.children.length >= 5);
const fc = JSON.parse(fs.readFileSync(new URL('flashcards.json', mediaDir), 'utf8'));
assert.ok(Array.isArray(fc.cards) && fc.cards.length >= 10);
const qz = JSON.parse(fs.readFileSync(new URL('quiz.json', mediaDir), 'utf8'));
assert.ok(Array.isArray(qz.questions) && qz.questions.length >= 8);
assert.ok(fs.existsSync(new URL('infoblatt_poster.png', mediaDir)));
assert.ok(fs.existsSync(new URL('podcast.m4a', mediaDir)));
assert.ok(fs.existsSync(new URL('erklaervideo.mp4', mediaDir)));
assert.ok(fs.readFileSync(new URL('infoblatt_befehle.md', mediaDir), 'utf8').includes('pwd'));

console.log('TEST_LINUX_TRAINER_PASSED (10/10 Quests + Archives/Compression + Tour + Glossary + Offline Theory & Media)');
