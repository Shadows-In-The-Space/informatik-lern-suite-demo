import assert from 'node:assert/strict';
import {
  analyzeIpv4Cidr,
  createInitialNetworkState,
  evaluateFirewall,
  evaluateRouting,
  parseIpv4,
  splitNetwork,
  stepNetworkState,
} from '../trainers/network/js/network_engine.js';
import { NETWORK_GLOSSARY, NETWORK_QUESTS, NETWORK_TOUR_STEPS } from '../trainers/network/js/network_content.js';

// 1. IPv4 parsing & error handling
assert.equal(parseIpv4('192.168.10.25').ok, true);
assert.equal(parseIpv4('192.168.10.256').ok, false);
assert.equal(parseIpv4('192.168.01.5').ok, false);
assert.equal(parseIpv4('10.0.0').ok, false);

// 2. CIDR edge cases (/0, /24, /26, /31, /32)
const c24 = analyzeIpv4Cidr('192.168.10.25', 24);
assert.equal(c24.ok, true);
assert.equal(c24.mask, '255.255.255.0');
assert.equal(c24.network, '192.168.10.0');
assert.equal(c24.broadcast, '192.168.10.255');
assert.equal(c24.firstHost, '192.168.10.1');
assert.equal(c24.lastHost, '192.168.10.254');
assert.equal(c24.usableHosts, 254);

const c26 = analyzeIpv4Cidr('192.168.10.75', 26);
assert.equal(c26.mask, '255.255.255.192');
assert.equal(c26.network, '192.168.10.64');
assert.equal(c26.broadcast, '192.168.10.127');
assert.equal(c26.usableHosts, 62);

const c31 = analyzeIpv4Cidr('10.0.0.2', 31);
assert.equal(c31.usableHosts, 2);
assert.equal(c31.firstHost, '10.0.0.2');
assert.equal(c31.lastHost, '10.0.0.3');

const c32 = analyzeIpv4Cidr('10.20.30.40', 32);
assert.equal(c32.usableHosts, 1);
assert.equal(c32.network, '10.20.30.40');
assert.equal(c32.broadcast, '10.20.30.40');

const c0 = analyzeIpv4Cidr('0.0.0.0', 0);
assert.equal(c0.ok, true);
assert.equal(c0.mask, '0.0.0.0');
assert.equal(c0.totalAddresses, 4294967296);

// 3. Subnetting /24 -> 4 x /26
const sp = splitNetwork('192.168.10.0', 24, 26);
assert.equal(sp.ok, true);
assert.equal(sp.count, 4);
assert.equal(sp.subnets[0].network, '192.168.10.0');
assert.equal(sp.subnets[1].network, '192.168.10.64');
assert.equal(sp.subnets[2].network, '192.168.10.128');
assert.equal(sp.subnets[3].network, '192.168.10.192');
assert.equal(sp.subnets[3].broadcast, '192.168.10.255');

// 4. Hauspost routing & DNS
const rLocal = evaluateRouting({
  sourceIp: '192.168.10.25',
  sourceCidr: 24,
  gatewayIp: '192.168.10.1',
  destInput: 'drucker.buero.local',
});
assert.equal(rLocal.ok, true);
assert.equal(rLocal.mode, 'local');
assert.equal(rLocal.usedDns, true);

const rGw = evaluateRouting({
  sourceIp: '192.168.10.25',
  sourceCidr: 24,
  gatewayIp: '192.168.10.1',
  destInput: 'buchhaltung.firma.local',
});
assert.equal(rGw.ok, true);
assert.equal(rGw.mode, 'gateway');
assert.equal(rGw.nextHop, '192.168.10.1');

const rBadGw = evaluateRouting({
  sourceIp: '192.168.10.25',
  sourceCidr: 24,
  gatewayIp: '192.168.99.1',
  destInput: 'webshop.example',
});
assert.equal(rBadGw.ok, false);
assert.equal(rBadGw.mode, 'unreachable_gateway');

// Regression checks: network/broadcast as gateway rejected, blank destination returns safe trace
const rNetGw = evaluateRouting({
  sourceIp: '192.168.10.25',
  sourceCidr: 24,
  gatewayIp: '192.168.10.0',
  destInput: 'webshop.example',
});
assert.equal(rNetGw.ok, false);
assert.equal(rNetGw.mode, 'unreachable_gateway');
const rBlank = evaluateRouting({
  sourceIp: '192.168.10.25',
  sourceCidr: 24,
  gatewayIp: '192.168.10.1',
  destInput: '   ',
});
assert.equal(rBlank.ok, false);
assert.ok(Array.isArray(rBlank.trace) && rBlank.trace.length > 0);
assert.ok(analyzeIpv4Cidr('100.64.0.1', 10).addressClass.includes('CGNAT') || analyzeIpv4Cidr('100.64.0.1', 10).addressClass.includes('Carrier-Grade NAT'));
assert.ok(analyzeIpv4Cidr('255.255.255.255', 32).addressClass.includes('Broadcast'));

// 5. Full 8-quest walkthrough via stepNetworkState
let st = createInitialNetworkState();
assert.equal(evaluateFirewall(st.firewallRules, { proto: 'TCP', port: '443', zone: 'EXTERNAL' }).action, 'DENY');

st = stepNetworkState(st, { type: 'SET_CIDR', ip: '192.168.10.25', cidr: 24 }).state;
st = stepNetworkState(st, { type: 'SET_CIDR', ip: '192.168.10.25', cidr: 26 }).state;
st = stepNetworkState(st, { type: 'SET_CIDR', ip: '10.0.0.2', cidr: 31 }).state;
st = stepNetworkState(st, { type: 'SET_SPLIT', ip: '192.168.10.0', baseCidr: 24, targetCidr: 26 }).state;
st = stepNetworkState(st, { type: 'RUN_ROUTE', destInput: 'drucker.buero.local' }).state;
st = stepNetworkState(st, { type: 'RUN_ROUTE', destInput: 'buchhaltung.firma.local' }).state;
st = stepNetworkState(st, { type: 'ADVANCE_TCP' }).state;
st = stepNetworkState(st, { type: 'ADVANCE_TCP' }).state;
st = stepNetworkState(st, { type: 'ADVANCE_TCP' }).state;
st = stepNetworkState(st, { type: 'SELECT_UDP' }).state;
// Move rule #2 (ALLOW TCP:443 EXTERNAL) above rule #1 (DENY TCP:ANY EXTERNAL)
st = stepNetworkState(st, { type: 'MOVE_FW_RULE', index: 1, delta: -1 }).state;
st = stepNetworkState(st, { type: 'TEST_FIREWALL', proto: 'TCP', port: '443', zone: 'EXTERNAL' }).state;

for (const q of NETWORK_QUESTS) {
  assert.equal(q.check(st), true, `Quest ${q.id} should be solved`);
}
assert.equal(NETWORK_QUESTS.length, 8);
assert.ok(NETWORK_TOUR_STEPS.length >= 6);
assert.ok(NETWORK_GLOSSARY.length >= 10);

console.log('TEST_NETWORK_TRAINER_PASSED (8/8 Quests + IPv4/CIDR /0../32 + Subnetting + DNS/Routing + TCP/UDP + Firewall)');
