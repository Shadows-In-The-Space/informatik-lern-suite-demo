/**
 * 100 % safe mini OOP console interpreter (ZERO eval / ZERO new Function).
 * Accepts beginner-friendly Python- or JS-style commands:
 *   meinAuto = Cabrio()
 *   meinAuto = new Rennauto("Ferrari")
 *   meinAuto.starten()
 *   meinAuto.tanken(30)
 *   meinAuto.farbe = "#22c55e"
 *   meinAuto._tankstand = 999   (blocked with Encapsulation Coach!)
 *   alle.starten()              (Polymorphism across all garage instances!)
 *   class ElektroAuto extends Auto
 *   inspect meinAuto / help / clear
 */

import { invokeMethod, invokePolymorphic } from '../engine/dispatch.js';

const COLOR_ALIASES = new Map([
  ['rot', '#ef4444'],
  ['blau', '#3b82f6'],
  ['gruen', '#22c55e'],
  ['grün', '#22c55e'],
  ['gelb', '#eab308'],
  ['orange', '#f97316'],
  ['lila', '#a855f7'],
  ['pink', '#ec4899'],
  ['schwarz', '#334155'],
  ['weiss', '#e2e8f0'],
  ['weiß', '#e2e8f0'],
]);

function parseArgList(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return [];
  const parts = trimmed.match(/(?:[^,"']+|"[^"]*"|'[^']*')+/g) || [];
  return parts.map((p) => parseValue(p.trim()));
}

function parseValue(raw) {
  const t = (raw || '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    const inner = t.slice(1, -1);
    return COLOR_ALIASES.get(inner.toLowerCase()) ?? inner;
  }
  if (t === 'true' || t === 'True') return true;
  if (t === 'false' || t === 'False') return false;
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  return COLOR_ALIASES.get(t.toLowerCase()) ?? t;
}

export class OOPConsole {
  constructor(world) {
    this.world = world;
    this.history = [];
  }

  execute(rawLine) {
    const line = (rawLine || '').trim().replace(/;$/, '');
    if (!line) return { ok: true, output: '', trace: [] };
    if (line.length > 240) {
      return { ok: false, error: 'Eingabe zu lang (max. 240 Zeichen).' };
    }
    this.history.push(line);

    if (line === 'clear') return { ok: true, clear: true, output: '', trace: [] };
    if (line === 'help') {
      return {
        ok: true,
        output: [
          'Verfuegbare OOP-Konsolenbefehle (Python- & JS-Stil erlaubt):',
          '  auto1 = Cabrio()                   → neues Objekt aus Bauplan bauen',
          '  f1 = new Rennauto("Ferrari")       → Objekt mit eigenem Markennamen bauen',
          '  auto1.starten()                    → Methode aufrufen (mit Lookup-Trace!)',
          '  auto1.tanken(30)                   → sichere Methode fuer privates _tankstand',
          '  auto1.farbe = "rot"                → oeffentliches Attribut aendern',
          '  auto1._tankstand = 999             → teste Kapselungs-Schutz!',
          '  alle.starten() / alle.hupen()      → Polymorphie: alle Fahrzeuge gleichzeitig!',
          '  class ElektroAuto extends Auto     → eigene Unterklasse anlegen',
          '  inspect auto1                      → alle Attribute & Methoden anzeigen',
        ].join('\n'),
        trace: [],
      };
    }

    // 1. inspect <obj>
    const inspectM = line.match(/^inspect\s+([a-zA-Z_][a-zA-Z0-9_]*)$/);
    if (inspectM) {
      const inst = this.world.instances.get(inspectM[1]);
      if (!inst) return { ok: false, error: `Objekt "${inspectM[1]}" steht nicht in der Garage.` };
      const rows = Object.entries(inst.state).map(([k, v]) => {
        const lock = inst.privateFields.includes(k) ? ' [privat 🔒]' : '';
        return `  ${k} = ${JSON.stringify(v)}${lock}`;
      });
      return {
        ok: true,
        output: `Objekt ${inst.id} (Instanz von ${inst.className}):\n${rows.join('\n')}`,
        trace: [],
      };
    }

    // 2. class Sub extends Parent  OR  class Sub(Parent)  OR  class Sub : Parent (C#)
    const clsM = line.match(
      /^class\s+([A-Z][A-Za-z0-9_]*)\s*(?:extends\s+([A-Z][A-Za-z0-9_]*)|:\s*([A-Z][A-Za-z0-9_]*)|\(\s*([A-Z][A-Za-z0-9_]*)\s*\)):?$/
    );
    if (clsM) {
      const subName = clsM[1];
      const parentName = clsM[2] || clsM[3] || clsM[4];
      const res = this.world.defineClass({
        name: subName,
        parent: parentName,
        overrideStartSound: `${subName} startet leise & modern! ⚡`,
      });
      if (!res.ok) return { ok: false, error: res.error };
      return {
        ok: true,
        output: `Klasse ${subName} (erbt von ${parentName}) erfolgreich angelegt!`,
        coach: `Du kannst jetzt sofort Instanzen bauen, z. B.: mein_${subName.toLowerCase()} = ${subName}()`,
        selectClass: subName,
        trace: [],
      };
    }

    // 3. Instantiation: var = [new] ClassName(args)  OR  [new] ClassName(args)
    const newM = line.match(
      /^(?:(?:let|const|var)\s+)?(?:([a-z_][a-zA-Z0-9_]*)\s*=\s*)?(?:new\s+)?([A-Z][A-Za-z0-9_]*)\s*\(([^)]*)\)$/
    );
    if (newM) {
      const varName = newM[1] || null;
      const clsName = newM[2];
      const args = parseArgList(newM[3]);
      const overrides = {};
      if (args[0] !== undefined && typeof args[0] === 'string') overrides.marke = args[0];
      if (args[1] !== undefined && typeof args[1] === 'string') overrides.farbe = args[1];

      const res = this.world.instantiate(clsName, varName, overrides);
      if (!res.ok) {
        if (res.eventTag) this.world.eventLog.push(res.eventTag);
        return { ok: false, error: res.error, coach: res.coach || '' };
      }
      return {
        ok: true,
        output: `Gebaut: ${res.instance.id} = ${clsName}()`,
        coach: `Schau rechts in die Garage: "${res.instance.id}" ist jetzt ein eigenstaendiges Objekt aus dem Bauplan ${clsName}!`,
        selectClass: clsName,
        trace: [],
      };
    }

    // 4. Polymorphic call: alle.method(args)
    const polyM = line.match(/^alle\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)$/);
    if (polyM) {
      const methodName = polyM[1];
      const args = parseArgList(polyM[2]);
      if (this.world.instances.size === 0) {
        return {
          ok: false,
          error: 'Die Garage ist noch leer!',
          coach: 'Baue erst 2–3 verschiedene Fahrzeuge (z. B. Rennauto, Linienbus, Kipper) und starte dann alle gemeinsam.',
        };
      }
      const results = invokePolymorphic(this.world, methodName, args);
      const lines = results.map((r) =>
        r.ok ? `  [${r.className}] ${r.message}` : `  [${r.className}] ${r.id}: ${r.error}`
      );
      const firstTrace = results.find((r) => r.trace?.length)?.trace || [];
      return {
        ok: true,
        output: `Polymorphie-Lauf fuer alle.${methodName}():\n${lines.join('\n')}`,
        coach: 'Ein einziger Befehl – aber jedes Fahrzeug fuehrt die zu seiner Klasse passende Methode aus!',
        trace: firstTrace,
        polyResults: results,
      };
    }

    // 5. Method call: obj.method(args)
    const callM = line.match(/^([a-z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)$/);
    if (callM) {
      const [, objId, methodName, rawArgs] = callM;
      const args = parseArgList(rawArgs);
      const res = invokeMethod(this.world, objId, methodName, args);
      if (!res.ok) return { ok: false, error: res.error, coach: res.coach || '', trace: res.trace || [] };
      return {
        ok: true,
        output: res.message,
        coach: res.definedIn !== res.instance.className
          ? `Vererbung live: "${methodName}()" war nicht in ${res.instance.className}, sondern wurde von Elternklasse ${res.definedIn} geerbt!`
          : `Methode "${methodName}()" wurde direkt in ${res.definedIn} gefunden und fuer ${objId} ausgefuehrt.`,
        trace: res.trace,
      };
    }

    // 6. Attribute assignment: obj.attr = value
    const setM = line.match(/^([a-z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (setM) {
      const [, objId, attrName, rawVal] = setM;
      const val = parseValue(rawVal);
      const res = this.world.setAttribute(objId, attrName, val);
      if (!res.ok) return { ok: false, error: res.error, coach: res.coach || '' };
      return {
        ok: true,
        output: `${objId}.${attrName} = ${JSON.stringify(val)}`,
        coach: `Nur das Objekt "${objId}" wurde geaendert – der Bauplan ${res.instance.className} und andere Objekte bleiben unberuehrt!`,
        trace: [],
      };
    }

    return {
      ok: false,
      error: `Befehl nicht verstanden: "${line}"`,
      coach: 'Tippe "help" fuer Beispiele (z. B. a1 = Cabrio(), a1.starten(), a1.farbe = "rot" oder alle.starten()).',
    };
  }
}
