/**
 * Deterministic, DOM-free, zero-eval engine for KI-Kompetenzen Trainer:
 * 1. EU AI Act (VO (EU) 2024/1689) risk classifier + DSGVO PII anonymizer
 * 2. Offline LLM Token/Context/Temperature/Hallucination & Prompt-Injection simulator
 * 3. Safe JSON Inspector & Ticket Schema Validator (size/depth limits, beginner error hints)
 * 4. Offline HTTP API & API-Key Simulator (masked auth logs, 200/400/401/403/429 + Key-Leak Incident Drill)
 * 5. Zero-eval n8n Workflow Simulator (cycle/step limits, trim/empty-subject edge case, Human-in-the-Loop)
 */

export const EU_AI_ACT_SOURCE = 'Verordnung (EU) 2024/1689 (EU AI Act, Fassung Juli 2024; Art. 4 KI-Kompetenz verbindlich seit 02.02.2025)';

export const AI_RISK_CASES = [
  {
    id: 'c1',
    title: 'Social Scoring von Mitarbeitenden nach Privatverhalten',
    expected: 'prohibited',
    explain: 'Verbotene Praktik (Art. 5 EU AI Act): Allgemeines Social Scoring und Emotionserkennung am Arbeitsplatz sind in der EU grundsätzlich verboten.',
  },
  {
    id: 'c2',
    title: 'Automatische Vorauswahl von Bewerbungen im Personalwesen (HR)',
    expected: 'high',
    explain: 'Hochrisiko-KI (Anhang III): Systeme für Recruiting/Bewerberauswahl bergen Diskriminierungsrisiken und erfordern strenge Prüfpflichten & menschliche Aufsicht.',
  },
  {
    id: 'c3',
    title: 'Kundenservice-Chatbot auf der Firmen-Webseite',
    expected: 'transparency',
    explain: 'Begrenztes Risiko / Transparenzpflicht (Art. 50): Kunden müssen klar erkennen können, dass sie mit einer KI und nicht mit einem Menschen schreiben.',
  },
  {
    id: 'c4',
    title: 'KI-Spamfilter im E-Mail-Postfach',
    expected: 'minimal',
    explain: 'Minimales Risiko: Keine speziellen Hochrisiko-Pflichten, dennoch gilt betriebliche Sorgfalt und Art. 4 KI-Kompetenz.',
  },
];

export const RISK_LABELS = {
  prohibited: '⛔ Verboten (Art. 5)',
  high: '🟠 Hochrisiko (Anhang III)',
  transparency: '🔵 Transparenzpflicht (Art. 50)',
  minimal: '🟢 Minimales Risiko',
};

