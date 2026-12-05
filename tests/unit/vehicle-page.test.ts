import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NameResolver } from '../../src/core/names';
import { startVehiclePage } from '../../src/core/vehicle-page';
import { TEST_NAMES } from '../helpers/test-names';

const resolver = (siteLanguage: string) => new NameResolver(TEST_NAMES, siteLanguage);

function setupVehiclePage(currentName: string): void {
  document.documentElement.lang = 'zh-cn';
  document.head.innerHTML = `<meta name="description" content="World of Warships : 日本 : 战列舰 : ${currentName}">`;
  document.title = `${currentName} : World of Warships : 日本 : 战列舰`;
  document.body.innerHTML = `
    <div class='page'>
      <div class='page-header'>
        <ul class='mainmenu'>
          <li class='mainmenu-item'>${currentName}<ul class='submenu'><li><a href='pjsd001'>枳</a></li></ul></li>
        </ul>
      </div>
      <div class='page-content'>
        <h1 class='pagetitle'>${currentName}</h1>
        <div id='modificator_page_modules'>
          <div class='unit_table'><div class='table_group'>
            <div id='module::_Hull::PJUH911'><p>${currentName}</p></div>
          </div></div>
        </div>
        <table class='table_data'><tbody><tr class='emptystyle'><td>
          <div class='encyclopedia_article'><p>最终型号就是世界上最大的战列舰，${currentName}。1945年被击沉。</p></div>
        </td></tr></tbody></table>
      </div>
    </div>`;
}

beforeEach(() => {
  setupVehiclePage('鲸');
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>)['_vehicle'];
  delete (window as unknown as Record<string, unknown>)['_messages'];
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  document.title = '';
});

describe('vehicle detail pages', () => {
  it('returns null when there is no name for the vehicle', () => {
    const page = startVehiclePage(
      { branch: 'worldofwarships', id: 'pxxx999', isTest: false },
      resolver('zh-cn'),
    );
    expect(page).toBeNull();
  });

  it('patches the page title, headings, menu, hull label and description', () => {
    const page = startVehiclePage(
      { branch: 'worldofwarships', id: 'pjsb018', isTest: false },
      resolver('zh-cn'),
    )!;
    expect(page).not.toBeNull();

    const vehicle = {
      name: '鲸',
      description: '最终型号就是世界上最大的战列舰，鲸。',
      ShipUpgradeInfo: { _Hull: { PJUH911: { name: '鲸' } } },
    };
    (window as unknown as Record<string, unknown>)['_vehicle'] = vehicle;
    (window as unknown as Record<string, unknown>)['_messages'] = { PJUH911: '&lrm;鲸 (黑)' };

    page.onDomReady();

    expect(document.querySelector('h1.pagetitle')?.textContent).toBe('大和');
    expect(document.title).toBe('大和 : World of Warships : 日本 : 战列舰');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'World of Warships : 日本 : 战列舰 : 大和',
    );
    expect(document.querySelector('li.mainmenu-item')?.textContent).toContain('大和');
    expect(document.querySelector('#modificator_page_modules p')?.textContent).toBe('大和');
    expect(document.querySelector('.encyclopedia_article')?.textContent).toContain('大和');
    expect(vehicle.name).toBe('大和');
    expect(vehicle.ShipUpgradeInfo._Hull.PJUH911.name).toBe('大和');
    expect((window as unknown as Record<string, unknown>)['_messages']).toEqual({ PJUH911: '&lrm;大和 (黑)' });
  });

  it('patches the viewer state even before the DOM is ready', () => {
    startVehiclePage(
      { branch: 'mirkorabley', id: 'pjsb910', isTest: false },
      resolver('zh-cn'),
    );
    const vehicle = { name: '鳝 (金)' };
    (window as unknown as Record<string, unknown>)['_vehicle'] = vehicle;
    expect(vehicle.name).toBe('HND雷兽');
  });

  it('leaves Latin description prose alone while still fixing labels', () => {
    document.documentElement.lang = 'en';
    document.title = 'Tōgasa G : World of Warships : Japan : Battleships';
    document.body.innerHTML = `
      <h1 class='pagetitle'>Tōgasa Golden</h1>
      <div class='page-content'>
        <div id='modificator_page_modules'><div><p>Tōgasa Golden</p></div></div>
        <div class='encyclopedia_article'><p>A battlecruiser. Tōgasa Golden was never completed.</p></div>
      </div>`;

    const page = startVehiclePage(
      { branch: 'mirkorabley', id: 'pjsb910', isTest: false },
      resolver('en'),
    )!;
    const vehicle = { name: 'Tōgasa Golden', description: 'A battlecruiser. Tōgasa Golden was never completed.' };
    (window as unknown as Record<string, unknown>)['_vehicle'] = vehicle;
    page.onDomReady();

    expect(document.querySelector('h1.pagetitle')?.textContent).toBe('HND Raijū');
    expect(document.querySelector('.encyclopedia_article')?.textContent).toContain('Tōgasa Golden');
    expect(vehicle.name).toBe('HND Raijū');
    expect(vehicle.description).toContain('Tōgasa Golden');
  });

  it('does not apply the Mir Korabley hull-label rule to the CN-server branch', () => {
    document.documentElement.lang = 'zh-cn';
    document.title = '鲸 : World of Warships : 日本 : 战列舰';
    document.body.innerHTML = `
      <div class='page-content'>
        <h1 class='pagetitle'>鲸</h1>
        <div id='modificator_page_modules'>
          <div class='button unit-item' id='module::_Hull::PJUH911_YAMATO'><p>Yamato</p></div>
        </div>
      </div>`;

    const page = startVehiclePage(
      { branch: 'wows_china', id: 'pjsb018', isTest: false },
      resolver('zh-cn'),
    )!;
    (window as unknown as Record<string, unknown>)['_vehicle'] = { name: '鲸' };
    page.onDomReady();

    expect(document.querySelector('#modificator_page_modules p')?.textContent).toBe('Yamato');
    expect(document.querySelector('h1.pagetitle')?.textContent).toBe('大和');
  });

  it('patches Mir Korabley hull module labels that come from the game data', () => {
    document.documentElement.lang = 'zh-cn';
    document.title = '鳝 (金) : World of Warships : 日本 : 战列舰';
    document.body.innerHTML = `
      <div class='page-content'>
        <h1 class='pagetitle'>鳝 (金)</h1>
        <div id='modificator_page_modules'>
          <div class='button unit-item' id='module::_Hull::PJUH922_HULL_LAZAREV_H_EVENT'><p>Raijū</p></div>
        </div>
      </div>`;

    const page = startVehiclePage(
      { branch: 'mirkorabley', id: 'pjsb910', isTest: false },
      resolver('zh-cn'),
    )!;
    (window as unknown as Record<string, unknown>)['_vehicle'] = { name: '鳝 (金)' };
    page.onDomReady();

    const hull = document.querySelector('#modificator_page_modules p');
    expect(hull?.textContent).toBe('HND雷兽');
    expect(document.querySelector('h1.pagetitle')?.textContent).toBe('HND雷兽');
  });
});
