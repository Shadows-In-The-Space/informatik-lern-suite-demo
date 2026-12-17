import { createCourseWorld, findInodeBySimplePath } from '../model/world.js';
import { getInode, getUserByName } from '../model/types.js';
import { checkAccess } from '../access/evaluator.js';
import { formatOctal4 } from '../mode/format.js';

export const BEST_PRACTICE_PRESETS = [
  {
    octal: '600',
    forType: 'Datei',
    title: 'Privat (Datei)',
    example: '~/.ssh/id_ed25519',
    summary: 'Nur Eigentuemer liest & schreibt – niemand sonst.',
    question: 'Braucht ausser dem Eigentuemer wirklich jemand Zugriff?',
  },
  {
    octal: '700',
    forType: 'Ordner',
    title: 'Privat (Ordner)',
    example: '~/.ssh/, /home/anna/',
    summary: 'Nur Eigentuemer darf betreten, auflisten und aendern.',
    question: 'Soll der Ordner komplett privat bleiben?',
  },
  {
    octal: '644',
    forType: 'Datei',
    title: 'Oeffentlich lesbar',
    example: '/var/www/html/index.html',
    summary: 'Eigentuemer schreibt, alle anderen duerfen nur lesen.',
    question: 'Ist lokale Lesbarkeit fuer alle Konten beabsichtigt?',
  },
  {
    octal: '755',
    forType: 'Ordner/Programm',
    title: 'Standard-Ordner / Tool',
    example: '/var/www/html/, /usr/bin/',
    summary: 'Eigentuemer voll, Gruppe & Andere duerfen lesen + betreten/ausfuehren.',
    question: 'Duerfen alle das Verzeichnis durchqueren bzw. das Tool starten?',
  },
  {
    octal: '660',
    forType: 'Datei',
    title: 'Team-Datei (intern)',
    example: '/srv/projekt/entwurf.txt',
    summary: 'Eigentuemer & Gruppe arbeiten zusammen, Andere sind ausgesperrt.',
    question: 'Bleiben Gaeste und Dienstkonten zuverlaessig ausgesperrt?',
  },
  {
    octal: '2770',
    forType: 'Ordner',
    title: 'Team-Ordner (SGID)',
    example: '/srv/projekt/',
    summary: 'Geschlossener Gruppenordner: neue Dateien erben automatisch die Gruppe.',
    question: 'Sollen neue Eintraege direkt der Teamgruppe gehoeren?',
  },
  {
    octal: '2775',
    forType: 'Ordner',
    title: 'Freigabe-Ordner (SGID)',
    example: '/srv/freigabe/',
    summary: 'Team schreibt gemeinsam (erbt Gruppe), Andere duerfen lesen & stoebern.',
    question: 'Duerfen alle lokalen Konten Namen sehen und Texte lesen?',
  },
  {
    octal: '750',
    forType: 'Ordner/Skript',
    title: 'Admin-Skript / Ordner',
    example: '/opt/scripts/backup.sh',
    summary: 'Nur Eigentuemer aendert, Admin-Gruppe darf starten, Andere ausgesperrt.',
    question: 'Wer darf starten und wer darf den Inhalt manipulieren?',
  },
  {
    octal: '1777',
    forType: 'Ordner',
    title: 'Shared Temp (Sticky)',
    example: '/tmp/',
    summary: 'Alle duerfen anlegen, aber niemand darf fremde Dateien loeschen.',
    question: 'Gelingt Loeschen eigener Eintraege und scheitert das Loeschen fremder?',
  },
];

function hasTooPermissive777(inode) {
  return Boolean(inode && (inode.mode & 0o0777) === 0o0777);
}

