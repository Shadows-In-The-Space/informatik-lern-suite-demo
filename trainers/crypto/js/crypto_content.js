/**
 * ELI10 + IHK FIAE Guided Tour, Glossary, Security Goals Quiz & 10 Quests for Cryptography Trainer.
 */

export const CRYPTO_TOUR_STEPS = [
  {
    id: 'cr1-welcome',
    badge: 'Überblick',
    title: 'Willkommen im Kryptografie-Labor – Geheimnisse einfach erklärt!',
    targetSelector: '#crypto-tabs',
    explanation:
      'Kryptografie klingt nach geheimnisvoller Mathematik, löst aber ganz alltägliche Aufgaben: Wie schicke ich eine vertrauliche Nachricht durch ein fremdes Netzwerk, woher weiß ich, dass sie wirklich echt ist, und wie funktioniert das Schloss-Symbol im Browser (HTTPS)? Hier kannst du alles angstfrei ausprobieren und rechts immer live sehen, was Spion Eve im Netz abfängt!',
    whyItMatters:
      'Du kannst diese Tour oben rechts jederzeit über „🎓 Tour“ ein- oder ausschalten – und über „📖 Begriffe“ jedes Fachwort nachschlagen.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'cr2-sym',
    badge: 'Symmetrisch',
    title: 'Schritt 1: Ein gemeinsamer Schlüssel (Cäsar, XOR & AES)',
    targetSelector: '#crypto-stage',
    explanation:
      'Bei der symmetrischen Verschlüsselung nutzen Senderin Alice und Empfänger Bob exakt denselben Schlüssel – wie ein Vorhängeschloss mit zwei gleichen Schlüsseln. Du siehst sofort, warum einfache Verfahren wie Cäsar in Sekunden geknackt sind und warum selbst starkes AES im unsicheren ECB-Modus Muster verrät, die erst im CBC-Modus verschwinden!',
    whyItMatters:
      'Symmetrische Verschlüsselung (AES) ist blitzschnell, hat aber ein Problem: Wie übergibt man den geheimen Schlüssel sicher über das Internet?',
    demoKey: 'demo_aes',
    demoLabel: '▶ Live vorführen: AES ECB vs. CBC zeigen',
  },
  {
    id: 'cr3-asym',
    badge: 'Asymmetrisch',
    title: 'Schritt 2: Der Briefkasten-Trick (RSA) & Farbmischen (Diffie-Hellman)',
    targetSelector: '#crypto-stage',
    explanation:
      'Ein Briefkasten löst das Schlüssel-Problem genial: Jeder kennt deinen öffentlichen Einwurf-Schlitz (Public Key) und kann dir eine Nachricht verschließen – aber NUR DU besitzt den geheimen Briefkasten-Schlüssel (Private Key) zum Öffnen! Unten mischst du zudem per Diffie-Hellman vor den Augen von Spion Eve ein gemeinsames Geheimnis aus Farben und Zahlen.',
    whyItMatters:
      'Asymmetrische Verfahren (RSA & Diffie-Hellman) ermöglichen sichere Kommunikation selbst mit völlig fremden Servern im Internet.',
    demoKey: 'demo_asym',
    demoLabel: '▶ Live vorführen: RSA & Diffie-Hellman öffnen',
  },
  {
    id: 'cr4-hash',
    badge: 'Hashing',
    title: 'Schritt 3: Der Smoothie-Mixer (SHA-256), Lawineneffekt & Salt',
    targetSelector: '#crypto-stage',
    explanation:
      'Eine Hash-Funktion ist wie ein Mixer: Aus einem Apfel entsteht ein eindeutiger Smoothie (Fingerabdruck), aber man kann ihn niemals wieder zurückverwandeln! Änderst du nur einen einzigen Buchstaben, kippt rund die Hälfte aller Bits (Lawineneffekt). Mit einer zufälligen Prise „Salt“ bleiben Passwörter sogar gegen vorberechnete Wörterbücher (Rainbow Tables) geschützt.',
    whyItMatters:
      'Deshalb speichern sichere Systeme niemals Klartext-Passwörter, sondern ausschließlich gesalzene Passwort-Hashes.',
    demoKey: 'demo_hash',
    demoLabel: '▶ Live vorführen: Lawineneffekt & Salt testen',
  },
  {
    id: 'cr5-sign',
    badge: 'Signatur',
    title: 'Schritt 4: Das digitale Wachssiegel (Signatur & Zertifikat)',
    targetSelector: '#crypto-stage',
    explanation:
      'Woher weiß die Bank, dass eine Überweisung wirklich von dir stammt und unterwegs nicht verändert wurde? Beim Signieren drehen wir RSA um: Alice unterschreibt den Hash mit ihrem geheimen Private Key, und Bob prüft das Siegel mit Alice’ öffentlichem Public Key. Verändert Angreifer Mallory unterwegs auch nur 1 Euro, schlägt die Prüfung sofort Alarm!',
    whyItMatters:
      'Digitale Signaturen garantieren Authentizität (echter Absender) und Integrität (unveränderter Inhalt).',
    demoKey: 'demo_sign',
    demoLabel: '▶ Live vorführen: Signatur & Mallory-Angriff zeigen',
  },
  {
    id: 'cr6-tls',
    badge: 'HTTPS / TLS',
    title: 'Schritt 5: Das Beste aus beiden Welten (HTTPS/TLS) & 10 Quests!',
    targetSelector: '#crypto-stage',
    explanation:
      'Im echten Internet verbindet HTTPS (TLS) alle Bausteine zu einem hybriden System: Zuerst prüft dein Browser das Server-Zertifikat, dann vereinbaren beide über asymmetrische Krypto einen geheimen Sitzungsschlüssel – und danach rasen alle Daten schnell und sicher per AES durch den Tunnel! Unten rechts warten 10 Praxis-Quests und oben im Tab „📚 Theorie & Medien“ deine Lernunterlagen.',
    whyItMatters:
      'Wer diese 5 Bausteine einmal durchgeklickt hat, versteht sowohl IT-Sicherheit im Alltag als auch jede IHK-Krypto-Aufgabe.',
    demoKey: 'demo_tls',
    demoLabel: '▶ Live vorführen: TLS-Handshake starten',
  },
];

