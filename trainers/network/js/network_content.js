/**
 * Adult-friendly ELI5 Guided Tour, 12-Term Glossary & 8 Practical IHK Quests
 * for Netzwerk- & Subnetting-Trainer ("Die Hauspost eines Betriebs").
 */

export const NETWORK_TOUR_STEPS = [
  {
    id: 'nt1-welcome',
    badge: 'Überblick',
    title: 'Willkommen in der Hauspost eines Betriebs!',
    targetSelector: '.topbar',
    explanation:
      'Stell dir ein Firmennetzwerk wie ein großes Bürogebäude mit interner Hauspost vor: Jeder Computer, Drucker und Router hat eine eindeutige Zimmernummer (IP-Adresse). Die Subnetzmaske verrät deinem PC sofort, ob der Empfänger noch auf demselben Flur sitzt oder ob der Brief erst über die Versandstelle (Router) rausgehen muss. Hier kannst du alles angstfrei ausprobieren – mit Reset (↺) geht nichts kaputt!',
    whyItMatters:
      'Du kannst diese Tour oben rechts jederzeit über „🎓 Tour“ ein- oder ausschalten – und über „📖 Begriffe“ jedes Netzwerk-Wort einfach nachschlagen.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'nt2-ipv4-bits',
    badge: '🧮 IPv4 & Bits',
    title: 'Schritt 1: Eine IPv4-Adresse lesen (4 Blöcke à 8 Bit = 32 Bit)',
    targetSelector: '#net-stage',
    explanation:
      'Eine IPv4-Adresse wie 192.168.10.25 besteht aus 4 Zahlenblöcken zwischen 0 und 255 – im Computer sind das 32 einzelne Nullen und Einsen. Im 32-Bit-Röntgenblick markiert Blau den gemeinsamen Flur (Netzanteil) und Grün die einzelne Zimmernummer (Hostanteil). Wo genau Blau endet und Grün beginnt, bestimmt die Zahl nach dem Schrägstrich (z. B. /24).',
    whyItMatters:
      'Wenn du das Farb-Prinzip Blau = Flur und Grün = Zimmer einmal gesehen hast, verliert jede Subnetzmaske ihren Schrecken.',
    demoLabel: '▶ Live vorführen: 192.168.10.25/24 im Röntgenblick',
    demoKey: 'demo_cidr24',
  },
  {
    id: 'nt3-cidr-slider',
    badge: '🎚️ CIDR-Schieber',
    title: 'Schritt 2: Grenze verschieben – warum /26 genau 62 Hosts hat',
    targetSelector: '#net-stage',
    explanation:
      'Ziehst du den CIDR-Schieber weiter nach rechts (z. B. von /24 auf /26), bleiben weniger grüne Host-Bits übrig: 32 − 26 = 6 Bits, also 2⁶ = 64 Adressen insgesamt. Zwei Adressen sind dabei fast immer reserviert: die allererste ist das Flurschild (Netz-ID) und die allerletzte die Lautsprecher-Durchsage an alle (Broadcast). Deshalb bleiben exakt 64 − 2 = 62 nutzbare Geräte übrig!',
    whyItMatters:
      'Die Formel „2^(Hostbits) − 2“ und die Sonderfälle /31 (Router-Link) & /32 (Einzelgerät) sind Klassiker in jeder IT- und IHK-Prüfung.',
    demoLabel: '▶ Live vorführen: CIDR-Regler auf /26 schieben',
    demoKey: 'demo_cidr26',
  },
  {
    id: 'nt4-subnetting',
    badge: '✂️ Subnetting',
    title: 'Schritt 3: Ein großes Netz fair in Abteilungen zerschneiden',
    targetSelector: '#net-tabs',
    explanation:
      'Warum zerschneiden Admins ein großes Büro-Netz (192.168.10.0/24) überhaupt in kleinere Stücke? Stell dir vor, Gäste im Wartezimmer, die Buchhaltung und die Werkstatt sitzen alle auf demselben Flur – jeder könnte die Geräte des anderen erreichen! Im Tab „Subnetz-Zerleger“ leihst du dir 2 Bits aus und teilst das /24-Netz sauber in 4 getrennte /26-Abteilungen auf.',
    whyItMatters:
      'Pro geliehenem Bit verdoppelt sich die Anzahl der Teilnetze – und du siehst sofort für jede Abteilung Netz-ID, ersten/letzten Host und Broadcast.',
    demoLabel: '▶ Live vorführen: /24 in 4 Abteilungs-Netze (/26) teilen',
    demoKey: 'demo_split',
  },
  {
    id: 'nt5-routing-dns',
    badge: '📮 Hauspost & DNS',
    title: 'Schritt 4: Telefonbuch (DNS), gleicher Flur vs. Standard-Gateway',
    targetSelector: '#net-tabs',
    explanation:
      'Niemand möchte sich Zahlen wie 192.168.10.20 merken – deshalb schlägt dein PC Namen wie „drucker.buero.local“ zuerst im Netzwerk-Telefonbuch (DNS) nach. Danach vergleicht er mit deiner Subnetzmaske: Liegt die Ziel-IP auf meinem eigenen Flur? Dann liefert er direkt zu! Liegt sie in einer anderen Abteilung oder im Internet, übergibt er das Paket der Versandstelle (Standard-Gateway / Router).',
    whyItMatters:
      'Fehlt das Standard-Gateway oder liegt es im falschen Subnetz, funktioniert der lokale Drucker noch – aber das Internet ist komplett weg!',
    demoLabel: '▶ Live vorführen: Paket an drucker.buero.local senden',
    demoKey: 'demo_route',
  },
  {
    id: 'nt6-tcp-udp',
    badge: '🤝 TCP vs. UDP',
    title: 'Schritt 5: Einschreiben (TCP) vs. Postkarte (UDP) & Ports',
    targetSelector: '#net-tabs',
    explanation:
      'Kommt ein Paket beim Server an, zeigt der Port (z. B. 443 = HTTPS, 22 = SSH, 53 = DNS) wie ein Klingelschild, für welches Programm es gedacht ist. Beim Transport gibt es zwei Stile: TCP klopft erst dreimal an (SYN → SYN-ACK → ACK) und sendet verlorene Pakete wie ein Einschreiben neu. UDP wirft einfach schnelle Postkarten ein – perfekt für DNS-Abfragen und Video-Calls.',
    whyItMatters:
      'Im Tab „TCP/UDP & Firewall“ klickst du dich Schritt für Schritt durch den 3-Wege-Handshake und vergleichst ihn direkt mit UDP.',
    demoLabel: '▶ Live vorführen: TCP-Handschlag starten',
    demoKey: 'demo_tcp',
  },
  {
    id: 'nt7-firewall',
    badge: '🧱 Firewall',
    title: 'Schritt 6: Der digitale Pförtner – Reihenfolge entscheidet!',
    targetSelector: '#net-tabs',
    explanation:
      'Eine Firewall prüft jedes ankommende Paket streng von oben nach unten entlang ihrer Regelliste. Sobald die ALLERERSTE Regel passt, stoppt sie sofort (First Match Wins)! Steht oben versehentlich eine breite Sperrregel („DENY TCP:ANY“), wird selbst erlaubter Kunden-Webverkehr (HTTPS Port 443) weiter unten blockiert. Deshalb gehören gezielte Ausnahmen nach oben und „DENY ALL“ ganz ans Ende!',
    whyItMatters:
      'Genau wie bei Linux-Dateirechten gilt: Immer erst schauen, welche Regel zuerst greift – dann sauber mit ▲/▼ sortieren.',
    demoLabel: '▶ Live vorführen: Firewall-Falle mit HTTPS testen',
    demoKey: 'demo_fw',
  },
  {
    id: 'nt8-quests',
    badge: '🎯 Loslegen',
    title: 'Schritt 7: Dein Lernpfad – 8 Praxis-Quests & Theorie-Medien!',
    targetSelector: '#net-quests-panel',
    explanation:
      'Unten rechts warten 8 praxisnahe Aufgaben von der ersten /24-Analyse über das Zerlegen in 4 Abteilungen bis zur reparierten Firmen-Firewall. Oben über den Tab „📚 Theorie & Medien“ findest du zusätzlich eine interaktive Mindmap, Lernkarten, ein Quiz und einen druckbaren Spickzettel – alles 100 % offline.',
    whyItMatters:
      'Jede gelöste Quest wird automatisch im Hub der Informatik Lern-Suite gespeichert und mit einem grünen Haken markiert.',
    demoLabel: null,
    demoKey: null,
  },
];

