import { execSync } from 'node:child_process';
import { defineConfig, devices } from '@playwright/test';

/** Tests against a real local database: run `npm run db:start` first. */
const status = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as Record<string, string>;
process.env.TEST_SUPABASE_URL = status.API_URL;
process.env.TEST_SUPABASE_KEY = status.PUBLISHABLE_KEY;
process.env.TEST_SUPABASE_SECRET = status.SECRET_KEY;

export default defineConfig({
  testDir: 'tests-live',
  // Contrast is measured on the settled page, not while something is still fading in.
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4322', channel: 'chrome', contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'npx astro build --outDir dist-live && npx astro preview --outDir dist-live --port 4322 --ignore-lock',
    port: 4322,
    timeout: 180_000,
    env: { PUBLIC_SUPABASE_URL: status.API_URL, PUBLIC_SUPABASE_KEY: status.PUBLISHABLE_KEY },
  },
});
