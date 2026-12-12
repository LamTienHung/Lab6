import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

// E2E config: starts the Vite dev server automatically and runs headless Chromium
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI, // a stray test.only must fail the pipeline
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry', // keep a trace only when a CI retry happens
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !isCI, // locally, reuse an already running `npm run dev`
    timeout: 60_000,
  },
});