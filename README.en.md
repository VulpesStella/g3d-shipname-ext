# GameModels3D Ship Name Localization

[简体中文](README.md) | [繁體中文](README.zh-TW.md) | **English** | [Deutsch](README.de.md) | [Español](README.es.md) | [日本語](README.ja.md)

Provides the official game-client ship names for the World of Warships and Mir Korabley branches on [gamemodels3d.com](https://gamemodels3d.com/), fixing wrong or missing names shown by the site.

| Before | After |
| --- | --- |
| ![Mir Korabley list before the fix](docs/screenshots/mk-raiju-before.png) | ![Mir Korabley list after the fix](docs/screenshots/mk-raiju-after.png) |

## Features

- World of Warships and the CN-server branch: in the Simplified Chinese UI, replaces the CN-server harmonised names of Japanese and Pan-Asian ships (`鲸` → `大和`, `沈安` → `沈阳`).
- Mir Korabley: fixes names that were wrongly taken from World of Warships for Lesta ship indexes (`Tōgasa G` → `HND Raijū`) and fills in names the site does not translate.
- Mir Korabley names in Simplified Chinese, Traditional Chinese, English, German, Spanish and Japanese, following the site language.
- Covers ship lists, vehicle details, changelogs and site search; names stay correct after the 3D viewer re-renders.

## Installation

### Userscript

1. Install Tampermonkey or Violentmonkey.
2. Drag `dist/g3d-wows-zh.user.js` into the browser, or create a new script and paste its contents.

### Chrome extension

1. Open `chrome://extensions/` and enable Developer mode.
2. Click "Load unpacked" and select `dist/extension/`.
3. Requires Chrome 111 or newer.

All ship names are bundled with the script; the plugin makes no third-party requests at runtime and only needs gamemodels3d.com to be reachable. Users in mainland China can install it offline from a local file, without the Chrome Web Store or Greasy Fork.

## Scope

- Branches: `/games/worldofwarships/`, `/games/mirkorabley/` (including their `/test` sub-branches) and `/games/wows_china/`
- The name language follows the site UI language: World of Warships and the CN-server branch only fix Japanese and Pan-Asian names in the Simplified Chinese UI; Mir Korabley uses the matching language for Simplified Chinese, Traditional Chinese, English, German, Spanish and Japanese, and falls back to English for other UI languages
- Other games are not touched

## Known limitations

- Only ship names are fixed; other data displayed for a wrong ship index (descriptions, models and so on) is left alone.
- Ships missing from the bundled data snapshot keep the name shown by the site.
- Not affiliated with gamemodels3d.com, Wargaming, Lesta Studio or LocalizedKorabli.

## License

Released under [CC BY-NC-SA 4.0](LICENSE). See [NOTICE.md](NOTICE.md) for ship-name data sources and attribution.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing and refreshing the data.