export const NETWORK_GLOSSARY = [
  {
    id: 'ipv4',
    term: 'IPv4-Adresse',
    simple: 'Die eindeutige Haus- und Zimmernummer eines Geräts im Netzwerk, geschrieben als 4 Zahlen zwischen 0 und 255 (32 Bit).',
    analogy: 'Wie „Gebäude 192, Flur 168, Raum 10, Schreibtisch 25“ in der Hauspost.',
    inApp: 'Im Tab „IPv4 & CIDR“ siehst du jede Adresse gleichzeitig dezimal und als 32 farbige Bits.',
  },
  {
    id: 'subnetmask',
    term: 'Subnetzmaske',
    simple: 'Eine 32-Bit-Schablone aus Einsen (Netzteil) und Nullen (Hostteil), z. B. 255.255.255.0.',
    analogy: 'Ein Textmarker, der markiert, wo der Straßenname endet und wo die Hausnummer beginnt.',
    inApp: 'Wird automatisch aus dem CIDR-Schieber berechnet und bitweise unter der IP angezeigt.',
  },
  {
    id: 'cidr',
    term: 'CIDR-Notation (/24, /26 …)',
    simple: 'Die kurze Schreibweise für die Subnetzmaske: Die Zahl nach dem Schrägstrich zählt einfach alle 1-Bits von links.',
    analogy: 'Statt „255.255.255.0“ sagst du kurz „/24“ (= 24 Einsen von links).',
    inApp: 'Bewege den Schieberegler von /0 bis /32 und beobachte, wie sich Maske und Host-Anzahl live ändern.',
  },
  {
    id: 'netid',
    term: 'Netz-ID (Netzadresse)',
    simple: 'Die allererste Adresse eines Subnetzes (alle Host-Bits sind 0). Sie benennt das gesamte Netz und darf keinem PC gegeben werden.',
    analogy: 'Das Flurschild am Eingang („Flur 192.168.10.0“) – niemand sitzt direkt auf dem Flurschild.',
    inApp: 'Wird per bitweisem UND (IP AND Maske) live berechnet.',
  },
  {
    id: 'broadcast',
    term: 'Broadcast-Adresse',
    simple: 'Die allerletzte Adresse eines Subnetzes (alle Host-Bits sind 1). Ein Paket an sie geht gleichzeitig an alle Geräte im Netz.',
    analogy: 'Die Lautsprecher-Durchsage auf dem ganzen Flur.',
    inApp: 'Deshalb gilt die IHK-Formel für nutzbare Hosts: 2^(Hostbits) − 2 (minus Netz-ID und Broadcast).',
  },
  {
    id: 'subnetting',
    term: 'Subnetting (Netz zerlegen)',
    simple: 'Ein größeres Netz (z. B. /24) durch „Ausleihen“ von Host-Bits in mehrere kleinere, getrennte Netze (/25, /26, /27 …) aufteilen.',
    analogy: 'Einen großen Großraumbüro-Flur mit Trennwänden in 4 einzelne Abteilungen unterteilen.',
    inApp: 'Im Tab „Subnetz-Zerleger“ siehst du alle Teilnetze mit erstem/letztem Host als Tabelle.',
  },
  {
    id: 'gateway',
    term: 'Standard-Gateway (Router)',
    simple: 'Die Vermittlungsstelle im eigenen Subnetz, die Pakete in fremde Netze (z. B. andere Abteilungen oder das Internet) weiterleitet.',
    analogy: 'Die zentrale Poststelle im Erdgeschoss: Alles außerhalb unseres Flurs geht zuerst dorthin.',
    inApp: 'Im Tab „Hauspost-Router & DNS“ prüfst du live, ob ein Paket direkt oder über das Gateway läuft.',
  },
  {
    id: 'dns',
    term: 'DNS (Domain Name System)',
    simple: 'Das Telefonbuch des Netzwerks: Übersetzt merkbare Namen (drucker.buero.local) in Zahlen-Adressen (192.168.10.20).',
    analogy: 'Wie die Kontakte-App im Handy: Du tippst „Büro-Drucker“ an, das Handy wählt die Nummer.',
    inApp: 'Gib im Hauspost-Router einen Hostnamen ein und sieh den DNS-Schritt im Protokoll.',
  },
  {
    id: 'port',
    term: 'Port (Türnummer)',
    simple: 'Eine Zahl (0–65535), die auf einem Server genau das richtige Programm adressiert (z. B. 443 = HTTPS, 22 = SSH, 53 = DNS).',
    analogy: 'Die IP-Adresse ist die Hausnummer, der Port ist das Klingelschild der einzelnen Wohnung.',
    inApp: 'Im Tab „TCP/UDP & Firewall“ testest du Pakete an konkrete Ports wie 443, 22 oder 3306.',
  },
  {
    id: 'tcp',
    term: 'TCP (3-Wege-Handshake)',
    simple: 'Verbindungsorientiertes Protokoll: Erst SYN → SYN-ACK → ACK, danach zuverlässige Übertragung mit Empfangsbestätigung.',
    analogy: 'Ein Einschreiben mit Rückschein – geht ein Brief verloren, wird er automatisch neu geschickt.',
    inApp: 'Klicke dich Schritt für Schritt durch den 3-Wege-Handshake.',
  },
  {
    id: 'udp',
    term: 'UDP (User Datagram Protocol)',
    simple: 'Verbindungsloses, extrem schnelles Protokoll ohne Handshake und ohne Nachsenden verlorener Pakete.',
    analogy: 'Eine Postkarte oder ein Live-Telefonat: Wenn ein Wort kurz knackt, spricht man einfach weiter statt alles neu zu starten.',
    inApp: 'Umschalten auf UDP im Transport-Labor zeigt den direkten Vergleich zu TCP.',
  },
  {
    id: 'firewall',
    term: 'Firewall (First Match Wins)',
    simple: 'Ein digitaler Pförtner, der Pakete anhand einer geordneten Regelliste (Protokoll, Port, Zone) durchlässt (ALLOW) oder stoppt (DENY).',
    analogy: 'Ein Sicherheitsdienst mit Checkliste: Sobald eine Zeile auf den Besucher zutrifft, fällt sofort die Entscheidung.',
    inApp: 'Verschiebe im Firewall-Tab die Regeln nach oben/unten und teste, warum die Reihenfolge alles ändert!',
  },
];

