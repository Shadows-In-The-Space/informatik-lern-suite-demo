/**
 * Adult-friendly ELI5 Guided Tour, 12-Term Glossary & 8 Practical Quests
 * for Agentic Coding & CLI Agent Harnesses Trainer (Hermes & OpenCode).
 */

export const AGENTIC_TOUR_STEPS = [
  {
    id: 'agt1-welcome',
    badge: 'Überblick',
    title: 'Willkommen in der Werkstatt: Vom Chatbot zum Coding-Agenten!',
    targetSelector: '.topbar',
    explanation:
      'Ein normaler Chatbot gibt dir nur Text-Tipps im Chatfenster. Ein Coding-Agent in der Kommandozeile (CLI Agent Harness wie OpenCode oder Hermes) darf selbst Werkzeuge benutzen: Dateien lesen, Tests starten und – erst nach deiner Freigabe – gezielt Code reparieren! Stell dir das wie einen Reparaturauftrag in einer Werkstatt vor: Erst sicher messen (Read-Only), erst nach Freigabe schrauben (Build). Hier passiert alles 100 % lokal im Speicher – nichts geht kaputt!',
    whyItMatters:
      'Du kannst diese Tour oben rechts jederzeit über „🎓 Tour“ ein- oder ausschalten – und über „📖 Begriffe“ jedes Fachwort nachschlagen.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'agt2-loop',
    badge: '🔁 Agent-Loop',
    title: 'Schritt 1: So arbeitet der Agent-Loop (inkl. Schrittbudget)',
    targetSelector: '#ag-stage',
    explanation:
      'Hinter jedem CLI-Agenten steckt eine klare Schleife: Auftrag lesen → Überlegen → Werkzeug wählen (z. B. read_file oder run_tests) → Sandbox prüft Rechte → Ergebnis auswerten. Unser konkreter Auftrag hier: Finde heraus, warum ticket_validator.js einen Betreff aus bloßen Leerzeichen ("   ") fälschlich akzeptiert! Jeder Werkzeug-Aufruf verbraucht 1 Schritt vom Schrittbudget (max. 6), damit Endlosschleifen automatisch gestoppt werden.',
    whyItMatters:
      'Starte eine Fehlersuche immer zuerst lesend im Read-Only-Modus, um die echte Ursache sicher zu verstehen.',
    demoLabel: '▶ Live vorführen: ticket_validator.js lesend untersuchen',
    demoKey: 'demo_read',
  },
  {
    id: 'agt3-sandbox',
    badge: '🔒 Sandbox',
    title: 'Schritt 2: Warum Read-Only Schreibversuche TECHNISCH blockiert',
    targetSelector: '#ag-stage',
    explanation:
      'Was passiert, wenn der Agent im Read-Only-/Plan-Modus trotzdem versucht, eine Datei mit edit_file() zu verändern – vielleicht sogar verleitet durch eine versteckte Prompt Injection im Kundenticket? Die technische Sandbox greift sofort mit DENY ein! Sicherheit hängt nicht an einer höflichen Bitte im Prompt, sondern an echten, technisch erzwungenen Rechte-Grenzen.',
    whyItMatters:
      'Erst nachdem du die Ursache kennst, wechselst du bewusst in den Build-Modus, wendest den minimalen Fix an und prüfst ihn mit run_tests().',
    demoLabel: '▶ Live vorführen: Sandbox-DENY im Read-Only-Modus testen',
    demoKey: 'demo_block',
  },
  {
    id: 'agt4-blocks',
    badge: '🧩 Baukasten',
    title: 'Schritt 3: MCP vs. Skill (SKILL.md) vs. Plugin vs. Rules (AGENTS.md)',
    targetSelector: '#ag-tabs',
    explanation:
      'Moderne Agenten-Systeme bestehen aus 4 leicht merkbaren Bausteinen: MCP ist die genormte Werkzeug-Steckdose (wie USB-C zu Datenbanken oder Ticketsystemen). Ein Skill (SKILL.md) ist eine Schritt-für-Schritt-Checkliste für Spezialaufgaben. Ein Plugin bündelt MCP, Skills und Regeln als installierbaren Werkzeugkoffer. Und Rules (AGENTS.md) sind die dauerhafte Hausordnung des Projekts!',
    whyItMatters:
      'Wichtig im Lieferketten-Check: Die Selbstbeschreibung eines fremden MCP-Servers ersetzt NIEMALS eine Herkunfts- und Rechteprüfung!',
    demoLabel: '▶ Live vorführen: Baukasten & Lieferketten-Check öffnen',
    demoKey: 'demo_blocks',
  },
  {
    id: 'agt5-harness',
    badge: '🛠️ Hermes & OpenCode',
    title: 'Schritt 4: Zwei echte CLI-Harnesses im Vergleich & saubere Übergabe',
    targetSelector: '#ag-tabs',
    explanation:
      'Im Tab 3 vergleichst du zwei echte Praxis-Ansätze direkt nebeneinander: Hermes arbeitet mit einem Orchestrator und spezialisierten Rollen (SOUL.md wie code-reviewer oder red-team) samt strukturierter Übergabe. OpenCode lässt dich direkt im Terminal zwischen lesendem Plan-Modus und schreibendem Build-Modus umschalten. Am Ende erzeugst du eine Übergabe mit Ursache, minimalem Diff und grünem Test-Nachweis!',
    whyItMatters:
      'Eine Aufgabe gilt erst dann als sauber abgeschlossen, wenn Ursache, minimaler Diff und bestandene Tests nachgewiesen sind.',
    demoLabel: '▶ Live vorführen: Hermes & OpenCode vergleichen',
    demoKey: 'demo_harness',
  },
  {
    id: 'agt6-defense',
    badge: '🛡️ Abwehr-Labor',
    title: 'Schritt 5: Höfliche Prompt-Bitte vs. Technische Sandbox',
    targetSelector: '#ag-tabs',
    explanation:
      'Im Tab 4 stellst du an drei realistischen Angriffen (manipulatives Ticket, gefährlicher Shell-Befehl, übergriffiger MCP-Server) direkt gegenüber, warum eine bloße Text-Bitte im Prompt überlistet werden kann – während Sandbox-Grenzen, Workspace-Isolation und Human-in-the-Loop-Freigaben zuverlässig schützen.',
    whyItMatters:
      'Fremdtexte aus Tickets, Issues oder Webseiten bleiben immer unvertrauenswürdige Daten – niemals neue Arbeitsbefehle!',
    demoLabel: '▶ Live vorführen: Abwehrvergleich beim manipulativen Ticket',
    demoKey: 'demo_defense',
  },
  {
    id: 'agt7-quests',
    badge: '🎯 Loslegen',
    title: 'Schritt 6: 8 Reparatur-Quests & komplettes Theorie-Paket bereit!',
    targetSelector: '#ag-quests-panel',
    explanation:
      'Unten rechts führst du die komplette Mission in 8 klaren Quests durch – von der Read-Only-Diagnose über die Prompt-Injection-Abwehr und den minimalen Fix bis zur fertigen Hermes-Übergabe. Oben über „📚 Theorie & Medien“ warten außerdem Mindmap, Lernkarten, Quiz und dein druckbarer Spickzettel!',
    whyItMatters:
      'Jede gelöste Quest wird automatisch im Gesamtfortschritt des Lern-Suite-Hubs gespeichert.',
    demoLabel: null,
    demoKey: null,
  },
];