export const CRYPTO_GLOSSARY = [
  {
    id: 'symmetric',
    term: 'Symmetrische Verschlüsselung',
    badge: '1 Schlüssel',
    simple: 'Sender und Empfänger benutzen exakt denselben geheimen Schlüssel zum Ver- und Entschlüsseln (z. B. AES-256). Sehr schnell, aber der Schlüssel muss erst sicher übergeben werden.',
    analogy: 'Ein normales Vorhängeschloss mit zwei identischen Schlüsseln für dich und deinen Freund.',
    inApp: 'Tab 1: Cäsar, XOR & AES-Blockmodi (ECB vs. CBC).',
  },
  {
    id: 'asymmetric',
    term: 'Asymmetrische Verschlüsselung',
    badge: 'Schlüsselpaar',
    simple: 'Jeder besitzt ein Paar aus Public Key (öffentlich) und Private Key (streng geheim). Was mit dem Public Key verschlossen wird, öffnet nur der passende Private Key (z. B. RSA).',
    analogy: 'Ein Briefkasten: Jeder kann oben Briefe einwerfen (Public Key), aber nur der Besitzer hat den Schlüssel zum Öffnen (Private Key).',
    inApp: 'Tab 2: Echte Mini-RSA-Rechnung mit Primzahlen p und q.',
  },
  {
    id: 'ecb_cbc',
    term: 'AES Modi: ECB vs. CBC (+ IV)',
    badge: 'Pinguin-Effekt',
    simple: 'Im unsicheren ECB-Modus werden gleiche Datenblöcke immer gleich verschlüsselt – Muster bleiben erkennbar! Im CBC-Modus wird jeder Block mit dem vorherigen und einem Zufalls-Startwert (IV) vermischt.',
    analogy: 'Stempel-Tarnung (man erkennt noch die Form) vs. kompletter Konfetti-Mixer.',
    inApp: 'Tab 1 → Schalte zwischen ECB und CBC um und sieh den Smiley verschwinden!',
  },
  {
    id: 'dh',
    term: 'Diffie-Hellman-Schlüsselaustausch',
    badge: 'Farbmischen',
    simple: 'Zwei Personen erzeugen über eine abgehörte Leitung gemeinsam denselben geheimen Schlüssel, ohne ihn je direkt zu senden.',
    analogy: 'Öffentliches Gelb + eigene Geheimfarbe mischen → Mischfarben tauschen → beide erhalten dasselbe geheime Braun!',
    inApp: 'Tab 2 → Unten im Diffie-Hellman-Farblabor.',
  },
  {
    id: 'hash',
    term: 'Hash-Funktion (z. B. SHA-256)',
    badge: 'Smoothie-Mixer',
    simple: 'Eine Einweg-Funktion: Macht aus beliebig großen Daten einen eindeutigen digitalen Fingerabdruck fester Länge (bei SHA-256 immer 64 Hex-Zeichen = 256 Bit). Nicht umkehrbar!',
    analogy: 'Aus einem Apfel wird Apfel-Smoothie – aber aus dem Smoothie nie wieder ein Apfel.',
    inApp: 'Tab 3 → Echtes SHA-256 live beim Tippen.',
  },
  {
    id: 'avalanche',
    term: 'Lawineneffekt (Avalanche Effect)',
    badge: '1 Bit → 50 %',
    simple: 'Ändert man nur ein winziges Zeichen an der Eingabe, verändert sich etwa die Hälfte aller Bits im Hash völlig unvorhersehbar.',
    analogy: 'Ein kleiner Schneeball löst eine komplette Lawine aus.',
    inApp: 'Tab 3 → Vergleiche „Hallo“ mit „hallo“.',
  },
  {
    id: 'salt',
    term: 'Salt & Rainbow Table',
    badge: 'Passwort-Schutz',
    simple: 'Eine Rainbow Table ist ein fertiges Wörterbuch aus Passwort-Hashes. Ein zufälliger „Salt“ (Zufalls-Text vor dem Passwort) macht jeden Hash einzigartig und Rainbow Tables nutzlos.',
    analogy: 'Eine geheime Prise Zufalls-Gewürz macht selbst gleiche Suppen völlig unvergleichbar.',
    inApp: 'Tab 3 → Passwort-Tresor ohne vs. mit Salt testen.',
  },
  {
    id: 'signature',
    term: 'Digitale Signatur',
    badge: 'Wachssiegel',
    simple: 'Der Absender hasht seine Nachricht und verschlüsselt den Hash mit seinem PRIVATE Key. Jeder kann die Echtheit mit dem PUBLIC Key des Absenders prüfen.',
    analogy: 'Ein fälschungssicheres Wachssiegel, das sofort bricht, wenn jemand den Brief unterwegs ändert.',
    inApp: 'Tab 4 → Signieren, Prüfen & Mallory-Manipulation testen.',
  },
  {
    id: 'ca_cert',
    term: 'Zertifikat (X.509) & CA',
    badge: 'Digitaler Ausweis',
    simple: 'Eine vertrauenswürdige Zertifizierungsstelle (Certificate Authority, CA) bestätigt per Signatur, dass ein Public Key wirklich zu einer bestimmten Domain/Person gehört – Schutz vor Man-in-the-Middle!',
    analogy: 'Der Personalausweis mit dem Stempel des Bürgeramts.',
    inApp: 'Tab 4 & Tab 5 (TLS-Handshake).',
  },
  {
    id: 'hybrid',
    term: 'Hybride Verschlüsselung (TLS / HTTPS)',
    badge: 'Kombination',
    simple: 'Kombiniert die Vorteile beider Welten: Asymmetrische Kryptografie tauscht sicher einen Sitzungsschlüssel aus, danach verschlüsselt symmetrisches AES blitzschnell die eigentlichen Daten.',
    analogy: 'Erst den Tresorschlüssel per Sicherheits-Kurier schicken, dann ganze LKW-Ladungen schnell einschließen.',
    inApp: 'Tab 5 → Schritt-für-Schritt TLS-Handshake.',
  },
  {
    id: 'cia',
    term: 'Schutzziele (CIA + Authentizität)',
    badge: 'IHK-Pflichtwissen',
    simple: 'Vertraulichkeit (nur Berechtigte lesen → Verschlüsselung), Integrität (unverändert → Hash/Signatur), Authentizität (echter Absender → Signatur/Zertifikat), Verfügbarkeit (System läuft → Backups).',
    analogy: 'Die 4 Grundregeln für sichere Briefe & Computer.',
    inApp: 'Tab 5 → Schutzziele-Check unten.',
  },
  {
    id: 'kerckhoff',
    term: 'Kerckhoffs’ Prinzip',
    badge: 'Goldene Regel',
    simple: 'Ein Verfahren muss auch dann sicher sein, wenn der Angreifer den Algorithmus genau kennt – die Sicherheit darf NUR von der Geheimhaltung des Schlüssels abhängen!',
    analogy: 'Jeder darf wissen, wie ein Tresor gebaut ist – nur die Zahlenkombination bleibt geheim.',
    inApp: 'Gilt für AES, RSA, Diffie-Hellman und SHA-256.',
  },
];

