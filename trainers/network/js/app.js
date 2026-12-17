/**
 * Main UI Controller for Netzwerk- & Subnetting-Trainer.
 * Pure DOM manipulation (zero innerHTML, zero eval), 4 interactive labs,
 * Live Packet/Protocol Log, 8 Quests, Guided Tour, Glossary, LayoutManager & Theory Mode.
 */

import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved, onEnter } from '../../../shared/suite_ux.js';
import {
  DEFAULT_DNS_RECORDS,
  PORT_PRESETS,
  TCP_HANDSHAKE_STEPS,
  UDP_STEPS,
  analyzeIpv4Cidr,
  createInitialNetworkState,
  splitNetwork,
  stepNetworkState,
} from './network_engine.js';
import {
  NETWORK_GLOSSARY,
  NETWORK_QUESTS,
  NETWORK_TOUR_STEPS,
} from './network_content.js';

let state = createInitialNetworkState();
let lastError = '';
const completedQuests = new Set(defaultProgress.getCompleted('network'));
const revealedHints = new Set();

const elTabs = document.getElementById('net-tabs');
const elStageTitle = document.getElementById('stage-title');
const elStagePill = document.getElementById('stage-pill');
const elBanner = document.getElementById('eli-banner');
const elStageBody = document.getElementById('stage-body');
const elLog = document.getElementById('net-log');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');
const btnClearLog = document.getElementById('btn-clear-log');
const btnReset = document.getElementById('btn-reset');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function addLog(text, kind = 'info') {
  const entry = el('div', `log-entry ${kind}`, text);
  elLog.appendChild(entry);
  elLog.scrollTop = elLog.scrollHeight;
}

function makeCard(title, pillText, desc) {
  const card = el('div', 'lab-card');
  const h3 = el('h3');
  h3.appendChild(document.createTextNode(title));
  if (pillText) h3.appendChild(el('span', 'pill', pillText));
  card.appendChild(h3);
  if (desc) card.appendChild(el('p', 'lab-desc', desc));
  return card;
}

function dispatch(action, logMsg = null, logKind = 'info') {
  const prevEvents = state.events.slice();
  const res = stepNetworkState(state, action);
  state = res.state;
  if (typeof tour !== 'undefined' && tour.isDemoRunning()) {
    state.events = prevEvents;
  }
  lastError = res.error || '';
  if (res.error) {
    addLog(`❌ ${res.error}`, 'err');
  } else if (logMsg) {
    addLog(logMsg, logKind);
  }
  renderQuests();
  renderActiveTab();
}

function buildBitBar(binaryOctets, cidr) {
  const row = el('div', 'bit-row');
  let bitIdx = 0;
  binaryOctets.forEach((oct) => {
    const grp = el('div', 'bit-octet');
    for (const ch of oct) {
      const isNet = bitIdx < cidr;
      const cell = el('span', `bit-cell ${isNet ? 'bit-net' : 'bit-host'}`, ch);
      cell.title = isNet ? `Bit ${bitIdx + 1}: Netzanteil (Flur)` : `Bit ${bitIdx + 1}: Hostanteil (Zimmer)`;
      grp.appendChild(cell);
      bitIdx += 1;
    }
    row.appendChild(grp);
  });
  return row;
}

