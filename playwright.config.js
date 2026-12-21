import { defineConfig, devices } from '@playwright/test';

const local = 'http://127.0.0.1:4173';
const remote = process.env.DEMO_URL;
export default defineConfig({
  testDir: './tests',
  use: { baseURL: remote || local, ...devices['Desktop Chrome'] },
  webServer: remote ? undefined : { command: 'npm run dev', url: local, reuseExistingServer: false },
});
