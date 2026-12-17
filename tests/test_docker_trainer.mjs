import assert from 'node:assert/strict';
import { DockerSandbox } from '../trainers/docker/js/docker_engine.js';
import { DOCKER_GLOSSARY, DOCKER_QUESTS, DOCKER_TOUR_STEPS } from '../trainers/docker/js/docker_content.js';

const sb = new DockerSandbox();

// 1. Build + Layer Caching (Quest 1 & 2)
assert.equal(sb.execute('docker build -t meine-app .').ok, true);
assert.equal(DOCKER_QUESTS[0].check(sb), true);
sb.bumpAppCode();
assert.equal(sb.execute('docker build -t meine-app .').ok, true);
assert.equal(DOCKER_QUESTS[1].check(sb), true);

// 2. Port Tunnel blocked without -p, open with -p (Quest 3)
assert.equal(sb.execute('curl localhost:8080').ok, false);
assert.equal(sb.execute('docker run -d -p 8080:80 --name web meine-app').ok, true);
assert.equal(sb.execute('curl localhost:8080').ok, true);
assert.equal(DOCKER_QUESTS[2].check(sb), true);

// 3. ps & logs (Quest 4)
assert.equal(sb.execute('docker ps').ok, true);
assert.equal(sb.execute('docker logs web').ok, true);
assert.equal(DOCKER_QUESTS[3].check(sb), true);

// 4. Volume data persists across container deletion & replacement! (Quest 5)
assert.equal(sb.execute('docker run -d -v meinvol:/data --name v1 meine-app').ok, true);
assert.equal(sb.execute('docker exec v1 write notes.txt "Sicher!"').ok, true);
assert.equal(sb.execute('docker rm -f v1').ok, true);
assert.equal(sb.volumes.get('meinvol').files['notes.txt'], 'Sicher!');
assert.equal(sb.execute('docker run -d -v meinvol:/data --name v2 meine-app').ok, true);
assert.ok(sb.containers.get('v2').logs.some((l) => l.includes('notes.txt')));
assert.equal(DOCKER_QUESTS[4].check(sb), true);

// 5. Bridge network DNS ping (Quest 6)
assert.equal(sb.execute('docker network create schul-net').ok, true);
assert.equal(sb.execute('docker run -d --network schul-net --name db mysql:8').ok, true);
assert.equal(sb.execute('docker run -d --network schul-net --name api meine-app').ok, true);
assert.equal(sb.execute('docker exec api ping db').ok, true);
assert.equal(DOCKER_QUESTS[5].check(sb), true);

// 6. Stop (Quest 7) & Compose (Quest 8)
assert.equal(sb.execute('docker stop web').ok, true);
assert.equal(DOCKER_QUESTS[6].check(sb), true);
assert.equal(sb.execute('docker compose up -d').ok, true);
assert.equal(DOCKER_QUESTS[7].check(sb), true);

assert.ok(DOCKER_TOUR_STEPS.length >= 5);
assert.ok(DOCKER_GLOSSARY.length >= 8);

// Regression check from code-reviewer: docker compose up rejects when port 8080 is already bound
const sbPort = new DockerSandbox();
assert.equal(sbPort.execute('docker build -t meine-app .').ok, true);
assert.equal(sbPort.execute('docker run -d -p 8080:80 --name blocker meine-app').ok, true);
assert.equal(sbPort.execute('docker compose up -d').ok, false);
assert.equal(sbPort.execute('docker stop blocker').ok, true);
assert.equal(sbPort.execute('docker compose up -d').ok, true);

console.log('TEST_DOCKER_TRAINER_PASSED (8/8 Quests + Layer Cache + Port Tunnel + Volume Persistence + Network + Compose + Regressions)');
