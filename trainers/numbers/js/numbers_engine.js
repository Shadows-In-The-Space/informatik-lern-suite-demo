/**
 * Deterministic, DOM-free engine for Zahlensysteme & Datengrößen Trainer:
 * - Base conversion (Dec / Bin / Hex / Oct) + 8-bit switches + nibble decomposition
 * - Bitwise Logic (AND, OR, XOR, NOT) with Linux umask & IPv4 subnet presets
 * - ASCII & UTF-8 byte-by-byte encoder/inspector
 * - IEC (KiB/MiB/GiB) vs SI (KB/MB/GB) storage & transfer time calculator
 */

export const BIT_WEIGHTS_8 = [128, 64, 32, 16, 8, 4, 2, 1];

export function parseNumberInBase(rawStr, base) {
  const s = String(rawStr ?? '').trim().replace(/[\s_]/g, '');
  if (!s) return { ok: false, error: 'Bitte eine Zahl eingeben.' };

  let clean = s;
  if (base === 2 && /^0b/i.test(clean)) clean = clean.slice(2);
  if (base === 16 && /^0x/i.test(clean)) clean = clean.slice(2);
  if (base === 8 && /^0o/i.test(clean)) clean = clean.slice(2);

  const patterns = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^[0-9]+$/,
    16: /^[0-9a-fA-F]+$/,
  };
  if (!patterns[base] || !patterns[base].test(clean)) {
    const allowed = { 2: '0 und 1', 8: '0–7', 10: '0–9', 16: '0–9 und A–F' }[base] || '';
    return { ok: false, error: `Ungültige Ziffer für Basis ${base}: erlaubt sind nur ${allowed}.` };
  }

  const value = parseInt(clean, base);
  if (!Number.isSafeInteger(value) || value < 0 || value > 65535) {
    return { ok: false, error: 'Bitte eine ganze Zahl zwischen 0 und 65.535 (16 Bit) wählen.' };
  }
  return { ok: true, value };
}

export function formatBases(value) {
  const n = Math.max(0, Math.min(65535, Math.floor(Number(value) || 0)));
  const binRaw = n.toString(2);
  const bin8 = (n & 0xff).toString(2).padStart(8, '0');
  const binPadded = binRaw.padStart(n > 255 ? 16 : 8, '0');
  const nibbles = [];
  for (let i = 0; i < binPadded.length; i += 4) {
    const bits = binPadded.slice(i, i + 4);
    nibbles.push({ bits, hex: parseInt(bits, 2).toString(16).toUpperCase() });
  }

  const decTerms = [];
  if (n <= 255) {
    for (let i = 0; i < 8; i += 1) {
      if (bin8[i] === '1') decTerms.push(BIT_WEIGHTS_8[i]);
    }
  }

  return {
    dec: String(n),
    bin: binRaw,
    bin8,
    binPadded,
    hex: n.toString(16).toUpperCase(),
    hex2: (n & 0xff).toString(16).toUpperCase().padStart(2, '0'),
    oct: n.toString(8),
    nibbles,
    decSumFormula: n <= 255 ? (decTerms.length > 0 ? `${decTerms.join(' + ')} = ${n}` : '0 = 0') : `${n} (16-Bit-Wert)`,
    fitsIn8Bit: n <= 255,
  };
}

function parseByteOperand(raw, name) {
  if (raw === '' || raw === null || raw === undefined) {
    return { ok: false, error: `Bitte für ${name} eine ganze Zahl zwischen 0 und 255 eingeben.` };
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 255) {
    return { ok: false, error: `${name} muss eine ganze Zahl zwischen 0 und 255 sein.` };
  }
  return { ok: true, value: n };
}