function renderCidrTab() {
  elStageTitle.textContent = '🧮 1. IPv4- & CIDR-Bit-Schieber (/0 bis /32)';
  elStagePill.textContent = `${state.ip}/${state.cidr}`;
  elBanner.textContent = '🏢 Hauspost-Bild: Blaue Bits (links) sind der Flurname (Netz-ID), grüne Bits (rechts) sind die Zimmernummer (Host). Die Grenze verschiebst du mit dem CIDR-Regler!';
  elStageBody.replaceChildren();

  const info = analyzeIpv4Cidr(state.ip, state.cidr);

  const ctrlCard = makeCard(
    'IPv4-Adresse & CIDR-Präfix wählen',
    info.ok ? `Maske ${info.mask}` : 'Ungültige Eingabe',
    'Tippe eine IPv4-Adresse ein oder nutze die Schnell-Beispiele. Schiebe dann den Regler von /0 bis /32.'
  );

  const row1 = el('div', 'ctrl-row');
  const inpIp = document.createElement('input');
  inpIp.className = 'n-input';
  inpIp.style.width = '148px';
  inpIp.value = state.ip;
  inpIp.setAttribute('aria-label', 'IPv4-Adresse');

  const btnApply = el('button', 'btn btn-primary btn-mini', 'Übernehmen');
  btnApply.type = 'button';
  const applyIp = () => {
    dispatch({ type: 'SET_CIDR', ip: inpIp.value, cidr: state.cidr }, `🧮 Analysiert: ${inpIp.value}/${state.cidr}`, 'ok');
  };
  btnApply.addEventListener('click', applyIp);
  onEnter(inpIp, applyIp);

  const presets = [
    ['Heimnetz /24', '192.168.10.25', 24],
    ['Abteilung /26', '192.168.10.75', 26],
    ['Firmennetz /16', '172.16.4.12', 16],
    ['Router-Link /31', '10.0.0.2', 31],
    ['Einzelhost /32', '10.20.30.40', 32],
  ];
  row1.append(document.createTextNode('IPv4:'), inpIp, btnApply);
  for (const [label, ip, cidr] of presets) {
    const b = el('button', 'btn btn-mini', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      dispatch({ type: 'SET_CIDR', ip, cidr }, `🧮 Beispiel geladen: ${ip}/${cidr}`, 'info');
    });
    row1.appendChild(b);
  }
  ctrlCard.appendChild(row1);

  const row2 = el('div', 'ctrl-row');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '32';
  slider.value = String(state.cidr);
  slider.className = 'cidr-slider';
  slider.setAttribute('aria-label', 'CIDR Präfix');
  const cidrLbl = el('strong', '', `/${state.cidr}  (${state.cidr} Netz-Bits · ${32 - state.cidr} Host-Bits)`);
  const maskPill = ctrlCard.querySelector('.pill');

  const liveOutput = el('div');
  liveOutput.id = 'cidr-live-output';
  liveOutput.style.display = 'flex';
  liveOutput.style.flexDirection = 'column';
  liveOutput.style.gap = '12px';

  const renderCidrResults = () => {
    liveOutput.replaceChildren();
    if (lastError) {
      liveOutput.appendChild(el('div', 'notice-box err', `❌ ${lastError}`));
    }
    const curInfo = analyzeIpv4Cidr(state.ip, state.cidr);
    elStagePill.textContent = `${state.ip}/${state.cidr}`;
    if (maskPill) maskPill.textContent = curInfo.ok ? `Maske ${curInfo.mask}` : 'Ungültige Eingabe';
    cidrLbl.textContent = `/${state.cidr}  (${state.cidr} Netz-Bits · ${32 - state.cidr} Host-Bits)`;
    if (!curInfo.ok) return;

    const bitCard = makeCard(
      '32-Bit-Röntgenblick (Blau = Netzteil · Grün = Hostteil)',
      `${curInfo.cidr} Netz-Bits | ${curInfo.hostBits} Host-Bits`,
      'Ein logisches UND (AND) zwischen IP-Adresse und Subnetzmaske löscht alle grünen Host-Bits auf 0 → so entsteht die Netz-ID!'
    );
    bitCard.append(
      el('div', 'stat-lbl', `IP-Adresse (${curInfo.ip}):`),
      buildBitBar(curInfo.ipBinary, curInfo.cidr),
      el('div', 'stat-lbl', `Subnetzmaske (${curInfo.mask}):`),
      buildBitBar(curInfo.maskBinary, curInfo.cidr),
      el('div', 'stat-lbl', `Netz-ID = IP AND Maske (${curInfo.network}):`),
      buildBitBar(curInfo.networkBinary, curInfo.cidr)
    );
    liveOutput.appendChild(bitCard);

    const resCard = makeCard('Ergebnis auf einen Blick', curInfo.addressClass);
    const grid = el('div', 'stat-grid');
    const stats = [
      ['Netz-ID (Flurschild)', `${curInfo.network}/${curInfo.cidr}`],
      ['Subnetzmaske', curInfo.mask],
      ['Wildcard-Maske', curInfo.wildcard],
      ['Broadcast (Durchsage)', curInfo.broadcast],
      ['Erster nutzbarer Host', curInfo.firstHost],
      ['Letzter nutzbarer Host', curInfo.lastHost],
      ['Adressen gesamt (2^Hostbits)', curInfo.totalAddresses.toLocaleString('de-DE')],
      ['Nutzbare Hosts', curInfo.usableHosts.toLocaleString('de-DE')],
    ];
    for (const [k, v] of stats) {
      const box = el('div', 'stat-box');
      box.append(el('div', 'stat-lbl', k), el('div', 'stat-val', v));
      grid.appendChild(box);
    }
    resCard.appendChild(grid);

    if (curInfo.specialNote) {
      resCard.appendChild(el('div', 'notice-box warn', `⚠️ ${curInfo.specialNote}`));
    } else if (curInfo.isNetworkAddr) {
      resCard.appendChild(el('div', 'notice-box warn', 'ℹ️ Diese IP ist genau die Netz-ID – sie benennt den Flur und darf keinem einzelnen PC zugewiesen werden.'));
    } else if (curInfo.isBroadcastAddr) {
      resCard.appendChild(el('div', 'notice-box warn', 'ℹ️ Diese IP ist genau die Broadcast-Adresse – Pakete an sie gehen an alle Geräte im Subnetz!'));
    }
    liveOutput.appendChild(resCard);
  };

  // Update in-place on input so dragging/keyboard focus NEVER breaks!
  slider.addEventListener('input', () => {
    const c = Number(slider.value);
    const res = stepNetworkState(state, { type: 'SET_CIDR', ip: state.ip, cidr: c });
    state = res.state;
    lastError = res.error || '';
    renderCidrResults();
    renderQuests();
  });
  slider.addEventListener('change', () => {
    addLog(`🎚️ CIDR auf /${state.cidr} eingestellt (Host-Bits: ${32 - state.cidr})`, 'info');
  });

  row2.append(document.createTextNode('CIDR-Grenze:'), slider, cidrLbl);
  ctrlCard.appendChild(row2);

  elStageBody.append(ctrlCard, liveOutput);
  renderCidrResults();
}

