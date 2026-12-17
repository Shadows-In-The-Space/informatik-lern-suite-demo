/**
 * Method Lookup, Override Resolution & super() Tracer.
 * Produces deterministic TraceEvent[] so the UI can animate each step up the class hierarchy.
 */

const MAX_CALL_DEPTH = 12;

export function invokeMethod(world, instanceId, methodName, args = [], opts = {}) {
  const recordUndo = opts.recordUndo !== false;
  const inst = world.instances.get(instanceId);
  if (!inst) {
    return {
      ok: false,
      error: `Objekt "${instanceId}" nicht in der Garage gefunden.`,
      trace: [],
    };
  }

  const snap = world.snapshot();
  const trace = [];
  const res = _dispatchOnChain(world, inst, inst.className, methodName, args, trace, 0, false);

  if (!res.ok) {
    world.restoreSnapshot(snap);
    return { ok: false, error: res.error, coach: res.coach || '', trace };
  }

  world.eventLog.push(`call:${inst.className}:${inst.id}.${methodName}`);
  if (recordUndo) world.pushSnapshot(snap);
  return {
    ok: true,
    instance: inst,
    definedIn: res.definedIn,
    message: res.message,
    trace,
  };
}

function _dispatchOnChain(world, inst, startClass, methodName, args, trace, depth, isSuper) {
  if (depth >= MAX_CALL_DEPTH) {
    return { ok: false, error: 'Maximale Aufruftiefe erreicht (Schutz vor Endlos-Rekursion).' };
  }

  const chain = world.getChain(startClass);
  for (const cls of chain) {
    const found = cls.methods.find((m) => m.name === methodName);
    if (!found) {
      trace.push({
        step: trace.length + 1,
        kind: 'miss',
        className: cls.name,
        methodName,
        isSuper,
        text: `Pruefe ${cls.name}.${methodName}() → nicht hier definiert, gehe zur Elternklasse ↑`,
      });
      continue;
    }

    if (found.isAbstract) {
      trace.push({
        step: trace.length + 1,
        kind: 'error',
        className: cls.name,
        methodName,
        text: `${cls.name}.${methodName}() ist abstrakt und nicht ueberschrieben.`,
      });
      return { ok: false, error: `${cls.name}.${methodName}() ist abstrakt.` };
    }

    const isOverride =
      cls.parent &&
      world.getChain(cls.parent).some((p) => p.methods.some((pm) => pm.name === methodName));

    trace.push({
      step: trace.length + 1,
      kind: isOverride ? 'hit_override' : 'hit',
      className: cls.name,
      methodName,
      isSuper,
      text: isSuper
        ? `super() Treffer in Elternklasse ${cls.name}.${methodName}() fuer Instanz ${inst.id}`
        : isOverride
          ? `Treffer (Override ⚡) in ${cls.name}.${methodName}() fuer Instanz ${inst.id}!`
          : `Treffer in ${cls.name}.${methodName}()${cls.name !== inst.className ? ` (geerbt von ${cls.name})` : ''} fuer Instanz ${inst.id}!`,
    });

    // Handle super() call before subclass body
    if (found.usesSuper && cls.parent) {
      trace.push({
        step: trace.length + 1,
        kind: 'super',
        className: cls.name,
        targetParent: cls.parent,
        methodName,
        text: `${cls.name}.${methodName}() ruft super().${methodName}() auf → springt zu ${cls.parent} (Empfaenger bleibt ${inst.id})`,
      });
      const supRes = _dispatchOnChain(
        world,
        inst,
        cls.parent,
        methodName,
        args,
        trace,
        depth + 1,
        true
      );
      if (!supRes.ok) return supRes;
    }

    const exec = _executeAction(inst, found.action, args);
    trace.push({
      step: trace.length + 1,
      kind: 'exec',
      className: cls.name,
      methodName,
      text: exec.summary,
    });

    return {
      ok: true,
      definedIn: cls.name,
      message: exec.summary,
    };
  }

  return {
    ok: false,
    error: `Methode "${methodName}()" gibt es weder in ${startClass} noch in einer Elternklasse.`,
    coach: `Pruefe die Methoden-Liste von ${inst.className} links im Stammbaum!`,
  };
}