export function computeBitLogic(aInput, bInput, op) {
  const pa = parseByteOperand(aInput, 'Wert A');
  if (!pa.ok) return pa;
  const pb = op === 'NOT' ? { ok: true, value: 0 } : parseByteOperand(bInput, 'Wert B');
  if (!pb.ok) return pb;
  const a = pa.value;
  const b = pb.value;
  let result = 0;
  let explain = '';

  if (op === 'AND') {
    result = (a & b) & 0xff;
    explain = 'AND (UND): Ergebnis ist nur 1, wenn BEIDE Bits 1 sind. Genau so berechnet dein PC Subnetzmasken und Linux die umask!';
  } else if (op === 'OR') {
    result = (a | b) & 0xff;
    explain = 'OR (ODER): Ergebnis ist 1, sobald MINDESTENS ein Bit 1 ist. Gut zum gezielten Einschalten von Flags.';
  } else if (op === 'XOR') {
    result = (a ^ b) & 0xff;
    explain = 'XOR (Entweder-Oder): Ergebnis ist 1, wenn beide Bits VERSCHIEDEN sind. Grundlage vieler Verschlüsselungen!';
  } else if (op === 'NOT') {
    result = (~a) & 0xff;
    explain = 'NOT (NICHT): Dreht jedes einzelne Bit von A um (aus 0 wird 1, aus 1 wird 0 – 8-Bit-Maske).';
  } else {
    return { ok: false, error: `Unbekannte Operation: ${op}` };
  }

  return {
    ok: true,
    op,
    a,
    b,
    result,
    aBin: a.toString(2).padStart(8, '0'),
    bBin: b.toString(2).padStart(8, '0'),
    resBin: result.toString(2).padStart(8, '0'),
    aHex: a.toString(16).toUpperCase().padStart(2, '0'),
    bHex: b.toString(16).toUpperCase().padStart(2, '0'),
    resHex: result.toString(16).toUpperCase().padStart(2, '0'),
    explain,
  };
}

export function inspectUtf8Text(text) {
  const codePoints = Array.from(String(text ?? '')).slice(0, 64);
  const str = codePoints.join('');
  const encoder = new TextEncoder();
  const chars = [];
  let totalBytes = 0;
  let asciiCount = 0;
  let multiByteCount = 0;

  for (const ch of codePoints) {
    const cp = ch.codePointAt(0);
    const bytes = Array.from(encoder.encode(ch));
    totalBytes += bytes.length;
    if (bytes.length === 1) asciiCount += 1;
    else multiByteCount += 1;

    chars.push({
      char: ch,
      codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      dec: cp,
      byteCount: bytes.length,
      hexBytes: bytes.map((x) => x.toString(16).toUpperCase().padStart(2, '0')),
      binBytes: bytes.map((x) => x.toString(2).padStart(8, '0')),
      isAscii: cp <= 127,
    });
  }

  return {
    text: str,
    charCount: chars.length,
    totalBytes,
    asciiCount,
    multiByteCount,
    chars,
  };
}

export const SIZE_UNITS = {
  B: { label: 'Byte (B)', factor: 1, system: 'Basis' },
  KB: { label: 'Kilobyte (KB · 1000¹)', factor: 1e3, system: 'SI (Dezimal, 1000er)' },
  MB: { label: 'Megabyte (MB · 1000²)', factor: 1e6, system: 'SI (Dezimal, 1000er)' },
  GB: { label: 'Gigabyte (GB · 1000³)', factor: 1e9, system: 'SI (Dezimal, 1000er)' },
  TB: { label: 'Terabyte (TB · 1000⁴)', factor: 1e12, system: 'SI (Dezimal, 1000er)' },
  KiB: { label: 'Kibibyte (KiB · 1024¹)', factor: 1024, system: 'IEC (Binär, 1024er)' },
  MiB: { label: 'Mebibyte (MiB · 1024²)', factor: 1024 ** 2, system: 'IEC (Binär, 1024er)' },
  GiB: { label: 'Gibibyte (GiB · 1024³)', factor: 1024 ** 3, system: 'IEC (Binär, 1024er)' },
  TiB: { label: 'Tebibyte (TiB · 1024⁴)', factor: 1024 ** 4, system: 'IEC (Binär, 1024er)' },
};