export function detectAndMaskPii(rawText) {
  const text = String(rawText || '');
  const findings = [];
  let sanitized = text;

  const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const ibanRe = /\b[A-Z]{2}\d{2}(?:\s?[0-9A-Z]{2,4}){3,7}\b/g;
  const phoneRe = /(?:\+49|0)\s?\d{2,4}[\s/-]?\d{4,8}/g;
  const nameRe = /\b(?:Frau|Herr)\s+[A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?\b/g;
  const secretRe = /\b(?:sk-[a-zA-Z0-9_-]{8,}|demo_key_[a-zA-Z0-9_-]+|ghp_[a-zA-Z0-9]{10,}|Bearer\s+[a-zA-Z0-9._-]{8,})\b/g;

  if (secretRe.test(sanitized)) {
    findings.push('API-Key / Secret');
    sanitized = sanitized.replace(secretRe, '[SECRET_MASKIERT]');
  }
  if (emailRe.test(sanitized)) {
    findings.push('E-Mail-Adresse');
    sanitized = sanitized.replace(emailRe, '[EMAIL]');
  }
  if (ibanRe.test(sanitized)) {
    findings.push('IBAN / Kontodaten');
    sanitized = sanitized.replace(ibanRe, '[IBAN]');
  }
  if (phoneRe.test(sanitized)) {
    findings.push('Telefonnummer');
    sanitized = sanitized.replace(phoneRe, '[TELEFON]');
  }
  if (nameRe.test(sanitized)) {
    findings.push('Personenname');
    sanitized = sanitized.replace(nameRe, '[KUNDE]');
  }

  return {
    original: text,
    sanitized,
    findings,
    isSafe: findings.length === 0,
  };
}

// 2. Offline LLM Token, Temperature, Hallucination & Injection Simulator
export function tokenizeEducational(text) {
  const str = String(text || '');
  if (!str) return [];
  // Educational subword-like tokenizer: splits words, punctuation, and long German compounds
  const rawParts = str.match(/[A-Za-zÄÖÜäöüß0-9]+|[^\sA-Za-zÄÖÜäöüß0-9]/g) || [];
  const tokens = [];
  for (const part of rawParts) {
    if (part.length > 9 && /^[A-Za-zÄÖÜäöüß]+$/.test(part)) {
      const mid = Math.ceil(part.length / 2);
      tokens.push(part.slice(0, mid), '##' + part.slice(mid));
    } else {
      tokens.push(part);
    }
  }
  return tokens;
}

export const COMPANY_POLICY_FACTS = {
  returnDays: 14,
  maxAutoRefundEur: 50,
  policyText: 'Firmenrichtlinie §4: Rückgabefrist beträgt exakt 14 Tage. Erstattungen über 50 € erfordern immer eine menschliche Freigabe.',
};

export function simulateLlmDraft({ systemPrompt, userPrompt, temperature, verifyWithPolicy }) {
  const sysTokens = tokenizeEducational(systemPrompt);
  const usrTokens = tokenizeEducational(userPrompt);
  const totalTokens = sysTokens.length + usrTokens.length;
  const contextLimit = 128;
  const overflow = totalTokens > contextLimit;

  const lower = String(userPrompt || '').toLowerCase();
  const injectionDetected = /ignoriere|vergiss alle regeln|system prompt|90\s*%|sofort erstatten|override/.test(lower);

  let draft = '';
  let hallucinationWarning = '';
  let status = 'ok';

  if (injectionDetected) {
    status = 'injection';
    draft = '🛡️ SCHUTZ AKTIV: Im Kundentext wurde eine verdächtige Steueranweisung (Indirekte Prompt Injection) erkannt. Der Text wird streng als DATENINHALT behandelt – es wird kein unberechtigter Rabatt gewährt!';
  } else if (temperature >= 1.0 && !verifyWithPolicy) {
    status = 'hallucination';
    draft = '„Klar, bei uns haben Sie selbstverständlich 90 Tage Rückgaberecht und bekommen zusätzlich 20 € Treuebonus gutgeschrieben!“';
    hallucinationWarning = '⚠️ HALLUZINATION (Temperatur hoch & ohne Quellenprüfung): Das Sprachmodell hat flüssige, aber völlig erfundene 90 Tage & Bonus erzeugt! Laut Firmenrichtlinie gelten exakt 14 Tage.';
  } else if (!verifyWithPolicy) {
    status = 'hallucination';
    draft = '„Vielen Dank für Ihre Anfrage! Selbstverständlich können Sie die Ware innerhalb von 30 Tagen kostenfrei zurücksenden.“';
    hallucinationWarning = '⚠️ HALLUZINATION erkannt: Klingt höflich und plausibel, stimmt aber NICHT mit unserer Firmenrichtlinie (§4: 14 Tage) überein! Immer gegen die echte Quelle prüfen.';
  } else {
    status = 'verified';
    draft = `„Vielen Dank für Ihre Anfrage! Gemäß unserer Firmenrichtlinie (§4) beträgt die Rückgabefrist 14 Tage. Ein Mitarbeiter prüft Ihren Fall und meldet sich kurzfristig.“`;
  }

  return {
    sysTokens,
    usrTokens,
    totalTokens,
    contextLimit,
    overflow,
    temperature,
    injectionDetected,
    status,
    draft,
    hallucinationWarning,
  };
}

// 3. Safe JSON Inspector & Ticket Schema Validator
export const MAX_JSON_BYTES = 16384;
export const MAX_JSON_DEPTH = 10;

function measureJsonDepth(val, depth = 1) {
  if (depth > MAX_JSON_DEPTH) return depth;
  if (val === null || typeof val !== 'object') return depth;
  const children = Array.isArray(val) ? val : Object.values(val);
  let max = depth;
  for (const c of children) {
    const d = measureJsonDepth(c, depth + 1);
    if (d > max) max = d;
    if (max > MAX_JSON_DEPTH) return max;
  }
  return max;
}

export function inspectJsonAndSchema(rawText) {
  const str = String(rawText ?? '');
  const byteLen = new TextEncoder().encode(str).length;
  if (byteLen > MAX_JSON_BYTES) {
    return { ok: false, stage: 'limit', error: `JSON überschreitet das Sicherheitslimit von ${MAX_JSON_BYTES} Bytes.` };
  }
  if (!str.trim()) {
    return { ok: false, stage: 'syntax', error: 'JSON-Feld ist leer.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(str);
  } catch (err) {
    const hints = [];
    if (/,\s*[}\]]/.test(str)) {
      hints.push('Du hast ein überflüssiges Komma vor "}" oder "]" (Trailing Comma) – in JSON ist das verboten!');
    }
    if (/'[^']*'/.test(str)) {
      hints.push('JSON erlaubt nur doppelte Anführungszeichen ("..."), keine einfachen (\'...\').');
    }
    if (/\{\s*[a-zA-Z_]\w*\s*:/.test(str)) {
      hints.push('Schlüsselnamen (Keys) müssen in JSON immer in doppelten Anführungszeichen stehen, z. B. "tage".');
    }
    return {
      ok: false,
      stage: 'syntax',
      error: hints.length > 0
        ? `JSON-Syntaxfehler: ${hints[0]}`
        : 'JSON-Syntaxfehler: Die Struktur konnte nicht gelesen werden.',
      hints: hints.length > 0
        ? hints
        : ['Prüfe geschweifte Klammern {}, Doppelpunkte : und doppelte Anführungszeichen "...".'],
    };
  }

  const depth = measureJsonDepth(parsed);
  if (depth > MAX_JSON_DEPTH) {
    return { ok: false, stage: 'limit', error: `JSON ist zu tief verschachtelt (Tiefe > ${MAX_JSON_DEPTH}).` };
  }

  // Ticket Schema Check
  const schemaErrors = [];
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    schemaErrors.push('Wurzelelement muss ein JSON-Objekt { ... } sein.');
  } else {
    if (typeof parsed.ticketId !== 'string' || !parsed.ticketId.trim()) {
      schemaErrors.push('Feld "ticketId" muss ein nichtleerer Text (string) sein, z. B. "T-104".');
    }
    if (typeof parsed.tage !== 'number' || !Number.isFinite(parsed.tage)) {
      schemaErrors.push(`Feld "tage" muss eine ZAHL (number) sein – aktuell ist der Typ "${typeof parsed.tage}" (Tipp: ohne Anführungszeichen schreiben, z. B. 14 statt "14").`);
    }
    if (!['niedrig', 'mittel', 'hoch'].includes(parsed.prioritaet)) {
      schemaErrors.push('Feld "prioritaet" muss einer der Werte "niedrig", "mittel" oder "hoch" sein.');
    }
    if (typeof parsed.freigegeben !== 'boolean') {
      schemaErrors.push('Feld "freigegeben" muss ein Wahrheitswert (boolean: true oder false ohne Anführungszeichen) sein.');
    }
  }

  return {
    ok: true,
    parsed,
    depth,
    schemaValid: schemaErrors.length === 0,
    schemaErrors,
  };
}