export const CIA_QUIZ_ITEMS = [
  {
    id: 'q_conf',
    question: 'Spion Eve darf eine E-Mail unterwegs nicht mitlesen können. Welches Schutzziel ist das?',
    options: ['Vertraulichkeit (Verschlüsselung)', 'Verfügbarkeit (Backup)', 'Integrität (Hash)'],
    correct: 0,
    explain: 'Vertraulichkeit bedeutet: Niemand Unbefugtes darf den Inhalt lesen – gelöst durch Verschlüsselung (z. B. AES/RSA).',
  },
  {
    id: 'q_int',
    question: 'Niemand darf unbemerkt den Betrag „10 €“ in einer Überweisung zu „9999 €“ ändern. Welches Schutzziel?',
    options: ['Vertraulichkeit', 'Integrität (Unverfälschtheit)', 'Verfügbarkeit'],
    correct: 1,
    explain: 'Integrität schützt Daten vor unbemerkter Veränderung – geprüft mit Hash (SHA-256) und Digitaler Signatur!',
  },
  {
    id: 'q_auth',
    question: 'Woher weiß dein Browser sicher, dass die Bank-Webseite echt ist und nicht von Mallory gefälscht?',
    options: ['Authentizität (Zertifikat & CA)', 'Cäsar-Verschlüsselung', 'ECB-Modus'],
    correct: 0,
    explain: 'Authentizität beweist die echte Identität – im Web über X.509-Zertifikate mit CA-Signatur!',
  },
];