export const SPEED_UNITS = {
  'kbit/s': { label: 'kbit/s (1.000 Bit/s)', bitsPerSec: 1e3 },
  'Mbit/s': { label: 'Mbit/s (1.000.000 Bit/s)', bitsPerSec: 1e6 },
  'Gbit/s': { label: 'Gbit/s (1.000.000.000 Bit/s)', bitsPerSec: 1e9 },
  'MB/s': { label: 'MB/s (8.000.000 Bit/s)', bitsPerSec: 8e6 },
};

export function calculateDataTransfer(amountInput, sizeUnit, speedInput, speedUnit) {
  if (String(amountInput ?? '').trim() === '' || String(speedInput ?? '').trim() === '') {
    return { ok: false, error: 'Bitte sowohl Dateigröße als auch Geschwindigkeit eingeben.' };
  }
  const amount = Number(amountInput);
  const speed = Number(speedInput);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) {
    return { ok: false, error: 'Dateigröße muss eine gültige Zahl zwischen 0 und 10¹² sein.' };
  }
  if (!Number.isFinite(speed) || speed <= 0 || speed > 1e12) {
    return { ok: false, error: 'Geschwindigkeit muss größer als 0 und endlich sein.' };
  }
  const uSize = SIZE_UNITS[sizeUnit];
  const uSpeed = SPEED_UNITS[speedUnit];
  if (!uSize || !uSpeed) {
    return { ok: false, error: 'Unbekannte Größen- oder Geschwindigkeitseinheit.' };
  }

  const totalBytes = amount * uSize.factor;
  const totalBits = totalBytes * 8;
  const bitsPerSec = speed * uSpeed.bitsPerSec;
  const bytesPerSec = bitsPerSec / 8;
  const seconds = totalBits / bitsPerSec;
  if (!Number.isFinite(totalBits) || !Number.isFinite(bitsPerSec) || !Number.isFinite(seconds)) {
    return { ok: false, error: 'Eingabewerte sind zu groß für eine exakte Berechnung.' };
  }

  const conversions = {
    B: totalBytes,
    KB: totalBytes / 1e3,
    KiB: totalBytes / 1024,
    MB: totalBytes / 1e6,
    MiB: totalBytes / (1024 ** 2),
    GB: totalBytes / 1e9,
    GiB: totalBytes / (1024 ** 3),
  };

  const steps = [
    `1. Dateigröße in Byte: ${amount} ${sizeUnit} × ${uSize.factor.toLocaleString('de-DE')} = ${totalBytes.toLocaleString('de-DE')} Byte`,
    `2. Umrechnung in Bit (1 Byte = 8 Bit): ${totalBytes.toLocaleString('de-DE')} × 8 = ${totalBits.toLocaleString('de-DE')} Bit`,
    `3. Bandbreite in Bit/s: ${speed} ${speedUnit} = ${bitsPerSec.toLocaleString('de-DE')} Bit/s (entspricht ${(bytesPerSec / 1e6).toFixed(3)} MB/s)`,
    `4. Übertragungszeit: ${totalBits.toLocaleString('de-DE')} Bit ÷ ${bitsPerSec.toLocaleString('de-DE')} Bit/s = ${Number(seconds.toFixed(4))} Sekunden`,
  ];

  return {
    ok: true,
    amount,
    sizeUnit,
    speed,
    speedUnit,
    totalBytes,
    totalBits,
    bitsPerSec,
    bytesPerSec,
    seconds,
    conversions,
    steps,
  };
}

