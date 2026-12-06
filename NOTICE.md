# NOTICE

This project combines source code with ship-name data extracted from game
clients. Only short ship names are used; no game assets, descriptions,
localization files or other copyrighted text are redistributed.

The Mir Korabley ship-name data is taken from the LocalizedKorabli
localisation projects with the permission of the LocalizedKorabli project
author, who also maintains this plugin. The per-source license notes below
document the upstream repositories; no separate permission is required for
this project's use of the data.

## Project

This project is licensed under CC BY-NC-SA 4.0, see LICENSE.
Copyright (c) 2026 g3d-shipname contributors.

## Ship-name data

### World of Warships branch

- File: `data/wows/zh-CN.json`
- Source: World of Warships (WGC worldwide client) locale package
  `WOWS.WW.PRODUCTION`, extracted with
  [OpenKorabli/gc-download](https://github.com/OpenKorabli/gc-download).
- Locale: `zh_sg` (Singapore Simplified Chinese). The regular `zh` locale of
  the same client contains the CN-server harmonised names and is deliberately
  not used.
- Content: ship names keyed by the game-internal ship index. Ship names are
  factual identifiers of in-game vehicles. The CN-server (wows_china) branch
  on gamemodels3d uses the same ship indexes, so it is fixed with the same
  data. World of Warships and its localization are © Wargaming.net. This
  project is an unofficial fan tool and is not affiliated with Wargaming.

### Mir Korabley branch

Files: `data/lesta/zh-CN.json`, `zh-TW.json`, `en.json`, `de.json`, `es.json`,
`ja.json`. Each file records its source repository, version, commit and license
in its metadata block.

Sources (all by the [LocalizedKorabli](https://github.com/LocalizedKorabli)
team, "澪刻"):

| Language | Repository | License declared by the project |
| --- | --- | --- |
| zh-CN | [Korabli-LESTA-L10N](https://github.com/LocalizedKorabli/Korabli-LESTA-L10N) | CC BY-NC-SA 4.0 |
| en | [Korabli-LESTA-I18N](https://github.com/LocalizedKorabli/Korabli-LESTA-I18N) | CC BY-NC-SA 4.0 |
| es | [Korabli-I18n-ES](https://github.com/LocalizedKorabli/Korabli-I18n-ES) | CC BY-NC-SA 4.0 |
| zh-TW | [Korabli-L10n-CHT](https://github.com/LocalizedKorabli/Korabli-L10n-CHT) | All rights reserved (LICENSE file) |
| de | [Korabli-I18N-DE](https://github.com/LocalizedKorabli/Korabli-I18N-DE) | No license file in the repository |
| ja | [Korabli-I18N-JA](https://github.com/LocalizedKorabli/Korabli-I18N-JA) | No license file in the repository |

The data extracted from these projects is limited to the short in-game ship
names (the game's own vehicle identifiers in each language). Mir Korabley and
its localization are © Lesta Studio. For the projects licensed under CC BY-NC-SA 4.0, the extracted name data is
used and redistributed under the same license (non-commercial, attribution
required, share-alike), consistent with the project author's permission. For
the repositories without license files or marked all rights reserved, the data
is used with the LocalizedKorabli author's authorization for this plugin. The
whole project, including both code and name data, is distributed under
CC BY-NC-SA 4.0.

### gamemodels3d catalogue

- File: `data/catalog/gamemodels3d.json`
- Source: https://gamemodels3d.com (vehicle ids and the names the site displays
  at fetch time).
- Used only for coverage checks and documentation; the plugin never ships this
  file.

## Tools

- [OpenCC](https://github.com/BYVoid/OpenCC) (via opencc-js) is used at build
  time to convert Japanese ship names to Simplified Chinese.
- [gc-download](https://github.com/OpenKorabli/gc-download) is used by
  maintainers to download game locale packages. It is not redistributed.
