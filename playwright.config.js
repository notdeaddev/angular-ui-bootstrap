'use strict';

const { defineConfig } = require('@playwright/test');

const origin = `http://localhost:${process.env.E2E_PORT || 8001}`;
const browserName = process.env.E2E_BROWSER || 'chromium';

// The examples, with the jqLite of AngularJS and with jQuery: see test/e2e/server.js
module.exports = defineConfig({
  testDir: 'test/e2e',
  outputDir: 'build/e2e-results',
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: process.env.CI ? '100%' : '50%',
  reporter: process.env.CI ? [['github'], ['list']] : 'dot',
  use: {
    browserName,
    launchOptions: {
      executablePath: browserName === 'chromium' ? process.env.CHROME_BIN || undefined : undefined,
      ignoreDefaultArgs: ['--hide-scrollbars'] // they matter for the position of the menus
    },
    trace: { mode: 'retain-on-failure', screenshots: false }
  },
  projects: ['jqlite', 'jquery'].map(name => ({ name, use: { baseURL: `${origin}/${name}/` } })),
  webServer: { command: 'node test/e2e/server.js', url: `${origin}/jqlite/` }
});
