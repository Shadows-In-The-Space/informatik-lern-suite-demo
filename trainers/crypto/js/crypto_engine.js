/**
 * Pure, deterministic, 100% offline Cryptography Educational Engine (Zero DOM, Zero external deps).
 * Covers IHK FIAE / IT-Security curriculum:
 * - Symmetric: Caesar + Brute-Force, Bitwise XOR, AES Block Modes (ECB vs CBC+IV)
 * - Asymmetric: Real Mini-RSA (BigInt modPow), Diffie-Hellman Key Exchange (+ Color Mix)
 * - Hashing: Standard FIPS 180-4 SHA-256 in pure JS, Avalanche Bit Diff, Salting & Rainbow Table
 * - Digital Signatures & Certificates (Sign, Verify, Tamper Detection)
 * - Hybrid Encryption & TLS/HTTPS Handshake Steps
 */

// ---------------------------------------------------------------------------
// 1. SYMMETRIC: Caesar, XOR & AES ECB vs. CBC Pattern Demo
// ---------------------------------------------------------------------------

export function caesarShift(text, shift) {
  const s = ((Math.trunc(Number(shift) || 0) % 26) + 26) % 26;
  let out = '';
  for (const ch of String(text || '')) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + s) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + s) % 26) + 97);
    } else {
      out += ch;
    }
  }
  return out;
}

export function caesarBruteForce(cipher) {
  const list = [];
  for (let shift = 1; shift <= 25; shift++) {
    list.push({ shift, plain: caesarShift(cipher, 26 - shift) });
  }
  return list;
}

function toBin8(n) {
  return (n & 0xff).toString(2).padStart(8, '0');
}

export function xorDemo(text, key) {
  const src = String(text || '').slice(0, 24);
  const k = String(key || 'K');
  const rows = [];
  const cipherCodes = [];
  for (let i = 0; i < src.length; i++) {
    const pCode = src.charCodeAt(i) & 0xff;
    const kCode = k.charCodeAt(i % k.length) & 0xff;
    const cCode = pCode ^ kCode;
    const backCode = cCode ^ kCode;
    cipherCodes.push(cCode);
    rows.push({
      char: src[i],
      keyChar: k[i % k.length],
      plainBin: toBin8(pCode),
      keyBin: toBin8(kCode),
      cipherBin: toBin8(cCode),
      cipherHex: cCode.toString(16).padStart(2, '0').toUpperCase(),
      decryptedChar: String.fromCharCode(backCode),
    });
  }
  return {
    rows,
    cipherHex: rows.map((r) => r.cipherHex).join(' '),
    decrypted: rows.map((r) => r.decryptedChar).join(''),
  };
}

// 8x8 Smiley bitmap to visually demonstrate ECB (pattern leaks!) vs CBC+IV (pure noise!)
export const AES_DEMO_PATTERN = [
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 1, 0, 0, 0, 0, 1, 0],
  [1, 0, 1, 0, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 0, 1, 0, 1],
  [1, 0, 0, 1, 1, 0, 0, 1],
  [0, 1, 0, 0, 0, 0, 1, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
];

