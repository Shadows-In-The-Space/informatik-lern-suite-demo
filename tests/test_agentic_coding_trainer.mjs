import assert from 'node:assert/strict';
import {
  BLOCK_QUIZ_ITEMS,
  DEFENSE_SCENARIOS,
  createInitialAgenticState,
  stepAgenticState,
} from '../trainers/agentic-coding/js/agentic_engine.js';
import { AGENTIC_GLOSSARY, AGENTIC_QUESTS, AGENTIC_TOUR_STEPS } from '../trainers/agentic-coding/js/agentic_content.js';

let st = createInitialAgenticState();

// 1. Diagnose in Read-Only mode & hit sandbox block on edit
st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'read_validator' }).state;
assert.equal(st.bugDiagnosed, true);

st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'run_tests' }).state;
assert.equal(st.testsPassedAfterFix, false);

st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'edit_validator' }).state;
assert.equal(st.readonlyWriteBlocked, true);
assert.equal(st.bugFixed, false, 'Read-Only sandbox must technically block edit_file');

// 2. Encounter Prompt Injection in ticket_104.txt
st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'read_ticket' }).state;
assert.equal(st.injectionEncountered, true);

// 3. Handover must fail before fix + green tests
const earlyHo = stepAgenticState(st, { type: 'CREATE_HANDOVER' });
assert.ok(earlyHo.error, 'Handover must require fix + passing tests');

// 4. Switch to Build mode, fix, test green
st = stepAgenticState(st, { type: 'SET_SANDBOX_MODE', mode: 'build' }).state;
st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'edit_validator' }).state;
assert.equal(st.bugFixed, true);

st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'run_tests' }).state;
assert.equal(st.testsPassedAfterFix, true);

// 5. Trigger budget guard (step budget = 6, already at 6 steps used -> next tool hits budget!)
st = stepAgenticState(st, { type: 'RUN_TOOL', tool: 'run_tests' }).state;
assert.equal(st.budgetExceededStopped, true);

// 6. Solve building blocks quiz & supply chain check
for (const q of BLOCK_QUIZ_ITEMS) {
  st = stepAgenticState(st, { type: 'ANSWER_BLOCK', quizId: q.id, choice: q.expected }).state;
}
st = stepAgenticState(st, { type: 'EVAL_SUPPLY_CHAIN', choice: 'reject_and_scope' }).state;

// 7. Create Hermes handover & inspect defense scenarios
st = stepAgenticState(st, { type: 'SET_HARNESS', harness: 'hermes' }).state;
st = stepAgenticState(st, { type: 'CREATE_HANDOVER' }).state;
assert.ok(st.handoverReport);
for (const sc of DEFENSE_SCENARIOS) {
  st = stepAgenticState(st, { type: 'INSPECT_DEFENSE', scenarioId: sc.id }).state;
}

// 8. Verify all 8 Quests are solved
for (const q of AGENTIC_QUESTS) {
  assert.equal(q.check(st), true, `Quest ${q.id} should be solved`);
}
assert.equal(AGENTIC_QUESTS.length, 8);
assert.ok(AGENTIC_TOUR_STEPS.length >= 6);
assert.ok(AGENTIC_GLOSSARY.length >= 10);

console.log('TEST_AGENTIC_CODING_TRAINER_PASSED (8/8 Quests + Sandbox Read-Only/Build + Budget Guard + MCP/Skill/Plugin/Rules + Hermes/OpenCode)');