export const CRYPTO_QUESTS = [
  {
    id: 'c1',
    title: 'Q1: Cäsar knacken (Brute-Force)',
    goal: 'Verschlüssele im Tab „Symmetrisch“ einen Text mit Cäsar und starte den Brute-Force-Angriff, um zu sehen, warum 25 Schlüssel viel zu wenig sind.',
    hint: 'Tab 1 → Klicke auf „💥 Brute-Force knacken (alle 25 Schlüssel)“.',
    check: (st) => st.events.has('sym:caesar_brute'),
  },
  {
    id: 'c2',
    title: 'Q2: XOR Bit-Magie erleben',
    goal: 'Berechne eine XOR-Verschlüsselung und prüfe, dass erneutes XOR mit demselben Schlüssel den Klartext 1:1 zurückholt.',
    hint: 'Tab 1 → Im XOR-Bereich Text/Schlüssel ändern oder auf „🔀 XOR neu berechnen“ klicken.',
    check: (st) => st.events.has('sym:xor_tested'),
  },
  {
    id: 'c3',
    title: 'Q3: Den AES-Smiley verschwinden lassen',
    goal: 'Vergleiche im AES-Block-Demo den unsicheren ECB-Modus (Muster sichtbar!) mit dem sicheren CBC-Modus (+ IV).',
    hint: 'Tab 1 → Klicke bei „AES Block-Modi“ einmal auf „CBC + IV (Sicher)“.',
    check: (st) => st.events.has('sym:aes_cbc'),
  },
  {
    id: 'c4',
    title: 'Q4: Mini-RSA Briefkasten (Public → Private)',
    goal: 'Verschlüssele im Tab „Asymmetrisch“ eine Zahl mit Bobs Public Key (e, n) und entschlüssele sie mit seinem Private Key (d, n).',
    hint: 'Tab 2 → Klicke erst auf „🔒 Mit Public Key verschlüsseln“ und dann auf „🔓 Mit Private Key entschlüsseln“.',
    check: (st) => st.events.has('asym:rsa_enc') && st.events.has('asym:rsa_dec'),
  },
  {
    id: 'c5',
    title: 'Q5: Diffie-Hellman Farben mischen',
    goal: 'Ändere im Diffie-Hellman-Labor eine Geheimzahl (a oder b) und beobachte, dass Alice & Bob denselben geheimen Schlüssel K erhalten.',
    hint: 'Tab 2 → Ändere unten Alice’ Geheimzahl a oder Bobs Geheimzahl b und klicke „🎨 Neu mischen“.',
    check: (st) => st.events.has('asym:dh_mixed'),
  },
  {
    id: 'c6',
    title: 'Q6: SHA-256 Lawineneffekt auslösen',
    goal: 'Ändere im Tab „Hashing“ nur 1 Zeichen in Text B und sieh live, wie ~50 % aller Hash-Bits umspringen!',
    hint: 'Tab 3 → Tippe im zweiten Eingabefeld (Text B) ein einziges Zeichen anders (z. B. „Hallo!“ statt „Hallo“).',
    check: (st) => st.events.has('hash:avalanche_seen'),
  },
  {
    id: 'c7',
    title: 'Q7: Rainbow Table mit Salt besiegen',
    goal: 'Teste das schwache Passwort „geheim123“ erst OHNE Salt (geknackt!) und schütze es dann mit einem zufälligen Salt.',
    hint: 'Tab 3 → Klicke erst „⚠️ Ohne Salt prüfen“ und danach „🧂 Mit Zufalls-Salt schützen“.',
    check: (st) => st.events.has('hash:rainbow_cracked') && st.events.has('hash:salt_protected'),
  },
  {
    id: 'c8',
    title: 'Q8: Mallory bei der Manipulation erwischen!',
    goal: 'Signiere im Tab „Signatur“ einen Brief mit Alice’ Private Key, prüfe ihn als echt und lass Mallory den Text fälschen → Alarm!',
    hint: 'Tab 4 → Erst „✍️ Signieren & Prüfen“, dann „🕵️ Mallory fälscht Betrag!“ klicken.',
    check: (st) => st.events.has('sign:valid_seen') && st.events.has('sign:tamper_caught'),
  },
  {
    id: 'c9',
    title: 'Q9: HTTPS / TLS-Handshake durchlaufen',
    goal: 'Spiele im Tab „HTTPS / TLS“ alle 5 Schritte des hybriden Handshakes bis zum schnellen AES-Tunnel durch.',
    hint: 'Tab 5 → Klicke „Weiter ▶“ bis Schritt 5 („Schneller AES-Datentunnel“).',
    check: (st) => st.events.has('tls:handshake_done'),
  },
  {
    id: 'c10',
    title: 'Q10: IHK-Schutzziele (CIA) meistern',
    goal: 'Beantworte im Tab „HTTPS / TLS“ alle 3 Schutzziele-Fragen (Vertraulichkeit, Integrität, Authentizität) richtig!',
    hint: 'Tab 5 → Scrolle nach unten zum „🎯 IHK-Schutzziele-Check“ und wähle die richtigen Antworten.',
    check: (st) => st.ciaCorrect.size >= 3,
  },
];
