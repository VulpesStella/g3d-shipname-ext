import { describe, expect, it } from 'vitest';
import {
  currentBranch,
  currentVehicle,
  parseVehiclePath,
  parseVehicleUrl,
  siteLanguageFromPath,
} from '../../src/core/url';

describe('siteLanguageFromPath', () => {
  it('detects language prefixes', () => {
    expect(siteLanguageFromPath('/zh-cn/games/worldofwarships/nation/japan')).toBe('zh-cn');
    expect(siteLanguageFromPath('/zh-tw/search/')).toBe('zh-tw');
    expect(siteLanguageFromPath('/es-ar/games/mirkorabley')).toBe('es-ar');
    expect(siteLanguageFromPath('/pt-br/games/worldofwarships')).toBe('pt-br');
  });

  it('returns null without a prefix', () => {
    expect(siteLanguageFromPath('/games/worldofwarships/nation/japan')).toBeNull();
    expect(siteLanguageFromPath('/search/')).toBeNull();
    expect(siteLanguageFromPath('/')).toBeNull();
    expect(siteLanguageFromPath('/forum/?topic=1')).toBeNull();
  });
});

describe('parseVehicleUrl', () => {
  const listingPage = 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/japan';
  const changelogPage = 'https://gamemodels3d.com/zh-cn/games/worldofwarships/changelog';
  const vehiclePage = 'https://gamemodels3d.com/zh-cn/games/mirkorabley/vehicle/pjsb910';

  it('parses absolute links with and without language prefix', () => {
    expect(parseVehicleUrl('https://gamemodels3d.com/games/worldofwarships/vehicle/pjsb018')).toEqual({
      branch: 'worldofwarships',
      id: 'pjsb018',
      isTest: false,
    });
    expect(parseVehicleUrl('/zh-cn/games/worldofwarships/vehicle/pjsb018', listingPage)).toEqual({
      branch: 'worldofwarships',
      id: 'pjsb018',
      isTest: false,
    });
    expect(parseVehicleUrl('/games/worldofwarships/vehicle/pjsb018/', listingPage)).toEqual({
      branch: 'worldofwarships',
      id: 'pjsb018',
      isTest: false,
    });
  });

  it('parses test branch links', () => {
    expect(parseVehicleUrl('/en/games/mirkorabley/test/vehicle/pwsd507', listingPage)).toEqual({
      branch: 'mirkorabley',
      id: 'pwsd507',
      isTest: true,
    });
  });

  it('resolves changelog links relative to the changelog page', () => {
    expect(parseVehicleUrl('vehicle/pwsd729', changelogPage)).toEqual({
      branch: 'worldofwarships',
      id: 'pwsd729',
      isTest: false,
    });
  });

  it('resolves bare ship indexes on vehicle pages', () => {
    expect(parseVehicleUrl('pjsd001', vehiclePage)).toEqual({
      branch: 'mirkorabley',
      id: 'pjsd001',
      isTest: false,
    });
  });

  it('supports the www host', () => {
    expect(parseVehicleUrl('https://www.gamemodels3d.com/games/worldofwarships/vehicle/pjsb018')).not.toBeNull();
  });

  it('supports the CN-server branch', () => {
    expect(parseVehicleUrl('/games/wows_china/vehicle/pjsb018', vehiclePage)).toEqual({
      branch: 'wows_china',
      id: 'pjsb018',
      isTest: false,
    });
  });

  it('ignores unsupported games, hosts and protocols', () => {
    expect(parseVehicleUrl('https://gamemodels3d.com/games/warthunder/vehicle/x')).toBeNull();
    expect(parseVehicleUrl('https://gamemodels3d.com/games/wowp/vehicle/pjsb018')).toBeNull();
    expect(parseVehicleUrl('https://example.com/games/worldofwarships/vehicle/pjsb018')).toBeNull();
    expect(parseVehicleUrl('javascript:void(0)')).toBeNull();
    expect(parseVehicleUrl('#')).toBeNull();
    expect(parseVehicleUrl('/games/worldofwarships/nation/japan', listingPage)).toBeNull();
  });
});

describe('currentBranch / currentVehicle', () => {
  it('detects branch pages and vehicle pages', () => {
    expect(currentBranch('/zh-cn/games/worldofwarships/nation/japan')).toBe('worldofwarships');
    expect(currentBranch('/games/mirkorabley')).toBe('mirkorabley');
    expect(currentBranch('/en/games/mirkorabley/test/class/destroyer')).toBe('mirkorabley');
    expect(currentBranch('/en/games/wows_china/nation/japan')).toBe('wows_china');
    expect(currentBranch('/search/')).toBeNull();

    expect(currentVehicle('/games/mirkorabley/vehicle/pjsb910')).toEqual({
      branch: 'mirkorabley',
      id: 'pjsb910',
      isTest: false,
    });
    expect(currentVehicle('/games/mirkorabley/changelog')).toBeNull();
    expect(parseVehiclePath('/zh-cn/games/worldofwarships/test/vehicle/pjsb018')).toEqual({
      branch: 'worldofwarships',
      id: 'pjsb018',
      isTest: true,
    });
  });
});
