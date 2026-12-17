/**
 * Safe Zero-eval Mini-AST-Interpreter for Beginner & IHK-FIAE Coding Exercises.
 * - Strict operation budget (stops infinite loops cleanly!)
 * - Strict recursion depth & array size caps
 * - Supports variables, numbers/strings/booleans, 1D/2D arrays + methods,
 *   if/else, for, while, functions + return, print().
 * - Friendly German Error Coach distinguishing Syntax-, Laufzeit- & Logikfehler.
 */

const MAX_OPS = 3000;
const MAX_DEPTH = 48;
const MAX_ARR_LEN = 300;

class CoachError extends Error {
  constructor(kind, message, line = 1, coach = '') {
    super(message);
    this.kind = kind; // 'Syntaxfehler' | 'Laufzeitfehler' | 'Endlosschleife'
    this.line = line;
    this.coach = coach;
  }
}

function tokenize(src) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const kw = new Set(['let', 'var', 'const', 'if', 'else', 'for', 'while', 'function', 'return', 'true', 'false']);

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n') { line++; i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      let val = '';
      i++;
      while (i < src.length && src[i] !== q) {
        if (src[i] === '\n') throw new CoachError('Syntaxfehler', `Zeile ${line}: Anführungszeichen nicht geschlossen.`, line, 'Jeder Text braucht vorne und hinten dasselbe Anführungszeichen (z. B. "Hallo").');
        val += src[i++];
      }
      if (i >= src.length) throw new CoachError('Syntaxfehler', `Zeile ${line}: Text nicht geschlossen.`, line, 'Setze am Ende des Textes das schließende Anführungszeichen.');
      i++;
      tokens.push({ type: 'str', value: val, line });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let num = '';
      while (i < src.length && /[0-9.]/.test(src[i])) num += src[i++];
      tokens.push({ type: 'num', value: Number(num), line });
      continue;
    }
    if (/[a-zA-Z_äöüÄÖÜß]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_äöüÄÖÜß]/.test(src[i])) id += src[i++];
      tokens.push({ type: kw.has(id) ? 'kw' : 'id', value: id, line });
      continue;
    }
    const three = src.slice(i, i + 3);
    if (three === '===' || three === '!==') {
      tokens.push({ type: 'op', value: three, line });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-='].includes(two)) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }
    if ('+-*/%<>=!(),;{}[].'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line });
      i++;
      continue;
    }
    throw new CoachError('Syntaxfehler', `Zeile ${line}: Unbekanntes Zeichen "${ch}".`, line, 'Prüfe, ob sich hier ein Tippfehler eingeschlichen hat.');
  }
  tokens.push({ type: 'eof', value: '', line });
  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }
  peek(off = 0) { return this.tokens[this.pos + off] || this.tokens[this.tokens.length - 1]; }
  eat(type, val = null) {
    const t = this.peek();
    if (t.type !== type || (val !== null && t.value !== val)) {
      throw new CoachError(
        'Syntaxfehler',
        `Zeile ${t.line}: Erwartet "${val || type}", aber "${t.value || t.type}" gefunden.`,
        t.line,
        'Prüfe Klammern (), {}, [] und Semikolons in dieser Zeile.'
      );
    }
    this.pos++;
    return t;
  }
  match(type, val = null) {
    const t = this.peek();
    if (t.type === type && (val === null || t.value === val)) {
      this.pos++;
      return t;
    }
    return null;
  }

  parseProgram() {
    const body = [];
    while (this.peek().type !== 'eof') body.push(this.parseStmt());
    return { type: 'Program', body };
  }

  parseBlock() {
    this.eat('op', '{');
    const body = [];
    while (this.peek().type !== 'eof' && !(this.peek().type === 'op' && this.peek().value === '}')) {
      body.push(this.parseStmt());
    }
    this.eat('op', '}');
    return { type: 'Block', body };
  }

  parseStmt() {
    const t = this.peek();
    if (t.type === 'kw' && (t.value === 'let' || t.value === 'var' || t.value === 'const')) {
      this.pos++;
      const name = this.eat('id').value;
      let init = { type: 'Lit', value: null, line: t.line };
      if (this.match('op', '=')) init = this.parseExpr();
      this.match('op', ';');
      return { type: 'VarDecl', name, init, line: t.line };
    }
    if (t.type === 'kw' && t.value === 'function') {
      this.pos++;
      const name = this.eat('id').value;
      this.eat('op', '(');
      const params = [];
      if (!(this.peek().type === 'op' && this.peek().value === ')')) {
        do { params.push(this.eat('id').value); } while (this.match('op', ','));
      }
      this.eat('op', ')');
      const body = this.parseBlock();
      return { type: 'FuncDecl', name, params, body, line: t.line };
    }
    if (t.type === 'kw' && t.value === 'if') {
      this.pos++;
      this.eat('op', '(');
      const cond = this.parseExpr();
      this.eat('op', ')');
      const thenBranch = this.peek().value === '{' ? this.parseBlock() : this.parseStmt();
      let elseBranch = null;
      if (this.match('kw', 'else')) {
        elseBranch = this.peek().value === '{' ? this.parseBlock() : this.parseStmt();
      }
      return { type: 'If', cond, thenBranch, elseBranch, line: t.line };
    }
    if (t.type === 'kw' && t.value === 'while') {
      this.pos++;
      this.eat('op', '(');
      const cond = this.parseExpr();
      this.eat('op', ')');
      const body = this.peek().value === '{' ? this.parseBlock() : this.parseStmt();
      return { type: 'While', cond, body, line: t.line };
    }
    if (t.type === 'kw' && t.value === 'for') {
      this.pos++;
      this.eat('op', '(');
      const init = this.peek().value === ';' ? (this.pos++, null) : this.parseStmt();
      const cond = this.peek().value === ';' ? { type: 'Lit', value: true, line: t.line } : this.parseExpr();
      this.eat('op', ';');
      const update = this.peek().value === ')' ? null : this.parseExpr();
      this.eat('op', ')');
      const body = this.peek().value === '{' ? this.parseBlock() : this.parseStmt();
      return { type: 'For', init, cond, update, body, line: t.line };
    }
    if (t.type === 'kw' && t.value === 'return') {
      this.pos++;
      let expr = { type: 'Lit', value: null, line: t.line };
      if (!(this.peek().type === 'op' && (this.peek().value === ';' || this.peek().value === '}'))) {
        expr = this.parseExpr();
      }
      this.match('op', ';');
      return { type: 'Return', expr, line: t.line };
    }
    const expr = this.parseExpr();
    this.match('op', ';');
    return { type: 'ExprStmt', expr, line: t.line };
  }

  parseExpr() { return this.parseAssign(); }

  parseAssign() {
    const left = this.parseOr();
    const t = this.peek();
    if (t.type === 'op' && (t.value === '=' || t.value === '+=' || t.value === '-=')) {
      this.pos++;
      const right = this.parseAssign();
      return { type: 'Assign', op: t.value, left, right, line: t.line };
    }
    return left;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.match('op', '||')) left = { type: 'Bin', op: '||', left, right: this.parseAnd(), line: left.line };
    return left;
  }

  parseAnd() {
    let left = this.parseEq();
    while (this.match('op', '&&')) left = { type: 'Bin', op: '&&', left, right: this.parseEq(), line: left.line };
    return left;
  }

  parseEq() {
    let left = this.parseCmp();
    while (this.peek().type === 'op' && ['==', '!=', '===', '!=='].includes(this.peek().value)) {
      const op = this.tokens[this.pos++].value;
      left = { type: 'Bin', op, left, right: this.parseCmp(), line: left.line };
    }
    return left;
  }

  parseCmp() {
    let left = this.parseAdd();
    while (this.peek().type === 'op' && ['<', '<=', '>', '>='].includes(this.peek().value)) {
      const op = this.tokens[this.pos++].value;
      left = { type: 'Bin', op, left, right: this.parseAdd(), line: left.line };
    }
    return left;
  }

  parseAdd() {
    let left = this.parseMul();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.tokens[this.pos++].value;
      left = { type: 'Bin', op, left, right: this.parseMul(), line: left.line };
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (this.peek().type === 'op' && ['*', '/', '%'].includes(this.peek().value)) {
      const op = this.tokens[this.pos++].value;
      left = { type: 'Bin', op, left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  parseUnary() {
    const t = this.peek();
    if (t.type === 'op' && (t.value === '-' || t.value === '!')) {
      this.pos++;
      return { type: 'Unary', op: t.value, arg: this.parseUnary(), line: t.line };
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let node = this.parsePrimary();
    while (true) {
      const t = this.peek();
      if (t.type === 'op' && t.value === '(') {
        this.pos++;
        const args = [];
        if (!(this.peek().type === 'op' && this.peek().value === ')')) {
          do { args.push(this.parseExpr()); } while (this.match('op', ','));
        }
        this.eat('op', ')');
        node = { type: 'Call', callee: node, args, line: t.line };
      } else if (t.type === 'op' && t.value === '[') {
        this.pos++;
        const idx = this.parseExpr();
        this.eat('op', ']');
        node = { type: 'Index', obj: node, idx, line: t.line };
      } else if (t.type === 'op' && t.value === '.') {
        this.pos++;
        const prop = this.eat('id').value;
        node = { type: 'Member', obj: node, prop, line: t.line };
      } else if (t.type === 'op' && (t.value === '++' || t.value === '--')) {
        this.pos++;
        node = { type: 'Update', op: t.value, target: node, line: t.line };
      } else {
        break;
      }
    }
    return node;
  }

  parsePrimary() {
    const t = this.peek();
    if (t.type === 'num' || t.type === 'str') {
      this.pos++;
      return { type: 'Lit', value: t.value, line: t.line };
    }
    if (t.type === 'kw' && (t.value === 'true' || t.value === 'false')) {
      this.pos++;
      return { type: 'Lit', value: t.value === 'true', line: t.line };
    }
    if (t.type === 'id') {
      this.pos++;
      return { type: 'Ident', name: t.value, line: t.line };
    }
    if (t.type === 'op' && t.value === '(') {
      this.pos++;
      const e = this.parseExpr();
      this.eat('op', ')');
      return e;
    }
    if (t.type === 'op' && t.value === '[') {
      this.pos++;
      const items = [];
      if (!(this.peek().type === 'op' && this.peek().value === ']')) {
        do { items.push(this.parseExpr()); } while (this.match('op', ','));
      }
      this.eat('op', ']');
      return { type: 'ArrayLit', items, line: t.line };
    }
    throw new CoachError(
      'Syntaxfehler',
      `Zeile ${t.line}: Unerwartetes Token "${t.value || t.type}".`,
      t.line,
      'Hier wird eine Zahl, ein Text, eine Variable oder eine Liste [...] erwartet.'
    );
  }
}

class ReturnSignal {
  constructor(value) { this.value = value; }
}

class Scope {
  constructor(parent = null) {
    this.parent = parent;
    this.vars = new Map();
  }
  define(name, val) { this.vars.set(name, val); }
  get(name, line) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name, line);
    throw new CoachError('Laufzeitfehler', `Zeile ${line}: Variable "${name}" gibt es nicht.`, line, `Lege die Schublade zuerst mit "let ${name} = ...;" an!`);
  }
  set(name, val, line) {
    if (this.vars.has(name)) { this.vars.set(name, val); return; }
    if (this.parent) { this.parent.set(name, val, line); return; }
    throw new CoachError('Laufzeitfehler', `Zeile ${line}: Variable "${name}" wurde noch nicht angelegt.`, line, `Schreibe zuerst "let ${name} = ...;".`);
  }
}

function safeStringify(val) {
  try {
    return JSON.stringify(val);
  } catch {
    return '[Zyklische Struktur]';
  }
}

export function runSafeCode(source, { invokeFn = null, invokeArgs = [] } = {}) {
  const output = [];
  let ops = 0;
  let depth = 0;

  const tick = (line) => {
    if (++ops > MAX_OPS) {
      throw new CoachError(
        'Endlosschleife',
        `Zeile ${line}: Sicherheits-Stopp nach ${MAX_OPS} Schritten!`,
        line,
        'Deine Schleife (while/for) hört nicht auf! Prüfe, ob sich deine Zählvariable auch wirklich ändert.'
      );
    }
  };

  try {
    const ast = new Parser(tokenize(String(source || ''))).parseProgram();
    const globalScope = new Scope(null);

    globalScope.define('print', {
      __native: true,
      call: (args) => {
        output.push(args.map((a) => (Array.isArray(a) ? safeStringify(a) : String(a))).join(' '));
        return null;
      },
    });
    globalScope.define('Math', {
      floor: { __native: true, call: (a) => Math.floor(Number(a[0]) || 0) },
      abs: { __native: true, call: (a) => Math.abs(Number(a[0]) || 0) },
      min: { __native: true, call: (a) => Math.min(...a.map(Number)) },
      max: { __native: true, call: (a) => Math.max(...a.map(Number)) },
    });

    const evalNode = (node, scope) => {
      if (!node) return null;
      tick(node.line || 1);
      switch (node.type) {
        case 'Program': {
          let last = null;
          for (const st of node.body) last = evalNode(st, scope);
          return last;
        }
        case 'Block': {
          const inner = new Scope(scope);
          for (const st of node.body) evalNode(st, inner);
          return null;
        }
        case 'VarDecl': {
          const v = evalNode(node.init, scope);
          scope.define(node.name, v);
          return v;
        }
        case 'FuncDecl': {
          scope.define(node.name, { __fn: true, params: node.params, body: node.body, closure: scope });
          return null;
        }
        case 'ExprStmt':
          return evalNode(node.expr, scope);
        case 'Lit':
          return node.value;
        case 'Ident':
          return scope.get(node.name, node.line);
        case 'ArrayLit': {
          if (node.items.length > MAX_ARR_LEN) {
            throw new CoachError('Laufzeitfehler', `Array zu groß (max. ${MAX_ARR_LEN} Elemente).`, node.line);
          }
          return node.items.map((it) => evalNode(it, scope));
        }
        case 'If': {
          if (evalNode(node.cond, scope)) evalNode(node.thenBranch, scope);
          else if (node.elseBranch) evalNode(node.elseBranch, scope);
          return null;
        }
        case 'While': {
          while (evalNode(node.cond, scope)) {
            tick(node.line);
            evalNode(node.body, scope);
          }
          return null;
        }
        case 'For': {
          const loopScope = new Scope(scope);
          if (node.init) evalNode(node.init, loopScope);
          while (evalNode(node.cond, loopScope)) {
            tick(node.line);
            evalNode(node.body, loopScope);
            if (node.update) evalNode(node.update, loopScope);
          }
          return null;
        }
        case 'Return':
          throw new ReturnSignal(evalNode(node.expr, scope));
        case 'Unary': {
          const v = evalNode(node.arg, scope);
          return node.op === '-' ? -Number(v) : !v;
        }
        case 'Bin': {
          if (node.op === '&&') return Boolean(evalNode(node.left, scope) && evalNode(node.right, scope));
          if (node.op === '||') return Boolean(evalNode(node.left, scope) || evalNode(node.right, scope));
          const l = evalNode(node.left, scope);
          const r = evalNode(node.right, scope);
          if (node.op === '+') return (typeof l === 'string' || typeof r === 'string') ? String(l) + String(r) : Number(l) + Number(r);
          if (node.op === '-') return Number(l) - Number(r);
          if (node.op === '*') return Number(l) * Number(r);
          if (node.op === '/') {
            if (Number(r) === 0) throw new CoachError('Laufzeitfehler', `Zeile ${node.line}: Division durch 0!`, node.line, 'Durch 0 darf man in der Mathematik und Informatik nicht teilen.');
            return Number(l) / Number(r);
          }
          if (node.op === '%') {
            if (Number(r) === 0) throw new CoachError('Laufzeitfehler', `Zeile ${node.line}: Modulo durch 0!`, node.line, 'Modulo (%) durch 0 geht nicht.');
            return Number(l) % Number(r);
          }
          if (node.op === '==' || node.op === '===') return l === r;
          if (node.op === '!=' || node.op === '!==') return l !== r;
          if (node.op === '<') return l < r;
          if (node.op === '<=') return l <= r;
          if (node.op === '>') return l > r;
          if (node.op === '>=') return l >= r;
          return null;
        }
        case 'Index': {
          const obj = evalNode(node.obj, scope);
          const idx = evalNode(node.idx, scope);
          if (!Array.isArray(obj)) {
            throw new CoachError('Laufzeitfehler', `Zeile ${node.line}: Kein Array für Index [${idx}].`, node.line, 'Mit [0] kannst du nur auf eine Liste/ein Array zugreifen.');
          }
          if (!Number.isInteger(idx) || idx < 0 || idx >= obj.length) {
            throw new CoachError(
              'Laufzeitfehler',
              `Zeile ${node.line}: Index-Out-of-Bounds! Zugriff auf [${idx}], aber gültig ist nur 0..${obj.length - 1}.`,
              node.line,
              'Typischer IHK-Off-by-One-Fehler! Ein Array der Länge n hat nur die Fächer 0 bis n - 1.'
            );
          }
          return obj[idx];
        }
        case 'Member': {
          const obj = evalNode(node.obj, scope);
          if (Array.isArray(obj)) {
            if (node.prop === 'length') return obj.length;
            if (node.prop === 'push') {
              return {
                __native: true,
                call: (a) => {
                  if (obj.length >= MAX_ARR_LEN) throw new CoachError('Laufzeitfehler', `Array-Limit (${MAX_ARR_LEN}) erreicht.`, node.line);
                  obj.push(a[0]);
                  return obj.length;
                },
              };
            }
            if (node.prop === 'pop') return { __native: true, call: () => obj.pop() };
            if (node.prop === 'indexOf') return { __native: true, call: (a) => obj.indexOf(a[0]) };
            if (node.prop === 'slice') return { __native: true, call: (a) => obj.slice(a[0], a[1]) };
            if (node.prop === 'insert') {
              return {
                __native: true,
                call: (a) => {
                  const idx = Number(a[0]);
                  if (!Number.isInteger(idx) || idx < 0 || idx > obj.length) {
                    throw new CoachError('Laufzeitfehler', `insert(${idx}): ungültiger Index.`, node.line);
                  }
                  obj.splice(idx, 0, a[1]);
                  return obj.length;
                },
              };
            }
            if (node.prop === 'remove') {
              return {
                __native: true,
                call: (a) => {
                  const idx = Number(a[0]);
                  if (!Number.isInteger(idx) || idx < 0 || idx >= obj.length) {
                    throw new CoachError('Laufzeitfehler', `remove(${idx}): ungültiger Index.`, node.line);
                  }
                  return obj.splice(idx, 1)[0];
                },
              };
            }
          }
          if (obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, node.prop)) {
            return obj[node.prop];
          }
          throw new CoachError('Laufzeitfehler', `Zeile ${node.line}: Unbekannte Eigenschaft/Methode ".${node.prop}".`, node.line);
        }
        case 'Assign': {
          const val = evalNode(node.right, scope);
          if (node.left.type === 'Ident') {
            const cur = node.op === '=' ? val : node.op === '+=' ? Number(scope.get(node.left.name, node.line)) + Number(val) : Number(scope.get(node.left.name, node.line)) - Number(val);
            scope.set(node.left.name, cur, node.line);
            return cur;
          }
          if (node.left.type === 'Index') {
            const arr = evalNode(node.left.obj, scope);
            const idx = evalNode(node.left.idx, scope);
            if (!Array.isArray(arr) || !Number.isInteger(idx) || idx < 0 || idx >= arr.length) {
              throw new CoachError(
                'Laufzeitfehler',
                `Zeile ${node.line}: Ungültiger Schreib-Index [${idx}] (gültig: 0..${Array.isArray(arr) ? arr.length - 1 : -1}).`,
                node.line,
                'Prüfe deine Schleifengrenze (z. B. j < arr.length - 1 statt j < arr.length)!'
              );
            }
            const nextVal =
              node.op === '='
                ? val
                : node.op === '+='
                  ? Number(arr[idx]) + Number(val)
                  : Number(arr[idx]) - Number(val);
            arr[idx] = nextVal;
            return nextVal;
          }
          throw new CoachError('Syntaxfehler', `Zeile ${node.line}: Ungültiges Ziel links von "=".`, node.line);
        }
        case 'Update': {
          if (node.target.type !== 'Ident') throw new CoachError('Syntaxfehler', `Zeile ${node.line}: ${node.op} nur auf Variablen erlaubt.`, node.line);
          const cur = Number(scope.get(node.target.name, node.line));
          const next = node.op === '++' ? cur + 1 : cur - 1;
          scope.set(node.target.name, next, node.line);
          return next;
        }
        case 'Call': {
          const fn = evalNode(node.callee, scope);
          const args = node.args.map((a) => evalNode(a, scope));
          return callFn(fn, args, node.line);
        }
        default:
          return null;
      }
    };

    const callFn = (fn, args, line) => {
      if (fn && fn.__native) return fn.call(args);
      if (!fn || !fn.__fn) {
        throw new CoachError('Laufzeitfehler', `Zeile ${line}: Das ist keine aufrufbare Funktion.`, line);
      }
      if (++depth > MAX_DEPTH) {
        throw new CoachError(
          'Endlosschleife',
          `Zeile ${line}: Zu tiefe Rekursion (max. ${MAX_DEPTH} Matroschka-Ebenen)!`,
          line,
          'Fehlt die Abbruchbedingung (z. B. if (n <= 1) return 1;)? Ohne Stopp-Regel ruft sich die Funktion endlos auf!'
        );
      }
      const fnScope = new Scope(fn.closure);
      fn.params.forEach((p, idx) => fnScope.define(p, args[idx] !== undefined ? args[idx] : null));
      try {
        evalNode(fn.body, fnScope);
        return null;
      } catch (sig) {
        if (sig instanceof ReturnSignal) return sig.value;
        throw sig;
      } finally {
        depth--;
      }
    };

    let result = evalNode(ast, globalScope);
    if (invokeFn) {
      const fn = globalScope.get(invokeFn, 1);
      const clonedArgs = invokeArgs.map((a) => (Array.isArray(a) ? structuredClone(a) : a));
      result = callFn(fn, clonedArgs, 1);
    }

    return { ok: true, result, output, ops };
  } catch (err) {
    if (err instanceof CoachError) {
      return { ok: false, errorKind: err.kind, error: err.message, line: err.line, coach: err.coach, output, ops };
    }
    return { ok: false, errorKind: 'Laufzeitfehler', error: String(err.message || err), line: 1, coach: '', output, ops };
  }
}

export function runTestSuite(source, challenge) {
  const results = [];
  for (const tc of challenge.tests) {
    const res = runSafeCode(source, { invokeFn: challenge.fnName, invokeArgs: tc.args });
    let actualStr = '';
    let expectedStr = '';
    let comparable = true;
    try {
      actualStr = JSON.stringify(res.result);
      expectedStr = JSON.stringify(tc.expected);
    } catch {
      comparable = false;
      actualStr = '[Nicht vergleichbare / zyklische Rückgabe]';
    }
    const passed = res.ok && comparable && actualStr === expectedStr;
    results.push({
      label: tc.label,
      passed,
      expected: tc.expected,
      actual: !res.ok ? `${res.errorKind}: ${res.error}` : comparable ? res.result : actualStr,
      coach: res.ok
        ? passed
          ? ''
          : comparable
            ? tc.hintOnFail || ''
            : 'Deine Funktion hat ein verschachteltes/zyklisches Array zurückgegeben (z. B. arr.push(arr)).'
        : res.coach,
    });
  }
  return {
    allPassed: results.every((r) => r.passed),
    results,
  };
}
