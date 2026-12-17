/**
 * Deterministic, DOM-free IPv4, CIDR, Subnetting, Hauspost-Routing, DNS,
 * TCP/UDP & Ordered Firewall engine for Netzwerk- & Subnetting-Trainer.
 * Uses strictly unsigned 32-bit arithmetic (>>> 0) with safe handling of /0../32.
 */

export function parseIpv4(ipStr) {
  if (typeof ipStr !== 'string') return { ok: false, error: 'Bitte eine IPv4-Adresse als Text eingeben (z. B. 192.168.10.25).' };
  const trimmed = ipStr.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 4) {
    return { ok: false, error: `"${trimmed}" besteht nicht aus genau 4 Zahlenblöcken (Oktetten), getrennt durch Punkte.` };
  }
  const octets = [];
  for (let i = 0; i < 4; i += 1) {
    const p = parts[i];
    if (!/^\d{1,3}$/.test(p)) {
      return { ok: false, error: `Block ${i + 1} ("${p}") darf nur Ziffern von 0 bis 255 enthalten.` };
    }
    if (p.length > 1 && p.startsWith('0')) {
      return { ok: false, error: `Block ${i + 1} ("${p}") hat eine führende Null – bitte einfach "${Number(p)}" schreiben.` };
    }
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) {
      return { ok: false, error: `Block ${i + 1} (${n}) liegt außerhalb von 0–255 (1 Byte = 8 Bit = maximal 255).` };
    }
    octets.push(n);
  }
  const int = (((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0);
  return { ok: true, int, octets, normalized: octets.join('.') };
}

export function formatIpv4(intVal) {
  const u = (intVal >>> 0);
  return [
    (u >>> 24) & 255,
    (u >>> 16) & 255,
    (u >>> 8) & 255,
    u & 255,
  ].join('.');
}

export function ipv4ToBinaryOctets(intVal) {
  const u = (intVal >>> 0);
  return [
    ((u >>> 24) & 255).toString(2).padStart(8, '0'),
    ((u >>> 16) & 255).toString(2).padStart(8, '0'),
    ((u >>> 8) & 255).toString(2).padStart(8, '0'),
    (u & 255).toString(2).padStart(8, '0'),
  ];
}

export function cidrToMaskInt(cidr) {
  const c = Number(cidr);
  if (!Number.isInteger(c) || c < 0 || c > 32) {
    return null;
  }
  if (c === 0) return 0;
  return ((0xffffffff << (32 - c)) >>> 0);
}

export function classifyIpv4(octets) {
  const [a, b, c, d] = octets;
  if (a === 255 && b === 255 && c === 255 && d === 255) return 'Limited Broadcast (255.255.255.255 – lokaler Rundruf)';
  if (a === 0) return 'Reserviert / Aktuelles Netz (0.0.0.0/8)';
  if (a === 10) return 'Privat (RFC 1918 · 10.0.0.0/8 – großes Firmennetz)';
  if (a === 100 && b >= 64 && b <= 127) return 'Carrier-Grade NAT (RFC 6598 · 100.64.0.0/10)';
  if (a === 172 && b >= 16 && b <= 31) return 'Privat (RFC 1918 · 172.16.0.0/12 – mittleres Firmennetz)';
  if (a === 192 && b === 168) return 'Privat (RFC 1918 · 192.168.0.0/16 – Heim- & Büronetz)';
  if (a === 127) return 'Loopback (127.0.0.0/8 – eigener Computer / localhost)';
  if (a === 169 && b === 254) return 'APIPA / Link-Local (169.254.0.0/16 – Notfall-IP ohne DHCP)';
  if (a >= 224 && a <= 239) return 'Multicast (224.0.0.0/4 – Gruppenruf)';
  if (a >= 240) return 'Reserviert (240.0.0.0/4 – nicht öffentlich routbar)';
  return 'Öffentlich (weltweit im Internet routbar)';
}

export function analyzeIpv4Cidr(ipStr, cidrInput) {
  const parsed = parseIpv4(ipStr);
  if (!parsed.ok) return parsed;

  const cidr = Number(cidrInput);
  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    return { ok: false, error: 'CIDR-Präfix muss eine ganze Zahl zwischen /0 und /32 sein.' };
  }

  const maskInt = cidrToMaskInt(cidr);
  const wildcardInt = ((~maskInt) >>> 0);
  const networkInt = ((parsed.int & maskInt) >>> 0);
  const broadcastInt = ((networkInt | wildcardInt) >>> 0);
  const hostBits = 32 - cidr;
  const totalAddresses = Math.pow(2, hostBits);

  let usableHosts;
  let firstHost;
  let lastHost;
  let specialNote = '';

  if (cidr === 32) {
    usableHosts = 1;
    firstHost = formatIpv4(networkInt);
    lastHost = formatIpv4(networkInt);
    specialNote = 'Sonderfall /32 (Host-Route): Alle 32 Bit sind Netzanteil – exakt 1 einzelnes Gerät (kein Broadcast nötig).';
  } else if (cidr === 31) {
    usableHosts = 2;
    firstHost = formatIpv4(networkInt);
    lastHost = formatIpv4(broadcastInt);
    specialNote = 'Sonderfall /31 (RFC 3021 Punkt-zu-Punkt): Beide Adressen dienen direkt zwei Routern – im klassischen Subnetting wären es 2¹ − 2 = 0.';
  } else if (cidr === 0) {
    usableHosts = totalAddresses - 2;
    firstHost = formatIpv4((networkInt + 1) >>> 0);
    lastHost = formatIpv4((broadcastInt - 1) >>> 0);
    specialNote = 'Sonderfall /0 (Default-Route 0.0.0.0/0): Umfasst das gesamte IPv4-Internet (alle 2³² Adressen).';
  } else {
    usableHosts = totalAddresses - 2;
    firstHost = formatIpv4((networkInt + 1) >>> 0);
    lastHost = formatIpv4((broadcastInt - 1) >>> 0);
  }

  const isNetworkAddr = parsed.int === networkInt && cidr < 31;
  const isBroadcastAddr = parsed.int === broadcastInt && cidr < 31;

  return {
    ok: true,
    ip: parsed.normalized,
    ipInt: parsed.int,
    ipBinary: ipv4ToBinaryOctets(parsed.int),
    cidr,
    hostBits,
    mask: formatIpv4(maskInt),
    maskInt,
    maskBinary: ipv4ToBinaryOctets(maskInt),
    wildcard: formatIpv4(wildcardInt),
    network: formatIpv4(networkInt),
    networkInt,
    networkBinary: ipv4ToBinaryOctets(networkInt),
    broadcast: formatIpv4(broadcastInt),
    broadcastInt,
    firstHost,
    lastHost,
    totalAddresses,
    usableHosts,
    addressClass: classifyIpv4(parsed.octets),
    isNetworkAddr,
    isBroadcastAddr,
    specialNote,
  };
}