function renderSplitTab() {
  elStageTitle.textContent = '✂️ 2. Subnetz-Zerleger (Abteilungen sauber trennen)';
  elStagePill.textContent = `/${state.splitBaseCidr} → /${state.splitTargetCidr}`;
  elBanner.textContent = '🏢 Hauspost-Bild: Ein großes Büro-Netz (/24 = 256 Adressen) lässt sich durch geliehene Bits fair in 2, 4, 8 oder 16 getrennte Abteilungs-Flure zerschneiden!';
  elStageBody.replaceChildren();

  const split = splitNetwork(state.splitIp, state.splitBaseCidr, state.splitTargetCidr);

  const ctrl = makeCard(
    'Basis-Netz in kleinere Subnetze aufteilen',
    split.ok ? `${split.count} Teilnetze · je ${split.subnets[0].usableHosts} Hosts` : 'Prüfe Eingabe',
    'Pro geliehenem Bit verdoppelt sich die Anzahl der Teilnetze – und die Größe pro Teilnetz halbiert sich.'
  );
  const row = el('div', 'ctrl-row');
  const inpIp = document.createElement('input');
  inpIp.className = 'n-input';
  inpIp.style.width = '140px';
  inpIp.value = state.splitIp;

  const selBase = document.createElement('select');
  selBase.className = 'n-select';
  for (const c of [22, 23, 24, 25, 26]) {
    const o = el('option', '', `Basis /${c}`);
    o.value = String(c);
    if (c === state.splitBaseCidr) o.selected = true;
    selBase.appendChild(o);
  }

  const selTarget = document.createElement('select');
  selTarget.className = 'n-select';
  for (const c of [24, 25, 26, 27, 28, 29, 30]) {
    const o = el('option', '', `Ziel /${c}`);
    o.value = String(c);
    if (c === state.splitTargetCidr) o.selected = true;
    selTarget.appendChild(o);
  }

  const btnRun = el('button', 'btn btn-primary btn-mini', '✂️ Netz zerlegen');
  btnRun.type = 'button';
  const runSplit = () => {
    dispatch(
      { type: 'SET_SPLIT', ip: inpIp.value, baseCidr: Number(selBase.value), targetCidr: Number(selTarget.value) },
      `✂️ ${inpIp.value}/${selBase.value} in /${selTarget.value}-Teilnetze zerlegt.`,
      'ok'
    );
  };
  btnRun.addEventListener('click', runSplit);
  onEnter(inpIp, runSplit);

  row.append(document.createTextNode('Basis:'), inpIp, selBase, document.createTextNode('→'), selTarget, btnRun);
  ctrl.appendChild(row);
  if (lastError) ctrl.appendChild(el('div', 'notice-box err', `❌ ${lastError}`));
  elStageBody.appendChild(ctrl);

  if (!split.ok) return;

  const tblCard = makeCard(
    `Erzeugte Teilnetze aus ${split.baseNetwork}`,
    `${split.borrowedBits} Bit geliehen → 2^${split.borrowedBits} = ${split.count} Netze · Schrittweite ${split.blockSize}`
  );
  const tbl = el('table', 'net-table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const h of ['#', 'Subnetz (CIDR)', 'Maske', 'Erster Host', 'Letzter Host', 'Broadcast', 'Nutzbar']) {
    hr.appendChild(el('th', '', h));
  }
  thead.appendChild(hr);
  const tbody = document.createElement('tbody');
  for (const sn of split.subnets) {
    const tr = document.createElement('tr');
    for (const val of [
      String(sn.index),
      sn.cidrNotation,
      sn.mask,
      sn.firstHost,
      sn.lastHost,
      sn.broadcast,
      String(sn.usableHosts),
    ]) {
      tr.appendChild(el('td', '', val));
    }
    tbody.appendChild(tr);
  }
  tbl.append(thead, tbody);
  tblCard.appendChild(tbl);
  elStageBody.appendChild(tblCard);
}