function _executeAction(inst, action, args) {
  const s = inst.state;
  const numArg = args.length > 0 && !Number.isNaN(Number(args[0])) ? Number(args[0]) : null;

  switch (action.kind) {
    case 'start': {
      s.motorAn = true;
      inst.lastSound = action.sound || 'Motor laeuft!';
      if (s.geschwindigkeit === 0) {
        s.geschwindigkeit = 15;
        inst.trackPos = Math.min(82, inst.trackPos + 12);
      }
      return { summary: `${inst.id}: motorAn = true · "${inst.lastSound}"` };
    }

    case 'accelerate': {
      if (!s.motorAn) s.motorAn = true;
      const fuel = s._tankstand ?? 50;
      if (fuel <= 0) {
        inst.lastSound = 'Tank leer! Bitte tanken() ⛽';
        return { summary: `${inst.id}: Tank ist leer (0 %) – rufe zuerst ${inst.id}.tanken(30) auf!` };
      }
      const bonus = s.turboAktiv && action.turboBonus ? action.turboBonus : 0;
      const delta = (numArg !== null ? Math.max(1, numArg) : action.defaultDelta || 20) + bonus;
      const maxSpd = action.maxSpeed || 180;
      s.geschwindigkeit = Math.min(maxSpd, (s.geschwindigkeit || 0) + delta);
      s._tankstand = Math.max(0, fuel - (action.fuelCost || 5));
      inst.trackPos = Math.min(85, inst.trackPos + Math.round(delta / 3));
      inst.lastSound = `${action.sound || 'Wroom!'} (${s.geschwindigkeit} km/h)`;
      return {
        summary: `${inst.id}: geschwindigkeit = ${s.geschwindigkeit} km/h, _tankstand = ${s._tankstand} %`,
      };
    }

    case 'brake': {
      s.geschwindigkeit = 0;
      if ('wheelieAktiv' in s) s.wheelieAktiv = false;
      inst.trackPos = Math.max(0, inst.trackPos - 10);
      inst.lastSound = action.sound || 'Angehalten 🛑';
      return { summary: `${inst.id}: geschwindigkeit = 0 km/h · "${inst.lastSound}"` };
    }

    case 'refuel': {
      const amount = numArg !== null ? numArg : action.defaultAmount || 25;
      if (amount <= 0) {
        inst.lastSound = 'Menge muss > 0 sein!';
        return { summary: `${inst.id}: tanken() lehnt ungueltigen Wert (${amount}) ab – Kapselung schuetzt den Tank!` };
      }
      const before = s._tankstand ?? 0;
      s._tankstand = Math.min(100, before + amount);
      inst.lastSound = `Getankt! ⛽ ${s._tankstand} %`;
      return { summary: `${inst.id}: _tankstand sicher ueber tanken(${amount}) geaendert: ${before} % → ${s._tankstand} %` };
    }

    case 'toggle': {
      const field = action.field;
      s[field] = !s[field];
      inst.lastSound = s[field] ? action.onSound : action.offSound;
      return { summary: `${inst.id}: ${field} = ${s[field]} · "${inst.lastSound}"` };
    }

    case 'board': {
      const add = numArg !== null ? Math.max(0, numArg) : action.defaultAmount || 5;
      const maxSeats = s.sitzplaetze || 40;
      const before = s.fahrgaeste || 0;
      s.fahrgaeste = Math.min(maxSeats, before + add);
      inst.lastSound = `${s.fahrgaeste}/${maxSeats} Fahrgaeste an Bord 🚌`;
      return { summary: `${inst.id}: fahrgaeste = ${s.fahrgaeste} (max. ${maxSeats})` };
    }

    case 'load': {
      const add = numArg !== null ? Math.max(0, numArg) : action.defaultAmount || 6;
      const maxT = s.maxLadungTonnen || 24;
      const before = s.ladungTonnen || 0;
      s.ladungTonnen = Math.min(maxT, before + add);
      if ('muldeGekippt' in s) s.muldeGekippt = false;
      inst.lastSound = `Beladen: ${s.ladungTonnen}/${maxT} t 📦`;
      return { summary: `${inst.id}: ladungTonnen = ${s.ladungTonnen} t (max. ${maxT} t)` };
    }

    case 'dump': {
      s.muldeGekippt = !s.muldeGekippt;
      if (s.muldeGekippt) s.ladungTonnen = 0;
      inst.lastSound = s.muldeGekippt ? action.sound : 'Mulde wieder unten';
      return { summary: `${inst.id}: muldeGekippt = ${s.muldeGekippt}, ladungTonnen = ${s.ladungTonnen} t` };
    }

    case 'sound':
    default: {
      inst.lastSound = action.sound || 'Aktion ausgefuehrt!';
      return { summary: `${inst.id}: "${inst.lastSound}"` };
    }
  }
}

/**
 * Polymorphism demo: invoke the same method on EVERY instance in the garage
 * as a single atomic Undo unit!
 */
export function invokePolymorphic(world, methodName, args = []) {
  const snap = world.snapshot();
  const results = [];
  const okTypes = new Set();
  for (const inst of world.instances.values()) {
    const r = invokeMethod(world, inst.id, methodName, args, { recordUndo: false });
    if (r.ok) okTypes.add(inst.className);
    results.push({ id: inst.id, className: inst.className, ...r });
  }
  if (results.some((r) => r.ok)) {
    world.eventLog.push(`poly:${methodName}:types=${okTypes.size}:total=${results.length}`);
    world.pushSnapshot(snap);
  }
  return results;
}