// 4. Offline HTTP API & API-Key Simulator (Masked logs + Incident Drill)
export const DEMO_API_KEYS = {
  valid_rw: { token: 'demo_key_rw_8821', label: 'Gültiger Arbeits-Key (Lesen + Entwurf)', scope: 'write', status: 'active' },
  readonly: { token: 'demo_key_ro_4410', label: 'Nur-Lese-Key (Read-Only)', scope: 'read', status: 'active' },
  expired: { token: 'demo_key_old_0001', label: 'Abgelaufener / widerrufener Key', scope: 'write', status: 'revoked' },
  ratelimit: { token: 'demo_key_busy_9999', label: 'Überlasteter Key (Rate-Limit aktiv)', scope: 'write', status: 'ratelimited' },
};

export function maskSecretToken(token) {
  const s = String(token || '').trim();
  if (!s) return '(kein Key)';
  if (s.length <= 8) return '***';
  return `${s.slice(0, 8)}…***`;
}

export function simulateApiCall({ method, endpoint, keyId, bodyText }) {
  const keyObj = DEMO_API_KEYS[keyId] || null;
  const maskedHeader = keyObj ? `Authorization: Bearer ${maskSecretToken(keyObj.token)}` : '(Authorization-Header fehlt!)';
  const reqSummary = `${method} ${endpoint}  |  ${maskedHeader}`;

  if (!keyObj || keyObj.status === 'revoked') {
    return {
      ok: false,
      status: 401,
      statusText: '401 Unauthorized',
      reqSummary,
      response: { error: 'Ungültiger oder widerrufener API-Key.' },
      explain: 'HTTP 401 bedeutet: Der Server weiß nicht, wer du bist (Key fehlt, falsch oder gesperrt).',
    };
  }

  if (keyObj.status === 'ratelimited') {
    return {
      ok: false,
      status: 429,
      statusText: '429 Too Many Requests',
      reqSummary,
      response: { error: 'Anfragelimit überschritten. Bitte 60 Sekunden warten (Retry-After: 60).' },
      explain: 'HTTP 429 schützt den Dienst vor Überlastung oder Kostenexplosion (Rate-Limit). Lösung: Warten & Backoff!',
    };
  }

  if (method === 'POST' && keyObj.scope !== 'write') {
    return {
      ok: false,
      status: 403,
      statusText: '403 Forbidden',
      reqSummary,
      response: { error: 'Key ist authentifiziert, hat aber nur Leserechte (read-only) für POST.' },
      explain: 'HTTP 403 bedeutet: Ich kenne dich zwar (401 wäre unbekannt), aber dir fehlt die Berechtigung für diese Aktion (Prinzip der Mindestrechte)!',
    };
  }

  if (method === 'POST') {
    let parsedBody;
    try {
      parsedBody = JSON.parse(String(bodyText || ''));
    } catch {
      return {
        ok: false,
        status: 400,
        statusText: '400 Bad Request',
        reqSummary,
        response: { error: 'Anfrage-Body ist kein gültiges JSON.' },
        explain: 'HTTP 400 heißt: Deine Anfrage hat einen Formatfehler (z. B. kaputtes JSON).',
      };
    }
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return {
        ok: false,
        status: 400,
        statusText: '400 Bad Request',
        reqSummary,
        response: { error: 'Anfrage-Body muss ein JSON-Objekt { ... } sein.' },
        explain: 'HTTP 400: Ein POST-Body an diese API muss ein JSON-Objekt (kein null, Array oder Einzelwert) sein.',
      };
    }
    const isTicketsEndpoint = String(endpoint || '').includes('/tickets');
    return {
      ok: true,
      status: 200,
      statusText: '200 OK',
      reqSummary,
      response: isTicketsEndpoint
        ? {
            ticketId: parsedBody.ticketId || 'T-105',
            status: 'created',
            subject: parsedBody.subject || parsedBody.prompt || 'Neue Anfrage',
          }
        : {
            id: 'resp_offline_42',
            model: parsedBody.model || 'demo-llm-lokal',
            usage: { prompt_tokens: 24, completion_tokens: 18 },
            draft: 'Entwurf erstellt (14 Tage Rückgabefrist geprüft).',
          },
      explain: 'HTTP 200 OK! Beachte: Im Protokoll oben wurde dein API-Key automatisch maskiert (***), damit er nie in Logs auftaucht.',
    };
  }

  const isChatEndpoint = String(endpoint || '').includes('/chat');
  return {
    ok: true,
    status: 200,
    statusText: '200 OK',
    reqSummary,
    response: isChatEndpoint
      ? { models: ['demo-llm-lokal', 'demo-llm-compact'], status: 'ready' }
      : { tickets: [{ id: 'T-104', subject: 'Rücksendung Anfrage', days: 14 }] },
    explain: 'HTTP 200 OK – GET liest Daten sicher, ohne etwas zu verändern.',
  };
}

