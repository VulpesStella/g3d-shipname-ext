import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { NAMES } from '../../src/generated/names';
import type { TargetLanguage } from '../../src/core/types';

const WOWS_LANGUAGES: TargetLanguage[] = ['zh-CN'];
const LESTA_LANGUAGES: TargetLanguage[] = ['zh-CN', 'zh-TW', 'en', 'de', 'es', 'ja'];

function loadCatalogue(): any {
  const path = '.development/catalog/gamemodels3d.json';
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

describe('generated name bundle', () => {
  it('contains data for the expected branch/language pairs', () => {
    for (const language of WOWS_LANGUAGES) {
      expect(NAMES.worldofwarships?.[language], `worldofwarships/${language}`).toBeTruthy();
    }
    for (const language of LESTA_LANGUAGES) {
      expect(NAMES.mirkorabley?.[language], `mirkorabley/${language}`).toBeTruthy();
    }
  });

  it('replaces harmonised CN names with proper names', () => {
    expect(NAMES.worldofwarships?.['zh-CN']?.['pjsb018']).toBe('大和');
    expect(NAMES.worldofwarships?.['zh-CN']?.['pjsd012']).toBe('岛风');
    expect(NAMES.worldofwarships?.['zh-CN']?.['pzsd104']).toBe('沈阳');
    expect(NAMES.mirkorabley?.['zh-CN']?.['pjsb018']).toBe('大和');
    expect(NAMES.mirkorabley?.['zh-CN']?.['pjsb910']).toBe('HND雷兽');
    expect(NAMES.mirkorabley?.['en']?.['pjsb910']).toBe('HND Raijū');
  });

  it('includes Public Test ship names in every Mir Korabley language', () => {
    const expected: Record<string, Record<TargetLanguage, string>> = {
      pfsa106: { 'zh-CN': '霞飞', 'zh-TW': '霞飛', en: 'Joffre', de: 'Joffre', es: 'Joffre', ja: 'Joffre' },
      pfsa108: { 'zh-CN': '怒雷', 'zh-TW': '怒雷', en: 'Tonnerre', de: 'Tonnerre', es: 'Tonnerre', ja: 'Tonnerre' },
      pfsa110: { 'zh-CN': '惊雷', 'zh-TW': '驚雷', en: 'Foudre', de: 'Foudre', es: 'Foudre', ja: 'Foudre' },
      pjsc539: { 'zh-CN': '圣', 'zh-TW': '聖', en: 'Hijiri', de: 'Hijiri', es: 'Hijiri', ja: '聖' },
      pzsb569: { 'zh-CN': '青帝', 'zh-TW': '青帝', en: 'Qingdi', de: 'Qingdi', es: 'Qingdi', ja: 'Qingdi' },
    };
    for (const [id, names] of Object.entries(expected)) {
      for (const language of LESTA_LANGUAGES) {
        expect(NAMES.mirkorabley?.[language]?.[id], `${language}/${id}`).toBe(names[language]);
      }
    }
  });

  it('has no obvious data corruption and has plausible sizes', () => {
    for (const branch of ['worldofwarships', 'mirkorabley'] as const) {
      const languages = NAMES[branch] ?? {};
      for (const [language, map] of Object.entries(languages)) {
        const ids = Object.keys(map);
        expect(ids.length, `${branch}/${language} size`).toBeGreaterThan(branch === 'worldofwarships' ? 150 : 900);
        for (const [id, name] of Object.entries(map)) {
          expect(id, 'id format').toMatch(/^p[a-z]{2}[a-z][a-z0-9]{2,4}$/);
          expect(name, `${branch}/${language}/${id}`).toBeTypeOf('string');
          expect(name.length).toBeGreaterThan(0);
          expect(name.length).toBeLessThanOrEqual(60);
          expect(name.includes('\ufffd'), `${branch}/${language}/${id} mojibake`).toBe(false);
          expect(name, `${branch}/${language}/${id} untrimmed`).toBe(name.trim());
        }
      }
    }
  });

  it('does not leave CN-server harmonised Japanese names in the Chinese maps', () => {
    const catalogue = loadCatalogue();
    if (!catalogue?.branches?.worldofwarships) return;
    const siteNames = catalogue.branches.worldofwarships;
    for (const language of ['zh-CN', 'zh-TW'] as const) {
      const map = NAMES.worldofwarships?.[language] ?? {};
      const offenders = Object.entries(map).filter(([id, name]) => {
        if (!id.startsWith('pj')) return false;
        const siteName = siteNames[id]?.siteZh;
        return typeof siteName === 'string' && /^[\u3400-\u9fff]$/.test(siteName) && name === siteName;
      });
      expect(offenders, `${language}: ${JSON.stringify(offenders.slice(0, 5))}`).toHaveLength(0);
    }
    // Also make sure the proper names were actually not equal to the site's.
    expect(NAMES.worldofwarships?.['zh-CN']?.['pjsd598']).toBe('朝潮B');
  });

  it('covers the current gamemodels3d catalogue', () => {
    const catalogue = loadCatalogue();
    if (!catalogue?.branches) return;
    for (const [branch, dataBranch, languages] of [
      ['worldofwarships', 'worldofwarships', WOWS_LANGUAGES],
      ['wows_china', 'worldofwarships', WOWS_LANGUAGES],
      ['mirkorabley', 'mirkorabley', LESTA_LANGUAGES],
    ] as const) {
      const ids = Object.keys(catalogue.branches[branch] ?? {}).filter(
        (id) => branch === 'mirkorabley' || /^pj|^pz/.test(id),
      );
      if (ids.length === 0) continue;
      for (const language of languages) {
        const map = NAMES[dataBranch]?.[language] ?? {};
        const missing = ids.filter((id) => !(id in map));
        expect(
          missing.length,
          `${branch}/${language} missing ${missing.slice(0, 10).join(', ')}`,
        ).toBeLessThanOrEqual(Math.ceil(ids.length * 0.005));
      }
    }
  });

  it('leaves non-Japanese and non-Pan-Asian World of Warships names to the site', () => {
    const map = NAMES.worldofwarships?.['zh-CN'] ?? {};
    expect(map['pasb110']).toBeUndefined();
    expect(map['pgsb110']).toBeUndefined();
    expect(Object.keys(map).length).toBeLessThan(400);
  });
});
