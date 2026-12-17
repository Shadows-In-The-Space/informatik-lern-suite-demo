/**
 * Live Code Generator: renders the currently selected class (including custom subclasses!)
 * in clean, beginner-friendly Python, JavaScript, or Java syntax.
 */

function formatLiteral(val, lang) {
  if (typeof val === 'boolean') {
    if (lang === 'python') return val ? 'True' : 'False';
    return val ? 'true' : 'false';
  }
  if (typeof val === 'number') return String(val);
  return `"${String(val)}"`;
}

export function generateClassCode(world, className, lang = 'python') {
  const cls = world.classes.get(className);
  if (!cls) return '// Keine Klasse ausgewaehlt';

  if (lang === 'python') return _genPython(cls);
  if (lang === 'java') return _genJava(world, cls);
  if (lang === 'csharp') return _genCSharp(world, cls);
  return _genJS(cls);
}

function _genPython(cls) {
  const lines = [];
  if (cls.isAbstract) {
    lines.push('from abc import ABC, abstractmethod', '');
  }
  const base = cls.parent ? `(${cls.parent})` : cls.isAbstract ? '(ABC)' : '';
  lines.push(`class ${cls.name}${base}:`);
  lines.push(`    """${cls.description}"""`, '');
  lines.push('    def __init__(self):');
  if (cls.parent) lines.push('        super().__init__()');
  for (const a of cls.attributes) {
    const privComment = a.isPrivate ? '  # privat (Kapselung!)' : '';
    lines.push(`        self.${a.name} = ${formatLiteral(a.defaultValue, 'python')}${privComment}`);
  }
  if (cls.attributes.length === 0 && !cls.parent) lines.push('        pass');

  for (const m of cls.methods) {
    lines.push('');
    if (m.isAbstract) lines.push('    @abstractmethod');
    const params = ['self', ...m.params].join(', ');
    lines.push(`    def ${m.name}(${params}):`);
    lines.push(`        # ${m.summary}`);
    if (m.isAbstract) {
      lines.push('        pass');
    } else {
      if (m.usesSuper) lines.push(`        super().${m.name}(${m.params.join(', ')})`);
      if (m.action?.sound) lines.push(`        print("${m.action.sound}")`);
      else lines.push('        ...');
    }
  }
  return lines.join('\n');
}

function _genJS(cls) {
  const lines = [];
  const ext = cls.parent ? ` extends ${cls.parent}` : '';
  if (cls.isAbstract) lines.push('// Abstrakte Basisklasse (nicht direkt mit new bauen!)');
  lines.push(`class ${cls.name}${ext} {`);
  for (const a of cls.attributes.filter((x) => x.isPrivate)) {
    lines.push(`  #${a.name.replace(/^_/, '')} = ${formatLiteral(a.defaultValue, 'js')}; // privat 🔒`);
  }
  lines.push('  constructor() {');
  if (cls.parent) lines.push('    super();');
  for (const a of cls.attributes.filter((x) => !x.isPrivate)) {
    lines.push(`    this.${a.name} = ${formatLiteral(a.defaultValue, 'js')};`);
  }
  lines.push('  }');

  for (const m of cls.methods) {
    lines.push('');
    lines.push(`  ${m.name}(${m.params.join(', ')}) {`);
    lines.push(`    // ${m.summary}`);
    if (m.isAbstract) {
      lines.push(`    throw new Error("Muss von Kindklasse ueberschrieben werden!");`);
    } else {
      if (m.usesSuper) lines.push(`    super.${m.name}(${m.params.join(', ')});`);
      if (m.action?.sound) lines.push(`    console.log("${m.action.sound}");`);
    }
    lines.push('  }');
  }
  lines.push('}');
  return lines.join('\n');
}

function _isOverridingParent(world, cls, methodName) {
  if (!cls.parent) return false;
  return world
    .getChain(cls.parent)
    .some((p) => p.methods.some((pm) => pm.name === methodName));
}

function _isOverriddenByChild(world, cls, methodName) {
  for (const other of world.classes.values()) {
    if (other.name === cls.name) continue;
    const chain = world.getChain(other.name);
    if (
      chain.some((c) => c.name === cls.name) &&
      other.methods.some((m) => m.name === methodName)
    ) {
      return true;
    }
  }
  return false;
}

function _genJava(world, cls) {
  const lines = [];
  const mod = cls.isAbstract ? 'abstract class' : 'class';
  const ext = cls.parent ? ` extends ${cls.parent}` : '';
  lines.push(`public ${mod} ${cls.name}${ext} {`);
  for (const a of cls.attributes) {
    const vis = a.isPrivate ? 'private' : 'public';
    const jType = a.type === 'Number' ? 'int' : a.type === 'Boolean' ? 'boolean' : 'String';
    lines.push(`    ${vis} ${jType} ${a.name} = ${formatLiteral(a.defaultValue, 'java')};`);
  }
  for (const m of cls.methods) {
    lines.push('');
    if (m.isAbstract) {
      lines.push(`    public abstract void ${m.name}();`);
    } else {
      if (_isOverridingParent(world, cls, m.name)) lines.push('    @Override');
      const pList = m.params.map((p) => `int ${p}`).join(', ');
      lines.push(`    public void ${m.name}(${pList}) {`);
      lines.push(`        // ${m.summary}`);
      if (m.usesSuper) lines.push(`        super.${m.name}(${m.params.join(', ')});`);
      if (m.action?.sound) lines.push(`        System.out.println("${m.action.sound}");`);
      lines.push('    }');
    }
  }
  lines.push('}');
  return lines.join('\n');
}

function _genCSharp(world, cls) {
  const lines = [];
  const mod = cls.isAbstract ? 'abstract class' : 'class';
  const ext = cls.parent ? ` : ${cls.parent}` : '';
  lines.push(`public ${mod} ${cls.name}${ext}`);
  lines.push('{');
  for (const a of cls.attributes) {
    const vis = a.isPrivate ? 'private' : 'public';
    const csType = a.type === 'Number' ? 'int' : a.type === 'Boolean' ? 'bool' : 'string';
    const comment = a.isPrivate ? ' // privat 🔒 (Kapselung)' : '';
    lines.push(`    ${vis} ${csType} ${a.name} = ${formatLiteral(a.defaultValue, 'csharp')};${comment}`);
  }
  for (const m of cls.methods) {
    lines.push('');
    if (m.isAbstract) {
      lines.push(`    public abstract void ${m.name}();`);
    } else {
      const overrides = _isOverridingParent(world, cls, m.name);
      const virtualMod = overrides
        ? 'override '
        : _isOverriddenByChild(world, cls, m.name)
          ? 'virtual '
          : '';
      const pList = m.params.map((p) => `int ${p}`).join(', ');
      lines.push(`    public ${virtualMod}void ${m.name}(${pList})`);
      lines.push('    {');
      lines.push(`        // ${m.summary}`);
      if (m.usesSuper) lines.push(`        base.${m.name}(${m.params.join(', ')});`);
      if (m.action?.sound) lines.push(`        Console.WriteLine("${m.action.sound}");`);
      lines.push('    }');
    }
  }
  lines.push('}');
  return lines.join('\n');
}
