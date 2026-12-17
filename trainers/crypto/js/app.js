/**
 * Main UI Controller for Kryptografie-Trainer (IT-Sicherheit & IHK FIAE).
 * Pure DOM manipulation (zero innerHTML, zero eval), 5 interactive labs,
 * Spy/Eve Protocol Log, 10 IHK Quests, Guided Tour, Glossary & Resizable Layout.
 */

import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved } from '../../../shared/suite_ux.js';
import {
  AES_DEMO_PATTERN,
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
} from './crypto_engine.js';
import { renderDiffieHellmanSVG, renderTlsHandshakeSVG } from './crypto_svg.js';
import {
  CIA_QUIZ_ITEMS,
  CRYPTO_GLOSSARY,
  CRYPTO_QUESTS,
  CRYPTO_TOUR_STEPS,
} from './crypto_content.js';

const completedQuests = new Set(defaultProgress.getCompleted('crypto'));
const revealedHints = new Set();

const state = {
  tab: 'sym', // sym | asym | hash | sign | tls
  // Tab 1: Symmetric
  caesarPlain: 'HALLO WELT',
  caesarShift: 3,
  showBrute: false,
  xorText: 'GEHEIM',
  xorKey: 'KEY',
  aesMode: 'ecb', // ecb | cbc
  aesIv: 173,

  // Tab 2: Asymmetric
  rsaPairId: '11_13',
  rsaKeys: generateMiniRsa(11, 13),
  rsaPlainNum: 42,
  rsaCipherNum: null,
  rsaDecryptedNum: null,
  rsaError: '',
  dhAlice: 6,
  dhBob: 15,
  dhError: '',

  // Tab 3: Hash & Salt
  hashTextA: 'Hallo IHK',
  hashTextB: 'hallo IHK',
  pwInput: 'geheim123',
  pwSalt: '',

  // Tab 4: Digital Signature
  signKeys: generateMiniRsa(13, 17),
  signOriginal: 'Ueberweise 10 EUR an Bob',
  signReceived: 'Ueberweise 10 EUR an Bob',
  signRecord: null,
  signVerifyRes: null,

  // Tab 5: TLS & CIA Quiz
  tlsStep: 1,
  ciaAnswers: new Map(),
  ciaCorrect: new Set(),

  events: new Set(),
};

const elTabs = document.getElementById('crypto-tabs');
const elStageTitle = document.getElementById('stage-title');
const elStagePill = document.getElementById('stage-pill');
const elEli10 = document.getElementById('eli10-banner');
const elStageBody = document.getElementById('stage-body');
const elLog = document.getElementById('crypto-log');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');
const btnClearLog = document.getElementById('btn-clear-log');
const btnReset = document.getElementById('btn-reset');

function addLog(text, kind = 'info') {
  const row = document.createElement('div');
  row.className = 'log-item' + (kind === 'eve' ? ' eve' : kind === 'ok' ? ' ok' : '');
  row.textContent = text;
  elLog.appendChild(row);
  elLog.scrollTop = elLog.scrollHeight;
  while (elLog.children.length > 60) elLog.removeChild(elLog.firstChild);
}

function makeCard(title, pillText, subText) {
  const card = document.createElement('div');
  card.className = 'lab-card';
  const h = document.createElement('h3');
  const sp = document.createElement('span');
  sp.textContent = title;
  h.appendChild(sp);
  if (pillText) {
    const p = document.createElement('span');
    p.className = 'pill';
    p.textContent = pillText;
    h.appendChild(p);
  }
  card.appendChild(h);
  if (subText) {
    const sub = document.createElement('p');
    sub.className = 'lab-sub';
    sub.textContent = subText;
    card.appendChild(sub);
  }
  return card;
}

// =========================================================
// TAB 1: SYMMETRIC (CAESAR, XOR, AES ECB vs CBC)
// =========================================================