export function createInitialNumbersState() {
  return {
    activeTab: 'switches',
    value: 26, // 26 screws = 00011010 = 0x1A = 0o32
    logicA: 192,
    logicB: 224,
    logicOp: 'AND',
    utf8Text: 'Hallo ä€',
    sizeAmount: 1,
    sizeUnit: 'KiB',
    speedAmount: 8,
    speedUnit: 'kbit/s',
    lastTransfer: calculateDataTransfer(1, 'KiB', 8, 'kbit/s'),
    events: [],
  };
}

export function stepNumbersState(state, action) {
  const next = { ...state, events: [...state.events] };
  const newEvents = [];

  if (!action || typeof action !== 'object') {
    return { state: next, events: [], error: 'Ungültige Aktion.' };
  }

  if (action.type === 'SET_TAB') {
    next.activeTab = action.tab;
    return { state: next, events: [], error: null };
  }

  if (action.type === 'TOGGLE_BIT') {
    const bitVal = BIT_WEIGHTS_8[action.index];
    if (bitVal) {
      next.value = (next.value & 0xff00) | ((next.value & 0xff) ^ bitVal);
      newEvents.push('switches:toggled');
      if (next.value === 42) newEvents.push('value:42');
      if (next.value === 255) newEvents.push('value:255');
    }
  } else if (action.type === 'SET_VALUE_BASE') {
    const parsed = parseNumberInBase(action.raw, action.base);
    if (!parsed.ok) return { state: next, events: [], error: parsed.error };
    next.value = parsed.value;
    newEvents.push(`base:${action.base}`);
    if (next.value === 42) newEvents.push('value:42');
    if (next.value === 255) newEvents.push('value:255');
    if (action.base === 16 && next.value === 255) newEvents.push('hex:FF');
  } else if (action.type === 'SET_LOGIC') {
    const res = computeBitLogic(
      action.a ?? next.logicA,
      action.b ?? next.logicB,
      action.op ?? next.logicOp
    );
    if (!res.ok) return { state: next, events: [], error: res.error };
    next.logicA = res.a;
    next.logicB = res.b;
    next.logicOp = res.op;
    newEvents.push(`logic:${res.op}`);
    if (res.op === 'AND' && res.a === 192 && res.b === 224) newEvents.push('logic:and_mask');
    if (res.op === 'XOR') newEvents.push('logic:xor_used');
  } else if (action.type === 'SET_UTF8') {
    next.utf8Text = Array.from(String(action.text ?? '')).slice(0, 64).join('');
    const info = inspectUtf8Text(next.utf8Text);
    newEvents.push('utf8:inspected');
    if (info.multiByteCount > 0 && info.asciiCount > 0) newEvents.push('utf8:mixed_bytes');
  } else if (action.type === 'CALC_TRANSFER') {
    const amount = action.amount ?? next.sizeAmount;
    const sizeUnit = action.sizeUnit ?? next.sizeUnit;
    const speed = action.speed ?? next.speedAmount;
    const speedUnit = action.speedUnit ?? next.speedUnit;
    const res = calculateDataTransfer(amount, sizeUnit, speed, speedUnit);
    if (!res.ok) return { state: next, events: [], error: res.error };
    next.sizeAmount = res.amount;
    next.sizeUnit = res.sizeUnit;
    next.speedAmount = res.speed;
    next.speedUnit = res.speedUnit;
    next.lastTransfer = res;
    newEvents.push('size:calculated');
    if (sizeUnit === 'KiB' && amount === 1 && speedUnit === 'kbit/s' && speed === 8) {
      newEvents.push('size:kib_ihk_classic');
    }
    if (sizeUnit === 'TB' && amount === 1) {
      newEvents.push('size:tb_vs_gib');
    }
    if (sizeUnit === 'MB' && speedUnit === 'Mbit/s') {
      newEvents.push('size:mbit_vs_mb');
    }
  } else if (action.type === 'RESET') {
    return { state: createInitialNumbersState(), events: ['reset'], error: null };
  }

  for (const ev of newEvents) {
    if (!next.events.includes(ev)) next.events.push(ev);
  }
  return { state: next, events: newEvents, error: null };
}
