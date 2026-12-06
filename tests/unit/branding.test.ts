import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const LOCALES = [
  { locale: 'en', readme: 'README.en.md' },
  { locale: 'zh_CN', readme: 'README.md' },
  { locale: 'ja', readme: 'README.ja.md' },
  { locale: 'de', readme: 'README.de.md' },
  { locale: 'es', readme: 'README.es.md' },
];

interface LocaleMessages {
  extensionName: { message: string };
  extensionShortName: { message: string };
  extensionDescription: { message: string };
}

function messages(locale: string): LocaleMessages {
  return JSON.parse(readFileSync(`src/extension/_locales/${locale}/messages.json`, 'utf8')) as LocaleMessages;
}

describe('product branding', () => {
  it('defines names and descriptions within the Chrome manifest limits', () => {
    for (const { locale } of LOCALES) {
      const entry = messages(locale);
      expect(entry.extensionName.message, locale).toBeTruthy();
      expect(entry.extensionShortName.message, locale).toBeTruthy();
      expect(entry.extensionDescription.message, locale).toBeTruthy();
      expect(entry.extensionName.message.length).toBeLessThanOrEqual(75);
      // Chrome recommends 12 characters; the English short name intentionally uses 14.
      expect(entry.extensionShortName.message.length).toBeLessThanOrEqual(16);
      expect(entry.extensionDescription.message.length).toBeLessThanOrEqual(132);
    }
  });

  it('matches the README title in each language', () => {
    for (const { locale, readme } of LOCALES) {
      const title = (readFileSync(readme, 'utf8').split('\n')[0] ?? '').replace(/^#\s*/, '').trim();
      expect(messages(locale).extensionName.message, readme).toBe(title);
    }
  });

  it('uses a distinct name for every language', () => {
    const names = LOCALES.map(({ locale }) => messages(locale).extensionName.message);
    expect(new Set(names).size).toBe(names.length);
  });
});