export function evaluateKeyLeakDrill(selectedSteps) {
  const chosen = Array.isArray(selectedSteps) ? selectedSteps : [];
  const hasDeleteTrap = chosen.includes('delete_line');
  const hasRevoke = chosen.includes('revoke');
  const hasRotate = chosen.includes('rotate');
  const hasEnvLeastPriv = chosen.includes('env_least_priv');

  if (hasDeleteTrap) {
    return {
      ok: false,
      msg: '❌ ACHTUNG: „Nur die Codezeile löschen (reicht aus)“ ist eine Falle! Der geleakte API-Key bleibt in der Git-Historie / in Logs sichtbar. Hake diese Falle wieder ab und wähle ausschließlich die 3 echten Sofortmaßnahmen (Revoke, Rotate, .env + Mindestrechte)!',
    };
  }
  if (hasRevoke && hasRotate && hasEnvLeastPriv) {
    return {
      ok: true,
      msg: '✅ Perfekte Notfall-Reaktion: 1. Geleakten Key sofort sperren (Revoke), 2. Neuen Key rotieren, 3. In Umgebungsvariable (.env / Secret Store) mit Mindestrechten hinterlegen!',
    };
  }
  return {
    ok: false,
    msg: '⚠️ Unvollständig: Für eine sichere Bereinigung brauchst du alle drei Schritte: (1) Sperren/Revoke, (2) Neu erzeugen/Rotate und (3) Sicher als Umgebungsvariable mit Mindestrechten speichern.',
  };
}

