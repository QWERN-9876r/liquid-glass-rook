import { defineConfig } from '@playwright/test'
import { env } from 'node:process'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.mjs',
  outputDir: './dist/test-results',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:6106',
    channel: env.LIQUID_GLASS_CHROME_CHANNEL,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite preview --outDir dist/storybook --port 6106 --strictPort',
    url: 'http://localhost:6106',
    reuseExistingServer: !env.CI,
  },
})