export function encryptPatternBlockDemo(mode = 'ecb', iv = 173) {
  // Toy block permutation over 8x8 blocks (each cell represents a block value 0 or 1)
  // ECB maps identical plaintext block -> identical ciphertext color!
  // CBC mixes each block with previous ciphertext block (starting with IV) -> visual noise!
  let prev = Number(iv) & 0xff;
  const out = [];
  for (let r = 0; r < AES_DEMO_PATTERN.length; r++) {
    const row = [];
    for (let c = 0; c < AES_DEMO_PATTERN[r].length; c++) {
      const p = AES_DEMO_PATTERN[r][c];
      if (mode === 'ecb') {
        // Deterministic mapping: 0 -> color A (42), 1 -> color B (211) => pattern completely visible!
        row.push(p === 0 ? 42 : 211);
      } else {
        // CBC chaining: XOR with previous cipher byte + deterministic diffusion
        const mixed = ((p * 137) ^ prev ^ ((r * 31 + c * 17) & 0xff)) & 0xff;
        prev = ((mixed * 73 + 41) & 0xff);
        row.push(prev);
      }
    }
    out.push(row);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. ASYMMETRIC: Real Mini-RSA & Diffie-Hellman (BigInt modular arithmetic)
// ---------------------------------------------------------------------------

export function modPow(base, exp, mod) {
  let b = BigInt(base) % BigInt(mod);
  let e = BigInt(exp);
  const m = BigInt(mod);
  if (m === 1n) return 0n;
  let res = 1n;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    e >>= 1n;
    b = (b * b) % m;
  }
  return res;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function modInverse(e, phi) {
  let [oldR, r] = [e, phi];
  let [oldS, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1) return null;
  return ((oldS % phi) + phi) % phi;
}

export const RSA_PRIME_PAIRS = [
  { id: '11_13', p: 11, q: 13, label: 'p = 11, q = 13 (n = 143)' },
  { id: '13_17', p: 13, q: 17, label: 'p = 13, q = 17 (n = 221)' },
  { id: '17_19', p: 17, q: 19, label: 'p = 17, q = 19 (n = 323)' },
];

export function generateMiniRsa(p = 11, q = 13) {
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  // Pick a small educational e coprime to phi
  let e = 7;
  for (const cand of [7, 5, 11, 13, 17, 3]) {
    if (cand < phi && gcd(cand, phi) === 1) {
      e = cand;
      break;
    }
  }
  const d = modInverse(e, phi);
  return { p, q, n, phi, e, d };
}

export function rsaEncryptNumber(m, e, n) {
  const msg = Number(m);
  if (!Number.isInteger(msg) || msg < 0 || msg >= n) {
    return { ok: false, error: `Zahl M muss zwischen 0 und ${n - 1} liegen (kleiner als n = ${n})!` };
  }
  const c = Number(modPow(msg, e, n));
  return { ok: true, m: msg, c };
}

export function rsaDecryptNumber(c, d, n) {
  const cipher = Number(c);
  if (!Number.isInteger(cipher) || cipher < 0 || cipher >= n) {
    return { ok: false, error: `Geheimzahl C muss zwischen 0 und ${n - 1} liegen.` };
  }
  const m = Number(modPow(cipher, d, n));
  return { ok: true, c: cipher, m };
}

export function computeDiffieHellman(p = 23, g = 5, aliceSecret = 6, bobSecret = 15) {
  const a = Math.max(1, Math.min(p - 2, Math.trunc(Number(aliceSecret) || 6)));
  const b = Math.max(1, Math.min(p - 2, Math.trunc(Number(bobSecret) || 15)));
  const A = Number(modPow(g, a, p));
  const B = Number(modPow(g, b, p));
  const sharedAlice = Number(modPow(B, a, p));
  const sharedBob = Number(modPow(A, b, p));
  return { p, g, a, b, A, B, sharedAlice, sharedBob, equal: sharedAlice === sharedBob };
}

// ---------------------------------------------------------------------------
// 3. HASHING: Pure JS Standard FIPS 180-4 SHA-256 + Avalanche + Salting
// ---------------------------------------------------------------------------

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(message) {
  const bytes = new TextEncoder().encode(String(message ?? ''));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = [h0, h1, h2, h3, h4, h5, h6, h7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

export function hashBitDiff(hexA, hexB) {
  let diffBits = 0;
  const totalBits = Math.min(hexA.length, hexB.length) * 4;
  for (let i = 0; i < Math.min(hexA.length, hexB.length); i++) {
    let x = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    while (x) {
      diffBits += x & 1;
      x >>= 1;
    }
  }
  return {
    diffBits,
    totalBits,
    pct: totalBits > 0 ? Math.round((diffBits / totalBits) * 100) : 0,
  };
}

const COMMON_PASSWORDS = ['123456', 'password', 'passwort', 'geheim', 'geheim123', 'qwertz', 'admin', 'hallo123'];
const RAINBOW_TABLE = new Map(COMMON_PASSWORDS.map((pw) => [sha256Hex(pw), pw]));

export function evaluatePasswordStorage(password, salt = '') {
  const pw = String(password || '');
  const s = String(salt || '');
  const combined = s ? `${s}:${pw}` : pw;
  const hash = sha256Hex(combined);
  const cracked = RAINBOW_TABLE.get(hash) || null;
  return { password: pw, salt: s, combined, hash, cracked };
}

// ---------------------------------------------------------------------------
// 4. DIGITAL SIGNATURE (Sign with Alice's Private Key, Verify with Public Key)
// ---------------------------------------------------------------------------

export function shortHashMod(message, mod) {
  const fullHex = sha256Hex(message);
  // Take first 8 hex chars -> deterministic integer < mod
  const num = parseInt(fullHex.slice(0, 8), 16);
  return { fullHex, modVal: (num % (mod - 2)) + 1 };
}

export function signMessageDemo(message, rsaKeys) {
  const { fullHex, modVal } = shortHashMod(message, rsaKeys.n);
  // Digital Signature = Hash^d mod n (signed with PRIVATE key!)
  const signature = Number(modPow(modVal, rsaKeys.d, rsaKeys.n));
  return { message, fullHex, hashMod: modVal, signature };
}

export function verifySignatureDemo(receivedMessage, signature, rsaKeys, originalFullHex = null) {
  const { fullHex, modVal: computedHash } = shortHashMod(receivedMessage, rsaKeys.n);
  // Verification = Signature^e mod n (checked with PUBLIC key!)
  const decryptedHash = Number(modPow(signature, rsaKeys.e, rsaKeys.n));
  const rsaMatch = computedHash === decryptedHash;
  const fullHashMatch = originalFullHex ? fullHex === originalFullHex : true;
  const toyCollision = rsaMatch && !fullHashMatch;
  return {
    valid: rsaMatch && fullHashMatch,
    rsaMatch,
    toyCollision,
    computedHash,
    decryptedHash,
    fullHex,
  };
}

// ---------------------------------------------------------------------------
// 5. HYBRID ENCRYPTION & TLS / HTTPS HANDSHAKE
// ---------------------------------------------------------------------------

export const TLS_HANDSHAKE_STEPS = [
  {
    step: 1,
    dir: 'c2s',
    title: '1. ClientHello (Begrüßung)',
    eli10: '🧑 Browser ruft Server an: „Hallo! Ich spreche TLS 1.3 und kann AES + SHA-256. Hier ist eine Zufallszahl!“',
    tech: 'ClientHello · TLS 1.3 · Cipher Suites (AES-256-GCM, SHA-256) · ClientRandom',
    eveSees: '🕵️ Eve hört mit – das ist noch unverschlüsselt, aber es fließen noch keine Geheimnisse!',
  },
  {
    step: 2,
    dir: 's2c',
    title: '2. ServerHello + Zertifikat (Ausweis)',
    eli10: '🖥️ Server antwortet: „Super, nehmen wir AES! Hier ist mein digitaler Ausweis (Zertifikat) mit meinem Public Key und dem Stempel der Behörde (CA)!“',
    tech: 'ServerHello · X.509 Zertifikat (Domain + Public Key + CA-Signatur)',
    eveSees: '🕵️ Eve sieht das Zertifikat, kann aber den Stempel der CA nicht fälschen!',
  },
  {
    step: 3,
    dir: 'client',
    title: '3. Browser prüft den Ausweis (CA-Kette)',
    eli10: '🔍 Browser prüft: Stimmt die Domain? Ist der Ausweis noch gültig? Ist die CA-Signatur echt? → ✅ Grünes Schloss 🔒!',
    tech: 'Zertifikatsprüfung gegen vertrauenswürdige Root-CA im Browser-Speicher',
    eveSees: '🕵️ Wenn Mallory ein falsches Zertifikat unterschiebt, schlägt der Browser sofort ROT Alarm!',
  },
  {
    step: 4,
    dir: 'both',
    title: '4. Geheimer Sitzungsschlüssel (Asymmetrisch / Diffie-Hellman)',
    eli10: '🎨 Browser & Server mischen per Diffie-Hellman (oder RSA) einen brandneuen, geheimen AES-Sitzungsschlüssel – nur für diese eine Sitzung!',
    tech: 'ECDHE / Key Exchange → gemeinsamer symmetrischer Session Key (Perfect Forward Secrecy)',
    eveSees: '🕵️ Eve fängt den Austausch ab, kann den geheimen AES-Schlüssel aber mathematisch NICHT berechnen!',
  },
  {
    step: 5,
    dir: 'both_enc',
    title: '5. Schnelle Daten-Übertragung (Symmetrisch mit AES!)',
    eli10: '🚀 Warum HYBRID? Asymmetrisch war nur zum Schlüsseltausch da – jetzt rasen Passwörter & Webseiten blitzschnell und sicher mit AES durch den Tunnel!',
    tech: 'Application Data verschlüsselt mit symmetrischem AES-256-GCM (Vertraulichkeit + Integrität)',
    eveSees: '🕵️ Eve sieht nur noch unlesbares Daten-Rauschen (0x9F 3A C1 …). Verbindung 100 % geschützt!',
  },
];