export function splitNetwork(ipStr, baseCidrInput, targetCidrInput) {
  const baseCidr = Number(baseCidrInput);
  const targetCidr = Number(targetCidrInput);
  const base = analyzeIpv4Cidr(ipStr, baseCidr);
  if (!base.ok) return base;

  if (!Number.isInteger(targetCidr) || targetCidr < baseCidr || targetCidr > 30) {
    return {
      ok: false,
      error: `Ziel-Präfix muss zwischen /${baseCidr} und /30 liegen.`,
    };
  }

  const borrowedBits = targetCidr - baseCidr;
  if (borrowedBits > 6) {
    return {
      ok: false,
      error: 'Maximal 6 geliehene Bits (64 Teilnetze) gleichzeitig, damit die Übersicht gut lesbar bleibt.',
    };
  }

  const count = Math.pow(2, borrowedBits);
  const blockSize = Math.pow(2, 32 - targetCidr);
  const subnets = [];
  for (let i = 0; i < count; i += 1) {
    const startInt = (base.networkInt + i * blockSize) >>> 0;
    const info = analyzeIpv4Cidr(formatIpv4(startInt), targetCidr);
    subnets.push({
      index: i + 1,
      cidrNotation: `${info.network}/${targetCidr}`,
      network: info.network,
      firstHost: info.firstHost,
      lastHost: info.lastHost,
      broadcast: info.broadcast,
      usableHosts: info.usableHosts,
      totalAddresses: info.totalAddresses,
      mask: info.mask,
    });
  }

  return {
    ok: true,
    baseNetwork: `${base.network}/${baseCidr}`,
    baseCidr,
    targetCidr,
    borrowedBits,
    count,
    blockSize,
    subnets,
  };
}