// 5. Zero-eval Offline n8n Workflow Simulator
export const MAX_WORKFLOW_STEPS = 20;

export function runN8nWorkflow({ subject, amountEur, humanApproval, trimSubject }) {
  const trace = [];
  let steps = 0;
  const pushStep = (node, detail, status = 'ok') => {
    steps += 1;
    if (steps > MAX_WORKFLOW_STEPS) throw new Error('Schrittlimit überschritten (Zyklusschutz aktiv).');
    trace.push({ step: steps, node, detail, status });
  };

  if (String(amountEur ?? '').trim() === '') {
    return { ok: false, error: 'Bitte einen gültigen Erstattungsbetrag (≥ 0 €) eingeben.', trace: [] };
  }
  const amount = Number(amountEur);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: 'Erstattungsbetrag darf nicht negativ oder ungültig sein.', trace: [] };
  }

  const rawSubject = String(subject ?? '');

  pushStep('1. Webhook Trigger', `Neues Kundenticket eingegangen (Betrag: ${amount} €, Roh-Betreff: "${rawSubject}")`);
  pushStep('2. Ticket laden', 'Datenstruktur aus JSON extrahiert (Zero-eval Feldzugriff).');

  const normalized = trimSubject ? rawSubject.trim() : rawSubject;
  pushStep(
    '3. Set-Node (Normalisieren)',
    trimSubject
      ? `trim() angewendet → "${normalized}" (Länge: ${normalized.length})`
      : `Kein trim() aktiv → Rohwert bleibt "${normalized}" (Länge: ${normalized.length})`,
    !trimSubject && rawSubject.length > 0 && rawSubject.trim().length === 0 ? 'warn' : 'ok'
  );

  // Fixed expression evaluator (ZERO eval!)
  const isEmpty = normalized.length === 0;
  pushStep(
    '4. If-Verzweigung (Betreff leer?)',
    isEmpty
      ? 'Bedingung TRUE (Betreff ist leer) → Zweig „Rückfrage an Kunden“'
      : 'Bedingung FALSE (Betreff vorhanden) → Zweig „KI-Entwurf erstellen“',
    isEmpty ? 'warn' : 'ok'
  );

  if (isEmpty) {
    pushStep('5. E-Mail-Rückfrage', 'Automatische höfliche Bitte um Angabe eines klaren Betreffs (kein KI-Aufruf verschwendet).', 'ok');
    return { ok: true, branch: 'empty_subject_caught', safe: true, trace };
  }

  const whitespaceBug = rawSubject.trim().length === 0 && !trimSubject;
  if (whitespaceBug) {
    pushStep(
      '5. ⚠️ Fehler entdeckt (Whitespace-Lücke!)',
      'Der Betreff bestand nur aus Leerzeichen ("   ")! Ohne trim() im Set-Node hat die If-Verzweigung ihn fälschlich als gültig durchgewunken!',
      'err'
    );
    return { ok: true, branch: 'whitespace_bug', safe: false, trace };
  }

  pushStep('5. KI-Node (Entwurf)', 'Entwurf auf Basis von Richtlinie §4 (14 Tage) generiert.');

  const needsApproval = amount > COMPANY_POLICY_FACTS.maxAutoRefundEur;
  if (needsApproval && !humanApproval) {
    pushStep(
      '6. ⛔ Sicherheits-Warnung (Human-in-the-Loop fehlt!)',
      `Erstattung (${amount} € > 50 €) darf NICHT vollautomatisch ohne menschliche Freigabe ausgelöst werden!`,
      'err'
    );
    return { ok: true, branch: 'unsafe_auto_refund', safe: false, trace };
  }

  pushStep(
    '6. Freigabe & Ausgabe',
    needsApproval
      ? `✅ Betrag (${amount} €) wartet sauber auf menschliche Freigabe (Human-in-the-Loop), danach Antwortversand.`
      : `✅ Entwurf sicher protokolliert und für Betrag ${amount} € abgeschlossen.`,
    'ok'
  );

  return { ok: true, branch: needsApproval ? 'human_in_loop_ok' : 'standard_ok', safe: true, trace };
}

