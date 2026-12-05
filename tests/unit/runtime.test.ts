import { afterEach, describe, expect, it } from 'vitest';
import { start } from '../../src/core/runtime';
import { TEST_NAMES } from '../helpers/test-names';

const nextTick = () => new Promise((resolve) => setTimeout(resolve, 10));

afterEach(() => {
  delete (window as unknown as Record<string, unknown>)['__G3D_L10N__'];
  delete (window as unknown as Record<string, unknown>)['_vehicle'];
  document.body.innerHTML = '';
  document.documentElement.lang = 'zh-cn';
});

describe('runtime entry point', () => {
  it('localises rendered links and later rendered ones', async () => {
    document.documentElement.lang = 'zh-cn';
    document.body.innerHTML = `
      <a id='initial' href='/games/worldofwarships/vehicle/pjsb018' title='鲸'>鲸<span>X</span></a>`;

    start({ names: TEST_NAMES, version: 'test' });

    const initial = document.getElementById('initial')!;
    expect(initial.textContent).toBe('大和X');
    expect(initial.getAttribute('title')).toBe('大和');
    expect(window.__G3D_L10N__?.started).toBe(true);
    expect(window.__G3D_L10N__?.version).toBe('test');
    expect(window.__G3D_L10N__?.languages.worldofwarships).toBe('zh-CN');
    expect(window.__G3D_L10N__?.languages.wows_china).toBe('zh-CN');

    const later = document.createElement('a');
    later.id = 'later';
    later.setAttribute('href', '/games/mirkorabley/vehicle/pjsb910');
    later.setAttribute('title', '鳝 (金)');
    later.textContent = '鳝 (金)';
    document.body.appendChild(later);

    await nextTick();
    expect(later.textContent).toBe('HND雷兽');
    expect(window.__G3D_L10N__?.localizedAnchors).toBeGreaterThanOrEqual(2);
  });

  it('does not run twice', () => {
    start({ names: TEST_NAMES, version: '1' });
    start({ names: TEST_NAMES, version: '2' });
    expect(window.__G3D_L10N__?.version).toBe('1');
  });
});
