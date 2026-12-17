import assert from 'node:assert/strict';
import { StepTimeline } from '../trainers/programming/js/step_engine.js';
import { CODE_TEMPLATES } from '../trainers/programming/js/code_templates.js';
import { runSafeCode, runTestSuite } from '../trainers/programming/js/mini_interpreter.js';
import { buildRecursionSteps, buildShippingSteps, buildValueVsRefSteps } from '../trainers/programming/js/modes/basics_mode.js';
import { ArrayPlayground, buildBinarySearchSteps, buildMatrix2DSteps } from '../trainers/programming/js/modes/arrays_mode.js';
import { buildBubblesortSteps, buildInsertionSortSteps, buildSelectionSortSteps } from '../trainers/programming/js/modes/sort_mode.js';
import { buildPathfinderSteps, createGridFromPreset } from '../trainers/programming/js/modes/pathfinder_mode.js';
import {
  BUG_CHALLENGES,
  PROGRAMMING_GLOSSARY,
  PROGRAMMING_QUESTS,
  PROGRAMMING_TOUR_STEPS,
} from '../trainers/programming/js/programming_content.js';

// 1. Mode 1: Shipping boundary (49 / 50 / 51), Value vs Reference & Recursion (4! = 24)
const sh49 = buildShippingSteps(49);
const sh50 = buildShippingSteps(50);
assert.equal(sh49.at(-1).frames[0].returnVal, 54);
assert.equal(sh50.at(-1).frames[0].returnVal, 50);

const vr = buildValueVsRefSteps();
assert.equal(vr.at(-1).frames[0].vars.zahl, 10);
assert.equal(vr.at(-1).frames[0].vars.neu, 15);
assert.deepEqual(vr.at(-1).heap[0].items, [1, 2, 99]);

const rec = buildRecursionSteps(4);
assert.equal(rec.at(-1).traceRow.return, 24);

// Time-Travel cursor test (forward & backward preserves exact temp/array snapshot)
const tl = new StepTimeline();
const swapSteps = buildBubblesortSteps([2, 1], { optimized: true });
tl.load(swapSteps);
const t1Idx = swapSteps.findIndex((s) => s.stmtId === 'bsort_t1');
assert.ok(t1Idx > 0);
tl.goTo(t1Idx);
assert.equal(tl.current().tempVal, 2);
tl.next();
tl.prev();
assert.equal(tl.current().tempVal, 2);
assert.deepEqual(tl.current().arr, [2, 1]);

// 2. Mode 2: 1D Array Methods + Index-Out-of-Bounds + Binary Search + 2D Cinema + Stack/Queue/HashMap/BST
const pg = new ArrayPlayground();
assert.equal(pg.push(99).ok, true);
assert.equal(pg.insert(1, 77).ok, true);
assert.equal(pg.indexOf(77).index, 1);
assert.equal(pg.removeAt(1).removed, 77);
assert.equal(pg.pop().removed, 99);
assert.equal(pg.removeAt(99).ok, false); // Index-Out-of-Bounds caught!
assert.deepEqual(pg.filterGreater(15).result, [23, 17]);
assert.deepEqual(pg.mapDouble().result, [24, 10, 46, 16, 34]);
assert.equal(pg.stats().min, 5);

const bs = buildBinarySearchSteps([3, 8, 12, 17, 23, 31, 45, 58, 72], 45);
assert.equal(bs.at(-1).foundIdx, 6);
assert.ok(bs.at(-1).checks <= 4); // O(log n)!

const m2d = buildMatrix2DSteps(pg.matrix);
assert.deepEqual(m2d.at(-1).found, [1, 1]);

pg.stackPush('Teller 3');
assert.equal(pg.stackPop(), 'Teller 3');
pg.queueEnqueue('Luka');
assert.equal(pg.queueDequeue(), 'Mia');
pg.mapPut('88', 'Schal');
assert.equal(pg.mapGet('88'), 'Schal');
pg.bstInsert(35);
assert.equal(pg.bstSearch(35).found, true);
const inOrder = pg.bstInOrder();
assert.deepEqual(inOrder, [...inOrder].sort((a, b) => a - b));

// 3. Mode 3: Bubblesort (unsorted + O(n) early exit on sorted) + Selection & Insertion Sort
const bubUnsorted = buildBubblesortSteps([5, 2, 8, 1, 4], { optimized: true });
assert.deepEqual(bubUnsorted.at(-1).arr, [1, 2, 4, 5, 8]);
assert.ok(bubUnsorted.at(-1).swaps > 0);

const bubSorted = buildBubblesortSteps([1, 2, 3, 4, 5], { optimized: true });
assert.equal(bubSorted.at(-1).earlyExit, true);
assert.equal(bubSorted.at(-1).comparisons, 4); // Exact O(n) single pass!
assert.equal(bubSorted.at(-1).swaps, 0);

assert.deepEqual(buildSelectionSortSteps([5, 2, 8, 1, 4]).at(-1).arr, [1, 2, 4, 5, 8]);
assert.deepEqual(buildInsertionSortSteps([5, 2, 8, 1, 4]).at(-1).arr, [1, 2, 4, 5, 8]);

// 4. Mode 4: Pathfinding A* vs Dijkstra vs BFS vs DFS on weighted Swamp map
const swampMap = createGridFromPreset('swamp');
const astarSteps = buildPathfinderSteps(swampMap, { algo: 'astar', heuristicMode: 'manhattan' });
const dijkstraSteps = buildPathfinderSteps(swampMap, { algo: 'dijkstra' });
const bfsSteps = buildPathfinderSteps(swampMap, { algo: 'bfs' });
const dfsSteps = buildPathfinderSteps(swampMap, { algo: 'dfs' });