export const DEFAULT_DNS_RECORDS = [
  { host: 'drucker.buero.local', ip: '192.168.10.20', note: 'Flurdrucker im selben Büro-Subnetz' },
  { host: 'fileserver.buero.local', ip: '192.168.10.5', note: 'Lokaler Dateiserver im eigenen Subnetz' },
  { host: 'buchhaltung.firma.local', ip: '192.168.20.15', note: 'Andere Abteilung (eigenes Subnetz!)' },
  { host: 'intranet.schule.de', ip: '10.0.5.10', note: 'Zentraler Schulserver hinter dem Router' },
  { host: 'webshop.example', ip: '93.184.216.34', note: 'Öffentlicher Server draußen im Internet' },
];

export function sameSubnet(ipA, ipB, cidr) {
  const a = analyzeIpv4Cidr(ipA, cidr);
  const b = analyzeIpv4Cidr(ipB, cidr);
  if (!a.ok || !b.ok) return { ok: false, error: a.error || b.error };
  return {
    ok: true,
    same: a.networkInt === b.networkInt,
    netA: a.network,
    netB: b.network,
    mask: a.mask,
  };
}

export function evaluateRouting({
  sourceIp,
  sourceCidr,
  gatewayIp,
  destInput,
  dnsRecords = DEFAULT_DNS_RECORDS,
}) {
  const src = analyzeIpv4Cidr(sourceIp, sourceCidr);
  if (!src.ok) {
    const err = `Absender-IP ungültig: ${src.error}`;
    return { ok: false, error: err, trace: [`❌ ${err}`] };
  }

  const gw = analyzeIpv4Cidr(gatewayIp, sourceCidr);
  if (!gw.ok) {
    const err = `Gateway-IP ungültig: ${gw.error}`;
    return { ok: false, error: err, trace: [`❌ ${err}`] };
  }

  const trimmedDest = String(destInput || '').trim();
  if (!trimmedDest) {
    const err = 'Bitte ein Ziel (Hostname oder IPv4-Adresse) angeben.';
    return { ok: false, error: err, trace: [`❌ ${err}`] };
  }

  const trace = [];
  let resolvedIp = trimmedDest;
  let usedDns = false;
  let dnsMatch = null;

  const directParse = parseIpv4(trimmedDest);
  if (!directParse.ok) {
    // Treat as DNS hostname
    usedDns = true;
    const found = dnsRecords.find((r) => r.host.toLowerCase() === trimmedDest.toLowerCase());
    if (!found) {
      return {
        ok: false,
        error: `DNS-Fehler (NXDOMAIN): Der Name "${trimmedDest}" steht nicht im Telefonbuch (DNS-Zone).`,
        usedDns: true,
        trace: [`1. 📖 DNS-Anfrage für "${trimmedDest}" → ❌ Kein Eintrag gefunden (NXDOMAIN).`],
      };
    }
    dnsMatch = found;
    resolvedIp = found.ip;
    trace.push(`1. 📖 DNS-Telefonbuch: "${found.host}" → ${found.ip} (${found.note})`);
  } else {
    resolvedIp = directParse.normalized;
    trace.push(`1. 📍 Ziel-IP direkt angegeben: ${resolvedIp} (kein DNS-Nachschlagen nötig)`);
  }

  const dst = analyzeIpv4Cidr(resolvedIp, sourceCidr);
  const sameNet = src.networkInt === dst.networkInt;
  const gwUsable = !(gw.isNetworkAddr || gw.isBroadcastAddr);
  const gwReachable = src.networkInt === gw.networkInt && gwUsable;

  trace.push(`2. 🔍 Subnetz-Vergleich mit Maske ${src.mask} (/${sourceCidr}):`);
  trace.push(`   • Mein Netz:  ${src.ip} AND ${src.mask} = ${src.network}`);
  trace.push(`   • Ziel-Netz:  ${dst.ip} AND ${src.mask} = ${dst.network}`);

  if (sameNet) {
    trace.push(`3. 🏢 Gleicher Flur (${src.network})! Hauspost liefert direkt per ARP an ${dst.ip} (kein Router nötig).`);
    return {
      ok: true,
      mode: 'local',
      usedDns,
      dnsMatch,
      resolvedIp,
      sourceNet: src.network,
      destNet: dst.network,
      nextHop: dst.ip,
      gwReachable,
      trace,
    };
  }

  if (!gwReachable) {
    const gwReason = !gwUsable
      ? `Standard-Gateway ${gw.ip} ist die Netz-ID oder Broadcast-Adresse und kein gültiger Router-Host!`
      : `Standard-Gateway ${gw.ip} liegt nicht im eigenen Subnetz ${src.network}/${sourceCidr}!`;
    trace.push(`3. ❌ Anderes Netz (${dst.network}), aber ${gwReason}`);
    return {
      ok: false,
      mode: 'unreachable_gateway',
      usedDns,
      dnsMatch,
      resolvedIp,
      sourceNet: src.network,
      destNet: dst.network,
      gwReachable: false,
      error: gwReason,
      trace,
    };
  }

  trace.push(`3. 🚚 Anderes Gebäude (${dst.network} ≠ ${src.network}) → Paket geht an Versandstelle (Standard-Gateway ${gw.ip}), die es weiterroutet.`);
  return {
    ok: true,
    mode: 'gateway',
    usedDns,
    dnsMatch,
    resolvedIp,
    sourceNet: src.network,
    destNet: dst.network,
    nextHop: gw.ip,
    gwReachable: true,
    trace,
  };
}

