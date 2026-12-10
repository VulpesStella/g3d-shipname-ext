# GameModels3D Ship Name Localization

[简体中文](README.md) | **English** | [Deutsch](README.de.md) | [Español](README.es.md) | [日本語](README.ja.md)

Provides the official game-client ship names for the Mir Korabley branch on [gamemodels3d.com](https://gamemodels3d.com/), fixing names the site shows incorrectly or does not translate.

| Before | After |
| --- | --- |
| ![Mir Korabley list before the fix](docs/screenshots/mk-raiju-before.png) | ![Mir Korabley list after the fix](docs/screenshots/mk-raiju-after.png) |

## Features

- Fixes names that were wrongly taken from World of Warships for Lesta ship indexes (`Tōgasa G` → `HND Raijū`) and fills in names the site does not translate.
- Names in Simplified Chinese, Traditional Chinese, English, German, Spanish and Japanese, following the site language.
- Includes Mir Korabley Public Test ship names (Joffre, Tonnerre, Foudre, Hijiri, Qingdi) for the test-server pages.
- Covers ship lists, vehicle details, changelogs and site search; names stay correct after the 3D viewer re-renders.

## Installation

### Userscript

1. Install Tampermonkey or Violentmonkey.
2. Drag `dist/g3d-shipname.user.js` into the browser, or create a new script and paste its contents.

### Chrome extension

1. Open `chrome://extensions/` and enable Developer mode.
2. Click "Load unpacked" and select `dist/extension/`.
3. Requires Chrome 111 or newer.

## Scope

- Branch: `/games/mirkorabley/` (including its `/test` sub-branch)
- The name language follows the site UI language; other UI languages fall back to English

## Notes

- Only ship names are fixed; other data displayed for a wrong ship index (descriptions, models and so on) is left alone.
- Ships missing from the bundled data snapshot keep the name shown by the site.
- Not affiliated with gamemodels3d.com, Wargaming, Lesta Studio or LocalizedKorabli.

## Credits

- The earlier [GameModels3D ship-name correction userscript](https://greasyfork.org/zh-CN/scripts/555597) by Samodeus identified the problem and provided the initial ship-index reference.
- [LocalizedKorabli](https://github.com/LocalizedKorabli) provides the Mir Korabley ship-name data.

## License

Released under [CC BY-NC-SA 4.0](LICENSE). See [NOTICE.md](NOTICE.md) for ship-name data sources and attribution. See [PRIVACY.md](PRIVACY.md) for the privacy policy.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing and refreshing the data.