export const NETWORK_QUESTS = [
  {
    id: 'n1',
    title: '1. Das klassische Büro-Netz (/24) verstehen',
    desc: 'Stelle im Tab „IPv4 & CIDR“ die Adresse 192.168.10.25 mit /24 ein und lies Netz-ID (.0), Broadcast (.255) und 254 Hosts ab.',
    hint: 'Im Tab 1 reicht schon ein Klick auf „Übernehmen“ bei 192.168.10.25 /24 (oder Schieber kurz auf /24 bewegen).',
    check: (s) => s.events.includes('cidr:24'),
  },
  {
    id: 'n2',
    title: '2. Kleineres Abteilungsnetz (/26) berechnen',
    desc: 'Schiebe den CIDR-Regler auf /26 (Maske 255.255.255.192) und prüfe, warum genau 62 nutzbare Hosts übrig bleiben.',
    hint: 'Im Tab „IPv4 & CIDR“ den Schieberegler auf /26 ziehen (32 − 26 = 6 Host-Bits → 2⁶ − 2 = 62 Hosts).',
    check: (s) => s.events.includes('cidr:26_checked'),
  },
  {
    id: 'n3',
    title: '3. Randfall /31 oder /32 entdecken',
    desc: 'Teste im CIDR-Rechner eine Einzelhost-Route (/32) oder eine Router-zu-Router-Strecke (/31) und lies den Sonderfall-Hinweis.',
    hint: 'Ziehe den CIDR-Regler ganz nach rechts auf /31 oder /32.',
    check: (s) => s.events.includes('cidr:edge_case'),
  },
  {
    id: 'n4',
    title: '4. Ein /24-Netz in 4 Abteilungen (/26) zerlegen',
    desc: 'Wechsle zu „Subnetz-Zerleger“ und teile 192.168.10.0/24 mit Zielpräfix /26 in 4 getrennte Subnetze auf.',
    hint: 'Tab 2 öffnen, Basis /24 und Ziel /26 wählen und auf „Netz zerlegen“ klicken.',
    check: (s) => s.events.includes('split:4_departments'),
  },
  {
    id: 'n5',
    title: '5. Hauspost direkt im eigenen Flur (mit DNS)',
    desc: 'Schicke im Tab „Hauspost-Router & DNS“ ein Paket an „drucker.buero.local“ und beobachte DNS-Auflösung + direkte Zustellung.',
    hint: 'Tab 3 öffnen, Ziel „drucker.buero.local“ wählen und „Route prüfen“ klicken.',
    check: (s) => s.events.includes('route:dns_used') && s.events.includes('route:local'),
  },
  {
    id: 'n6',
    title: '6. Paket in ein fremdes Netz über das Gateway',
    desc: 'Sende im Hauspost-Router ein Paket an „buchhaltung.firma.local“ oder „webshop.example“ – warum übernimmt jetzt das Standard-Gateway?',
    hint: 'Wähle als Ziel „buchhaltung.firma.local“ (192.168.20.15) oder „webshop.example“ und klicke auf „Route prüfen“.',
    check: (s) => s.events.includes('route:gateway'),
  },
  {
    id: 'n7',
    title: '7. TCP-Handschlag komplettieren & UDP vergleichen',
    desc: 'Führe im Tab „TCP/UDP & Firewall“ alle 3 Schritte des TCP-Handshakes (SYN → SYN-ACK → ACK) durch und schalte einmal auf UDP um.',
    hint: 'Klicke 3× auf „Nächster TCP-Schritt“ und anschließend einmal auf „UDP (Postkarte)“.',
    check: (s) => s.events.includes('transport:tcp_established') && s.events.includes('transport:udp_seen'),
  },
  {
    id: 'n8',
    title: '8. Firewall-Reihenfolge reparieren (HTTPS frei, SSH zu!)',
    desc: 'Schiebe die „ALLOW TCP:443 (EXTERNAL)“-Regel ÜBER die breite Sperrregel (oder entschärfe die Falle), sodass HTTPS (443) von außen ALLOW liefert, während SSH (22) und MySQL (3306) von außen DENY bleiben!',
    hint: 'Klicke bei Regel #2 (ALLOW TCP:443 EXTERNAL) auf „▲ Hoch“, sodass sie vor Regel #1 steht – und teste danach ein externes HTTPS-Paket (TCP 443).',
    check: (s) => s.events.includes('fw:production_safe'),
  },
];
