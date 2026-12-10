# GameModels3D Schiffsmamen-Lokalisierung

[简体中文](README.md) | [English](README.en.md) | **Deutsch** | [Español](README.es.md) | [日本語](README.ja.md)

Stellt die offiziellen Schiffsmamen aus dem Spielclient für den Mir-Korabley-Zweig auf [gamemodels3d.com](https://gamemodels3d.com/) bereit und korrigiert Namen, die die Seite falsch anzeigt oder nicht übersetzt.

| Vorher | Nachher |
| --- | --- |
| ![Mir-Korabley-Liste vor der Korrektur](docs/screenshots/mk-raiju-before.png) | ![Mir-Korabley-Liste nach der Korrektur](docs/screenshots/mk-raiju-after.png) |

## Funktionen

- Korrigiert Namen, die für Lesta-Schiffsindizes fälschlich aus World of Warships übernommen wurden (`Tōgasa G` → `HND Raijū`), und ergänzt Namen, die die Seite nicht übersetzt.
- Namen auf Vereinfachtem Chinesisch, Traditionellem Chinesisch, Englisch, Deutsch, Spanisch und Japanisch, abhängig von der Sprache der Seite.
- Enthält Schiffsmamen aus dem Mir Korabley Public Test (Joffre, Tonnerre, Foudre, Hijiri, Qingdi) für die Testserver-Seiten.
- Gilt für Schiffslisten, Fahrzeugdetails, Changelog und Seitensuche; die Namen bleiben auch nach dem erneuten Rendern des 3D-Viewers korrekt.

## Installation

### Userscript

1. Tampermonkey oder Violentmonkey installieren.
2. `dist/g3d-shipname.user.js` in den Browser ziehen oder ein neues Skript anlegen und den Inhalt einfügen.

### Chrome-Erweiterung

1. `chrome://extensions/` öffnen und den Entwicklermodus aktivieren.
2. Auf „Entpackte Erweiterung laden“ klicken und `dist/extension/` auswählen.
3. Erfordert Chrome 111 oder neuer.

## Unterstützter Bereich

- Zweig: `/games/mirkorabley/` (einschließlich `/test`-Unterzweig)
- Die Namenssprache folgt der Oberflächensprache der Seite; bei anderen Oberflächensprachen wird Englisch verwendet

## Hinweise

- Es werden nur Schiffsmamen korrigiert; andere Daten, die aufgrund eines falschen Schiffsindex angezeigt werden (Beschreibungen, Modelle usw.), bleiben unverändert.
- Schiffe, die im mitgelieferten Datenstand fehlen, behalten den von der Seite angezeigten Namen.
- Keine Verbindung zu gamemodels3d.com, Wargaming, Lesta Studio oder LocalizedKorabli.

## Danksagung

- Das frühere [GameModels3D-Userscript zur Schiffsmamenkorrektur](https://greasyfork.org/zh-CN/scripts/555597) von Samodeus hat das Problem aufgezeigt und die erste Referenz für die Schiffsindizes geliefert.
- [LocalizedKorabli](https://github.com/LocalizedKorabli) stellt die Schiffsmamendaten für Mir Korabley bereit.

## Lizenz

Veröffentlicht unter [CC BY-NC-SA 4.0](LICENSE). Quellen und Namensnennung der Schiffsmamen stehen in [NOTICE.md](NOTICE.md). Die Datenschutzerklärung steht in [PRIVACY.md](PRIVACY.md).

## Entwicklung

Bauen, Testen und Aktualisieren der Daten: siehe [CONTRIBUTING.md](CONTRIBUTING.md).