function renderRouteTab() {
  elStageTitle.textContent = '📮 3. Hauspost-Router & DNS-Telefonbuch';
  elStagePill.textContent = `Mein PC: ${state.routeSourceIp}/${state.routeSourceCidr}`;
  elBanner.textContent = '📮 Hauspost-Entscheidung: Liegt das Ziel auf demselben Flur (gleiche Netz-ID), stellt dein PC direkt per ARP zu. Liegt es woanders, geht das Paket an die Versandstelle (Standard-Gateway)!';
  elStageBody.replaceChildren();

  const card = makeCard(
    'Paket auf die Reise schicken',
    `Gateway: ${state.routeGatewayIp}`,
    'Wähle einen DNS-Namen oder tippe direkt eine IP-Adresse ein. Du kannst auch testen, was passiert, wenn das Gateway im falschen Subnetz liegt!'
  );

  const row1 = el('div', 'ctrl-row');
  const inpSrc = document.createElement('input');
  inpSrc.className = 'n-input';
  inpSrc.style.width = '126px';
  inpSrc.value = state.routeSourceIp;
  const selCidr = document.createElement('select');
  selCidr.className = 'n-select';
  for (const c of [24, 25, 26]) {
    const o = el('option', '', `/${c}`);
    o.value = String(c);
    if (c === state.routeSourceCidr) o.selected = true;
    selCidr.appendChild(o);
  }
  const inpGw = document.createElement('input');
  inpGw.className = 'n-input';
  inpGw.style.width = '126px';
  inpGw.value = state.routeGatewayIp;
  row1.append(document.createTextNode('Mein PC:'), inpSrc, selCidr, document.createTextNode('Gateway:'), inpGw);
  card.appendChild(row1);

  const row2 = el('div', 'ctrl-row');
  const inpDest = document.createElement('input');
  inpDest.className = 'n-input';
  inpDest.style.width = '220px';
  inpDest.value = state.routeDest;
  const btnSend = el('button', 'btn btn-primary btn-mini', '📮 Route prüfen');
  btnSend.type = 'button';
  const runRoute = () => {
    dispatch(
      {
        type: 'RUN_ROUTE',
        sourceIp: inpSrc.value,
        sourceCidr: Number(selCidr.value),
        gatewayIp: inpGw.value,
        destInput: inpDest.value,
      },
      null
    );
    if (state.lastRouteResult?.trace) {
      addLog(state.lastRouteResult.trace.join('\n'), state.lastRouteResult.ok ? 'ok' : 'err');
    }
  };
  btnSend.addEventListener('click', runRoute);
  onEnter(inpSrc, runRoute);
  onEnter(inpGw, runRoute);
  onEnter(inpDest, runRoute);
  row2.append(document.createTextNode('Ziel (Name oder IP):'), inpDest, btnSend);
  card.appendChild(row2);

  const quickRow = el('div', 'ctrl-row');
  quickRow.appendChild(document.createTextNode('Schnell-Ziele:'));
  for (const rec of DEFAULT_DNS_RECORDS) {
    const b = el('button', 'btn btn-mini', rec.host);
    b.type = 'button';
    b.addEventListener('click', () => {
      inpDest.value = rec.host;
      dispatch({
        type: 'RUN_ROUTE',
        sourceIp: inpSrc.value,
        sourceCidr: Number(selCidr.value),
        gatewayIp: inpGw.value,
        destInput: rec.host,
      });
      if (state.lastRouteResult?.trace) {
        addLog(state.lastRouteResult.trace.join('\n'), state.lastRouteResult.ok ? 'ok' : 'err');
      }
    });
    quickRow.appendChild(b);
  }
  card.appendChild(quickRow);

  if (state.lastRouteResult) {
    const r = state.lastRouteResult;
    const cls = !r.ok ? 'err' : (r.mode === 'local' ? 'ok' : 'warn');
    const box = el('div', `notice-box ${cls}`);
    box.style.whiteSpace = 'pre-wrap';
    box.textContent = Array.isArray(r.trace) && r.trace.length > 0 ? r.trace.join('\n') : (r.error || 'Routing fehlgeschlagen.');
    card.appendChild(box);
  }
  elStageBody.appendChild(card);

  const dnsCard = makeCard('📖 Lokales DNS-Telefonbuch (Zonentabelle)', `${DEFAULT_DNS_RECORDS.length} Einträge`);
  const tbl = el('table', 'net-table');
  const th = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const c of ['Hostname', 'Typ', 'IPv4-Adresse', 'Beschreibung']) htr.appendChild(el('th', '', c));
  th.appendChild(htr);
  const tb = document.createElement('tbody');
  for (const rec of DEFAULT_DNS_RECORDS) {
    const tr = document.createElement('tr');
    for (const v of [rec.host, 'A', rec.ip, rec.note]) tr.appendChild(el('td', '', v));
    tb.appendChild(tr);
  }
  tbl.append(th, tb);
  dnsCard.appendChild(tbl);
  elStageBody.appendChild(dnsCard);
}

