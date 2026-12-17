import assert from 'node:assert/strict';
import { buildSandboxSrcdoc, STRICT_CSP } from '../trainers/webdev/js/sandbox_builder.js';
import { BOOTSTRAP_LITE_CSS } from '../trainers/webdev/js/bootstrap_lite.js';
import {
  STARTER_CODE,
  WEBDEV_GLOSSARY,
  WEBDEV_QUESTS,
  WEBDEV_TOUR_STEPS,
} from '../trainers/webdev/js/webdev_content.js';

// 1. Strict CSP & offline Bootstrap embedded without external CDNs
const doc = buildSandboxSrcdoc({
  html: STARTER_CODE.html,
  css: STARTER_CODE.css,
  js: STARTER_CODE.js,
  enableCss: true,
  enableBootstrap: true,
  enableJs: true,
  showGridOverlay: true,
  showBoxModel: true,
});
assert.ok(doc.includes(STRICT_CSP));
assert.ok(doc.includes('.col-md-6'));
assert.ok(!doc.includes('https://cdn.'));
assert.ok(!doc.includes('http://cdn.'));
assert.ok(BOOTSTRAP_LITE_CSS.includes('.card-body'));

// 2. Closing-tag breakout defense in CSS/JS
const breakout = buildSandboxSrcdoc({
  html: '<p>Test</p>',
  css: '</style><script>alert(1)</script>',
  js: '</script><img src=x>',
  enableCss: true,
  enableBootstrap: false,
  enableJs: true,
});
assert.ok(!breakout.includes('</style><script>alert(1)'));
assert.ok(!breakout.includes('</script><img src=x>'));

// 3. Layer toggles remove CSS / Bootstrap / JS cleanly (including inline HTML script/on* when JS off)
const htmlOnly = buildSandboxSrcdoc({
  html: '<h1 onclick="alert(1)">Nur HTML</h1><script>window.pwn=1</script>',
  css: '.x{color:red}',
  js: 'console.log(1)',
  enableCss: false,
  enableBootstrap: false,
  enableJs: false,
});
assert.ok(!htmlOnly.includes('.x{color:red}'));
assert.ok(!htmlOnly.includes('console.log(1)'));
assert.ok(!htmlOnly.includes('.col-md-6'));
assert.ok(!htmlOnly.includes('window.pwn=1'));
assert.ok(!htmlOnly.includes('onclick='));

// 4. All 8 Quests trigger properly
const st = {
  html: STARTER_CODE.html + '<li class="list-group-item">Neu</li><div class="alert alert-success">OK</div>',
  css: STARTER_CODE.css + '\n.box{display:flex;color:green;}',
  js: STARTER_CODE.js,
  eventLog: ['web:box_inspected', 'web:grid_on', 'web:mobile_view', 'web:js_click', 'web:dom_grew'],
};
for (const q of WEBDEV_QUESTS) {
  assert.equal(q.check(st), true, `Quest ${q.id} failed`);
}

assert.ok(WEBDEV_TOUR_STEPS.length >= 4);
assert.ok(WEBDEV_GLOSSARY.length >= 7);

console.log('TEST_WEBDEV_TRAINER_PASSED (8/8 Quests + Strict CSP + Offline Bootstrap + Layer Toggles + Breakout Defense)');