assert.equal(astarSteps.at(-1).found, true);
assert.equal(dijkstraSteps.at(-1).found, true);
assert.equal(bfsSteps.at(-1).found, true);
assert.equal(dfsSteps.at(-1).found, true);
// Admissible A* MUST find exact same optimal cost as Dijkstra, visiting <= nodes!
assert.equal(astarSteps.at(-1).pathCost, dijkstraSteps.at(-1).pathCost);
assert.ok(astarSteps.at(-1).visitedCount <= dijkstraSteps.at(-1).visitedCount);

// 5. Mode 5: Safe Mini-AST-Interpreter (Budget, Recursion limit, Off-by-One, Bug-Hunt Challenges)
const inf = runSafeCode('let x = 0; while (x >= 0) { x++; }');
assert.equal(inf.ok, false);
assert.equal(inf.errorKind, 'Endlosschleife');

const recInf = runSafeCode('function boom(n) { return boom(n + 1); } boom(1);');
assert.equal(recInf.ok, false);
assert.equal(recInf.errorKind, 'Endlosschleife');

const oob = runSafeCode('let a = [1, 2]; let x = a[5];');
assert.equal(oob.ok, false);
assert.equal(oob.errorKind, 'Laufzeitfehler');

// Buggy starters must fail, fixed solutions must pass all boundary tests!
const fixedSolutions = {
  bug_shipping: 'function berechneGesamt(w) { let v = 5; if (w >= 50) { v = 0; } return w + v; }',
  bug_swap: 'function tausche(arr) { let temp = arr[0]; arr[0] = arr[1]; arr[1] = temp; return arr; }',
  bug_bubblesort:
    'function bubblesort(a) { for (let i = 0; i < a.length - 1; i++) { for (let j = 0; j < a.length - 1 - i; j++) { if (a[j] > a[j+1]) { let t = a[j]; a[j] = a[j+1]; a[j+1] = t; } } } return a; }',
  bug_sum:
    'function summeGerade(arr) { let s = 0; for (let i = 0; i < arr.length; i++) { if (arr[i] % 2 == 0) { s += arr[i]; } } return s; }',
};
for (const ch of BUG_CHALLENGES) {
  assert.equal(runTestSuite(ch.starterCode, ch).allPassed, false, `Starter of ${ch.id} should fail`);
  assert.equal(runTestSuite(fixedSolutions[ch.id], ch).allPassed, true, `Fix of ${ch.id} must pass`);
}

// 6. All 5 languages + diagrams exist for every template & all 12 Quests trigger cleanly
for (const [k, tpl] of Object.entries(CODE_TEMPLATES)) {
  assert.ok(tpl.diagram.length >= 3, `Diagram missing for ${k}`);
  for (const lang of ['pseudo', 'python', 'js', 'java', 'csharp']) {
    assert.ok(tpl.languages[lang].length >= 5, `${lang} missing for ${k}`);
  }
}

const fullState = {
  events: new Set([
    'basics:shipping_50_done',
    'view:diagram_seen',
    'basics:val_ref_done',
    'basics:recursion_done',
    'arrays:transform_used',
    'arrays:bsearch_done',
    'arrays:matrix_done',
    'sort:bubble_unsorted_done',
    'sort:early_exit_seen',
    'sort:comparison_seen',
    'pf:bfs_done',
    'pf:dfs_done',
    'pf:astar_done',
    'pf:dijkstra_done',
    'workshop:challenge_passed',
  ]),
  arrayOpsCount: 4,
  dataStructuresUsed: new Set(['stack', 'queue', 'bst']),
};
assert.equal(PROGRAMMING_QUESTS.length, 12);
for (const q of PROGRAMMING_QUESTS) {
  assert.equal(q.check(fullState), true, `Quest ${q.id} failed`);
}
assert.ok(PROGRAMMING_TOUR_STEPS.length >= 6);
assert.ok(PROGRAMMING_GLOSSARY.length >= 15);

// 7. Regression tests from code-reviewer audit:
// - Strict equality === and !==
assert.equal(runSafeCode('let a = 5; a === 5 && a !== 4;').result, true);
// - Compound index assignment a[0] += 2 and a[0] -= 1
assert.deepEqual(runSafeCode('let a = [5]; a[0] += 2; a[0] -= 1; a;').result, [6]);
// - Cyclic return value in runTestSuite never throws uncaught exception
const cyclicTest = runTestSuite(
  'function f() { let a = []; a.push(a); return a; }',
  { fnName: 'f', tests: [{ label: 'cyclic', args: [], expected: [] }] }
);
assert.equal(cyclicTest.allPassed, false);
assert.equal(cyclicTest.results[0].passed, false);
// - Empty string index rejected cleanly (not coerced to 0!)
assert.equal(pg.removeAt('').ok, false);
assert.equal(pg.insert('', 5).ok, false);
// - Selection & Insertion Sort carry their own templates & stmtIds
const selSteps = buildSelectionSortSteps([3, 1, 2]);
assert.equal(selSteps[0].template, 'selection_sort');
assert.equal(selSteps[0].stmtId, 'sel_init');
const insSteps = buildInsertionSortSteps([3, 1, 2]);
assert.equal(insSteps[0].template, 'insertion_sort');
assert.equal(insSteps[0].stmtId, 'ins_init');

console.log('TEST_PROGRAMMING_TRAINER_PASSED (12/12 Quests + 5 Modes + PAP/NS + 5 Languages + Bubblesort + A*/Dijkstra/BFS/DFS + Safe Interpreter + Regressions)');
