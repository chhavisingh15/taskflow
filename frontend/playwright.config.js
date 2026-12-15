import { defineConfig } from '@playwright/test'

const baseURL = process.env.TASKFLOW_LOCAL === '1' ? 'http://127.0.0.1:8000' : 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './e2e',
  timeout: 90000,
  expect: { timeout: 10000 },
  use: {
    baseURL,
    reducedMotion: 'reduce',
    channel: process.platform === 'win32' ? 'msedge' : undefined,
  },
  webServer: process.env.TASKFLOW_LOCAL === '1' ? undefined : {
    timeout: 120000,
    command: 'npm run preview -- --host 127.0.0.1 --strictPort',
    url: baseURL,
  },
})