function renderFwTab() {
  elStageTitle.textContent = '🧱 4. TCP/UDP-Transport & Geordnete Firewall';
  elStagePill.textContent = 'First Match Wins (von oben nach unten)';
  elBanner.textContent = '🛡️ Pförtner-Prinzip: Eine Firewall prüft jede Regel streng von oben nach unten. Der ALLERERSTE Treffer gewinnt – genau wie bei Linux-Rechten!';
  elStageBody.replaceChildren();

  // 4A: TCP 3-Way Handshake vs UDP
  const transCard = makeCard(
    'TCP (Einschreiben mit 3-Wege-Handshake) vs. UDP (schnelle Postkarte)',
    state.transportMode === 'tcp' ? `TCP Schritt ${state.tcpStep}/3` : 'UDP aktiv'
  );
  const tRow = el('div', 'ctrl-row');
  const btnTcp = el('button', 'btn btn-primary btn-mini', state.tcpStep >= 3 ? '🔁 TCP-Handshake neu starten' : `▶ Nächster TCP-Schritt (${state.tcpStep + 1}/3)`);
  btnTcp.type = 'button';
  btnTcp.addEventListener('click', () => {
    dispatch({ type: 'ADVANCE_TCP' }, `🤝 TCP-Handshake Schritt ${state.tcpStep >= 3 ? 1 : state.tcpStep + 1} ausgeführt.`, 'info');
  });
  const btnUdp = el('button', 'btn btn-mini-accent', '✉️ UDP (Postkarte) vergleichen');
  btnUdp.type = 'button';
  btnUdp.addEventListener('click', () => {
    dispatch({ type: 'SELECT_UDP' }, '✉️ UDP gewählt: Verbindungslos & blitzschnell (z. B. DNS Port 53).', 'info');
  });
  tRow.append(btnTcp, btnUdp);
  transCard.appendChild(tRow);

  const steps = state.transportMode === 'tcp' ? TCP_HANDSHAKE_STEPS : UDP_STEPS;
  for (const st of steps) {
    const isActive = state.transportMode === 'udp' || st.step <= state.tcpStep;
    const sc = el('div', `step-card ${isActive ? 'active' : ''}`);
    sc.append(
      el('strong', '', `${st.step}. [${st.flag}] ${st.dir} — `),
      document.createTextNode(st.eli5),
      el('div', 'lab-desc', st.tech)
    );
    transCard.appendChild(sc);
  }
  elStageBody.appendChild(transCard);

  // 4B: Ordered Firewall Ruleset
  const fwCard = makeCard(
    '🧱 Geordnete Firewall-Regelliste (Reihenfolge ändern & testen!)',
    'Top → Bottom · First Match Wins',
    'Klicke ▲/▼ um Regeln zu verschieben oder auf ALLOW/DENY zum Umschalten. Teste danach ein Paket!'
  );

  const list = el('div', 'fw-list');
  const matchedIdx = state.lastFirewallResult?.matchedRuleIndex ?? -1;
  state.firewallRules.forEach((rule, idx) => {
    const row = el('div', `fw-row ${idx === matchedIdx ? 'matched' : ''}`);
    row.appendChild(el('strong', '', `#${idx + 1}`));

    const btnAct = el('button', `fw-pill ${rule.action === 'ALLOW' ? 'fw-allow' : 'fw-deny'}`, rule.action);
    btnAct.type = 'button';
    btnAct.title = 'Klicken zum Umschalten zwischen ALLOW und DENY';
    btnAct.addEventListener('click', () => {
      dispatch({ type: 'TOGGLE_FW_ACTION', index: idx }, `🧱 Regel #${idx + 1} umgeschaltet.`, 'warn');
    });
    row.appendChild(btnAct);

    const desc = el('div');
    desc.append(
      el('strong', '', `${rule.proto}:${rule.port} · Quelle: ${rule.zone}`),
      el('div', 'lab-desc', rule.comment)
    );
    row.appendChild(desc);

    const ctrls = el('div', 'ctrl-row');
    const up = el('button', 'btn btn-mini', '▲ Hoch');
    up.type = 'button';
    up.disabled = idx === 0;
    up.addEventListener('click', () => dispatch({ type: 'MOVE_FW_RULE', index: idx, delta: -1 }, `⬆️ Regel #${idx + 1} nach oben verschoben.`, 'info'));
    const dn = el('button', 'btn btn-mini', '▼ Runter');
    dn.type = 'button';
    dn.disabled = idx === state.firewallRules.length - 1;
    dn.addEventListener('click', () => dispatch({ type: 'MOVE_FW_RULE', index: idx, delta: 1 }, `⬇️ Regel #${idx + 1} nach unten verschoben.`, 'info'));
    ctrls.append(up, dn);
    row.appendChild(ctrls);
    list.appendChild(row);
  });
  fwCard.appendChild(list);

  // Packet tester
  const pRow = el('div', 'ctrl-row');
  const selProto = document.createElement('select');
  selProto.className = 'n-select';
  for (const pr of ['TCP', 'UDP']) {
    const o = el('option', '', pr);
    o.value = pr;
    if (pr === state.testPacket.proto) o.selected = true;
    selProto.appendChild(o);
  }
  const selPort = document.createElement('select');
  selPort.className = 'n-select';
  for (const p of PORT_PRESETS) {
    const o = el('option', '', `${p.port} (${p.service})`);
    o.value = String(p.port);
    if (String(p.port) === String(state.testPacket.port)) o.selected = true;
    selPort.appendChild(o);
  }
  const selZone = document.createElement('select');
  selZone.className = 'n-select';
  for (const z of ['EXTERNAL', 'INTERNAL']) {
    const o = el('option', '', z === 'EXTERNAL' ? 'EXTERNAL (Internet)' : 'INTERNAL (Büro)');
    o.value = z;
    if (z === state.testPacket.zone) o.selected = true;
    selZone.appendChild(o);
  }
  const btnTest = el('button', 'btn btn-primary btn-mini', '🧪 Paket testen');
  btnTest.type = 'button';
  btnTest.addEventListener('click', () => {
    dispatch({
      type: 'TEST_FIREWALL',
      proto: selProto.value,
      port: selPort.value,
      zone: selZone.value,
    });
    if (state.lastFirewallResult) {
      const r = state.lastFirewallResult;
      addLog(
        `🧪 Paket ${selProto.value}:${selPort.value} (${selZone.value}) → ${r.action}\n` + r.trace.join('\n'),
        r.action === 'ALLOW' ? 'ok' : 'err'
      );
    }
  });
  pRow.append(document.createTextNode('Test-Paket:'), selProto, selPort, selZone, btnTest);
  fwCard.appendChild(pRow);

  if (state.lastFirewallResult) {
    const r = state.lastFirewallResult;
    const box = el('div', `notice-box ${r.action === 'ALLOW' ? 'ok' : 'err'}`);
    box.style.whiteSpace = 'pre-wrap';
    box.textContent = `Ergebnis: ${r.action}\n` + r.trace.join('\n');
    fwCard.appendChild(box);
  }

  elStageBody.appendChild(fwCard);
}