export const PORT_PRESETS = [
  { port: 443, proto: 'TCP', service: 'HTTPS', desc: 'Verschlüsselte Webseiten (Standard im Browser)' },
  { port: 80, proto: 'TCP', service: 'HTTP', desc: 'Unverschlüsselte Webseiten (im Betrieb oft gesperrt/umgeleitet)' },
  { port: 22, proto: 'TCP', service: 'SSH', desc: 'Fernwartung von Linux-Servern (nur für Admins!)' },
  { port: 53, proto: 'UDP', service: 'DNS', desc: 'Telefonbuch-Anfragen (Name → IP, blitzschnell per UDP)' },
  { port: 3306, proto: 'TCP', service: 'MySQL', desc: 'Datenbank-Port (sollte nie offen ins Internet zeigen!)' },
];

export const TCP_HANDSHAKE_STEPS = [
  {
    step: 1,
    dir: 'Client → Server',
    flag: 'SYN',
    eli5: '„Hallo Server, bist du wach? Ich möchte eine sichere Verbindung starten (Folgenummer 100).“',
    tech: 'TCP SYN (Synchronize) – reserviert Sequenznummer & prüft Erreichbarkeit.',
  },
  {
    step: 2,
    dir: 'Server → Client',
    flag: 'SYN-ACK',
    eli5: '„Ja, ich höre dich (Bestätigung 101)! Hier ist auch meine Startnummer (300).“',
    tech: 'TCP SYN + ACK (Synchronize-Acknowledge) – bestätigt Client-SYN und schickt eigene Sequenznummer.',
  },
  {
    step: 3,
    dir: 'Client → Server',
    flag: 'ACK',
    eli5: '„Super, alles angekommen (301)! Jetzt schicke ich die eigentlichen Daten mit Einschreiben.“',
    tech: 'TCP ACK (Acknowledge) – Verbindung steht (ESTABLISHED), verlorene Pakete werden automatisch neu gesendet.',
  },
];

export const UDP_STEPS = [
  {
    step: 1,
    dir: 'Client → Server',
    flag: 'UDP Datagramm',
    eli5: '„Postkarte ab in den Briefkasten – ohne vorher anzuklopfen und ohne Empfangsbestätigung!“',
    tech: 'Verbindungslos, minimaler Header (8 Byte): ideal für DNS, Video-Calls & Online-Spiele, bei denen Geschwindigkeit wichtiger ist als Nachsenden.',
  },
];

