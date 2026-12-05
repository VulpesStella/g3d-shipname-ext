import type { DataBranch, NamesBundle, TargetLanguage } from './types';
import { siteLanguageFromPath } from './url';

/** Maps a site language tag (`zh-cn`, `es-ar`, ...) to a language we can render names in. */
export function mapSiteLanguage(siteLanguage: string): TargetLanguage | null {
  const language = siteLanguage.toLowerCase();
  if (language === 'zh-cn' || language === 'zh-hans') return 'zh-CN';
  if (language === 'zh-tw' || language === 'zh-hk' || language === 'zh-hant') return 'zh-TW';
  if (language === 'en' || language === 'en-us' || language === 'en-gb') return 'en';
  if (language === 'de') return 'de';
  if (language === 'es' || language.startsWith('es-')) return 'es';
  if (language === 'ja') return 'ja';
  return null;
}

/** Site language of the current page: `<html lang>` first, URL prefix as a fallback. */
export function detectSiteLanguage(): string {
  const documentLanguage = document.documentElement?.lang?.trim();
  if (documentLanguage) return documentLanguage;
  return siteLanguageFromPath(location.pathname) ?? 'en';
}

/**
 * Picks the language in which ship names should be rendered for a branch.
 *
 * The World of Warships branch (and the CN-server branch, which shares its
 * ship indexes) is only fixed for Chinese readers: the site uses CN-server
 * ship names for the Chinese locales, while other locales already show the
 * correct WG names. The Mir Korabley branch is fixed in every language the
 * LocalizedKorabli projects provide; other site languages fall back to English
 * because that is what the site itself shows there.
 */
export function resolveTargetLanguage(
  branch: DataBranch,
  siteLanguage: string,
  names: NamesBundle,
): TargetLanguage | null {
  const wanted = mapSiteLanguage(siteLanguage);
  const bundle = names[branch];
  if (!bundle) return null;

  if (branch === 'worldofwarships') {
    // Only the Simplified Chinese locale is fixed on this branch: the site
    // shows CN-server (harmonised) names there, while every other locale
    // already shows the correct WG names.
    return wanted === 'zh-CN' && bundle['zh-CN'] ? 'zh-CN' : null;
  }

  if (wanted && bundle[wanted]) return wanted;
  return bundle.en ? 'en' : null;
}