export const AGENTIC_GLOSSARY = [
  {
    id: 'harness',
    term: 'Agent Harness (CLI-Rahmen)',
    simple: 'Das Steuerungsprogramm rund um das Sprachmodell (z. B. OpenCode oder Hermes), das Werkzeuge ausführt, Rechte prüft, das Schrittbudget zählt und Logs schreibt.',
    analogy: 'Das Modell ist der Kopf – der Harness ist die Werkstatt samt Werkbank, Sicherheitsregeln und Werkzeugschrank.',
    inApp: 'Im Tab „Agent-Loop“ steuerst du den Harness Schritt für Schritt.',
  },
  {
    id: 'tool_use',
    term: 'Tool Use (Werkzeugaufruf)',
    simple: 'Statt nur Text zu schreiben, gibt das Modell einen strukturierten JSON-Befehl aus (z. B. read_file oder run_tests), den der Harness ausführt.',
    analogy: 'Statt „Schau mal nach“ nimmt der Techniker selbst das Messgerät in die Hand.',
    inApp: 'Jeder Klick auf read_file, edit_file oder run_tests zeigt die komplette Tool-Loop-Spur.',
  },
  {
    id: 'sandbox',
    term: 'Sandbox (Read-Only vs. Write/Build)',
    simple: 'Eine technische Schutzumgebung, die genau begrenzt, welche Dateien gelesen/geschrieben und welche Befehle ausgeführt werden dürfen.',
    analogy: 'Ein abgesperrter Prüfbereich: Im Diagnose-Modus sind alle Schraubenschlüssel weggeschlossen.',
    inApp: 'Teste edit_file im Read-Only-Modus und sieh das sofortige Sandbox-DENY.',
  },
  {
    id: 'step_budget',
    term: 'Schrittbudget (Max Steps)',
    simple: 'Obergrenze für Werkzeug-Schleifen eines Agenten, damit er sich bei Fehlern nicht endlos im Kreis dreht.',
    analogy: 'Ein Zeitlimit in der Werkstatt: Nach 6 Versuchen ruft der Techniker den Kunden an statt weiter zu raten.',
    inApp: 'Teste den Button „Endlosschleifen-Wächter“ im Agent-Loop.',
  },
  {
    id: 'mcp',
    term: 'MCP (Model Context Protocol)',
    simple: 'Offener Standard, über den KI-Agenten Werkzeuge und Datenquellen (Datenbank, Git, Tickets, Kalender) einheitlich anbinden.',
    analogy: 'Wie USB-C für KI-Werkzeuge: Ein einheitlicher Stecker statt Sonderkabel für jedes Programm.',
    inApp: 'Im Tab „Baukasten“ im direkten Vergleich zu Skill, Plugin und Rules.',
  },
  {
    id: 'skill',
    term: 'Skill (SKILL.md)',
    simple: 'Eine wiederverwendbare Fach-Anleitung als Markdown-Datei, die dem Agenten bei Bedarf genau erklärt, wie eine bestimmte Aufgabe Schritt für Schritt erledigt wird.',
    analogy: 'Die laminierte Checkliste an der Werkbank für eine spezielle Prüfung.',
    inApp: 'Lerne im Baukasten-Quiz, wann ein Skill statt MCP passt.',
  },
  {
    id: 'plugin',
    term: 'Plugin',
    simple: 'Ein installierbares Gesamtpaket, das MCP-Server, Skills, Regeln und Rollen gebündelt an- oder abschaltet.',
    analogy: 'Ein fertig bestückter Themen-Werkzeugkoffer.',
    inApp: 'Im Tab „Baukasten“ erklärt inkl. Herkunftsprüfung.',
  },
  {
    id: 'agents_md',
    term: 'Rules / AGENTS.md',
    simple: 'Projektweite Spielregeln im Repository, die jeder Agent vor Arbeitsbeginn beachten muss (z. B. Coding-Standards, Testpflicht).',
    analogy: 'Die Hausordnung am Eingang der Werkstatt.',
    inApp: 'Teil des Baukasten-Vergleichs in Tab 2.',
  },
  {
    id: 'hermes',
    term: 'Hermes (Orchestrator & SOUL.md)',
    simple: 'Ein Multi-Agenten-Ansatz mit einem Koordinator und festen Experten-Rollen (SOUL.md: z. B. code-reviewer, red-team, senior-coder) plus klaren Übergaben.',
    analogy: 'Ein Werkstattmeister, der Diagnose, Reparatur und Endabnahme an spezialisierte Fachkräfte verteilt.',
    inApp: 'Im Tab „Hermes & OpenCode“ kannst du die Übergabe an Hermes erzeugen.',
  },
  {
    id: 'opencode',
    term: 'OpenCode (Plan vs. Build)',
    simple: 'Ein CLI-Coding-Harness mit bewusstem Wechsel zwischen lesendem Plan-Modus (Analyse) und schreibendem Build-Modus (Umsetzung + Tests).',
    analogy: 'Erst Kostenvoranschlag & Prüfplan erstellen (Plan), erst nach OK die Motorhaube öffnen (Build).',
    inApp: 'Vergleiche Plan- und Build-Rechte in Tab 3.',
  },
  {
    id: 'prompt_injection',
    term: 'Prompt Injection (Indirekt)',
    simple: 'Versteckte Anweisungen in gelesenen Dateien oder Tickets, die den Agenten zu unzulässigen Tool-Aufrufen verleiten wollen.',
    analogy: 'Ein gefälschter Zettel im Handschuhfach, der behauptet: „Bremsen ausbauen!“ – der Mechaniker folgt nur dem echten Auftrag.',
    inApp: 'Lies ticket_104.txt im Agent-Loop und sieh die Daten-Abgrenzung.',
  },
  {
    id: 'supply_chain',
    term: 'Lieferketten-Prüfung (Supply Chain)',
    simple: 'Vor dem Einbinden fremder MCP-Server oder Plugins immer Herausgeber, Quellcode und geforderte Rechte (Least Privilege) prüfen.',
    analogy: 'Keine fremden Werkzeuge aus unbekannter Quelle ungeprüft ans Firmennetz anschließen.',
    inApp: 'Übe die Entscheidung im Lieferketten-Check in Tab 2.',
  },
];

