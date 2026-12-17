import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SUITE_TRAINERS } from '../shared/quest_tracker.js';
import {
  findExternalUrls,
  isSafeLocalFilename,
  validateFlashcards,
  validateManifest,
  validateMarkdownSheet,
  validateMindmap,
  validateQuiz,
} from '../shared/media_validator.js';

// 1. Unit tests for manifest & filename validator
assert.equal(isSafeLocalFilename('erklaervideo.mp4'), true);
assert.equal(isSafeLocalFilename('../secret.txt'), false);
assert.equal(isSafeLocalFilename('/etc/passwd'), false);
assert.equal(isSafeLocalFilename('https://evil.example/a.mp4'), false);

// Valid Lite manifest (video/audio marked standard_only -> zero 404s in Lite builds!)
const liteManifest = {
  version: 1,
  trainerId: 'demo',
  title: 'Demo',
  media: {
    video: { status: 'standard_only', title: 'Video' },
    audio: { status: 'standard_only', title: 'Audio' },
    poster: { status: 'included', file: 'infoblatt_poster.png', title: 'Poster' },
    sheet: { status: 'included', file: 'infoblatt.md', title: 'Sheet' },
    flashcards: { status: 'included', file: 'flashcards.json', title: 'Cards' },
    quiz: { status: 'included', file: 'quiz.json', title: 'Quiz' },
    mindmap: { status: 'included', file: 'mindmap.json', title: 'Mindmap' },
  },
};
assert.equal(validateManifest(liteManifest).ok, true);

// Reject manifest with path traversal
const badManifest = structuredClone(liteManifest);
badManifest.media.poster.file = '../outside.png';
assert.equal(validateManifest(badManifest).ok, false);

// Regression check: quiz question with answerOptions never keeps fill_in_the_blank type without acceptableAnswers
const qNorm = validateQuiz({
  questions: [
    {
      type: 'fill_in_the_blank',
      question: 'Test?',
      answerOptions: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: false },
      ],
    },
  ],
});
assert.equal(qNorm.ok, true);
assert.equal(qNorm.data.questions[0].type, 'multiple_choice');

// 2. Validate every trainer that ships a media/manifest.json
let checkedTrainers = 0;
let checkedFiles = 0;

for (const t of SUITE_TRAINERS) {
  const mediaDir = new URL(`../trainers/${t.id}/media/`, import.meta.url);
  const manifestUrl = new URL('manifest.json', mediaDir);
  if (!fs.existsSync(manifestUrl)) continue;

  checkedTrainers += 1;
  const rawManifest = JSON.parse(fs.readFileSync(manifestUrl, 'utf8'));
  const mVal = validateManifest(rawManifest);
  assert.equal(mVal.ok, true, `${t.id}/media/manifest.json invalid: ${mVal.error}`);
  assert.equal(mVal.data.trainerId, t.id, `${t.id}: manifest trainerId mismatch`);

  // Ensure trainer HTML links shared/theory.css
  const html = fs.readFileSync(new URL(`../trainers/${t.id}/index.html`, import.meta.url), 'utf8');
  assert.ok(html.includes('shared/theory.css'), `${t.id}/index.html must link shared/theory.css`);

  for (const [key, entry] of Object.entries(mVal.data.media)) {
    if (entry.status !== 'included') continue;
    const fUrl = new URL(entry.file, mediaDir);
    assert.equal(fs.existsSync(fUrl), true, `${t.id}: missing media file ${entry.file} (${key})`);
    assert.ok(fs.statSync(fUrl).size > 0, `${t.id}: empty media file ${entry.file}`);
    checkedFiles += 1;

    if (key === 'mindmap') {
      const json = JSON.parse(fs.readFileSync(fUrl, 'utf8'));
      assert.equal(validateMindmap(json).ok, true, `${t.id}: invalid mindmap.json`);
      assert.equal(findExternalUrls(JSON.stringify(json)).length, 0, `${t.id}: external URL in mindmap.json`);
    } else if (key === 'flashcards') {
      const json = JSON.parse(fs.readFileSync(fUrl, 'utf8'));
      assert.equal(validateFlashcards(json).ok, true, `${t.id}: invalid flashcards.json`);
      assert.equal(findExternalUrls(JSON.stringify(json)).length, 0, `${t.id}: external URL in flashcards.json`);
    } else if (key === 'quiz') {
      const json = JSON.parse(fs.readFileSync(fUrl, 'utf8'));
      assert.equal(validateQuiz(json).ok, true, `${t.id}: invalid quiz.json`);
      assert.equal(findExternalUrls(JSON.stringify(json)).length, 0, `${t.id}: external URL in quiz.json`);
    } else if (key === 'sheet') {
      const md = fs.readFileSync(fUrl, 'utf8');
      const res = validateMarkdownSheet(md);
      assert.equal(res.ok, true, `${t.id}: invalid sheet ${entry.file}: ${res.error}`);
    }
  }
}

assert.ok(checkedTrainers === 13, `Expected all 13 trainers to have validated manifests, got ${checkedTrainers}`);
// Every trainer must have mindmap, sheet, flashcards and quiz included offline!
for (const t of SUITE_TRAINERS) {
  const m = JSON.parse(fs.readFileSync(new URL(`../trainers/${t.id}/media/manifest.json`, import.meta.url), 'utf8'));
  for (const req of ['mindmap', 'sheet', 'flashcards', 'quiz']) {
    assert.equal(m.media[req]?.status, 'included', `${t.id}: media.${req} must be included offline`);
  }
}
console.log(`TEST_THEORY_MEDIA_PASSED (${checkedTrainers} trainers, ${checkedFiles} media files validated)`);
