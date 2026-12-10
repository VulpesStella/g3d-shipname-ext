# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-11

### Added

- Mir Korabley Public Test ship names in all six supported languages: the
  French carriers Joffre, Tonnerre and Foudre, the cruiser Hijiri and the
  battleship Qingdi.
- Live and Public Test source metadata (repository, version, commit and
  license) in the Mir Korabley data snapshots.

### Changed

- Public Test names take precedence when a ship index exists in both the live
  and Public Test localisations.
- Data refresh scripts merge the LocalizedKorabli live and Public Test
  repositories, and coverage checks include the gamemodels3d Public Test
  catalogues.

## [0.1.0] - 2026-12-06

### Added

- Ship-name localisation for the World of Warships and Mir Korabley branches of gamemodels3d.com.
- Userscript and Chrome MV3 extension builds sharing the same localisation core.
- Mir Korabley names in Simplified Chinese, Traditional Chinese, English, German, Spanish and Japanese from the LocalizedKorabli projects, selected by the site language.
- Proper Simplified Chinese names for Japanese and Pan-Asian ships on the World of Warships branch, extracted from the official WGC `zh_sg` locale.
- Data fetch scripts for the gamemodels3d catalogue, the WGC locale package (`gc-download`) and the LocalizedKorabli repositories.
- Unit tests with jsdom fixtures and live end-to-end checks with Playwright.
- Ship-name localisation for the CN-server (wows_china) branch, which shares
  the World of Warships ship indexes and harmonised names.
- Documentation for running the plugin from mainland China without stores or
  third-party CDNs.
- README translations for English, German, Spanish and Japanese.
- README credits the earlier GameModels3D ship-name correction userscript.
- Privacy policy for the Chrome Web Store listing.
- Localized Chrome Web Store screenshots (1280x800) with a regeneration script.
- Automated release workflow: tagged builds publish to the Chrome Web Store
  through API v2 and create GitHub releases used as the Greasy Fork sync
  source.
- Release guide for Chrome Web Store and Greasy Fork automation.

### Changed

- Relicensed the project under CC BY-NC-SA 4.0.
- English short name is "g3d shipname".
- New Metro-style logo (assets/logo/g3d-shipname-128.png) and matching
  extension icons: #7F2AFF background, white ship glyph and white
  "g3d-shipname" wordmark.
- Build artifacts and the userscript identity are named g3d-shipname
  (g3d-shipname.user.js, g3d-shipname-extension.zip, package name and
  @namespace).
- Product name and description are localised in English, Simplified Chinese,
  Japanese, German and Spanish, so the multilingual Mir Korabley audience
  no longer sees a Chinese-only name.
- README now targets end users; build and data-refresh instructions moved to
  CONTRIBUTING.md.
- Documentation and userscript/extension metadata use the original game names
  (World of Warships, Mir Korabley).

### Removed

- Development artifacts are no longer kept in the repository.
- The gamemodels3d vehicle catalogue snapshot is now generated on demand into
  the ignored .development directory instead of being committed.

### Fixed

- Mir Korabley pages displaying World of Warships names for ship indexes that map to a different Lesta ship (for example `pjsb910` showing `鳝 (金)` / `Tōgasa G` instead of `HND雷兽` / `HND Raijū`).
- CN-server harmonised ship names such as `鲸`, `芒` and `沈安` shown on the World of Warships branch.
- Missing translations for Mir Korabley ships that the site leaves untranslated.
- Ship names in vehicle page menus, hull module labels, browser titles, meta descriptions and encyclopedia descriptions now stay localised after the 3D viewer re-renders.

[Unreleased]: https://github.com/VulpesStella/g3d-shipname-ext/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/VulpesStella/g3d-shipname-ext/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/VulpesStella/g3d-shipname-ext/releases/tag/v0.1.0
