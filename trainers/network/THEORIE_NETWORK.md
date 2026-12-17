# Netzwerk- & Subnetting-Spickzettel (ELI5 für Erwachsene & IHK)

## 1. Das Alltagsbild: Die Hauspost eines Betriebs
Stell dir ein Firmennetz wie ein Bürogebäude mit Hauspost vor:
- **IPv4-Adresse** = Gebäude, Flur und Zimmernummer (z. B. `192.168.10.25`)
- **Subnetzmaske / CIDR** = Trennlinie zwischen Flur (**Netzanteil**) und Zimmer (**Hostanteil**)
- **Standard-Gateway (Router)** = Versandstelle im Erdgeschoss für Briefe in fremde Gebäude
- **DNS** = Das Firmentelefonbuch (`drucker.buero.local` → `192.168.10.20`)
- **Port** = Das Klingelschild an der Wohnungstür (`443` = HTTPS, `22` = SSH, `53` = DNS)

## 2. IPv4 & CIDR kompakt
Eine IPv4-Adresse besteht aus **4 Oktetten à 8 Bit = 32 Bit**.
Die CIDR-Zahl nach dem `/` zählt die 1-Bits der Subnetzmaske von links:

| CIDR | Subnetzmaske | Host-Bits | Adressen gesamt | Nutzbare Hosts (`2^h − 2`) | Typischer Einsatz |
| :-: | :--- | :-: | :-: | :-: | :--- |
| `/24` | `255.255.255.0` | 8 | 256 | **254** | Heim- & Standard-Büronetz |
| `/25` | `255.255.255.128` | 7 | 128 | **126** | Halbes `/24`-Netz |
| `/26` | `255.255.255.192` | 6 | 64 | **62** | Abteilungsnetz (4× aus `/24`) |
| `/27` | `255.255.255.224` | 5 | 32 | **30** | Kleines Team (8× aus `/24`) |
| `/28` | `255.255.255.240` | 4 | 16 | **14** | Mini-Subnetz / Server-DMZ |
| `/30` | `255.255.255.252` | 2 | 4 | **2** | Klassischer Router-Link |
| `/31` | `255.255.255.254` | 1 | 2 | **2** *(RFC 3021)* | Moderner Punkt-zu-Punkt-Link |
| `/32` | `255.255.255.255` | 0 | 1 | **1** | Host-Route (einzelnes Gerät) |

**Warum `− 2`?**
1. **Netz-ID** (allererste Adresse, alle Host-Bits `0`) = Flurschild
2. **Broadcast** (allerletzte Adresse, alle Host-Bits `1`) = Lautsprecher-Durchsage an alle

## 3. Private Adressbereiche (RFC 1918 – nicht im Internet routbar)
- `10.0.0.0/8` (große Firmennetze)
- `172.16.0.0/12` (`172.16.x.x` bis `172.31.x.x`)
- `192.168.0.0/16` (Heim- & kleine Büronetze)

## 4. Eigenes Netz oder Standard-Gateway?
Dein PC rechnet immer zweimal bitweise **UND (`AND`)**:
1. `Eigene IP AND Maske` = eigene Netz-ID
2. `Ziel-IP AND Maske` = Ziel-Netz-ID
- **Identisch:** Direkte Zustellung im lokalen Netz (per ARP).
- **Verschieden:** Weiterleitung an das **Standard-Gateway (Router)**!

## 5. TCP vs. UDP & Wichtige Ports
- **TCP (Einschreiben):** 3-Wege-Handshake (`SYN` → `SYN-ACK` → `ACK`), zuverlässig, sortiert, sendet Verluste neu (HTTPS `443`, HTTP `80`, SSH `22`, MySQL `3306`).
- **UDP (Postkarte):** Verbindungslos, blitzschnell, kein Nachsenden (DNS `53`, Videokonferenzen, Streaming).

## 6. Firewall: First Match Wins!
Regeln werden streng **von oben nach unten** geprüft. Sobald die erste Regel passt, fällt sofort die Entscheidung (`ALLOW` oder `DENY`).
- **Goldene Regel:** Spezifische Ausnahmen (z. B. `ALLOW TCP:443`) stehen **oben**, die allgemeine Sperrregel (`DENY ANY:ANY`, Default Deny) steht **ganz unten**.
