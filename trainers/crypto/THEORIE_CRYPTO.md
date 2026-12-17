# 🔐 Kryptografie-Trainer (IT-Sicherheit & IHK) – Kompletter Theorie-Teil (ELI5 bis Prüfungsreif)

**Zielgruppe:** Erwachsene Einsteiger, Umschüler & IT-Auszubildende (IHK AP1 & AP2).  
**Leitmetaphern:** **„Vorhängeschloss (Symmetrisch), Briefkasten (Asymmetrisch), Farbmischen (Diffie-Hellman), Smoothie-Mixer (Hash) & Wachssiegel (Signatur)“**

---

## 1. Die 4 Schutzziele der IT-Sicherheit (CIA + Authentizität) & Kerckhoffs’ Prinzip

1. **Vertraulichkeit (*Confidentiality*):** Nur Berechtigte dürfen Daten lesen → gelöst durch **Verschlüsselung** (AES, RSA).
2. **Integrität (*Integrity*):** Daten bleiben unverändert und Manipulation fällt sofort auf → gelöst durch **Hash (SHA-256)** & **Digitale Signatur**.
3. **Verfügbarkeit (*Availability*):** Systeme und Daten sind nutzbar, wenn sie gebraucht werden → gelöst durch **Backups, Redundanz, DDoS-Schutz**.
4. **Authentizität (*Authenticity*):** Der Absender / Server ist wirklich der, der er vorgibt zu sein → gelöst durch **Digitale Signatur & X.509-Zertifikate (CA)**.

- **Kerckhoffs’ Prinzip (Goldene Regel):** Ein Verfahren muss auch dann sicher sein, wenn der Angreifer den Algorithmus genau kennt – die Sicherheit darf **ausschließlich** von der Geheimhaltung des Schlüssels abhängen (*kein „Security by Obscurity“*!).

---

## 2. Symmetrische Verschlüsselung (1 gemeinsamer Schlüssel)

- **Alltagsbild:** Ein Vorhängeschloss mit zwei identischen Schlüsseln für Alice und Bob.
- **Klassiker & Prinzip:**
  - **Cäsar-Chiffre:** Nur 25 mögliche Schlüssel → in Sekunden per **Brute-Force** (alle durchprobieren) geknackt!
  - **XOR-Bit-Magie:** `Klartext XOR Schlüssel = Geheimtext`, und `Geheimtext XOR Schlüssel = Klartext` (umkehrbar durch doppeltes XOR).
  - **AES (Standard heute):** Sehr schnell und sicher – aber der **Blockmodus** entscheidet!
    - **ECB (Unsicher!):** Gleiche Klartext-Blöcke ergeben immer gleiche Geheimtext-Blöcke → Bildmuster („Smiley-/Pinguin-Effekt“) bleiben sichtbar!
    - **CBC + IV (Sicher!):** Jeder Block wird mit dem vorherigen Geheimtext-Block und einem zufälligen **Initialisierungsvektor (IV)** vermischt → komplettes Rauschen!
- **Nachteil symmetrischer Verfahren:** Das **Schlüsselaustausch-Problem** – wie kommt der geheime Schlüssel sicher zu Bob über eine abgehörte Leitung?

---

## 3. Asymmetrische Verschlüsselung (Briefkasten) & Diffie-Hellman (Farbmischen)

- **Asymmetrisch (z. B. RSA):** Jeder besitzt ein mathematisch gekoppeltes **Schlüsselpaar**:
  - **Public Key (Öffentlich – Briefkastenschlitz):** Jeder darf damit Nachrichten für dich verschlüsseln.
  - **Private Key (Streng geheim – Briefkastenschlüssel):** Nur du kannst damit wieder entschlüsseln!
  - *(Sicherheit von RSA beruht darauf, dass das Multiplizieren zweier großer Primzahlen `p * q = n` einfach, das Zurück-Zerlegen aber extrem schwer ist.)*
- **Diffie-Hellman-Schlüsselaustausch (Farbmischen):** Alice und Bob mischen jeweils ihre eigene Geheimfarbe mit einer öffentlichen Grundfarbe, tauschen die Mischfarben über eine abgehörte Leitung und mischen ihre Geheimfarbe erneut dazu → beide erhalten exakt dasselbe **gemeinsame Geheimnis**, das Spion Eve nicht berechnen kann!