export function createDefaultFirewallRules() {
  return [
    { id: 'fw1', action: 'DENY', proto: 'TCP', port: 'ANY', zone: 'EXTERNAL', comment: 'Falle: Sperrt ALLES von außen – sogar HTTPS weiter unten!' },
    { id: 'fw2', action: 'ALLOW', proto: 'TCP', port: '443', zone: 'EXTERNAL', comment: 'HTTPS-Webverkehr für Kunden erlauben' },
    { id: 'fw3', action: 'ALLOW', proto: 'UDP', port: '53', zone: 'ANY', comment: 'DNS-Namensauflösung erlauben' },
    { id: 'fw4', action: 'ALLOW', proto: 'TCP', port: '22', zone: 'INTERNAL', comment: 'SSH-Adminzugang nur aus dem internen Netz' },
    { id: 'fw5', action: 'DENY', proto: 'ANY', port: 'ANY', zone: 'ANY', comment: 'Standard-Sperre am Ende (Default Deny)' },
  ];
}

export function evaluateFirewall(rules, packet) {
  const proto = String(packet?.proto || 'TCP').toUpperCase();
  const port = String(packet?.port ?? '');
  const zone = String(packet?.zone || 'EXTERNAL').toUpperCase();
  const trace = [];

  for (let i = 0; i < rules.length; i += 1) {
    const r = rules[i];
    const protoOk = r.proto === 'ANY' || r.proto === proto;
    const portOk = r.port === 'ANY' || String(r.port) === port;
    const zoneOk = r.zone === 'ANY' || r.zone === zone;

    if (protoOk && portOk && zoneOk) {
      trace.push(`Regel #${i + 1} (${r.action} ${r.proto}:${r.port} aus ${r.zone}) → ✅ TREFFER! Prüfung stoppt sofort (First Match Wins).`);
      return {
        ok: true,
        action: r.action,
        matchedRuleIndex: i,
        matchedRule: r,
        trace,
      };
    }
    trace.push(`Regel #${i + 1} (${r.action} ${r.proto}:${r.port} aus ${r.zone}) → passt nicht, weiter…`);
  }

  trace.push('Keine Regel hat gepasst → implizite Standard-Sperre (DENY).');
  return {
    ok: true,
    action: 'DENY',
    matchedRuleIndex: -1,
    matchedRule: null,
    trace,
  };
}

export function createInitialNetworkState() {
  return {
    activeTab: 'cidr',
    ip: '192.168.10.25',
    cidr: 24,
    splitIp: '192.168.10.0',
    splitBaseCidr: 24,
    splitTargetCidr: 26,
    routeSourceIp: '192.168.10.25',
    routeSourceCidr: 24,
    routeGatewayIp: '192.168.10.1',
    routeDest: 'drucker.buero.local',
    lastRouteResult: null,
    transportMode: 'tcp', // tcp | udp
    tcpStep: 0,
    firewallRules: createDefaultFirewallRules(),
    testPacket: { proto: 'TCP', port: '443', zone: 'EXTERNAL' },
    lastFirewallResult: null,
    events: [],
  };
}

