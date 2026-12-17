import assert from 'node:assert/strict';
import {
  calculateDataTransfer,
  computeBitLogic,
  createInitialNumbersState,
  formatBases,
  inspectUtf8Text,
  parseNumberInBase,
  stepNumbersState,
} from '../trainers/numbers/js/numbers_engine.js';
import { NUMBERS_GLOSSARY, NUMBERS_QUESTS, NUMBERS_TOUR_STEPS } from '../trainers/numbers/js/numbers_content.js';

// 1. Base conversion & validation
assert.equal(parseNumberInBase('1A', 16).value, 26);
assert.equal(parseNumberInBase('0xFF', 16).value, 255);
assert.equal(parseNumberInBase('00101010', 2).value, 42);
assert.equal(parseNumberInBase('755', 8).value, 493);
assert.equal(parseNumberInBase('2G', 16).ok, false);
assert.equal(parseNumberInBase('102', 2).ok, false);

const f26 = formatBases(26);
assert.equal(f26.bin8, '00011010');
assert.equal(f26.hex, '1A');
assert.equal(f26.oct, '32');

// 2. Bitwise logic
assert.equal(computeBitLogic(192, 224, 'AND').result, 192);
assert.equal(computeBitLogic(192, 32, 'OR').result, 224);
assert.equal(computeBitLogic(65, 42, 'XOR').result, 107);
assert.equal(computeBitLogic(107, 42, 'XOR').result, 65);
assert.equal(computeBitLogic(0, 0, 'NOT').result, 255);

// 3. UTF-8 byte inspection
const utf = inspectUtf8Text('Aä€🚀');
assert.equal(utf.charCount, 4);
assert.equal(utf.chars[0].byteCount, 1);
assert.equal(utf.chars[1].byteCount, 2);
assert.equal(utf.chars[2].byteCount, 3);
assert.equal(utf.chars[3].byteCount, 4);
assert.equal(utf.totalBytes, 10);

// 4. Data sizes & IHK transfer time
const ihk = calculateDataTransfer(1, 'KiB', 8, 'kbit/s');
assert.equal(ihk.ok, true);
assert.equal(ihk.totalBytes, 1024);
assert.equal(ihk.totalBits, 8192);
assert.equal(Number(ihk.seconds.toFixed(4)), 1.024);

const hdd = calculateDataTransfer(1, 'TB', 1, 'Gbit/s');
assert.ok(Math.abs(hdd.conversions.GiB - 931.3226) < 0.01);

// Regression checks: upper byte preserved on switch toggle, emoji truncation safe, blank/overflow rejected
let st16 = stepNumbersState(createInitialNumbersState(), { type: 'SET_VALUE_BASE', base: 10, raw: '256' }).state;
st16 = stepNumbersState(st16, { type: 'TOGGLE_BIT', index: 7 }).state;
assert.equal(st16.value, 257);
assert.equal(inspectUtf8Text('a'.repeat(63) + '🚀').chars.at(-1).char, '🚀');
assert.equal(computeBitLogic('', 5, 'AND').ok, false);
assert.equal(calculateDataTransfer('', 'KiB', 8, 'kbit/s').ok, false);
assert.equal(calculateDataTransfer(1e308, 'TB', 1, 'kbit/s').ok, false);

// 5. All 8 Quests via reducer
let st = createInitialNumbersState();
st = stepNumbersState(st, { type: 'SET_VALUE_BASE', base: 10, raw: '42' }).state;
st = stepNumbersState(st, { type: 'SET_VALUE_BASE', base: 16, raw: 'FF' }).state;
st = stepNumbersState(st, { type: 'SET_VALUE_BASE', base: 8, raw: '755' }).state;
st = stepNumbersState(st, { type: 'SET_LOGIC', a: 192, b: 224, op: 'AND' }).state;
st = stepNumbersState(st, { type: 'SET_LOGIC', a: 65, b: 42, op: 'XOR' }).state;
st = stepNumbersState(st, { type: 'SET_UTF8', text: 'Hallo ä€' }).state;
st = stepNumbersState(st, { type: 'CALC_TRANSFER', amount: 1, sizeUnit: 'KiB', speed: 8, speedUnit: 'kbit/s' }).state;
st = stepNumbersState(st, { type: 'CALC_TRANSFER', amount: 1, sizeUnit: 'TB', speed: 1, speedUnit: 'Gbit/s' }).state;

for (const q of NUMBERS_QUESTS) {
  assert.equal(q.check(st), true, `Quest ${q.id} should be solved`);
}
assert.equal(NUMBERS_QUESTS.length, 8);
assert.ok(NUMBERS_TOUR_STEPS.length >= 6);
assert.ok(NUMBERS_GLOSSARY.length >= 10);

console.log('TEST_NUMBERS_TRAINER_PASSED (8/8 Quests + Bases + BitLogic + UTF-8 + KiB/KB Transfer)');