function renderSymTab() {
  elStageTitle.textContent = '🔑 1. Symmetrische Verschlüsselung (1 gemeinsamer Schlüssel)';
  elStagePill.textContent = 'Schnell · Problem: Schlüsselaustausch';
  elEli10.textContent =
    '🧸 Wie ein Vorhängeschloss mit 1 Schlüssel: Alice schließt damit ab, Bob schließt mit demselben Schlüssel wieder auf. Super schnell (z. B. AES) – aber wie übergibt man den Schlüssel sicher an Bob?';
  elStageBody.replaceChildren();

  // 1A: Caesar + Brute Force
  const cCard = makeCard(
    '🎡 Cäsar-Chiffre (Buchstaben-Verschiebung)',
    `Schlüssel = +${state.caesarShift}`,
    'Jeder Buchstabe wandert im Alphabet um denselben Schritt weiter. Sieh dir an, wie kinderleicht Spion Eve alle 25 Schlüssel durchprobiert (Brute-Force)!'
  );
  const cCtrl = document.createElement('div');
  cCtrl.className = 'ctrl-row';
  const inpPlain = document.createElement('input');
  inpPlain.className = 'c-input';
  inpPlain.value = state.caesarPlain;
  inpPlain.style.minWidth = '175px';
  const rng = document.createElement('input');
  rng.type = 'range';
  rng.min = '1';
  rng.max = '25';
  rng.value = String(state.caesarShift);
  const shiftLbl = document.createElement('span');
  shiftLbl.className = 'pill';
  shiftLbl.textContent = `Shift: +${state.caesarShift}`;
  const btnBrute = document.createElement('button');
  btnBrute.type = 'button';
  btnBrute.className = 'btn btn-mini btn-danger-ghost';
  btnBrute.textContent = state.showBrute ? 'Brute-Force ausblenden' : '💥 Brute-Force knacken (alle 25 Schlüssel)';

  const cPill = cCard.querySelector('.pill');
  const outBox = document.createElement('div');
  outBox.className = 'mono-box';
  const bruteWrap = document.createElement('div');

  const updateCaesarInPlace = () => {
    const cipherText = caesarShift(state.caesarPlain, state.caesarShift);
    shiftLbl.textContent = `Shift: +${state.caesarShift}`;
    if (cPill) cPill.textContent = `Schlüssel = +${state.caesarShift}`;
    outBox.textContent = `Klartext: "${state.caesarPlain}"  →  Geheimtext: "${cipherText}"`;
    bruteWrap.replaceChildren();
    if (state.showBrute) {
      const bg = document.createElement('div');
      bg.className = 'brute-grid';
      for (const item of caesarBruteForce(cipherText)) {
        const bi = document.createElement('div');
        bi.className = 'brute-item' + (item.shift === state.caesarShift ? ' hit' : '');
        bi.textContent = `+${item.shift}: ${item.plain}`;
        bg.appendChild(bi);
      }
      bruteWrap.appendChild(bg);
    }
  };

  inpPlain.addEventListener('input', () => {
    state.caesarPlain = inpPlain.value.slice(0, 40);
    updateCaesarInPlace();
  });
  rng.addEventListener('input', () => {
    state.caesarShift = Number(rng.value);
    updateCaesarInPlace();
  });
  btnBrute.addEventListener('click', () => {
    state.showBrute = !state.showBrute;
    btnBrute.textContent = state.showBrute ? 'Brute-Force ausblenden' : '💥 Brute-Force knacken (alle 25 Schlüssel)';
    if (state.showBrute) {
      const cipherText = caesarShift(state.caesarPlain, state.caesarShift);
      state.events.add('sym:caesar_brute');
      addLog(`🕵️ Eve knackt Cäsar "${cipherText}" in 0,001 ms per Brute-Force: Treffer bei Shift +${state.caesarShift} → "${state.caesarPlain}"!`, 'eve');
    }
    updateCaesarInPlace();
    renderQuests();
  });

  updateCaesarInPlace();
  cCtrl.append(inpPlain, rng, shiftLbl, btnBrute);
  cCard.append(cCtrl, outBox, bruteWrap);
  elStageBody.appendChild(cCard);

  // 1B: XOR Bit-for-Bit Magic
  const xCard = makeCard(
    '🔀 XOR-Verschlüsselung (Bit-für-Bit-Magie)',
    'A ⊕ K ⊕ K = A',
    'XOR (Entweder-Oder) vergleicht jedes Bit (0/1): Gleich → 0, verschieden → 1. Der Trick: Wendest du XOR nochmal mit demselben Schlüssel an, entsteht 100 % wieder der Klartext!'
  );
  const xCtrl = document.createElement('div');
  xCtrl.className = 'ctrl-row';
  const xInp = document.createElement('input');
  xInp.className = 'c-input';
  xInp.value = state.xorText;
  xInp.style.width = '130px';
  const xKey = document.createElement('input');
  xKey.className = 'c-input';
  xKey.value = state.xorKey;
  xKey.style.width = '90px';
  const btnXor = document.createElement('button');
  btnXor.type = 'button';
  btnXor.className = 'btn btn-mini-accent';
  btnXor.textContent = '🔀 XOR neu berechnen';
  btnXor.addEventListener('click', () => {
    state.xorText = xInp.value.slice(0, 12) || 'A';
    state.xorKey = xKey.value.slice(0, 12) || 'K';
    state.events.add('sym:xor_tested');
    const r = xorDemo(state.xorText, state.xorKey);
    addLog(`🔀 XOR("${state.xorText}", "${state.xorKey}") → Hex: ${r.cipherHex} → zurück mit XOR: "${r.decrypted}"`, 'ok');
    renderQuests();
    renderSymTab();
  });
  xCtrl.append(document.createTextNode('Text:'), xInp, document.createTextNode('Schlüssel:'), xKey, btnXor);
  xCard.appendChild(xCtrl);

  const xRes = xorDemo(state.xorText, state.xorKey);
  const tbl = document.createElement('table');
  tbl.className = 'bit-table';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const col of ['Zeichen', 'Klartext-Bits', 'XOR Schlüssel', 'Geheim-Bits (Hex)', 'Nochmal XOR → Zurück']) {
    const th = document.createElement('th');
    th.textContent = col;
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  const tbody = document.createElement('tbody');
  for (const r of xRes.rows.slice(0, 6)) {
    const tr = document.createElement('tr');
    for (const val of [r.char, r.plainBin, `${r.keyChar} (${r.keyBin})`, `${r.cipherBin} (0x${r.cipherHex})`, `✅ ${r.decryptedChar}`]) {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.append(thead, tbody);
  xCard.appendChild(tbl);
  elStageBody.appendChild(xCard);

  // 1C: AES Block Modes (ECB vs CBC + IV – The Penguin/Smiley Effect!)
  const aCard = makeCard(
    '🧱 AES Block-Modi: Warum ECB unsicher ist (Smiley-/Pinguin-Effekt!)',
    state.aesMode === 'ecb' ? '⚠️ ECB: Muster sichtbar!' : '✅ CBC + IV: Reines Rauschen!',
    'AES verschlüsselt Daten in Blöcken. Im ECB-Modus ergibt derselbe Block immer dasselbe Ergebnis – Spion Eve erkennt das Bild trotzdem! Im CBC-Modus wird jeder Block mit dem vorherigen + Zufalls-IV vermischt.'
  );
  const aCtrl = document.createElement('div');
  aCtrl.className = 'ctrl-row';
  const btnEcb = document.createElement('button');
  btnEcb.type = 'button';
  btnEcb.className = state.aesMode === 'ecb' ? 'btn btn-primary btn-mini' : 'btn btn-mini';
  btnEcb.textContent = '⚠️ ECB (Unsicher – Muster sichtbar)';
  btnEcb.addEventListener('click', () => {
    state.aesMode = 'ecb';
    addLog('⚠️ AES im ECB-Modus: Gleiche Blöcke bleiben gleich – Eve erkennt das Smiley-Muster!', 'eve');
    renderSymTab();
  });
  const btnCbc = document.createElement('button');
  btnCbc.type = 'button';
  btnCbc.className = state.aesMode === 'cbc' ? 'btn btn-mini-accent' : 'btn btn-mini';
  btnCbc.textContent = '✅ CBC + IV (Sicher – verknüpfte Blöcke)';
  btnCbc.addEventListener('click', () => {
    state.aesMode = 'cbc';
    state.aesIv = ((state.aesIv + 37) % 251) + 1;
    state.events.add('sym:aes_cbc');
    addLog(`✅ AES im CBC-Modus mit IV=${state.aesIv}: Jeder Block hängt vom Vorgänger ab → Eve sieht nur Rauschen!`, 'ok');
    renderQuests();
    renderSymTab();
  });
  aCtrl.append(btnEcb, btnCbc);
  aCard.appendChild(aCtrl);

  const cmp = document.createElement('div');
  cmp.className = 'aes-compare';

  const makeGridBox = (label, gridData, isPlain) => {
    const wrap = document.createElement('div');
    const lbl = document.createElement('div');
    lbl.className = 'lab-sub';
    lbl.style.marginBottom = '4px';
    lbl.textContent = label;
    const g = document.createElement('div');
    g.className = 'px-grid';
    for (const row of gridData) {
      for (const v of row) {
        const cell = document.createElement('div');
        cell.className = 'px-cell';
        if (isPlain) {
          cell.style.background = v ? '#facc15' : '#1e293b';
        } else {
          const hue = (v * 137) % 360;
          const light = 32 + (v % 38);
          cell.style.background = `hsl(${hue}, 72%, ${light}%)`;
        }
        g.appendChild(cell);
      }
    }
    wrap.append(lbl, g);
    return wrap;
  };

  cmp.append(
    makeGridBox('Originalbild (Klartext-Blöcke)', AES_DEMO_PATTERN, true),
    makeGridBox(
      state.aesMode === 'ecb' ? 'Verschlüsselt mit ECB (Smiley erkennbar!)' : `Verschlüsselt mit CBC + IV=${state.aesIv} (Kein Muster!)`,
      encryptPatternBlockDemo(state.aesMode, state.aesIv),
      false
    )
  );
  aCard.appendChild(cmp);
  elStageBody.appendChild(aCard);
}

// =========================================================
// TAB 2: ASYMMETRIC (MINI-RSA & DIFFIE-HELLMAN)
// =========================================================

function renderAsymTab() {
  elStageTitle.textContent = '📬 2. Asymmetrische Kryptografie (Briefkasten-Trick & Farbmischen)';
  elStagePill.textContent = 'Public Key + Private Key';
  elEli10.textContent =
    '🧸 Jeder darf Bobs Public Key (offenen Briefkasten-Schlitz) kennen und Briefe einwerfen – aber NUR Bob kann mit seinem streng geheimen Private Key aufschließen!';
  elStageBody.replaceChildren();

  // 2A: Real Mini-RSA Calculator
  const k = state.rsaKeys;
  const rCard = makeCard(
    '📬 Echter Mini-RSA-Briefkasten (zum Nachrechnen!)',
    `Public (e=${k.e}, n=${k.n}) · Private (d=${k.d}, n=${k.n})`,
    'Wähle 2 Primzahlen p und q: Daraus entsteht das echte RSA-Schlüsselpaar. Eine geheime Zahl M wird mit dem Public Key zu C = M^e mod n verschlossen – und nur mit dem Private Key C^d mod n wieder geöffnet!'
  );

  const rCtrl = document.createElement('div');
  rCtrl.className = 'ctrl-row';
  const selP = document.createElement('select');
  selP.className = 'c-select';
  for (const pp of RSA_PRIME_PAIRS) {
    const opt = document.createElement('option');
    opt.value = pp.id;
    opt.textContent = pp.label;
    if (pp.id === state.rsaPairId) opt.selected = true;
    selP.appendChild(opt);
  }
  selP.addEventListener('change', () => {
    const found = RSA_PRIME_PAIRS.find((x) => x.id === selP.value) || RSA_PRIME_PAIRS[0];
    state.rsaPairId = found.id;
    state.rsaKeys = generateMiniRsa(found.p, found.q);
    state.rsaCipherNum = null;
    state.rsaDecryptedNum = null;
    state.rsaError = '';
    renderAsymTab();
  });

  const inpM = document.createElement('input');
  inpM.className = 'c-input';
  inpM.style.width = '78px';
  inpM.value = String(state.rsaPlainNum);
  inpM.title = `Geheime Zahl M (0 bis ${k.n - 1})`;

  const btnEnc = document.createElement('button');
  btnEnc.type = 'button';
  btnEnc.className = 'btn btn-primary btn-mini';
  btnEnc.textContent = '🔒 Mit Public Key verschlüsseln';
  btnEnc.addEventListener('click', () => {
    const raw = inpM.value.trim();
    const res = raw === '' ? { ok: false, error: 'Bitte eine ganze Zahl M eingeben!' } : rsaEncryptNumber(raw, k.e, k.n);
    if (!res.ok) {
      state.rsaError = res.error;
    } else {
      state.rsaError = '';
      state.rsaPlainNum = res.m;
      state.rsaCipherNum = res.c;
      state.rsaDecryptedNum = null;
      state.events.add('asym:rsa_enc');
      addLog(`📬 Alice verschlüsselt M=${res.m} mit Bobs Public Key (${k.e},${k.n}) → Geheimzahl C=${res.c}.`, 'info');
      addLog(`🕵️ Eve fängt C=${res.c} ab – mit dem Public Key kann sie C NICHT entschlüsseln!`, 'eve');
    }
    renderQuests();
    renderAsymTab();
  });

  const btnDec = document.createElement('button');
  btnDec.type = 'button';
  btnDec.className = 'btn btn-mini-accent';
  btnDec.textContent = '🔓 Mit Private Key entschlüsseln';
  btnDec.disabled = state.rsaCipherNum === null;
  btnDec.addEventListener('click', () => {
    const res = rsaDecryptNumber(state.rsaCipherNum, k.d, k.n);
    if (res.ok) {
      state.rsaDecryptedNum = res.m;
      state.events.add('asym:rsa_dec');
      addLog(`🔓 Bob entschlüsselt C=${res.c} mit seinem Private Key d=${k.d}: ${res.c}^${k.d} mod ${k.n} = ${res.m} ✅`, 'ok');
    }
    renderQuests();
    renderAsymTab();
  });

  rCtrl.append(document.createTextNode('Primzahlen:'), selP, document.createTextNode('Zahl M:'), inpM, btnEnc, btnDec);
  rCard.appendChild(rCtrl);

  const mathBox = document.createElement('div');
  mathBox.className = state.rsaError ? 'mono-box err' : state.rsaDecryptedNum !== null ? 'mono-box ok' : 'mono-box';
  if (state.rsaError) {
    mathBox.textContent = `❌ ${state.rsaError}`;
  } else {
    const lines = [
      `1. Schlüsselpaar: p=${k.p}, q=${k.q} → n = p·q = ${k.n} · φ(n) = (p-1)(q-1) = ${k.phi}`,
      `   🌐 Public Key = (e=${k.e}, n=${k.n})   |   🔐 Private Key = (d=${k.d}, n=${k.n})   [Probe: e·d mod φ(n) = ${(k.e * k.d) % k.phi}]`,
    ];
    if (state.rsaCipherNum !== null) {
      lines.push(`2. Verschlüsseln (Alice → Bobs Briefkasten): C = ${state.rsaPlainNum}^${k.e} mod ${k.n} = ${state.rsaCipherNum}`);
    }
    if (state.rsaDecryptedNum !== null) {
      lines.push(`3. Entschlüsseln (nur Bob mit d=${k.d}): M = ${state.rsaCipherNum}^${k.d} mod ${k.n} = ${state.rsaDecryptedNum} ✅ Exakt das Original!`);
    }
    mathBox.style.whiteSpace = 'pre-wrap';
    mathBox.textContent = lines.join('\n');
  }
  rCard.appendChild(mathBox);
  elStageBody.appendChild(rCard);

  // 2B: Diffie-Hellman Color Mixing + Math SVG
  const dh = computeDiffieHellman(23, 5, state.dhAlice, state.dhBob);
  const dhCard = makeCard(
    '🎨 Diffie-Hellman-Schlüsselaustausch (Farbmisch-Trick)',
    `Gemeinsamer geheimer Schlüssel K = ${dh.sharedAlice}`,
    'Alice und Bob einigen sich vor den Augen von Eve auf ein gemeinsames Geheimnis, ohne es je über die Leitung zu schicken!'
  );
  const dhCtrl = document.createElement('div');
  dhCtrl.className = 'ctrl-row';
  const inpA = document.createElement('input');
  inpA.className = 'c-input';
  inpA.style.width = '64px';
  inpA.value = String(state.dhAlice);
  const inpB = document.createElement('input');
  inpB.className = 'c-input';
  inpB.style.width = '64px';
  inpB.value = String(state.dhBob);
  const btnMix = document.createElement('button');
  btnMix.type = 'button';
  btnMix.className = 'btn btn-mini-accent';
  btnMix.textContent = '🎨 Neu mischen';
  btnMix.addEventListener('click', () => {
    const rawA = inpA.value.trim();
    const rawB = inpB.value.trim();
    const a = rawA === '' ? NaN : Number(rawA);
    const b = rawB === '' ? NaN : Number(rawB);
    if (!Number.isInteger(a) || a < 1 || a > 21 || !Number.isInteger(b) || b < 1 || b > 21) {
      state.dhError = '❌ Ungültige Eingabe! Bitte für Alice (a) und Bob (b) ganze Zahlen zwischen 1 und 21 eingeben.';
      renderAsymTab();
      return;
    }
    state.dhError = '';
    state.dhAlice = a;
    state.dhBob = b;
    state.events.add('asym:dh_mixed');
    const nextDh = computeDiffieHellman(23, 5, state.dhAlice, state.dhBob);
    addLog(`🎨 Diffie-Hellman: Öffentlich A=${nextDh.A}, B=${nextDh.B} → Alice & Bob erhalten beide geheim K=${nextDh.sharedAlice}!`, 'ok');
    renderQuests();
    renderAsymTab();
  });
  dhCtrl.append(document.createTextNode('Alice geheim a (1..21):'), inpA, document.createTextNode('Bob geheim b (1..21):'), inpB, btnMix);
  dhCard.appendChild(dhCtrl);

  if (state.dhError) {
    const errBox = document.createElement('div');
    errBox.className = 'mono-box err';
    errBox.textContent = state.dhError;
    dhCard.appendChild(errBox);
  }

  const svgWrap = document.createElement('div');
  svgWrap.className = 'svg-wrap';
  svgWrap.appendChild(renderDiffieHellmanSVG(dh));
  dhCard.appendChild(svgWrap);
  elStageBody.appendChild(dhCard);
}

// =========================================================
// TAB 3: HASHING (REAL SHA-256, AVALANCHE EFFECT & SALTING)
// =========================================================

function renderHashTab() {
  elStageTitle.textContent = '🧬 3. Hashing (SHA-256), Lawineneffekt & Passwort-Salting';
  elStagePill.textContent = 'Einweg-Funktion · 256 Bit';
  elEli10.textContent =
    '🧸 Ein Hash ist wie ein Smoothie-Mixer: Aus jedem Text wird ein eindeutiger 64-Zeichen-Fingerabdruck – aber zurück zum Original kommst du NIE wieder!';
  elStageBody.replaceChildren();

  // 3A: SHA-256 Avalanche Lab (in-place updates so inputs keep focus while typing!)
  const avCard = makeCard(
    '❄️ SHA-256 Lawineneffekt (1 winzige Änderung → ~50 % aller Bits kippen!)',
    '',
    'Ändere in Text B nur einen einzigen Buchstaben (oder ein Ausrufezeichen) und sieh zu, wie der gesamte SHA-256-Hash explodiert:'
  );
  const avPill = avCard.querySelector('.pill');
  const cols = document.createElement('div');
  cols.className = 'two-col';

  const makeHashCol = (label, val) => {
    const box = document.createElement('div');
    const l = document.createElement('div');
    l.className = 'lab-sub';
    l.style.marginBottom = '4px';
    l.textContent = label;
    const inp = document.createElement('input');
    inp.className = 'c-input';
    inp.style.width = '100%';
    inp.value = val;
    const out = document.createElement('div');
    out.className = 'mono-box hash-chars';
    out.style.marginTop = '6px';
    box.append(l, inp, out);
    return { box, inp, out };
  };

  const colA = makeHashCol('Text A (Original):', state.hashTextA);
  const colB = makeHashCol('Text B (Vergleich – ändere 1 Zeichen!):', state.hashTextB);

  const paintHashHex = (el, hex, otherHex) => {
    el.replaceChildren();
    for (let i = 0; i < hex.length; i++) {
      const sp = document.createElement('span');
      sp.className = hex[i] === otherHex[i] ? 'h-same' : 'h-diff';
      sp.textContent = hex[i];
      el.appendChild(sp);
    }
  };

  const updateHashesInPlace = () => {
    const hA = sha256Hex(state.hashTextA);
    const hB = sha256Hex(state.hashTextB);
    const diff = hashBitDiff(hA, hB);
    if (avPill) avPill.textContent = `${diff.diffBits} / ${diff.totalBits} Bits anders (${diff.pct} %)`;
    paintHashHex(colA.out, hA, hB);
    paintHashHex(colB.out, hB, hA);
  };

  colA.inp.addEventListener('input', () => {
    state.hashTextA = colA.inp.value;
    updateHashesInPlace();
  });
  colB.inp.addEventListener('input', () => {
    state.hashTextB = colB.inp.value;
    updateHashesInPlace();
    if (state.hashTextB !== state.hashTextA) {
      state.events.add('hash:avalanche_seen');
      renderQuests();
    }
  });

  updateHashesInPlace();
  cols.append(colA.box, colB.box);
  avCard.appendChild(cols);
  elStageBody.appendChild(avCard);

  // 3B: Password Vault, Rainbow Table & Salting
  const pwRes = evaluatePasswordStorage(state.pwInput, state.pwSalt);
  const sCard = makeCard(
    '🧂 Passwort-Tresor: Rainbow Table vs. Salt',
    pwRes.cracked ? '🚨 GEKNACKT!' : state.pwSalt ? '🛡️ Mit Salt geschützt!' : 'Hash gespeichert',
    'Hacker nutzen fertige Hash-Wörterbücher (Rainbow Tables) für häufige Passwörter wie „geheim123“. Ein zufälliger Salt macht jedes Passwort-Hash einzigartig!'
  );
  const sCtrl = document.createElement('div');
  sCtrl.className = 'ctrl-row';
  const pwInp = document.createElement('input');
  pwInp.className = 'c-input';
  pwInp.value = state.pwInput;
  pwInp.style.width = '140px';
  const btnNoSalt = document.createElement('button');
  btnNoSalt.type = 'button';
  btnNoSalt.className = 'btn btn-mini btn-danger-ghost';
  btnNoSalt.textContent = '⚠️ Ohne Salt prüfen';
  btnNoSalt.addEventListener('click', () => {
    state.pwInput = pwInp.value || 'geheim123';
    state.pwSalt = '';
    const r = evaluatePasswordStorage(state.pwInput, '');
    if (r.cracked) {
      state.events.add('hash:rainbow_cracked');
      addLog(`🚨 Rainbow Table Treffer! Ungesalzenes "${state.pwInput}" wurde sofort im Hacker-Wörterbuch gefunden!`, 'eve');
    } else {
      addLog(`ℹ️ Kein Rainbow-Table-Treffer für "${state.pwInput}" – probiere "geheim123" oder "123456"!`, 'info');
    }
    renderQuests();
    renderHashTab();
  });

  const btnSalt = document.createElement('button');
  btnSalt.type = 'button';
  btnSalt.className = 'btn btn-mini-accent';
  btnSalt.textContent = '🧂 Mit Zufalls-Salt schützen';
  btnSalt.addEventListener('click', () => {
    state.pwInput = pwInp.value || 'geheim123';
    const salts = ['x9#k2!', 'q7$mP4', 'z3!wR8', 'v5@nL2'];
    state.pwSalt = salts[Math.floor(Math.random() * salts.length)];
    state.events.add('hash:salt_protected');
    addLog(`🧂 Salt "${state.pwSalt}" hinzugefügt → Hash komplett neu! Rainbow Table ist nutzlos!`, 'ok');
    renderQuests();
    renderHashTab();
  });

  sCtrl.append(document.createTextNode('Passwort:'), pwInp, btnNoSalt, btnSalt);
  sCard.appendChild(sCtrl);

  const pwBox = document.createElement('div');
  pwBox.className = pwRes.cracked ? 'mono-box err' : state.pwSalt ? 'mono-box ok' : 'mono-box';
  pwBox.style.whiteSpace = 'pre-wrap';
  pwBox.textContent =
    `Eingabe in SHA-256: "${pwRes.combined}"${pwRes.salt ? `  (Salt = "${pwRes.salt}")` : '  (KEIN Salt!)'}\n` +
    `Gespeicherter Hash: ${pwRes.hash}\n` +
    (pwRes.cracked
      ? `🚨 RAINBOW-TABLE-ALARM: Hacker hat dein Passwort "${pwRes.cracked}" sofort nachgeschlagen!`
      : state.pwSalt
        ? '✅ SICHER: Durch den Salt taucht dieser Hash in keiner Rainbow Table auf!'
        : 'ℹ️ Tipp: Teste "geheim123" ohne Salt, um den Rainbow-Table-Angriff live zu sehen.');
  sCard.appendChild(pwBox);
  elStageBody.appendChild(sCard);
}

// =========================================================
// TAB 4: DIGITAL SIGNATURE, TAMPER DETECTION & CERTIFICATES
// =========================================================

function renderSignTab() {
  elStageTitle.textContent = '✍️ 4. Digitale Signatur (Wachssiegel) & Zertifikate (CA)';
  elStagePill.textContent = 'Private Key signiert · Public Key prüft';
  elEli10.textContent =
    '🧸 Achtung, genau andersherum als beim Verschlüsseln! Alice unterschreibt den Hash mit ihrem PRIVATE Key (nur sie kann das!), und jeder prüft die Echtheit mit Alice’ PUBLIC Key!';
  elStageBody.replaceChildren();

  const k = state.signKeys;
  const sCard = makeCard(
    '✍️ Brief signieren & Angreifer Mallory erwischen',
    `Alice Private d=${k.d} · Public e=${k.e}, n=${k.n}`,
    'Unterschreibe die Überweisung, prüfe sie als echt – und lass dann Mallory unterwegs die Zahl ändern!'
  );

  const inpMsg = document.createElement('input');
  inpMsg.className = 'c-input';
  inpMsg.style.width = '100%';
  inpMsg.value = state.signOriginal;
  inpMsg.addEventListener('input', () => { state.signOriginal = inpMsg.value; });

  const sCtrl = document.createElement('div');
  sCtrl.className = 'ctrl-row';
  const btnSign = document.createElement('button');
  btnSign.type = 'button';
  btnSign.className = 'btn btn-mini-accent';
  btnSign.textContent = '✍️ 1. Alice signiert & Bob prüft';
  btnSign.addEventListener('click', () => {
    state.signReceived = state.signOriginal;
    state.signRecord = signMessageDemo(state.signOriginal, k);
    state.signVerifyRes = verifySignatureDemo(state.signReceived, state.signRecord.signature, k, state.signRecord.fullHex);
    if (state.signVerifyRes.valid) {
      state.events.add('sign:valid_seen');
      addLog(`✍️ Alice signiert "${state.signOriginal}" → Signatur S=${state.signRecord.signature}. Bob prüft mit Public Key → ✅ ECHT!`, 'ok');
    }
    renderQuests();
    renderSignTab();
  });

  const btnTamper = document.createElement('button');
  btnTamper.type = 'button';
  btnTamper.className = 'btn btn-mini btn-danger-ghost';
  btnTamper.textContent = '🕵️ 2. Mallory fälscht Betrag unterwegs!';
  btnTamper.disabled = !state.signRecord;
  btnTamper.addEventListener('click', () => {
    state.signReceived = state.signOriginal.replace(/\d+/, '9999') + (/\d+/.test(state.signOriginal) ? '' : ' [GEFÄLSCHT!]');
    state.signVerifyRes = verifySignatureDemo(state.signReceived, state.signRecord.signature, k, state.signRecord.fullHex);
    if (!state.signVerifyRes.valid) {
      state.events.add('sign:tamper_caught');
      addLog(`🚨 MANIPULATION ENTDECKT! Mallory änderte Text zu "${state.signReceived}" – SHA-256 & Signatur stimmen nicht mehr!`, 'eve');
    }
    renderQuests();
    renderSignTab();
  });

  sCtrl.append(btnSign, btnTamper);
  sCard.append(inpMsg, sCtrl);

  if (state.signRecord && state.signVerifyRes) {
    const v = state.signVerifyRes;
    const resBox = document.createElement('div');
    resBox.className = v.valid ? 'mono-box ok' : 'mono-box err';
    resBox.style.whiteSpace = 'pre-wrap';
    resBox.textContent =
      `Gesendeter Text (Alice):  "${state.signRecord.message}"\n` +
      `Empfangener Text (Bob):   "${state.signReceived}"\n` +
      `Digitale Signatur (mit Alice' Private Key d=${k.d}): S = ${state.signRecord.signature}\n` +
      `Mini-RSA-Prüfung (S^${k.e} mod ${k.n} = ${v.decryptedHash}) vs. Kurz-Hash (${v.computedHash}) · SHA-256: ${v.fullHex.slice(0, 16)}…\n` +
      (v.valid
        ? '✅ GÜLTIG: Signatur & vollständiger SHA-256 stimmen überein (Authentizität & Integrität bestätigt – echtes RSA nutzt 2048+ Bit!).'
        : v.toyCollision
          ? '❌ ALARM – MANIPULATION! (Spannend: Beim winzigen Mini-RSA mod 221 gab es eine Spielzeug-Kollision, aber der echte 256-Bit SHA-256 hat die Fälschung sofort entlarvt!)'
          : '❌ ALARM – SIGNATUR UNGÜLTIG! Das Wachssiegel ist gebrochen – der Text wurde unterwegs verändert!');
    sCard.appendChild(resBox);
  }
  elStageBody.appendChild(sCard);

  // 4B: X.509 Certificate Card (CA Trust Chain)
  const certCard = makeCard(
    '🪪 Digitales Zertifikat (X.509) & Zertifizierungsstelle (CA)',
    'Schutz vor Man-in-the-Middle',
    'Woher weiß Bob, dass der Public Key wirklich Alice gehört und nicht Mallory? Eine vertrauenswürdige Behörde (CA) unterschreibt Alice’ Ausweis!'
  );
  const cert = document.createElement('div');
  cert.className = 'cert-card';
  const lines = [
    '📄 X.509-Zertifikat (Digitaler Ausweis)',
    'Inhaber (Subject):   www.meine-schule.de (Alice)',
    'Aussteller (CA):     Vertrauenswürdige Schul-Root-CA ✓',
    `Öffentlicher Schlüssel: RSA (e=${k.e}, n=${k.n})`,
    'Gültigkeit:          2026-01-01 bis 2027-01-01',
    `SHA-256 Fingerprint: ${sha256Hex('www.meine-schule.de:' + k.n).slice(0, 32)}…`,
    'CA-Siegel:           ✅ Gültig signiert durch Root-CA',
  ];
  for (const ln of lines) {
    const d = document.createElement('div');
    d.textContent = ln;
    cert.appendChild(d);
  }
  certCard.appendChild(cert);
  elStageBody.appendChild(certCard);
}

// =========================================================
// TAB 5: HYBRID ENCRYPTION, TLS HANDSHAKE & CIA QUIZ
// =========================================================

function renderTlsTab() {
  elStageTitle.textContent = '🔒 5. Hybride Verschlüsselung (HTTPS / TLS) & IHK-Schutzziele';
  elStagePill.textContent = `TLS-Schritt ${state.tlsStep} / ${TLS_HANDSHAKE_STEPS.length}`;
  elEli10.textContent =
    '🧸 HTTPS kombiniert beides: Erst tauschen Browser & Server sicher (asymmetrisch + Zertifikat) einen geheimen Sitzungsschlüssel aus – dann rasen alle Daten blitzschnell symmetrisch (AES)!';
  elStageBody.replaceChildren();

  const cur = TLS_HANDSHAKE_STEPS[state.tlsStep - 1];
  const tCard = makeCard('🤝 HTTPS / TLS-Handshake Schritt für Schritt', cur.title, cur.eli10);

  const tCtrl = document.createElement('div');
  tCtrl.className = 'ctrl-row';
  const btnPrev = document.createElement('button');
  btnPrev.type = 'button';
  btnPrev.className = 'btn btn-mini';
  btnPrev.textContent = '← Zurück';
  btnPrev.disabled = state.tlsStep <= 1;
  btnPrev.addEventListener('click', () => {
    state.tlsStep = Math.max(1, state.tlsStep - 1);
    renderTlsTab();
  });
  const btnNext = document.createElement('button');
  btnNext.type = 'button';
  btnNext.className = 'btn btn-primary btn-mini';
  btnNext.textContent = state.tlsStep < TLS_HANDSHAKE_STEPS.length ? 'Weiter ▶' : '↺ Nochmal ab Schritt 1';
  btnNext.addEventListener('click', () => {
    if (state.tlsStep < TLS_HANDSHAKE_STEPS.length) {
      state.tlsStep++;
      const st = TLS_HANDSHAKE_STEPS[state.tlsStep - 1];
      addLog(`🔒 TLS Schritt ${st.step}: ${st.title} — ${st.eveSees}`, st.step === 5 ? 'ok' : 'info');
      if (state.tlsStep === TLS_HANDSHAKE_STEPS.length) {
        state.events.add('tls:handshake_done');
        renderQuests();
      }
    } else {
      state.tlsStep = 1;
    }
    renderTlsTab();
  });
  tCtrl.append(btnPrev, btnNext);
  tCard.appendChild(tCtrl);

  const svgWrap = document.createElement('div');
  svgWrap.className = 'svg-wrap';
  svgWrap.appendChild(renderTlsHandshakeSVG(state.tlsStep));
  tCard.appendChild(svgWrap);

  const infoBox = document.createElement('div');
  infoBox.className = state.tlsStep === 5 ? 'mono-box ok' : 'mono-box';
  infoBox.style.whiteSpace = 'pre-wrap';
  infoBox.textContent = `Technisch: ${cur.tech}\n${cur.eveSees}`;
  tCard.appendChild(infoBox);
  elStageBody.appendChild(tCard);

  // 5B: CIA + Authenticity IHK Mini-Quiz
  const qCard = makeCard(
    '🎯 IHK-Schutzziele-Check (Vertraulichkeit · Integrität · Authentizität)',
    `${state.ciaCorrect.size} / ${CIA_QUIZ_ITEMS.length} richtig`,
    'Ordne jedem Alltagsszenario das richtige Schutzziel aus dem IHK-Prüfungskatalog zu:'
  );
  for (const item of CIA_QUIZ_ITEMS) {
    const qc = document.createElement('div');
    const chosen = state.ciaAnswers.get(item.id);
    const isOk = chosen === item.correct;
    qc.className = 'quiz-card' + (isOk ? ' ok' : '');
    const qTxt = document.createElement('div');
    qTxt.textContent = item.question;
    const opts = document.createElement('div');
    opts.className = 'quiz-opts';
    item.options.forEach((optTxt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = chosen === idx ? (idx === item.correct ? 'btn btn-mini-accent' : 'btn btn-mini btn-danger-ghost') : 'btn btn-mini';
      b.textContent = optTxt;
      b.addEventListener('click', () => {
        state.ciaAnswers.set(item.id, idx);
        if (idx === item.correct) {
          state.ciaCorrect.add(item.id);
          addLog(`✅ Schutzziel erkannt: ${item.explain}`, 'ok');
        } else {
          addLog(`💡 Fast! ${item.explain}`, 'eve');
        }
        renderQuests();
        renderTlsTab();
      });
      opts.appendChild(b);
    });
    qc.append(qTxt, opts);
    if (chosen !== undefined) {
      const fb = document.createElement('div');
      fb.className = 'lab-sub';
      fb.style.marginTop = '5px';
      fb.style.color = isOk ? '#86efac' : '#fde68a';
      fb.textContent = (isOk ? '✅ Richtig! ' : '💡 Erklärung: ') + item.explain;
      qc.appendChild(fb);
    }
    qCard.appendChild(qc);
  }
  elStageBody.appendChild(qCard);
}

// =========================================================
// DISPATCHER, QUESTS, TOUR, GLOSSARY & LAYOUT
// =========================================================

function switchTab(tab) {
  state.tab = tab;
  for (const b of elTabs.querySelectorAll('.mode-tab')) {
    b.classList.toggle('active', b.dataset.tab === tab);
  }
  if (tab === 'sym') renderSymTab();
  else if (tab === 'asym') renderAsymTab();
  else if (tab === 'hash') renderHashTab();
  else if (tab === 'sign') renderSignTab();
  else renderTlsTab();
}

function renderQuests({ syncFromState = true } = {}) {
  if (syncFromState && !(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of CRYPTO_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(state)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('crypto', q.title, completedQuests.size, CRYPTO_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('crypto', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${CRYPTO_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of CRYPTO_QUESTS) {
    const done = completedQuests.has(q.id);
    const card = document.createElement('div');
    card.className = 'quest-card' + (done ? ' done' : '');
    const top = document.createElement('div');
    top.className = 'quest-top';
    const title = document.createElement('span');
    title.className = 'quest-title';
    title.textContent = `${done ? '✅ ' : '⬜ '}${q.title}`;
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'btn btn-mini';
    hb.textContent = revealedHints.has(q.id) ? 'Tipp zu' : 'Tipp';
    hb.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else revealedHints.add(q.id);
      renderQuests();
    });
    top.append(title, hb);
    const goal = document.createElement('div');
    goal.textContent = q.goal;
    card.append(top, goal);
    if (revealedHints.has(q.id)) {
      const h = document.createElement('div');
      h.className = 'quest-hint';
      h.textContent = `💡 ${q.hint}`;
      card.appendChild(h);
    }
    elQuests.appendChild(card);
  }
}

elTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-tab]');
  if (b) switchTab(b.dataset.tab);
});

btnClearLog.addEventListener('click', () => elLog.replaceChildren());
btnReset.addEventListener('click', () => {
  state.caesarPlain = 'HALLO WELT';
  state.caesarShift = 3;
  state.showBrute = false;
  state.aesMode = 'ecb';
  state.rsaCipherNum = null;
  state.rsaDecryptedNum = null;
  state.rsaError = '';
  state.pwInput = 'geheim123';
  state.pwSalt = '';
  state.signRecord = null;
  state.signVerifyRes = null;
  state.tlsStep = 1;
  elLog.replaceChildren();
  addLog('↺ Kryptografie-Labor zurückgesetzt. Starte mit Tab 1 oder der Geführten Tour!', 'info');
  switchTab(state.tab);
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_crypto_tour_v1',
  steps: CRYPTO_TOUR_STEPS,
  toggleBtn: document.getElementById('btn-tour'),
  barEl: document.getElementById('tour-bar'),
  stepPillEl: document.getElementById('tour-step-pill'),
  badgeEl: document.getElementById('tour-badge'),
  titleEl: document.getElementById('tour-title'),
  textEl: document.getElementById('tour-text'),
  whyEl: document.getElementById('tour-why'),
  demoBtn: document.getElementById('tour-demo'),
  prevBtn: document.getElementById('tour-prev'),
  nextBtn: document.getElementById('tour-next'),
  closeBtn: document.getElementById('tour-close'),
  onDemo: (key) => {
    if (key === 'demo_aes') {
      state.aesMode = 'cbc';
      state.events.add('sym:aes_cbc');
      switchTab('sym');
    } else if (key === 'demo_asym') {
      switchTab('asym');
    } else if (key === 'demo_hash') {
      switchTab('hash');
    } else if (key === 'demo_sign') {
      switchTab('sign');
    } else if (key === 'demo_tls') {
      state.tlsStep = 1;
      switchTab('tls');
    }
    renderQuests();
  },
});

bindGlossaryModal({
  entries: CRYPTO_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

const layout = new TrainerLayoutManager('crypto');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('crypto-main'), { id: 'cols', defaults: [64, 36], minPx: 260 });
layout.splitRows(document.getElementById('crypto-log-panel'), document.getElementById('crypto-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 110,
});
layout.attachMaximize(document.getElementById('crypto-stage'), document.getElementById('stage-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#crypto-tabs, #crypto-main',
  practiceLabel: '🔐 Praxis (Krypto-Labor)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('crypto');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  if (latest.length === 0) {
    state.events.clear();
    state.ciaCorrect.clear();
  }
  renderQuests({ syncFromState: false });
});

addLog('🔐 Willkommen im Kryptografie-Trainer! Hier siehst du immer live, was Spion Eve im Netzwerk abfangen kann.', 'info');
switchTab('sym');
renderQuests();
tour.render();
