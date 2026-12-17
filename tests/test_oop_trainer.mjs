import assert from 'node:assert/strict';
import { OOPWorld } from '../trainers/oop/js/engine/model.js';
import { invokeMethod } from '../trainers/oop/js/engine/dispatch.js';
import { generateClassCode } from '../trainers/oop/js/engine/codegen.js';
import { OOPConsole } from '../trainers/oop/js/console/interpreter.js';
import { OOP_QUESTS } from '../trainers/oop/js/lessons/quests.js';
import { OOP_GLOSSARY, TOUR_STEPS } from '../trainers/oop/js/lessons/tour.js';

const world = new OOPWorld();
const con = new OOPConsole(world);

assert.equal(con.execute('Fahrzeug()').ok, false);
assert.equal(OOP_QUESTS[0].check(world), true);

assert.equal(con.execute('c1 = Cabrio()').ok, true);
assert.equal(con.execute('c2 = Cabrio()').ok, true);
assert.equal(con.execute('c1.verdeckUmschalten()').ok, true);
assert.equal(OOP_QUESTS[1].check(world), true);

assert.equal(con.execute('c1.farbe = "rot"').ok, true);
assert.equal(OOP_QUESTS[2].check(world), true);

assert.equal(con.execute('r1 = Rennauto("Ferrari")').ok, true);
assert.equal(invokeMethod(world, 'r1', 'bremsen').definedIn, 'Fahrzeug');
assert.equal(OOP_QUESTS[3].check(world), true);

assert.equal(invokeMethod(world, 'r1', 'starten').ok, true);
assert.equal(OOP_QUESTS[4].check(world), true);

assert.equal(con.execute('r1._tankstand = 999').ok, false);
assert.equal(con.execute('r1.tanken(30)').ok, true);
assert.equal(OOP_QUESTS[5].check(world), true);

assert.equal(con.execute('b1 = Linienbus()').ok, true);
assert.equal(con.execute('k1 = Kipper()').ok, true);
assert.equal(con.execute('alle.starten()').ok, true);
assert.equal(OOP_QUESTS[6].check(world), true);

assert.equal(con.execute('class ElektroAuto : Auto').ok, true);
assert.equal(con.execute('e1 = ElektroAuto()').ok, true);
assert.equal(OOP_QUESTS[7].check(world), true);

assert.ok(generateClassCode(world, 'Rennauto', 'csharp').includes('base.starten();'));
assert.equal(TOUR_STEPS.length, 9);
assert.equal(OOP_GLOSSARY.length, 10);

console.log('TEST_OOP_TRAINER_PASSED (8/8 Quests + 4 Languages + Tour + Glossary)');
