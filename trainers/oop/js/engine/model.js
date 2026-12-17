/**
 * Core deterministic OOP World Model:
 * - Class registry (Map) with inheritance & cycle detection
 * - Instance registry (Map) with deterministic IDs & strict encapsulation
 * - Safe snapshot-based Undo & 1-click Reset
 */

import { createInitialClasses } from './catalog.js';

export const MAX_INSTANCES = 20;
export const MAX_INHERITANCE_DEPTH = 12;

export class OOPWorld {
  constructor() {
    this.classes = new Map();
    this.instances = new Map();
    this.counters = new Map();
    this.undoStack = [];
    this.eventLog = [];
    this.reset();
  }

  reset() {
    this.classes = new Map();
    for (const cls of createInitialClasses()) {
      this.classes.set(cls.name, structuredClone(cls));
    }
    this.instances = new Map();
    this.counters = new Map();
    this.undoStack = [];
    this.eventLog = [];
  }

  snapshot() {
    return {
      classes: Array.from(this.classes.entries()).map(([k, v]) => [k, structuredClone(v)]),
      instances: Array.from(this.instances.entries()).map(([k, v]) => [k, structuredClone(v)]),
      counters: Array.from(this.counters.entries()),
      eventLog: [...this.eventLog],
    };
  }

  pushSnapshot(snap) {
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  restoreSnapshot(snap) {
    this.classes = new Map(snap.classes.map(([k, v]) => [k, structuredClone(v)]));
    this.instances = new Map(snap.instances.map(([k, v]) => [k, structuredClone(v)]));
    this.counters = new Map(snap.counters);
    this.eventLog = [...snap.eventLog];
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    this.restoreSnapshot(this.undoStack.pop());
    return true;
  }

  /**
   * Returns chain from class up to root: [Rennauto, Auto, Fahrzeug].
   */
  getChain(className) {
    const chain = [];
    const seen = new Set();
    let curName = className;
    while (curName) {
      if (seen.has(curName) || chain.length >= MAX_INHERITANCE_DEPTH) break;
      const cls = this.classes.get(curName);
      if (!cls) break;
      seen.add(curName);
      chain.push(cls);
      curName = cls.parent;
    }
    return chain;
  }

  /**
   * Resolve effective attributes with origin metadata:
   * status: 'inherited' | 'new' | 'override' | 'private'
   */
  getEffectiveAttributes(className) {
    const chain = this.getChain(className).reverse(); // root -> leaf
    const byName = new Map();

    for (const cls of chain) {
      for (const attr of cls.attributes) {
        const prev = byName.get(attr.name);
        if (!prev) {
          byName.set(attr.name, {
            ...attr,
            definedIn: cls.name,
            originStatus: attr.isPrivate
              ? 'private'
              : cls.name === className
                ? 'new'
                : 'inherited',
          });
        } else {
          byName.set(attr.name, {
            ...prev,
            defaultValue: attr.defaultValue,
            definedIn: cls.name,
            inheritedFrom: prev.definedIn,
            originStatus: prev.isPrivate
              ? 'private'
              : cls.name === className
                ? 'override'
                : 'inherited',
          });
        }
      }
    }
    return Array.from(byName.values());
  }

  /**
   * Resolve effective methods with origin & override metadata.
   */
  getEffectiveMethods(className) {
    const chain = this.getChain(className).reverse(); // root -> leaf
    const byName = new Map();

    for (const cls of chain) {
      for (const m of cls.methods) {
        const prev = byName.get(m.name);
        if (!prev) {
          byName.set(m.name, {
            ...m,
            definedIn: cls.name,
            overridesClass: null,
            originStatus: cls.name === className ? 'new' : 'inherited',
          });
        } else {
          byName.set(m.name, {
            ...m,
            definedIn: cls.name,
            overridesClass: prev.definedIn,
            originStatus: cls.name === className ? 'override' : 'inherited',
          });
        }
      }
    }
    return Array.from(byName.values());
  }

  /**
   * Create a custom subclass safely (with identifier, parent, and cycle checks).
   */
  defineClass({
    name,
    parent,
    newAttrName = '',
    newAttrDefault = '',
    overrideStartSound = '',
    overrideUsesSuper = true,
    color = '#06b6d4',
    description = '',
  }) {
    const cleanName = (name || '').trim();
    if (!/^[A-Z][A-Za-z0-9_]{1,24}$/.test(cleanName)) {
      return {
        ok: false,
        error: 'Klassenname muss mit einem Grossbuchstaben beginnen (2–25 Zeichen, nur Buchstaben/Zahlen).',
      };
    }
    if (this.classes.has(cleanName)) {
      return { ok: false, error: `Die Klasse "${cleanName}" existiert bereits.` };
    }
    if (!parent || !this.classes.has(parent)) {
      return { ok: false, error: `Elternklasse "${parent || ''}" existiert nicht.` };
    }
    const parentChain = this.getChain(parent);
    if (parentChain.length >= MAX_INHERITANCE_DEPTH) {
      return { ok: false, error: `Maximale Vererbungstiefe (${MAX_INHERITANCE_DEPTH}) erreicht.` };
    }
    if (parentChain.some((c) => c.name === cleanName)) {
      return { ok: false, error: 'Zirkulaere Vererbung erkannt und blockiert!' };
    }

    const parentCls = this.classes.get(parent);
    const attributes = [
      { name: 'farbe', type: 'String', defaultValue: color, isPrivate: false },
    ];
    if (newAttrName && /^[a-z][A-Za-z0-9_]{1,24}$/.test(newAttrName.trim())) {
      const rawVal = String(newAttrDefault).trim();
      let parsedVal = rawVal;
      let valType = 'String';
      if (rawVal === 'true' || rawVal === 'false') {
        parsedVal = rawVal === 'true';
        valType = 'Boolean';
      } else if (rawVal !== '' && !Number.isNaN(Number(rawVal))) {
        parsedVal = Number(rawVal);
        valType = 'Number';
      }
      attributes.push({
        name: newAttrName.trim(),
        type: valType,
        defaultValue: parsedVal,
        isPrivate: false,
      });
    }

    const parentMethods = this.getEffectiveMethods(parent);
    const parentStart = parentMethods.find((m) => m.name === 'starten');
    const canUseSuperStart = Boolean(parentStart && !parentStart.isAbstract);

    const methods = [];
    if (overrideStartSound && overrideStartSound.trim()) {
      methods.push({
        name: 'starten',
        params: [],
        isAbstract: false,
        usesSuper: Boolean(overrideUsesSuper && canUseSuperStart),
        summary: `Eigener Override fuer starten() in ${cleanName}.`,
        action: { kind: 'start', sound: overrideStartSound.trim().slice(0, 80) },
      });
    }

    const definedMethodNames = new Set(methods.map((m) => m.name));
    const hasUnimplementedAbstract = parentMethods.some(
      (m) => m.isAbstract && !definedMethodNames.has(m.name)
    );

    const snap = this.snapshot();
    const newCls = {
      name: cleanName,
      parent,
      isAbstract: hasUnimplementedAbstract,
      isCustom: true,
      svgType: parentCls.svgType === 'fahrzeug' ? 'auto' : parentCls.svgType,
      description:
        description.trim() ||
        (hasUnimplementedAbstract
          ? `Eigene abstrakte Unterklasse von ${parent} (starten() noch nicht ueberschrieben).`
          : `Eigene Unterklasse von ${parent}.`),
      attributes,
      methods,
    };
    this.classes.set(cleanName, newCls);
    this.eventLog.push(`class:${cleanName}:${parent}`);
    this.pushSnapshot(snap);
    return { ok: true, cls: newCls };
  }

  /**
   * Instantiate a concrete class into a living vehicle object in the garage.
   */
  instantiate(className, customVarName = null, overrides = {}) {
    const cls = this.classes.get(className);
    if (!cls) {
      return { ok: false, error: `Klasse "${className}" wurde nicht gefunden.` };
    }
    if (cls.isAbstract) {
      return {
        ok: false,
        error: `Abstrakte Klasse "${className}" kann nicht direkt gebaut werden!`,
        coach: `"${className}" ist nur ein Grund-Bauplan (abstrakt). Waehle eine konkrete Kindklasse wie Auto, Cabrio, Rennauto, Motorrad, Bus oder LKW!`,
        eventTag: `blocked_abstract:${className}`,
      };
    }
    if (this.instances.size >= MAX_INSTANCES) {
      return {
        ok: false,
        error: `Garage ist voll (max. ${MAX_INSTANCES} Instanzen). Loesche ein Objekt oder klicke Reset.`,
      };
    }

    let id = customVarName ? customVarName.trim() : '';
    if (id) {
      if (!/^[a-z_][a-zA-Z0-9_]{0,24}$/.test(id)) {
        return { ok: false, error: `Ungueltiger Variablenname "${id}". Nutze Kleinbuchstaben, z. B. meinAuto.` };
      }
      if (this.instances.has(id)) {
        return { ok: false, error: `Ein Objekt namens "${id}" steht bereits in der Garage.` };
      }
    } else {
      const base = className.toLowerCase();
      let n = (this.counters.get(base) || 0) + 1;
      while (this.instances.has(`${base}_${n}`)) n++;
      this.counters.set(base, n);
      id = `${base}_${n}`;
    }

    const attrs = this.getEffectiveAttributes(className);
    const state = {};
    const privateFields = [];
    for (const a of attrs) {
      state[a.name] = a.defaultValue;
      if (a.isPrivate) privateFields.push(a.name);
    }
    for (const [k, v] of Object.entries(overrides)) {
      if (k in state && !privateFields.includes(k)) {
        state[k] = v;
      }
    }

    const snap = this.snapshot();
    const inst = {
      id,
      className,
      svgType: cls.svgType,
      state,
      privateFields,
      lastSound: '',
      trackPos: 0,
    };
    this.instances.set(id, inst);
    this.eventLog.push(`new:${className}:${id}`);
    this.pushSnapshot(snap);
    return { ok: true, instance: inst };
  }

  /**
   * Update a public attribute on an instance; blocks private attributes with a German OOP coach hint!
   */
  setAttribute(instanceId, attrName, value) {
    const inst = this.instances.get(instanceId);
    if (!inst) {
      return { ok: false, error: `Objekt "${instanceId}" existiert nicht in der Garage.` };
    }
    if (inst.privateFields.includes(attrName) || attrName.startsWith('_')) {
      this.eventLog.push(`blocked_private:${instanceId}.${attrName}`);
      return {
        ok: false,
        error: `Zugriff verweigert: "${attrName}" ist privat 🔒 (Kapselung)!`,
        coach: `Genau das ist Kapselung: Das Feld "${attrName}" ist geschuetzt, damit niemand ungueltige Werte (wie -50 oder 999 % Tank) direkt eintraegt. Nutze stattdessen die sichere Methode ${instanceId}.tanken(30)!`,
      };
    }
    if (!Object.prototype.hasOwnProperty.call(inst.state, attrName)) {
      return {
        ok: false,
        error: `Objekt "${instanceId}" (${inst.className}) hat kein Attribut "${attrName}".`,
      };
    }
    const snap = this.snapshot();
    const prev = inst.state[attrName];
    inst.state[attrName] = value;
    this.eventLog.push(`set:${instanceId}.${attrName}`);
    this.pushSnapshot(snap);
    return { ok: true, instance: inst, prev, value };
  }

  removeInstance(instanceId) {
    if (!this.instances.has(instanceId)) return false;
    const snap = this.snapshot();
    this.instances.delete(instanceId);
    this.pushSnapshot(snap);
    return true;
  }
}