---

## 4. Hashing (SHA-256), Lawineneffekt & Passwort-Salting

- **Hash-Funktion (Smoothie-Mixer):** Einweg-Funktion! Macht aus beliebig großen Daten einen Fingerabdruck fester Länge (bei **SHA-256** immer 256 Bit = 64 Hex-Zeichen). **Nicht umkehrbar** – ein Hash ist keine Verschlüsselung!
- **Lawineneffekt (*Avalanche Effect*):** Ändert man nur 1 Zeichen (`"Hallo"` → `"hallo"`), kippen rund **50 % aller Bits** völlig unvorhersehbar.
- **Passwörter & Salt:** Passwörter speichert man nie im Klartext – aber auch einfache Hashes sind gegen vorberechnete **Rainbow Tables** angreifbar. Ein zufälliger **Salt** pro Benutzer vor dem Hashen macht selbst identische Passwörter zu völlig unterschiedlichen Hashes!

---

## 5. Digitale Signatur, Zertifikate (X.509 / CA) & HTTPS / TLS

- **Digitale Signatur (Wachssiegel):** Hier wird RSA umgekehrt genutzt!
  1. Alice berechnet den **Hash (SHA-256)** ihrer Nachricht.
  2. Alice verschlüsselt diesen Hash mit ihrem **PRIVATE Key** (= Signatur).
  3. Bob prüft die Signatur mit Alice’ **PUBLIC Key** und vergleicht den Hash mit der empfangenen Nachricht.
  4. Manipuliert Mallory auch nur 1 Zeichen, bricht das Siegel sofort! → Beweist **Integrität + Authentizität**.
- **X.509-Zertifikat & CA (Personalausweis):** Eine vertrauenswürdige **Zertifizierungsstelle (Certificate Authority, CA)** bestätigt per Signatur, dass ein Public Key wirklich zu `meine-bank.de` gehört (Schutz vor Man-in-the-Middle!).
- **Hybride Verschlüsselung (HTTPS / TLS):** Kombiniert beide Welten: Im **TLS-Handshake** prüfen Zertifikate die Echtheit und tauschen asymmetrisch/per Diffie-Hellman einen geheimen **Sitzungsschlüssel** aus – danach laufen alle Daten blitzschnell **symmetrisch (AES)** durch den Tunnel!

---

## 6. Acht Kontrollfragen mit Sollantworten (IHK-Check)

1. **Warum ist AES im ECB-Modus unsicher?** → Gleiche Eingabeblöcke erzeugen identische Geheimtext-Blöcke, wodurch Muster (Pinguin-/Smiley-Effekt) erkennbar bleiben; CBC mit zufälligem IV verhindert das.
2. **Mit welchem Schlüssel verschlüsselt Alice eine vertrauliche Nachricht AN Bob?** → Mit **Bobs PUBLIC Key** (nur Bob kann mit seinem Private Key entschlüsseln).
3. **Mit welchem Schlüssel erstellt Alice eine Digitale Signatur?** → Mit **Alice’ eigenem PRIVATE Key** (jeder prüft sie mit Alice’ Public Key).
4. **Kann man ein Passwort aus einem SHA-256-Hash zurückrechnen?** → **Nein**, Hashing ist eine Einweg-Funktion (Smoothie-Mixer). Beim Login wird die Eingabe erneut gehasht und verglichen.
5. **Wovor schützt ein Salt beim Passwort-Hashing?** → Vor vorberechneten **Rainbow Tables** und davor, dass zwei Nutzer mit demselben Passwort denselben Hash haben.
6. **Warum nutzt HTTPS (TLS) hybride Verschlüsselung statt nur RSA?** → Asymmetrische Verfahren lösen Schlüsselaustausch und Authentifizierung, sind aber für große Datenmengen viel zu langsam; symmetrisches AES verschlüsselt den Datenstrom danach extrem schnell.
7. **Welches Schutzziel sichern Hash + Digitale Signatur gegen Mallory?** → **Integrität** (unverändert) und **Authentizität** (echter Absender).
8. **Wofür braucht man eine CA (Certificate Authority)?** → Um per signiertem X.509-Zertifikat zu bestätigen, dass ein Public Key wirklich zur genannten Domain gehört (Schutz vor Man-in-the-Middle).
