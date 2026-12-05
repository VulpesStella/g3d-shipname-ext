import { describe, expect, it } from 'vitest';
import {
  detectSiteLanguage,
  mapSiteLanguage,
  resolveTargetLanguage,
} from '../../src/core/languages';
import { NameResolver } from '../../src/core/names';
import type { NamesBundle } from '../../src/core/types';
import { TEST_NAMES } from '../helpers/test-names';

describe('mapSiteLanguage', () => {
  it('maps every supported site language tag', () => {
    expect(mapSiteLanguage('zh-cn')).toBe('zh-CN');
    expect(mapSiteLanguage('zh-tw')).toBe('zh-TW');
    expect(mapSiteLanguage('zh-hk')).toBe('zh-TW');
    expect(mapSiteLanguage('en')).toBe('en');
    expect(mapSiteLanguage('de')).toBe('de');
    expect(mapSiteLanguage('es')).toBe('es');
    expect(mapSiteLanguage('es-ar')).toBe('es');
    expect(mapSiteLanguage('es-mx')).toBe('es');
    expect(mapSiteLanguage('ja')).toBe('ja');
  });

  it('returns null for languages we have no data for', () => {
    expect(mapSiteLanguage('ru')).toBeNull();
    expect(mapSiteLanguage('fr')).toBeNull();
    expect(mapSiteLanguage('pl')).toBeNull();
  });
});

describe('resolveTargetLanguage', () => {
  it('fixes the World of Warships branch only in the Simplified Chinese locale', () => {
    expect(resolveTargetLanguage('worldofwarships', 'zh-cn', TEST_NAMES)).toBe('zh-CN');
    expect(resolveTargetLanguage('worldofwarships', 'zh-tw', TEST_NAMES)).toBeNull();
    expect(resolveTargetLanguage('worldofwarships', 'en', TEST_NAMES)).toBeNull();
    expect(resolveTargetLanguage('worldofwarships', 'de', TEST_NAMES)).toBeNull();
    expect(resolveTargetLanguage('worldofwarships', 'ru', TEST_NAMES)).toBeNull();
  });

  it('uses the matching language on Mir Korabley and falls back to English', () => {
    expect(resolveTargetLanguage('mirkorabley', 'zh-cn', TEST_NAMES)).toBe('zh-CN');
    expect(resolveTargetLanguage('mirkorabley', 'zh-tw', TEST_NAMES)).toBe('zh-TW');
    expect(resolveTargetLanguage('mirkorabley', 'ja', TEST_NAMES)).toBe('ja');
    expect(resolveTargetLanguage('mirkorabley', 'de', TEST_NAMES)).toBe('de');
    expect(resolveTargetLanguage('mirkorabley', 'ru', TEST_NAMES)).toBe('en');
    expect(resolveTargetLanguage('mirkorabley', 'fr', TEST_NAMES)).toBe('en');
  });

  it('does not resolve a language when the branch has no data at all', () => {
    const empty: NamesBundle = {};
    expect(resolveTargetLanguage('worldofwarships', 'zh-cn', empty)).toBeNull();
    expect(resolveTargetLanguage('mirkorabley', 'zh-cn', empty)).toBeNull();
  });

  it('falls back to English when a Mir Korabley language is missing', () => {
    const partial: NamesBundle = { mirkorabley: { en: { pjsb018: 'Yamato' } } };
    expect(resolveTargetLanguage('mirkorabley', 'ja', partial)).toBe('en');
    expect(resolveTargetLanguage('mirkorabley', 'zh-cn', partial)).toBe('en');
  });
});

describe('CN-server branch data alias', () => {
  it('uses the World of Warships data and language rules for wows_china', () => {
    const resolver = new NameResolver(TEST_NAMES, 'zh-cn');
    expect(resolver.languageFor('wows_china')).toBe('zh-CN');
    expect(resolver.lookup({ branch: 'wows_china', id: 'pjsb018', isTest: false })).toBe('大和');
    expect(resolver.lookup({ branch: 'wows_china', id: 'pzsd104', isTest: false })).toBe('沈阳');

    const englishResolver = new NameResolver(TEST_NAMES, 'en');
    expect(englishResolver.languageFor('wows_china')).toBeNull();
    expect(englishResolver.lookup({ branch: 'wows_china', id: 'pjsb018', isTest: false })).toBeNull();
  });
});

describe('detectSiteLanguage', () => {
  it('prefers the html lang attribute and falls back to the URL prefix', () => {
    document.documentElement.lang = 'ja';
    expect(detectSiteLanguage()).toBe('ja');
    document.documentElement.lang = '';
    // jsdom is configured with a /zh-cn/... URL in vitest.config.ts.
    expect(detectSiteLanguage()).toBe('zh-cn');
  });
});
