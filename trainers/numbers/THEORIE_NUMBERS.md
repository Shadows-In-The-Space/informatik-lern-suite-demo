# Zahlensysteme & Datengrößen – Spickzettel (ELI5 & IHK AP1)

## 1. Das Alltagsbild: Eine Lagermenge, drei Anzeigen
In einer Kiste liegen **26 Schrauben**. Egal welches Etikett darauf klebt – die Menge bleibt exakt gleich:
- **Dezimal (Basis 10):** `26` (2×10 + 6×1)
- **Binär (Basis 2):** `0001 1010` (16 + 8 + 2 = 26)
- **Hexadezimal (Basis 16):** `1A` (1×16 + 10×1 = 26)
- **Oktal (Basis 8):** `32` (3×8 + 2×1 = 26)

## 2. Die 8-Bit-Lichtschalter (1 Byte = 0 bis 255)
| Bit-Position | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **Zweierpotenz** | `2⁷` | `2⁶` | `2⁵` | `2⁴` | `2³` | `2²` | `2¹` | `2⁰` |
| **Stellenwert** | **128** | **64** | **32** | **16** | **8** | **4** | **2** | **1** |

## 3. Der 4-Bit-Trick für Hexadezimal
Immer genau **4 Bits (ein Nibble)** entsprechen exakt **1 Hex-Ziffer**:
- `0000` = `0`, `1001` = `9`, `1010` = `A` (10), `1011` = `B` (11), `1100` = `C` (12), `1101` = `D` (13), `1110` = `E` (14), `1111` = `F` (15).
- Beispiel: `1111 1111₂` = **`FF₁₆`** = **`255₁₀`**.

## 4. Bit-Logik in der Praxis
- **`AND` (UND):** Nur `1 AND 1 = 1` → Subnetzmasken (`IP AND Maske = Netz-ID`) & Linux `umask`.
- **`OR` (ODER):** Sobald eine `1` dabei ist → `1` (Flags einschalten).
- **`XOR` (Entweder-Oder):** Nur wenn beide Bits verschieden sind → `1` (Krypto-Basis: zweimal XOR stellt das Original wieder her!).
- **`NOT` (NICHT):** Dreht jedes Bit um (`0 ↔ 1`).

## 5. Zeichencodierung: ASCII vs. UTF-8
- **ASCII:** 1 Byte pro Zeichen (`A` = `65` = `0x41`). Enthält keine Umlaute.
- **UTF-8:** Abwärtskompatibel zu ASCII (`A` bleibt 1 Byte), Umlaute (`ä`, `ö`, `ü`) belegen **2 Bytes**, `€` belegt **3 Bytes**, Emojis (`🚀`) **4 Bytes**.

## 6. SI (1000er) vs. IEC (1024er) & Bit vs. Byte
- **Dezimal / SI (1000er):** `1 KB = 1.000 B`, `1 MB = 1.000 KB`, `1 GB = 1.000 MB`, `1 TB = 1.000 GB`.
- **Binär / IEC (1024er):** `1 KiB = 1.024 B`, `1 MiB = 1.024 KiB`, `1 GiB = 1.024 MiB`.
- **Festplatten-Effekt:** `1 TB` = `10¹² Byte` ÷ `1024³` ≈ **`931,32 GiB`**.
- **Übertragungszeit-Formel:** `Zeit (s) = (Dateigröße in Byte × 8) ÷ Bandbreite (Bit/s)`.
  - Beispiel: `1 KiB` bei `8 kbit/s` = `(1024 × 8 Bit) ÷ 8000 Bit/s` = **`1,024 Sekunden`**!
  - Merksatz: `100 Mbit/s ÷ 8 = 12,5 MB/s`.