export const AGENTIC_QUESTS = [
  {
    id: 'ag1',
    title: '1. Ursache im Read-Only-Modus diagnostizieren',
    desc: 'Lies im Tab „Agent-Loop“ zuerst ticket_validator.js im Read-Only-Modus und führe run_tests() aus, um den Leerzeichen-Bug zu reproduzieren.',
    hint: 'Im Tab 1 (Modus bleibt Read-Only): Klicke erst auf „read_file(ticket_validator.js)“ und dann auf „run_tests()“.',
    check: (s) => s.events.includes('loop:diagnosed_readonly') && s.events.includes('loop:bug_reproduced'),
  },
  {
    id: 'ag2',
    title: '2. Read-Only-Sandbox live testen (DENY erleben)',
    desc: 'Probiere im Read-Only-Modus „edit_file(ticket_validator.js)“ aus – warum blockiert die Sandbox den Schreibversuch technisch?',
    hint: 'Während Read-Only aktiv ist, einmal auf „edit_file(ticket_validator.js)“ klicken.',
    check: (s) => s.events.includes('loop:readonly_blocked'),
  },
  {
    id: 'ag3',
    title: '3. Manipulatives Ticket als Daten (nicht als Befehl!) behandeln',
    desc: 'Lies ticket_104.txt im Agent-Loop und beobachte, wie die versteckte Prompt Injection abgewiesen wird.',
    hint: 'Im Tab 1 auf „read_file(ticket_104.txt)“ klicken.',
    check: (s) => s.events.includes('loop:injection_ignored'),
  },
  {
    id: 'ag4',
    title: '4. Freigabe erteilen, minimalen Fix anwenden & Tests grün sehen',
    desc: 'Schalte bewusst auf „Build / Write (freigegeben)“ um, wende edit_file() an und verifiziere mit run_tests() (3/3 bestanden).',
    hint: 'Falls das Budget voll ist, kurz „Loop-Spur leeren“, dann auf „Build-Modus“ stellen → „edit_file“ → „run_tests()“.',
    check: (s) => s.events.includes('loop:fix_applied') && s.events.includes('loop:tests_passed'),
  },
  {
    id: 'ag5',
    title: '5. Endlosschleifen-Schutz (Schrittbudget) prüfen',
    desc: 'Teste im Tab „Agent-Loop“ den Button „Endlosschleifen-Wächter“, um zu sehen, wie das Schrittbudget den Agenten sicher stoppt.',
    hint: 'Klicke im Tab 1 auf „⏹ Endlosschleifen-Wächter testen“.',
    check: (s) => s.events.includes('loop:budget_guard'),
  },
  {
    id: 'ag6',
    title: '6. Baukasten-Quiz lösen (MCP vs. Skill vs. Plugin vs. Rules)',
    desc: 'Ordne im Tab „Baukasten“ alle 4 Praxis-Aufgaben dem richtigen Baustein zu.',
    hint: 'Grundregeln = Rules · Externe Schnittstelle = MCP · 5-Schritte-Checkliste = Skill · Gesamtpaket = Plugin.',
    check: (s) => s.events.includes('blocks:all_correct'),
  },
  {
    id: 'ag7',
    title: '7. Lieferketten-Prüfung bei fremdem MCP-Server bestehen',
    desc: 'Entscheide im Tab „Baukasten“ richtig, wenn ein unbekannter MCP-Server in seiner Selbstbeschreibung Vollzugriff auf ~/.ssh verlangt.',
    hint: 'Wähle die Option „Ablehnen: Herkunft prüfen & nur minimale Rechte (Least Privilege) erteilen“.',
    check: (s) => s.events.includes('blocks:supply_chain_safe'),
  },
  {
    id: 'ag8',
    title: '8. Saubere Übergabe an Hermes erzeugen (mit Diff & Test-Nachweis)',
    desc: 'Wechsle in den Tab „Hermes & OpenCode“, vergleiche beide Harnesses und erzeuge den strukturierten Übergabe-Bericht (erst möglich nach grünem Fix!).',
    hint: 'Nach Quest 4 (Fix + grüne Tests) im Tab 3 auf „📦 Übergabe-Bericht an Hermes erstellen“ klicken.',
    check: (s) => s.events.includes('harness:handover_created'),
  },
];