export const QUESTS = [
  {
    id: 1,
    ticketId: '#INC-01',
    urgency: 'Normal',
    reporter: 'Redaktionsleitung',
    story: 'Vor dem Go-Live meldet die Redaktion: Niemand weiß sicher, ob ben schon schreiben darf und gast wirklich ausgesperrt ist.',
    nudge: 'Schau dir links die 3 Rechte-Blöcke (Owner · Group · Other) in ls -l an und prüfe danach rechts für ben und gast genau die gefragte Aktion.',
    debrief: 'Redaktionsleitung: „Super Analyse! Wir wissen jetzt exakt, wer lesen und schreiben darf.“',
    baseXp: 80,
    title: 'ls -l knacken',
    topic: 'Rechte lesen',
    summary: 'Zerlege -rw-rw---- 1 anna devs entwurf.txt und pruefe, wer schreiben darf und wer ausgesperrt ist.',
    goalText: '1) Klicke mindestens 2 Felder in der ls -l Anatomie an (oder fuehre "ls -l" aus). 2) Pruefe im Simulator "Wer darf was?" sowohl ben (Schreiben) als auch gast (Lesen) auf /srv/projekt/entwurf.txt.',
    hint: 'Waehle /srv/projekt/entwurf.txt, klicke auf die farbigen Rechte-Felder in der ls -l Zeile und teste rechts im Simulator erst ben (Datei aendern) und dann gast (Datei lesen).',
    setup() {
      const world = createCourseWorld();
      return {
        world,
        activeUid: 1000,
        cwd: '/srv/projekt',
        umask: 0o022,
        selectedPath: '/srv/projekt/entwurf.txt',
        previewUid: 1001,
        previewOp: 'write',
      };
    },
    evaluate(state, telemetry = {}) {
      const inspected = (telemetry.inspectedFields?.size ?? 0) >= 2 || Boolean(telemetry.ranLsl);
      const checkedBen = Boolean(telemetry.simulated?.has('ben:write:/srv/projekt/entwurf.txt'));
      const checkedGast = Boolean(telemetry.simulated?.has('gast:read:/srv/projekt/entwurf.txt'));

      const checks = [
        { label: 'ls -l Anatomie inspiziert (mind. 2 Felder geklickt oder erfolgreiches ls -l)', pass: inspected },
        { label: 'Zugriff fuer ben (Aendern/write) auf entwurf.txt im Simulator geprueft', pass: checkedBen },
        { label: 'Zugriff fuer gast (Lesen/read) auf entwurf.txt im Simulator geprueft', pass: checkedGast },
      ];
      return {
        passed: checks.every((c) => c.pass),
        warning: null,
        checks,
      };
    },
  },
  {
    id: 2,
    ticketId: '#INC-02',
    urgency: 'Kritisch',
    reporter: 'IT-Security',
    story: 'Der SSH-Client schlägt Alarm: Annas privater Schlüssel steht auf 644 – andere Konten könnten ihn mitlesen!',
    nudge: 'Ein privater SSH-Schlüssel gehört ausschließlich dem Eigentümer (r+w = 4+2). Gruppe und Andere bekommen 0.',
    debrief: 'anna: „Danke! Mein SSH-Login funktioniert wieder ohne Sicherheitswarnung.“',
    baseXp: 85,
    title: 'SSH-Schluessel haerten',
    topic: 'Oktal (600)',
    summary: 'Annas privater SSH-Schluessel steht versehentlich auf 644 – andere koennten ihn lesen, sobald der Ordner geoeffnet wuerde.',
    goalText: 'Haerte /home/anna/.ssh/id_ed25519 als anna mit Oktalmodus 600 (chmod 600 oder ueber die Matrix).',
    hint: 'Oktal 600 bedeutet: Owner rw- (4+2=6), Group --- (0), Other --- (0). Tippe "chmod 600 id_ed25519" oder entferne in der Matrix die r-Haken bei Gruppe und Andere.',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/home/anna/.ssh/id_ed25519').mode = 0o644;
      return {
        world,
        activeUid: 1000,
        cwd: '/home/anna/.ssh',
        umask: 0o022,
        selectedPath: '/home/anna/.ssh/id_ed25519',
        previewUid: 1000,
        previewOp: 'read',
      };
    },
    evaluate(state) {
      const key = findInodeBySimplePath(state.world, '/home/anna/.ssh/id_ed25519');
      const anna = getUserByName(state.world, 'anna');
      const warn = hasTooPermissive777(key) ? 'chmod 777 ist viel zu offen! Ein privater SSH-Schluessel darf nur fuer den Eigentuemer les-/schreibbar sein (600).' : null;
      const checks = [
        { label: 'Modus von id_ed25519 ist exakt 0600 (rw-------)', pass: Boolean(key && key.mode === 0o600) },
        { label: 'anna darf id_ed25519 lesen & schreiben', pass: checkAccess(state.world, anna, 'read', '/home/anna/.ssh/id_ed25519').allowed && checkAccess(state.world, anna, 'write', '/home/anna/.ssh/id_ed25519').allowed },
        { label: 'Keine Rechte fuer Gruppe (g) oder Andere (o)', pass: Boolean(key && (key.mode & 0o077) === 0) },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 3,
    ticketId: '#INC-03',
    urgency: 'Hoch',
    reporter: 'ben (Entwicklung)',
    story: 'ben will am Entwurf mitschreiben, bekommt aber „Permission denied“, weil die Gruppe devs nur Leserecht hat.',
    nudge: 'Das Problem liegt beim Gruppen-Block (g): Füge dort Schreibrecht hinzu, ohne den Other-Block (o) anzufassen.',
    debrief: 'ben: „Endlich kann ich meine Änderungen speichern – und gast kommt weiterhin nicht rein!“',
    baseXp: 90,
    title: 'Team-Mitarbeit oeffnen',
    topic: 'Symbolisch (g+w)',
    summary: 'entwurf.txt startet mit 640: Ben darf lesen, aber seine Aenderungen nicht speichern.',
    goalText: 'Erlaube der Gruppe devs Schreibrecht an /srv/projekt/entwurf.txt (z. B. chmod g+w entwurf.txt), ohne Rechte fuer Andere zu oeffnen.',
    hint: 'Mit "chmod g+w entwurf.txt" (oder Haken bei Gruppe -> w) wird 0640 zu 0660. Ben darf schreiben, gast bleibt ausgesperrt.',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/srv/projekt/entwurf.txt').mode = 0o640;
      return {
        world,
        activeUid: 1000,
        cwd: '/srv/projekt',
        umask: 0o022,
        selectedPath: '/srv/projekt/entwurf.txt',
        previewUid: 1001,
        previewOp: 'write',
      };
    },
    evaluate(state) {
      const file = findInodeBySimplePath(state.world, '/srv/projekt/entwurf.txt');
      const ben = getUserByName(state.world, 'ben');
      const gast = getUserByName(state.world, 'gast');
      const warn = (file && (file.mode & 0o007) !== 0)
        ? `Zu weit geoeffnet (${formatOctal4(file.mode)})! Andere (o) sollten auf den internen Entwurf keinen Zugriff bekommen (Least Privilege: 0660).`
        : null;
      const checks = [
        { label: 'ben (Gruppe devs) darf entwurf.txt schreiben', pass: checkAccess(state.world, ben, 'write', '/srv/projekt/entwurf.txt').allowed },
        { label: 'gast darf entwurf.txt NICHT lesen', pass: !checkAccess(state.world, gast, 'read', '/srv/projekt/entwurf.txt').allowed },
        { label: 'Sauberer Team-Modus 0660 (kein o-Zugriff, kein x)', pass: Boolean(file && file.mode === 0o660) },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 4,
    ticketId: '#INC-04',
    urgency: 'Hoch',
    reporter: 'anna (Redaktion)',
    story: 'Ein importierter Artikel gehört noch root:root. Obwohl die Rechte auf 660 stehen, kommen weder anna noch ben hinein.',
    nudge: 'Die rwx-Bits (660) stimmen schon! Es passen nur Eigentümer und Gruppe noch nicht zu anna und devs.',
    debrief: 'anna: „Perfekt, das Dokument gehört jetzt wieder uns – root muss nicht mehr einspringen!“',
    baseXp: 95,
    title: 'Eigentum uebergeben',
    topic: 'chown & chgrp',
    summary: 'Ein importierter Artikel gehoert noch root:root. Weder anna noch ben duerfen ihn bearbeiten.',
    goalText: 'Uebergib /srv/projekt/entwurf.txt als root an Eigentuemer anna und Gruppe devs (z. B. chown anna:devs entwurf.txt oder chown anna + chgrp devs als anna).',
    hint: 'Als root: "chown anna entwurf.txt" und dann "chgrp devs entwurf.txt" (oder kombiniert "chown anna:devs entwurf.txt"). Teste danach auch mit "su ben", dass ben kein chown darf!',
    setup() {
      const world = createCourseWorld();
      const f = findInodeBySimplePath(world, '/srv/projekt/entwurf.txt');
      f.ownerUid = 0;
      f.groupGid = 0;
      f.mode = 0o660;
      return {
        world,
        activeUid: 0,
        cwd: '/srv/projekt',
        umask: 0o022,
        selectedPath: '/srv/projekt/entwurf.txt',
        previewUid: 1000,
        previewOp: 'write',
      };
    },
    evaluate(state) {
      const f = findInodeBySimplePath(state.world, '/srv/projekt/entwurf.txt');
      const anna = getUserByName(state.world, 'anna');
      const ben = getUserByName(state.world, 'ben');
      const gast = getUserByName(state.world, 'gast');
      const warn = hasTooPermissive777(f)
        ? 'Nicht mit chmod 777 umgehen – loese das Problem sauber ueber chown/chgrp!'
        : null;
      const checks = [
        { label: 'Eigentuemer von entwurf.txt ist anna', pass: Boolean(f && f.ownerUid === 1000) },
        { label: 'Gruppe von entwurf.txt ist devs', pass: Boolean(f && f.groupGid === 2000) },
        { label: 'anna & ben duerfen schreiben, gast bleibt blockiert', pass: checkAccess(state.world, anna, 'write', '/srv/projekt/entwurf.txt').allowed && checkAccess(state.world, ben, 'write', '/srv/projekt/entwurf.txt').allowed && !checkAccess(state.world, gast, 'read', '/srv/projekt/entwurf.txt').allowed },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 5,
    ticketId: '#INC-05',
    urgency: 'Hoch',
    reporter: 'gast (Leserservice)',
    story: 'Kurioses Ticket: gast sieht zwar per ls die Dateinamen in /srv/freigabe, scheitert aber beim Lesen von ausgabe.txt!',
    nudge: 'Bei Ordnern erlaubt „r“ nur die Namensliste. Erst „x“ erlaubt das Durchqueren zu den Dateien darin.',
    debrief: 'gast: „Aha! Mit dem Durchquerungsrecht klappt jetzt auch das Lesen von ausgabe.txt.“',
    baseXp: 100,
    title: 'Ordner-Raetsel (r vs. x)',
    topic: 'Verzeichnis-Semantik',
    summary: '/srv/freigabe hat 2774 (r-- fuer Andere): gast sieht die Namen, aber cat /srv/freigabe/ausgabe.txt scheitert!',
    goalText: 'Ergaenze fuer Andere das Durchquerungsrecht (x) an /srv/freigabe (2775), damit gast sowohl auflisten als auch ausgabe.txt lesen darf – ohne Schreibrecht fuer gast!',
    hint: 'Fuer Ordner bedeutet x "Betreten/Durchqueren". Setze "chmod o+x /srv/freigabe" (Ergebnis 2775). Probier zwischendurch gern auch 2771 (--x) aus!',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/srv/freigabe').mode = 0o2774;
      return {
        world,
        activeUid: 0,
        cwd: '/srv',
        umask: 0o022,
        selectedPath: '/srv/freigabe',
        previewUid: 1002,
        previewOp: 'read',
      };
    },
    evaluate(state) {
      const dir = findInodeBySimplePath(state.world, '/srv/freigabe');
      const gast = getUserByName(state.world, 'gast');
      const warn = Boolean(dir && (dir.mode & 0o002))
        ? 'Achtung: o+w (z. B. 777/2777) wuerde gast erlauben, Dateien im Freigabeordner zu loeschen! Nur o+x (2775) vergeben.'
        : null;
      const checks = [
        { label: 'gast darf /srv/freigabe auflisten (ls -l)', pass: checkAccess(state.world, gast, 'list_long', '/srv/freigabe').allowed && checkAccess(state.world, gast, 'list_long', '/srv/freigabe').canStatChildren },
        { label: 'gast darf /srv/freigabe/ausgabe.txt lesen', pass: checkAccess(state.world, gast, 'read', '/srv/freigabe/ausgabe.txt').allowed },
        { label: 'gast darf im Ordner KEINE Eintraege anlegen/loeschen (Modus 2775)', pass: Boolean(dir && dir.mode === 0o2775) && !checkAccess(state.world, gast, 'create', '/srv/freigabe/neu.txt').allowed },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 6,
    ticketId: '#INC-06',
    urgency: 'Kritisch',
    reporter: 'anna (Redaktion)',
    story: 'Dringend! ben kann entwurf.txt lesen, aber Eigentümerin anna wird plötzlich ausgesperrt – obwohl sie in devs ist!',
    nudge: 'First-Match-Wins: Linux prüft bei Eigentümerin anna nur den u-Block (---) und fällt NICHT auf die Gruppe zurück. Räume auch den o-Block auf.',
    debrief: 'anna: „Puh, was für eine Falle! First-Match-Wins vergesse ich nie wieder.“',
    baseXp: 105,
    title: 'Die Owner-Falle (0044)',
    topic: 'First-Match-Wins',
    summary: 'entwurf.txt (anna:devs) hat 0044: Ben darf lesen, aber Eigentuemerin anna wird ausgesperrt – obwohl sie in devs ist!',
    goalText: 'Beobachte im Simulator den Owner-Match-Effekt fuer anna und korrigiere /srv/projekt/entwurf.txt sauber auf 0660 (Team-Rechte ohne Andere).',
    hint: 'Linux prueft zuerst Owner (u = ---) und bricht dort ab – es gibt KEINEN Rueckfall auf Gruppe (g = r--). Setze als anna "chmod 660 entwurf.txt".',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/srv/projekt/entwurf.txt').mode = 0o0044;
      return {
        world,
        activeUid: 1000,
        cwd: '/srv/projekt',
        umask: 0o022,
        selectedPath: '/srv/projekt/entwurf.txt',
        previewUid: 1000,
        previewOp: 'read',
      };
    },
    evaluate(state) {
      const file = findInodeBySimplePath(state.world, '/srv/projekt/entwurf.txt');
      const anna = getUserByName(state.world, 'anna');
      const ben = getUserByName(state.world, 'ben');
      const gast = getUserByName(state.world, 'gast');
      const warn = Boolean(file && (file.mode & 0o007) !== 0)
        ? 'Denk an Least Privilege: Entferne auch das unnoetige Leserecht fuer Andere (Ziel: 0660).'
        : null;
      const checks = [
        { label: 'anna darf entwurf.txt wieder lesen & schreiben', pass: checkAccess(state.world, anna, 'read', '/srv/projekt/entwurf.txt').allowed && checkAccess(state.world, anna, 'write', '/srv/projekt/entwurf.txt').allowed },
        { label: 'ben (devs) darf entwurf.txt lesen & schreiben', pass: checkAccess(state.world, ben, 'write', '/srv/projekt/entwurf.txt').allowed },
        { label: 'Modus ist sauber 0660 (gast ausgesperrt)', pass: Boolean(file && file.mode === 0o660) && !checkAccess(state.world, gast, 'read', '/srv/projekt/entwurf.txt').allowed },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 7,
    ticketId: '#INC-07',
    urgency: 'Hoch',
    reporter: 'anna & ben (Team)',
    story: 'Neue Dateien von ben in /srv/freigabe landen in Gruppe „ben“ statt „devs“ – anna kann sie nicht mitbearbeiten.',
    nudge: 'Verknüpfe zwei Dinge: SGID auf dem Ordner vererbt die Gruppe devs, und die passende umask (0002) lässt Gruppenschreibrecht beim Anlegen zu.',
    debrief: 'anna: „Stark! Neue Dateien erben jetzt automatisch devs und sind direkt fürs Team editierbar.“',
    baseXp: 115,
    title: 'Teamordner mit SGID',
    topic: 'SGID (2775)',
    summary: '/srv/freigabe hat 0775 ohne SGID: Neue Dateien von ben erhalten Gruppe "ben" statt "devs", sodass anna sie nicht bearbeiten kann.',
    goalText: '1) Setze als root SGID auf /srv/freigabe (chmod 2775 /srv/freigabe). 2) Wechsle zu ben (su ben), setze umask 0002 und lege eine neue Datei in /srv/freigabe an.',
    hint: 'Reihenfolge im Terminal: "chmod 2775 /srv/freigabe" -> "su ben" -> "umask 0002" -> "touch /srv/freigabe/artikel2.txt".',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/srv/freigabe').mode = 0o0775;
      return {
        world,
        activeUid: 0,
        cwd: '/srv/freigabe',
        umask: 0o022,
        selectedPath: '/srv/freigabe',
        previewUid: 1000,
        previewOp: 'write',
      };
    },
    evaluate(state) {
      const dir = findInodeBySimplePath(state.world, '/srv/freigabe');
      const anna = getUserByName(state.world, 'anna');
      const benNewFiles = [];
      if (dir && dir.children) {
        for (const [name, cid] of Object.entries(dir.children)) {
          if (name === 'ausgabe.txt' || name === 'aktuell.txt') continue;
          const child = getInode(state.world, cid);
          if (child && child.type === '-' && child.ownerUid === 1001) {
            benNewFiles.push({ child, path: `/srv/freigabe/${name}` });
          }
        }
      }
      const hasInherited664 = benNewFiles.some(
        ({ child, path }) => child.groupGid === 2000
          && child.mode === 0o0664
          && checkAccess(state.world, anna, 'write', path).allowed
      );
      const hasWorldWritable = benNewFiles.some(({ child }) => Boolean(child.mode & 0o002));
      const warn = Boolean(dir && (dir.mode & 0o002))
        ? 'Kein o+w auf /srv/freigabe vergeben! Zielmodus ist 2775.'
        : hasWorldWritable
          ? 'Achtung: Mit umask 0000 entsteht 0666 (Schreibrecht fuer Andere!). Nutze umask 0002 fuer sauberes 0664.'
          : null;
      const checks = [
        { label: '/srv/freigabe hat Modus 2775 (SGID aktiv)', pass: Boolean(dir && dir.mode === 0o2775) },
        { label: 'Aktive umask steht auf 0002 (fuer Team-Schreibrecht ohne o+w)', pass: state.umask === 0o002 },
        { label: 'ben hat eine neue Datei in /srv/freigabe mit Gruppe devs & Modus 0664 angelegt', pass: hasInherited664 },
      ];
      return { passed: checks.every((c) => c.pass), warning: warn, checks };
    },
  },
  {
    id: 8,
    ticketId: '#INC-08',
    urgency: 'Kritisch',
    reporter: 'anna (Redaktion)',
    story: 'Alarm in /tmp: Trotz 0444-Schreibschutz an anna-cache.tmp könnte ben Annas Datei einfach löschen!',
    nudge: 'Löschen prüft Schreibrecht am Elternordner (/tmp), nicht an der Datei! Das Sticky Bit schützt fremde Dateien in geteilten Ordnern.',
    debrief: 'anna: „Erleichterung! Jetzt darf jeder in /tmp eigene Dateien anlegen, aber keine fremden mehr löschen.“',
    baseXp: 115,
    title: 'Loeschschutz in /tmp',
    topic: 'Sticky Bit (1777)',
    summary: '/tmp steht auf 0777 ohne Sticky Bit! Obwohl anna-cache.tmp auf 0444 (schreibgeschuetzt) steht, kann ben Annas Datei einfach loeschen.',
    goalText: 'Pruefe zuerst im Simulator, dass ben anna-cache.tmp loeschen koennte – und aktiviere dann das Sticky Bit auf /tmp (chmod 1777 /tmp oder chmod +t /tmp).',
    hint: 'Schreibschutz an der Datei schuetzt nicht vor rm! Erst "chmod +t /tmp" (1777) verhindert, dass ben fremde Dateien im geteilten Ordner entfernt.',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/tmp').mode = 0o0777;
      findInodeBySimplePath(world, '/tmp/anna-cache.tmp').mode = 0o0444;
      return {
        world,
        activeUid: 0,
        cwd: '/tmp',
        umask: 0o022,
        selectedPath: '/tmp',
        previewUid: 1001,
        previewOp: 'delete',
      };
    },
    evaluate(state) {
      const tmp = findInodeBySimplePath(state.world, '/tmp');
      const ben = getUserByName(state.world, 'ben');
      const anna = getUserByName(state.world, 'anna');
      const checks = [
        { label: '/tmp hat Modus 1777 (Sticky Bit +t aktiv)', pass: Boolean(tmp && tmp.mode === 0o1777) },
        { label: 'ben darf in /tmp weiterhin eigene Dateien anlegen', pass: checkAccess(state.world, ben, 'create', '/tmp/ben.tmp').allowed },
        { label: 'ben darf Annas anna-cache.tmp NICHT loeschen, anna schon', pass: !checkAccess(state.world, ben, 'delete', '/tmp/anna-cache.tmp').allowed && checkAccess(state.world, anna, 'delete', '/tmp/anna-cache.tmp').allowed },
      ];
      return { passed: checks.every((c) => c.pass), warning: null, checks };
    },
  },
  {
    id: 9,
    ticketId: '#INC-09',
    urgency: 'Normal',
    reporter: 'ben (Entwicklung)',
    story: 'ben startet ein neues Feature in /srv/projekt: Neue Dateien und Unterordner sollen team-offen (devs), aber für Andere gesperrt sein.',
    nudge: 'Rechne bitweise: Basis 0666 bzw. 0777 minus Wunschrechte 0660/0770 ergibt die gesuchte umask (alle Other-Bits maskieren).',
    debrief: 'ben: „umask 0007 sitzt! Datei hat 0660 und Unterordner erben sogar 2770.“',
    baseXp: 120,
    title: 'umask vorhersagen',
    topic: 'umask (0007)',
    summary: 'Neue Projektdateien von ben sollen fuer das Team (devs) beschreibbar, aber fuer Andere komplett gesperrt sein.',
    goalText: 'Setze als ben "umask 0007" und lege unter /srv/projekt eine neue Datei (touch) UND einen neuen Unterordner (mkdir) an.',
    hint: 'Mit "umask 0007" entsteht aus 0666 -> 0660 (Datei) und aus 0777 + SGID -> 2770 (Unterordner). Tippe: "umask 0007", dann "touch plan.txt", dann "mkdir archiv".',
    setup() {
      const world = createCourseWorld();
      return {
        world,
        activeUid: 1001,
        cwd: '/srv/projekt',
        umask: 0o022,
        selectedPath: '/srv/projekt',
        previewUid: 1000,
        previewOp: 'write',
      };
    },
    evaluate(state) {
      const dir = findInodeBySimplePath(state.world, '/srv/projekt');
      let hasFile660 = false;
      let hasDir2770 = false;
      if (dir && dir.children) {
        for (const [name, cid] of Object.entries(dir.children)) {
          if (name === 'entwurf.txt') continue;
          const child = getInode(state.world, cid);
          if (child && child.type === '-' && child.mode === 0o0660 && child.groupGid === 2000) {
            hasFile660 = true;
          }
          if (child && child.type === 'd' && child.mode === 0o2770 && child.groupGid === 2000) {
            hasDir2770 = true;
          }
        }
      }
      const checks = [
        { label: 'Aktive umask steht auf 0007', pass: state.umask === 0o007 },
        { label: 'Neue Datei in /srv/projekt hat 0660 & Gruppe devs', pass: hasFile660 },
        { label: 'Neuer Unterordner in /srv/projekt hat 2770 (inkl. geerbtem SGID)', pass: hasDir2770 },
      ];
      return { passed: checks.every((c) => c.pass), warning: null, checks };
    },
  },
  {
    id: 10,
    ticketId: '#INC-10',
    urgency: 'Go-Live Audit',
    reporter: 'Redaktionsleitung & IT-Security',
    story: 'Letzte Prüfung vor dem Go-Live! Vier Fehlkonfigurationen gleichzeitig auf dem Server – bringe alles auf Least Privilege.',
    nudge: 'Gehe alle 4 Ziele einzeln durch: SSH-Key privat (600), Projektordner team-exklusiv (2770), Web-HTML gehört root (chown), /tmp braucht Sticky (1777).',
    debrief: 'Redaktionsleitung: „Go-Live freigegeben! Alle 4 Sicherheitslücken sind sauber geschlossen.“',
    baseXp: 150,
    isFinale: true,
    title: 'Abschluss-Audit: Server haerten',
    topic: 'Least Privilege',
    summary: 'Vier Fehlkonfigurationen auf dem Kursserver: offener SSH-Key, einsehbarer Projektordner, Webserver besitzt eigene HTML-Datei, /tmp ohne Sticky Bit.',
    goalText: 'Stelle als root alle 4 Sollzustaende her: 1) id_ed25519 -> 600, 2) /srv/projekt -> 2770, 3) /var/www/html/index.html -> root:root (644), 4) /tmp -> 1777.',
    hint: 'Pruefe nacheinander: chmod 600 /home/anna/.ssh/id_ed25519 · chmod 2770 /srv/projekt · chown root:root /var/www/html/index.html · chmod 1777 /tmp',
    setup() {
      const world = createCourseWorld();
      findInodeBySimplePath(world, '/home/anna/.ssh/id_ed25519').mode = 0o644;
      findInodeBySimplePath(world, '/srv/projekt').mode = 0o2775;
      const idx = findInodeBySimplePath(world, '/var/www/html/index.html');
      idx.ownerUid = 33;
      idx.groupGid = 33;
      idx.mode = 0o644;
      findInodeBySimplePath(world, '/tmp').mode = 0o0777;
      return {
        world,
        activeUid: 0,
        cwd: '/',
        umask: 0o022,
        selectedPath: '/var/www/html/index.html',
        previewUid: 33,
        previewOp: 'write',
      };
    },
    evaluate(state) {
      const key = findInodeBySimplePath(state.world, '/home/anna/.ssh/id_ed25519');
      const projekt = findInodeBySimplePath(state.world, '/srv/projekt');
      const idx = findInodeBySimplePath(state.world, '/var/www/html/index.html');
      const tmp = findInodeBySimplePath(state.world, '/tmp');
      const www = getUserByName(state.world, 'www-data');
      const gast = getUserByName(state.world, 'gast');
      const ben = getUserByName(state.world, 'ben');

      const checks = [
        { label: 'SSH-Key /home/anna/.ssh/id_ed25519 auf 0600 gehaertet', pass: Boolean(key && key.mode === 0o600 && key.ownerUid === 1000) },
        { label: '/srv/projekt auf 2770 geschlossen (gast blockiert, ben arbeitet)', pass: Boolean(projekt && projekt.mode === 0o2770) && !checkAccess(state.world, gast, 'list', '/srv/projekt').allowed && checkAccess(state.world, ben, 'write', '/srv/projekt/entwurf.txt').allowed },
        { label: '/var/www/html/index.html gehoert root:root (644): www-data liest, schreibt nicht', pass: Boolean(idx && idx.ownerUid === 0 && idx.groupGid === 0 && idx.mode === 0o644) && checkAccess(state.world, www, 'read', '/var/www/html/index.html').allowed && !checkAccess(state.world, www, 'write', '/var/www/html/index.html').allowed },
        { label: '/tmp auf 1777 geschuetzt (ben kann Annas Datei nicht loeschen)', pass: Boolean(tmp && tmp.mode === 0o1777) && !checkAccess(state.world, ben, 'delete', '/tmp/anna-cache.tmp').allowed },
      ];
      return { passed: checks.every((c) => c.pass), warning: null, checks };
    },
  },
];

// Ensure AGENTS.md standard contract (`goal` & `check(state, telemetry)`) on every Quest object
for (const q of QUESTS) {
  if (!q.goal) q.goal = q.goalText;
  if (typeof q.check !== 'function') {
    q.check = (state, telemetry = {}) => q.evaluate(state, telemetry).passed;
  }
}

export function getQuestById(id) {
  return QUESTS.find((q) => q.id === Number(id)) ?? null;
}
