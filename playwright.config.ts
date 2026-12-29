import { defineConfig, devices } from '@playwright/test';
import { AUTH_FILE } from './config/test-data';

export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  retries: 0,
  // All tests share one QE customer and one device, so they must not run in parallel.
  workers: 1,
  fullyParallel: false,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
  ],
  use: {
    baseURL: 'https://qeclarity.cri.com',
    // HOO_RECORD=1 records every step of every test: trace (action-by-action screenshots), screenshot and video.
    screenshot: process.env.HOO_RECORD === '1' ? 'on' : 'only-on-failure',
    trace: process.env.HOO_RECORD === '1' ? 'on' : 'retain-on-failure',
    video: process.env.HOO_RECORD === '1' ? 'on' : 'retain-on-failure',
  },
  projects: [
    {
      // Run once, headed: you log in and enter the 2FA code yourself.
      // Uses Playwright's bundled Chromium (no separate Google Chrome install required).
      name: 'auth',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], headless: false },
    },
    {
      name: 'hoo',
      testMatch: /hoo[\\/].*\.spec\.ts/,
      testIgnore: /cl-8135-hoo\.spec\.ts/, // superseded first draft; safe to delete
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
    },
  ],
});