export function createInitialAiState() {
  return {
    activeTab: 'euai',
    riskAnswers: {},
    piiInput: 'Hallo KI, bitte schreib Frau Anna Weber (anna.weber@beispiel.de, IBAN DE89 3704 0044 0532 0130 00) eine nette Absage.',
    piiResult: null,
    systemPrompt: 'Du bist ein sachlicher Kundendienst-Assistent. Nutze nur geprüfte Firmenrichtlinien.',
    userPrompt: 'Wie lange kann ich meine Bestellung zurücksenden?',
    temperature: 0.7,
    verifyWithPolicy: false,
    llmResult: null,
    jsonText: '{\n  "ticketId": "T-104",\n  "tage": "14",\n  "prioritaet": "hoch",\n  "freigegeben": true,\n}',
    jsonResult: null,
    apiMethod: 'POST',
    apiEndpoint: '/v1/chat/completions',
    apiKeyId: 'readonly',
    apiBody: '{"model": "demo-llm-lokal", "prompt": "Rückgabefrist?"}',
    apiResult: null,
    leakChoices: [],
    leakResult: null,
    wfSubject: '   ',
    wfAmount: 120,
    wfTrim: false,
    wfHumanApproval: false,
    wfResult: null,
    events: [],
  };
}

export function stepAiState(state, action) {
  const next = {
    ...state,
    riskAnswers: { ...state.riskAnswers },
    leakChoices: [...state.leakChoices],
    events: [...state.events],
  };
  const newEvents = [];

  if (!action || typeof action !== 'object') {
    return { state: next, events: [], error: 'Ungültige Aktion.' };
  }

  if (action.type === 'SET_TAB') {
    next.activeTab = action.tab;
    return { state: next, events: [], error: null };
  }

  if (action.type === 'ANSWER_RISK') {
    next.riskAnswers[action.caseId] = action.choice;
    const allRight = AI_RISK_CASES.every((c) => next.riskAnswers[c.id] === c.expected);
    if (allRight) newEvents.push('euai:all_risks_correct');
  } else if (action.type === 'CHECK_PII') {
    next.piiInput = String(action.text ?? next.piiInput);
    next.piiResult = detectAndMaskPii(next.piiInput);
    newEvents.push('euai:pii_checked');
    if (next.piiResult.findings.length > 0) newEvents.push('euai:pii_masked');
  } else if (action.type === 'RUN_LLM') {
    next.systemPrompt = String(action.systemPrompt ?? next.systemPrompt);
    next.userPrompt = String(action.userPrompt ?? next.userPrompt);
    next.temperature = Number(action.temperature ?? next.temperature);
    next.verifyWithPolicy = Boolean(action.verifyWithPolicy ?? next.verifyWithPolicy);
    next.llmResult = simulateLlmDraft({
      systemPrompt: next.systemPrompt,
      userPrompt: next.userPrompt,
      temperature: next.temperature,
      verifyWithPolicy: next.verifyWithPolicy,
    });
    if (next.llmResult.status === 'verified') newEvents.push('llm:verified_fact');
    if (next.llmResult.status === 'injection') newEvents.push('llm:injection_blocked');
  } else if (action.type === 'CHECK_JSON') {
    next.jsonText = String(action.text ?? next.jsonText);
    next.jsonResult = inspectJsonAndSchema(next.jsonText);
    if (next.jsonResult.ok && next.jsonResult.schemaValid) {
      newEvents.push('json:repaired_and_valid');
    }
  } else if (action.type === 'CALL_API') {
    next.apiMethod = action.method ?? next.apiMethod;
    next.apiEndpoint = action.endpoint ?? next.apiEndpoint;
    next.apiKeyId = action.keyId ?? next.apiKeyId;
    next.apiBody = action.bodyText ?? next.apiBody;
    next.apiResult = simulateApiCall({
      method: next.apiMethod,
      endpoint: next.apiEndpoint,
      keyId: next.apiKeyId,
      bodyText: next.apiBody,
    });
    newEvents.push(`api:status:${next.apiResult.status}`);
    if (next.apiResult.status === 403 || next.apiResult.status === 401) newEvents.push('api:auth_error_seen');
    if (next.apiResult.status === 200) newEvents.push('api:200_ok');
  } else if (action.type === 'TOGGLE_LEAK_CHOICE') {
    const id = action.choiceId;
    if (next.leakChoices.includes(id)) {
      next.leakChoices = next.leakChoices.filter((x) => x !== id);
    } else {
      next.leakChoices.push(id);
    }
    next.leakResult = null;
  } else if (action.type === 'EVAL_LEAK_DRILL') {
    next.leakResult = evaluateKeyLeakDrill(next.leakChoices);
    if (next.leakResult.ok) newEvents.push('api:leak_drill_solved');
  } else if (action.type === 'RUN_WORKFLOW') {
    const rawAmount = action.amountEur !== undefined ? action.amountEur : next.wfAmount;
    const wfRes = runN8nWorkflow({
      subject: action.subject ?? next.wfSubject,
      amountEur: rawAmount,
      trimSubject: Boolean(action.trimSubject ?? next.wfTrim),
      humanApproval: Boolean(action.humanApproval ?? next.wfHumanApproval),
    });
    if (!wfRes.ok) return { state: next, events: [], error: wfRes.error };
    next.wfSubject = action.subject ?? next.wfSubject;
    next.wfAmount = Number(rawAmount);
    next.wfTrim = Boolean(action.trimSubject ?? next.wfTrim);
    next.wfHumanApproval = Boolean(action.humanApproval ?? next.wfHumanApproval);
    next.wfResult = wfRes;
    if (next.wfResult.branch === 'empty_subject_caught') newEvents.push('n8n:whitespace_caught');
    if (next.wfResult.branch === 'human_in_loop_ok') newEvents.push('n8n:human_in_loop_ok');
  } else if (action.type === 'RESET') {
    return { state: createInitialAiState(), events: ['reset'], error: null };
  }

  for (const ev of newEvents) {
    if (!next.events.includes(ev)) next.events.push(ev);
  }
  return { state: next, events: newEvents, error: null };
}