function renderActiveTab() {
  for (const b of elTabs.querySelectorAll('[data-tab]')) {
    b.classList.toggle('active', b.dataset.tab === state.activeTab);
  }
  if (state.activeTab === 'cidr') renderCidrTab();
  else if (state.activeTab === 'split') renderSplitTab();
  else if (state.activeTab === 'route') renderRouteTab();
  else if (state.activeTab === 'fw') renderFwTab();
}

function renderQuests({ syncFromState = true } = {}) {
  if (syncFromState && !(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of NETWORK_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(state)) {
        completedQuests.add(q.id);
        changed = true;
        addLog(`🎉 Quest gelöst: ${q.title}`, 'ok');
        celebrateQuestSolved('network', q.title, completedQuests.size, NETWORK_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('network', completedQuests);
  }

  elQuestProgress.textContent = `${completedQuests.size} / ${NETWORK_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of NETWORK_QUESTS) {
    const done = completedQuests.has(q.id);
    const card = el('div', `quest-card ${done ? 'done' : ''}`);
    const head = el('div', 'quest-head');
    head.append(el('strong', '', `${done ? '✅ ' : '⬜ '}${q.title}`));
    const btnHint = el('button', 'btn btn-mini', revealedHints.has(q.id) ? 'Tipp aus' : '💡 Tipp');
    btnHint.type = 'button';
    btnHint.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else revealedHints.add(q.id);
      renderQuests({ syncFromState: false });
    });
    head.appendChild(btnHint);
    card.append(head, el('p', 'quest-desc', q.desc));
    if (revealedHints.has(q.id)) {
      card.appendChild(el('p', 'quest-hint', `💡 ${q.hint}`));
    }
    elQuests.appendChild(card);
  }
}

elTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-tab]');
  if (!b) return;
  dispatch({ type: 'SET_TAB', tab: b.dataset.tab });
});

btnClearLog.addEventListener('click', () => elLog.replaceChildren());
btnReset.addEventListener('click', () => {
  state = createInitialNetworkState();
  lastError = '';
  elLog.replaceChildren();
  addLog('↺ Netzwerk-Labor auf Ausgangszustand zurückgesetzt.', 'info');
  renderActiveTab();
  renderQuests({ syncFromState: false });
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_network_tour_v1',
  steps: NETWORK_TOUR_STEPS,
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
    if (key === 'demo_cidr24') {
      dispatch({ type: 'SET_TAB', tab: 'cidr' });
      dispatch({ type: 'SET_CIDR', ip: '192.168.10.25', cidr: 24 }, '🎓 Demo: 192.168.10.25/24', 'info');
    } else if (key === 'demo_cidr26') {
      dispatch({ type: 'SET_TAB', tab: 'cidr' });
      dispatch({ type: 'SET_CIDR', ip: '192.168.10.25', cidr: 26 }, '🎓 Demo: CIDR /26 → 62 nutzbare Hosts', 'info');
    } else if (key === 'demo_split') {
      dispatch({ type: 'SET_TAB', tab: 'split' });
      dispatch({ type: 'SET_SPLIT', ip: '192.168.10.0', baseCidr: 24, targetCidr: 26 });
    } else if (key === 'demo_route') {
      dispatch({ type: 'SET_TAB', tab: 'route' });
      dispatch({ type: 'RUN_ROUTE', destInput: 'drucker.buero.local' });
    } else if (key === 'demo_tcp') {
      dispatch({ type: 'SET_TAB', tab: 'fw' });
      dispatch({ type: 'ADVANCE_TCP' });
    } else if (key === 'demo_fw') {
      dispatch({ type: 'SET_TAB', tab: 'fw' });
      dispatch({ type: 'TEST_FIREWALL', proto: 'TCP', port: '443', zone: 'EXTERNAL' });
    }
  },
});

bindGlossaryModal({
  entries: NETWORK_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

const layout = new TrainerLayoutManager('network');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('net-main'), { id: 'cols', defaults: [64, 36], minPx: 260 });
layout.splitRows(document.getElementById('net-log-panel'), document.getElementById('net-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 110,
});
layout.attachMaximize(document.getElementById('net-stage'), document.getElementById('stage-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#net-tabs, #net-main',
  practiceLabel: '🌐 Praxis (Netzwerk-Labor)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((node) => node.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('network');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests({ syncFromState: false });
});

addLog('🌐 Willkommen im Netzwerk- & Subnetting-Trainer! Stell dir dein Firmennetz wie eine Hauspost vor.', 'info');
renderActiveTab();
renderQuests({ syncFromState: false });
tour.render();
