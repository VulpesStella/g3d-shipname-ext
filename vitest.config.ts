import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        // The localisation code only accepts gamemodels3d.com links, so tests
        // run on a realistic URL.
        url: 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/japan',
      },
    },
    include: ['tests/unit/**/*.test.ts'],
    reporters: ['default'],
    coverage: {
      enabled: false,
    },
  },
});
