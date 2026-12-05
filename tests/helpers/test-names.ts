import type { NamesBundle } from '../../src/core/types';

/**
 * Test bundle. Deliberately small and independent of the generated data so the
 * logic tests keep working while the data snapshots are being refreshed.
 *
 * The values mirror real data:
 *  - worldofwarships/zh-CN: WG's proper Chinese names (not CN-server harmonised)
 *  - mirkorabley: Lesta names keyed by Lesta ship index, which is where g3d
 *    currently shows WoWs-mapped names (e.g. pjsb910 is HND Raijū in Lesta but
 *    g3d labels it Tōgasa G / 鳝 (金)).
 */
export const TEST_NAMES: NamesBundle = {
  worldofwarships: {
    'zh-CN': {
      pjsb018: '大和',
      pjsd012: '岛风',
      pjsd598: '朝潮B',
      pzsd104: '沈阳',
      pasb110: '佛蒙特',
    },
    'zh-TW': {
      pjsb018: '大和',
      pjsd012: '島風',
      pjsd598: '朝潮B',
    },
  },
  mirkorabley: {
    'zh-CN': {
      pjsb018: '大和',
      pjsd598: '朝潮B',
      pjsb910: 'HND雷兽',
      pjsb520: '雷兽',
      pzsd104: '沈阳',
    },
    'zh-TW': {
      pjsb018: '大和',
      pjsd598: '朝潮B',
      pjsb910: 'HND雷獸',
    },
    en: {
      pjsb018: 'Yamato',
      pjsd598: 'Asashio B',
      pjsb910: 'HND Raijū',
      pzsd104: 'Shenyang',
    },
    de: {
      pjsb018: 'Yamato',
      pjsb910: 'HND Raijū',
    },
    es: {
      pjsb018: 'Yamato',
      pjsb910: 'HND Raijū',
    },
    ja: {
      pjsb018: '大和',
      pjsd598: '朝潮B',
      pjsb910: 'HND雷獣',
    },
  },
};
