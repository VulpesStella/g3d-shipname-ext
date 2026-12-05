# GameModels3D Schiffsmamen-Lokalisierung

[简体中文](README.md) | [繁體中文](README.zh-TW.md) | [English](README.en.md) | **Deutsch** | [Español](README.es.md) | [日本語](README.ja.md)

Stellt die offiziellen Schiffsmamen aus dem Spielclient für die Zweige World of Warships und Mir Korabley auf [gamemodels3d.com](https://gamemodels3d.com/) bereit und korrigiert falsche oder fehlende Namen der Seite.

| Vorher | Nachher |
| --- | --- |
| ![Mir-Korabley-Liste vor der Korrektur](docs/screenshots/mk-raiju-before.png) | ![Mir-Korabley-Liste nach der Korrektur](docs/screenshots/mk-raiju-after.png) |

## Funktionen

- World of Warships und der CN-Server-Zweig: ersetzt in der vereinfacht-chinesischen Oberfläche die CN-Server-Harmonisierungen japanischer und panasiatischer Schiffe (`鲸` → `大和`, `沈安` → `沈阳`).
- Mir Korabley: korrigiert Namen, die für Lesta-Schiffsindizes fälschlich aus World of Warships übernommen wurden (`Tōgasa G` → `HND Raijū`), und ergänzt Namen, die die Seite nicht übersetzt.
- Mir Korabley auf Vereinfachtem Chinesisch, Traditionellem Chinesisch, Englisch, Deutsch, Spanisch und Japanisch, abhängig von der Sprache der Seite.
- Gilt für Schiffslisten, Fahrzeugdetails, Changelog und Seitensuche; die Namen bleiben auch nach dem erneuten Rendern des 3D-Viewers korrekt.

## Installation

### Userscript

1. Tampermonkey oder Violentmonkey installieren.
2. `dist/g3d-wows-zh.user.js` in den Browser ziehen oder ein neues Skript anlegen und den Inhalt einfügen.

### Chrome-Erweiterung

1. `chrome://extensions/` öffnen und den Entwicklermodus aktivieren.
2. Auf „Entpackte Erweiterung laden“ klicken und `dist/extension/` auswählen.
3. Erfordert Chrome 111 oder neuer.

Alle Schiffsmamen sind im Skript enthalten; das Plugin sendet zur Laufzeit keine Anfragen an Dritte und benötigt nur eine erreichbare Seite gamemodels3d.com. In Festlandchina lässt es sich offline aus einer lokalen Datei installieren, ohne Chrome Web Store oder Greasy Fork.

## Unterstützte Bereiche

- Zweige: `/games/worldofwarships/`, `/games/mirkorabley/` (jeweils einschließlich `/test`-Unterzweig) sowie `/games/wows_china/`
- Die Namenssprache folgt der Oberflächensprache der Seite: World of Warships und der CN-Server-Zweig korrigieren nur in der vereinfacht-chinesischen Oberfläche die japanischen und panasiatischen Namen; Mir Korabley verwendet die passende Sprache für Vereinfachtes Chinesisch, Traditionelles Chinesisch, Englisch, Deutsch, Spanisch und Japanisch und fällt bei anderen Oberflächensprachen auf Englisch zurück
- Andere Spiele werden nicht verändert

## Bekannte Einschränkungen

- Es werden nur Schiffsmamen korrigiert; andere Daten, die aufgrund eines falschen Schiffsindex angezeigt werden (Beschreibungen, Modelle usw.), bleiben unverändert.
- Schiffe, die im mitgelieferten Datenstand fehlen, behalten den von der Seite angezeigten Namen.
- Keine Verbindung zu gamemodels3d.com, Wargaming, Lesta Studio oder LocalizedKorabli.

## Lizenz

Veröffentlicht unter [CC BY-NC-SA 4.0](LICENSE). Quellen und Namensnennung der Schiffsmamen stehen in [NOTICE.md](NOTICE.md).

## Entwicklung

Bauen, Testen und Aktualisieren der Daten: siehe [CONTRIBUTING.md](CONTRIBUTING.md).
