# Privacy Policy — g3d-shipname

Last updated: 2026-12-06

g3d-shipname is a Chrome extension and userscript that displays official
game-client ship names on [gamemodels3d.com](https://gamemodels3d.com/).
This policy explains what data the extension accesses and how it is handled.

## Data accessed

The extension runs only on `gamemodels3d.com` and `www.gamemodels3d.com`.
To replace ship names, it reads data that is already present in the page:

- ship names, hull and module labels, and page text;
- page metadata such as the page title and meta description;
- vehicle data embedded in the page's own JavaScript objects
  (the site's vehicle and message viewer data);
- the current page address and site language, to choose the matching
  localization.

It does not read cookies, passwords, account details, form entries, personal
communications, or data from other websites.

## How data is used

All processing happens locally in the browser. The data is used only to
replace ship names with the corresponding game-client localization. Nothing
is stored, logged, transmitted, or shared. The extension has no analytics,
advertising, tracking, or remote code.

## Data sharing and retention

No data is sent to the developer or to third parties. No data is retained
after the page is closed. The extension does not collect or sell personal
information.

## Permissions

The extension accesses only `gamemodels3d.com` and `www.gamemodels3d.com`
through a content script. It requests no Chrome APIs, no background
processes, and no host permissions beyond that content script. The script
must run at document start and in the page's main JavaScript context so ship
names can be replaced before and after the site's 3D viewer renders them.

## Limited Use

The extension's handling of data complies with the Chrome Web Store User Data
Policy, including the Limited Use requirements. Data is used only to provide
the extension's single purpose described above.

## Changes

If the extension's data handling changes, this policy will be updated and the
change will be noted in the project's changelog.

## Contact

For privacy questions, use the support contact on the Chrome Web Store
listing for g3d-shipname, or open an issue in the project's public repository.
