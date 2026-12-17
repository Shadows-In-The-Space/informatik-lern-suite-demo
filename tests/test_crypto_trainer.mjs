import assert from 'node:assert/strict';
import {
  caesarBruteForce,
  caesarShift,
  computeDiffieHellman,
  encryptPatternBlockDemo,
  evaluatePasswordStorage,
  generateMiniRsa,
  hashBitDiff,
  RSA_PRIME_PAIRS,
  rsaDecryptNumber,
  rsaEncryptNumber,
  sha256Hex,
  signMessageDemo,
  TLS_HANDSHAKE_STEPS,
  verifySignatureDemo,
  xorDemo,
} from '../trainers/crypto/js/crypto_engine.js';
import {
  CIA_QUIZ_ITEMS,
  CRYPTO_GLOSSARY,
  CRYPTO_QUESTS,
  CRYPTO_TOUR_STEPS,
} from '../trainers/crypto/js/crypto_content.js';

// 1. Symmetric: Caesar + Brute-Force, XOR reversibility, AES ECB vs CBC entropy
const ciph = caesarShift('HALLO WELT', 3);
assert.equal(ciph, 'KDOOR ZHOW');
const bf = caesarBruteForce(ciph);
assert.equal(bf.length, 25);
assert.equal(bf.find((x) => x.shift === 3).plain, 'HALLO WELT');

const xr = xorDemo('GEHEIM', 'KEY');
assert.equal(xr.decrypted, 'GEHEIM');
assert.equal(xr.rows.length, 6);

const ecbGrid = encryptPatternBlockDemo('ecb');
const cbcGrid = encryptPatternBlockDemo('cbc', 173);
assert.equal(new Set(ecbGrid.flat()).size, 2); // ECB leaks exact 2-color pattern!
assert.ok(new Set(cbcGrid.flat()).size > 20); // CBC diffuses into noise!

// 2. Asymmetric: Real Mini-RSA across all prime pairs + range validation + Diffie-Hellman
for (const pp of RSA_PRIME_PAIRS) {
  const k = generateMiniRsa(pp.p, pp.q);
  assert.equal((k.e * k.d) % k.phi, 1);
  const enc = rsaEncryptNumber(42, k.e, k.n);
  assert.equal(enc.ok, true);
  assert.notEqual(enc.c, 42);
  const dec = rsaDecryptNumber(enc.c, k.d, k.n);
  assert.equal(dec.ok, true);
  assert.equal(dec.m, 42);
  assert.equal(rsaEncryptNumber(k.n, k.e, k.n).ok, false); // Out-of-range rejected!
}

const dh = computeDiffieHellman(23, 5, 6, 15);
assert.equal(dh.equal, true);
assert.equal(dh.sharedAlice, 2);
assert.equal(dh.sharedBob, 2);

// 3. Hashing: Official NIST FIPS 180-4 SHA-256 test vectors + Avalanche + Rainbow Table vs Salt
assert.equal(
  sha256Hex('abc'),
  'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
);
assert.equal(
  sha256Hex(''),
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
);

const av = hashBitDiff(sha256Hex('Hallo IHK'), sha256Hex('hallo IHK'));
assert.equal(av.totalBits, 256);
assert.ok(av.pct >= 35 && av.pct <= 65, `Expected ~50% avalanche bit diff, got ${av.pct}%`);

const weak = evaluatePasswordStorage('geheim123', '');
assert.equal(weak.cracked, 'geheim123');
const salted = evaluatePasswordStorage('geheim123', 'x9#k2!');
assert.equal(salted.cracked, null);
assert.notEqual(weak.hash, salted.hash);

// 4. Digital Signature: Valid verification, Tamper detection & Toy-Collision safeguard
const sk = generateMiniRsa(13, 17);
const signed = signMessageDemo('Ueberweise 10 EUR an Bob', sk);
assert.equal(verifySignatureDemo('Ueberweise 10 EUR an Bob', signed.signature, sk, signed.fullHex).valid, true);
assert.equal(verifySignatureDemo('Ueberweise 9999 EUR an Bob', signed.signature, sk, signed.fullHex).valid, false);
// Even if a crafted message hits the same tiny mod-221 residue, full SHA-256 rejects it & flags toyCollision
let collisionMsg = null;
for (let i = 0; i < 2000; i++) {
  const cand = `Falsch-${i}`;
  const v = verifySignatureDemo(cand, signed.signature, sk, signed.fullHex);
  if (v.toyCollision) {
    collisionMsg = cand;
    assert.equal(v.valid, false);
    assert.equal(v.rsaMatch, true);
    break;
  }
}
assert.ok(collisionMsg, 'Expected to verify toyCollision guard on small modulus');

// 5. TLS Handshake, CIA Quiz, Tour, Glossary & all 10 Quests
assert.equal(TLS_HANDSHAKE_STEPS.length, 5);
assert.equal(CIA_QUIZ_ITEMS.length, 3);
assert.ok(CRYPTO_TOUR_STEPS.length >= 6);
assert.ok(CRYPTO_GLOSSARY.length >= 12);

const fullState = {
  events: new Set([
    'sym:caesar_brute',
    'sym:xor_tested',
    'sym:aes_cbc',
    'asym:rsa_enc',
    'asym:rsa_dec',
    'asym:dh_mixed',
    'hash:avalanche_seen',
    'hash:rainbow_cracked',
    'hash:salt_protected',
    'sign:valid_seen',
    'sign:tamper_caught',
    'tls:handshake_done',
  ]),
  ciaCorrect: new Set(['q_conf', 'q_int', 'q_auth']),
};
assert.equal(CRYPTO_QUESTS.length, 10);
for (const q of CRYPTO_QUESTS) {
  assert.equal(q.check(fullState), true, `Quest ${q.id} failed`);
}

console.log('TEST_CRYPTO_TRAINER_PASSED (10/10 Quests + FIPS SHA-256 + RSA + Diffie-Hellman + AES ECB/CBC + Signature + TLS)');
