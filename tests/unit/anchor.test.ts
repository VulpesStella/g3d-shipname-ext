import { beforeEach, describe, expect, it } from 'vitest';
import { localizeAnchors } from '../../src/core/anchor';
import { NameResolver } from '../../src/core/names';
import { TEST_NAMES } from '../helpers/test-names';

const resolver = (siteLanguage: string) => new NameResolver(TEST_NAMES, siteLanguage);

const CHANGELOG_PAGE = 'https://gamemodels3d.com/zh-cn/games/worldofwarships/changelog';

beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.lang = 'zh-cn';
});

describe('listing links', () => {
  it('rewrites the name text and title and keeps the tier span', () => {
    document.body.innerHTML = `
      <div class='block'>
        <a class='button button_vehicle forbidden ' href='/games/worldofwarships/vehicle/pjsd598' title='柊 (黑)'>柊 (黑)<span>VIII</span></a>
      </div>`;
    const anchor = document.querySelector('a')!;

    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(1);
    expect(anchor.getAttribute('title')).toBe('朝潮B');
    expect(anchor.textContent).toBe('朝潮BVIII');
    expect(anchor.querySelector('span')?.textContent).toBe('VIII');
  });

  it('uses English Lesta names on the Mir Korabley branch and fixes WoWs-mapped collisions', () => {
    document.body.innerHTML = `
      <a href='/games/mirkorabley/vehicle/pjsb910' title='Tōgasa G'>Tōgasa G<span>X</span></a>`;
    const anchor = document.querySelector('a')!;

    expect(localizeAnchors(document, resolver('en'))).toBe(1);
    expect(anchor.getAttribute('title')).toBe('HND Raijū');
    expect(anchor.textContent).toBe('HND RaijūX');
  });

  it('does not touch the World of Warships branch in non-Chinese locales', () => {
    document.body.innerHTML = `<a href='/games/worldofwarships/vehicle/pjsb018' title='Yamato'>Yamato<span>X</span></a>`;
    const anchor = document.querySelector('a')!;

    expect(localizeAnchors(document, resolver('en'))).toBe(0);
    expect(anchor.textContent).toBe('YamatoX');
  });

  it('fixes the CN-server branch too', () => {
    document.body.innerHTML = `
      <a href='/games/wows_china/vehicle/pjsb018' title='鲸'>鲸<span>X</span></a>`;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(1);
    expect(document.querySelector('a')?.textContent).toBe('大和X');
    expect(document.querySelector('a')?.getAttribute('title')).toBe('大和');
  });

  it('skips unknown ship indexes and unsupported branches', () => {
    document.body.innerHTML = `
      <a href='/games/worldofwarships/vehicle/pxxx999' title='Unknown'>Unknown<span>I</span></a>
      <a href='/games/warthunder/vehicle/pjsb018' title='鲸'>鲸<span>X</span></a>`;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(0);
    expect(document.body.textContent).toContain('Unknown');
    expect(document.body.textContent).toContain('鲸');
  });

  it('is idempotent', () => {
    document.body.innerHTML = `<a href='/games/worldofwarships/vehicle/pjsb018' title='鲸'>鲸<span>X</span></a>`;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(1);
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(0);
    expect(document.querySelector('a')!.textContent).toBe('大和X');
  });
});

describe('changelog links', () => {
  it('rewrites links with relative hrefs and no title attribute', () => {
    document.body.innerHTML = `
      <li><a href='vehicle/pjsd598'>柊 (黑)</a></li>
      <li><a href='vehicle/pjsb018'>鲸</a></li>`;
    expect(localizeAnchors(document, resolver('zh-cn'), CHANGELOG_PAGE)).toBe(2);
    const links = [...document.querySelectorAll('a')].map((a) => a.textContent);
    expect(links).toEqual(['朝潮B', '大和']);
  });
});

describe('search results', () => {
  it('keeps the class label and replaces the trailing ship name', () => {
    document.body.innerHTML = `
      <div class='search-page'>
        <h3><a href="/games/worldofwarships/vehicle/pjsb018" target="_blank">Battleships : Yamato</a></h3>
      </div>`;
    const anchor = document.querySelector('a')!;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(1);
    expect(anchor.textContent).toBe('Battleships : 大和');
  });
});

describe('vehicle page menu', () => {
  it('localises bare ship-index links', () => {
    document.body.innerHTML = `<a href='pjsb018'>鲸</a>`;
    const base = 'https://gamemodels3d.com/zh-cn/games/worldofwarships/vehicle/pjsd012';
    expect(localizeAnchors(document, resolver('zh-cn'), base)).toBe(1);
    expect(document.querySelector('a')!.textContent).toBe('大和');
  });
});

describe('degenerate links', () => {
  it('updates only the title of image-only links', () => {
    document.body.innerHTML = `<a href='/games/worldofwarships/vehicle/pjsb018' title='鲸'><img src='x.png' alt=''></a>`;
    const anchor = document.querySelector('a')!;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(1);
    expect(anchor.getAttribute('title')).toBe('大和');
    expect(anchor.textContent).toBe('');
  });

  it('ignores javascript: and fragment links', () => {
    document.body.innerHTML = `
      <a href='javascript:void(0)'>鲸</a>
      <a href='#'>鲸</a>`;
    expect(localizeAnchors(document, resolver('zh-cn'))).toBe(0);
  });
});
