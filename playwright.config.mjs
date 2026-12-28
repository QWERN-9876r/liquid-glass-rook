import { defineConfig } from '@playwright/test'
import { env } from 'node:process'

export default defineConfig({
  testDir: './tests',
  outputDir: './dist/test-results',
  fullyParallel: true,
  workers: 2,
  timeout: 90000,
  updateSnapshots: 'none',
  use: {
    baseURL: 'http://localhost:6106',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'interactions',
      testMatch: '**/*.e2e.mjs',
      use: { channel: env.LIQUID_GLASS_CHROME_CHANNEL },
    },
    {
      name: 'webkit',
      testMatch: '**/selection.e2e.mjs',
      use: { browserName: 'webkit', launchOptions: {} },
    },
    {
      name: 'visual',
      testMatch: '**/*.visual.mjs',
      workers: 1,
      snapshotPathTemplate: '{testDir}/visual-reference/{platform}/{arg}{ext}',
      use: {
        browserName: 'chromium',
        deviceScaleFactor: 1,
        colorScheme: 'light',
        locale: 'en-US',
        timezoneId: 'UTC',
        viewport: { width: 375, height: 520 },
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
  ],
  webServer: {
    command: 'npx vite preview --outDir dist/storybook --port 6106 --strictPort --bypass-lock',
    url: 'http://localhost:6106',
  },
})
