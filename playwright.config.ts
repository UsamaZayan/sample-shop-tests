import { defineConfig, devices } from '@playwright/test';
import type { LanguageOption } from './tests/fixtures';

// Which version of the sample shop to test: 1.1 works, 1.0 has six planted bugs.
const version = process.env.SHOP_VERSION ?? '1.1';
const port = 4810;

const desktop = devices['Desktop Chrome'];
const phone = devices['Pixel 7'];

export default defineConfig<LanguageOption>({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  outputDir: `results/${version}/files`,
  reporter: [
    ['list'],
    ['html', { outputFolder: `results/${version}/html`, open: 'never' }],
    ['json', { outputFile: `results/${version}/results.json` }],
  ],
  use: {
    baseURL: `http://localhost:${port}`,
    actionTimeout: 5_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'English desktop', use: { ...desktop, lang: 'en' } },
    { name: 'English phone', use: { ...phone, lang: 'en' } },
    { name: 'Arabic desktop', use: { ...desktop, lang: 'ar' } },
    { name: 'Arabic phone', use: { ...phone, lang: 'ar' } },
  ],
  webServer: {
    command: `node shop/server.mjs ${version}`,
    url: `http://localhost:${port}/en/`,
    env: { PORT: String(port) },
  },
});