export function stepNetworkState(state, action) {
  const next = {
    ...state,
    firewallRules: state.firewallRules.map((r) => ({ ...r })),
    testPacket: { ...state.testPacket },
    events: [...state.events],
  };
  const newEvents = [];

  if (!action || typeof action !== 'object') {
    return { state: next, events: [], error: 'Ungültige Aktion.' };
  }

  if (action.type === 'SET_TAB') {
    next.activeTab = action.tab;
    return { state: next, events: newEvents, error: null };
  }

  if (action.type === 'SET_CIDR') {
    const res = analyzeIpv4Cidr(action.ip ?? next.ip, action.cidr ?? next.cidr);
    if (!res.ok) return { state: next, events: [], error: res.error };
    next.ip = res.ip;
    next.cidr = res.cidr;
    newEvents.push(`cidr:${res.cidr}`);
    if (res.cidr === 26) newEvents.push('cidr:26_checked');
    if (res.cidr === 31 || res.cidr === 32) newEvents.push('cidr:edge_case');
  } else if (action.type === 'SET_SPLIT') {
    const res = splitNetwork(
      action.ip ?? next.splitIp,
      action.baseCidr ?? next.splitBaseCidr,
      action.targetCidr ?? next.splitTargetCidr
    );
    if (!res.ok) return { state: next, events: [], error: res.error };
    next.splitIp = action.ip ?? next.splitIp;
    next.splitBaseCidr = res.baseCidr;
    next.splitTargetCidr = res.targetCidr;
    newEvents.push(`split:${res.baseCidr}->${res.targetCidr}`);
    if (res.baseCidr === 24 && res.targetCidr === 26 && res.count === 4) {
      newEvents.push('split:4_departments');
    }
  } else if (action.type === 'RUN_ROUTE') {
    next.routeSourceIp = action.sourceIp ?? next.routeSourceIp;
    next.routeSourceCidr = Number(action.sourceCidr ?? next.routeSourceCidr);
    next.routeGatewayIp = action.gatewayIp ?? next.routeGatewayIp;
    next.routeDest = action.destInput ?? next.routeDest;
    const res = evaluateRouting({
      sourceIp: next.routeSourceIp,
      sourceCidr: next.routeSourceCidr,
      gatewayIp: next.routeGatewayIp,
      destInput: next.routeDest,
    });
    next.lastRouteResult = res;
    if (res.ok) {
      if (res.usedDns) newEvents.push('route:dns_used');
      if (res.mode === 'local') newEvents.push('route:local');
      if (res.mode === 'gateway') newEvents.push('route:gateway');
    } else {
      return { state: next, events: newEvents, error: res.error };
    }
  } else if (action.type === 'ADVANCE_TCP') {
    next.transportMode = 'tcp';
    next.tcpStep = next.tcpStep >= 3 ? 1 : next.tcpStep + 1;
    if (next.tcpStep === 3) newEvents.push('transport:tcp_established');
  } else if (action.type === 'SELECT_UDP') {
    next.transportMode = 'udp';
    newEvents.push('transport:udp_seen');
  } else if (action.type === 'MOVE_FW_RULE') {
    const { index, delta } = action;
    const target = index + delta;
    if (index >= 0 && index < next.firewallRules.length && target >= 0 && target < next.firewallRules.length) {
      const [item] = next.firewallRules.splice(index, 1);
      next.firewallRules.splice(target, 0, item);
      newEvents.push('fw:reordered');
    }
  } else if (action.type === 'TOGGLE_FW_ACTION') {
    const rule = next.firewallRules[action.index];
    if (rule) {
      rule.action = rule.action === 'ALLOW' ? 'DENY' : 'ALLOW';
      newEvents.push('fw:toggled');
    }
  } else if (action.type === 'TEST_FIREWALL') {
    next.testPacket = {
      proto: String(action.proto ?? next.testPacket.proto).toUpperCase(),
      port: String(action.port ?? next.testPacket.port),
      zone: String(action.zone ?? next.testPacket.zone).toUpperCase(),
    };
    const res = evaluateFirewall(next.firewallRules, next.testPacket);
    next.lastFirewallResult = res;
    newEvents.push(`fw:test:${next.testPacket.proto}:${next.testPacket.port}:${next.testPacket.zone}:${res.action}`);

    // Check secure HTTPS-allowed + SSH-external-blocked combination
    const httpsExt = evaluateFirewall(next.firewallRules, { proto: 'TCP', port: '443', zone: 'EXTERNAL' });
    const sshExt = evaluateFirewall(next.firewallRules, { proto: 'TCP', port: '22', zone: 'EXTERNAL' });
    const dbExt = evaluateFirewall(next.firewallRules, { proto: 'TCP', port: '3306', zone: 'EXTERNAL' });
    if (httpsExt.action === 'ALLOW' && sshExt.action === 'DENY') {
      newEvents.push('fw:https_fixed_ssh_safe');
    }
    if (httpsExt.action === 'ALLOW' && sshExt.action === 'DENY' && dbExt.action === 'DENY') {
      newEvents.push('fw:production_safe');
    }
  } else if (action.type === 'RESET') {
    return { state: createInitialNetworkState(), events: ['reset'], error: null };
  }

  for (const ev of newEvents) {
    if (!next.events.includes(ev)) next.events.push(ev);
  }
  return { state: next, events: newEvents, error: null };
}
