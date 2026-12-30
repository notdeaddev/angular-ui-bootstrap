#!/usr/bin/env node
'use strict';

// Runs the specs in a browser: node scripts/test-unit.js [suite] [filter]. Without a suite, it runs all of them.
//   TEST_BROWSER=firefox   use Firefox instead of Chromium
//   CHROME_BIN=<path>      use that Chrome instead of the one Playwright installs
//   --serve                only serve the suite, to debug it in a browser of your choice

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const playwright = require('@playwright/test');
const { runSpecs, startServer } = require('jasmine-browser-runner');

const rootDir = path.resolve(__dirname, '..');

// The specs themselves need jQuery. The examples are tested without it: see test/e2e.
const suite = (jquery, suffix = '') => [
  `node_modules/${jquery}/dist/jquery.js`,
  `node_modules/angular${suffix}/angular.js`,
  `node_modules/angular-mocks${suffix}/angular-mocks.js`,
  `node_modules/angular-sanitize${suffix}/angular-sanitize.js`,
  'test/helpers.js',
  ...glob('src/*/*.js').filter(file => !/\/index(-nocss)?\.js$/.test(file)),
  ...glob('template/*/*.html.js')
];
const suites = {
  'jquery-3': suite('jquery'),
  'jquery-2': suite('jquery-2.2'),
  'angular-1.8': suite('jquery', '-1.8')
};

function glob(pattern) {
  return fs
    .globSync(pattern, { cwd: rootDir })
    .map(file => file.replaceAll('\\', '/'))
    .sort();
}

// jasmine-browser-runner needs three WebDriver methods, which Playwright provides for all the browsers
async function launch(browserName) {
  const browser = await playwright[browserName].launch(
    browserName === 'chromium' ? { executablePath: process.env.CHROME_BIN || undefined } : {}
  );
  const page = await browser.newPage();
  page.on('console', message => console.log(`[${message.type()}] ${message.text()}`));
  return {
    get: url => page.goto(url, { timeout: 120000 }),
    executeScript: body => page.evaluate(`(() => {${body}})()`),
    // Not awaited, because it can take minutes on Windows: the browser ends with this process anyway
    close: async () => void browser.close()
  };
}

// In parallel, but with the output of one suite after the other
async function runAll() {
  const runs = Object.keys(suites).map(
    name =>
      new Promise(resolve => {
        const child = spawn(process.execPath, [__filename, name]);
        let output = '';
        for (const stream of [child.stdout, child.stderr]) stream.on('data', data => (output += data));
        child.on('close', code => {
          console.log(`\n=== ${name}: ${code ? 'FAILED' : 'passed'}\n${output}`);
          if (code) process.exitCode = 1;
          resolve();
        });
      })
  );
  await Promise.all(runs);
}

async function main() {
  const args = process.argv.slice(2);
  const [name, filter] = args.filter(arg => arg !== '--serve');
  if (!name) return runAll();
  if (!suites[name]) throw new Error(`Usage: test-unit.js [${Object.keys(suites).join('|')}] [filter]`);

  const options = {
    projectBaseDir: rootDir,
    srcDir: '.',
    srcFiles: suites[name],
    specDir: '.',
    specFiles: glob('src/*/test/*.spec.js'),
    env: { random: false, forbidDuplicateNames: false }
  };
  if (args.includes('--serve')) return startServer(options);

  const driver = await launch(process.env.TEST_BROWSER || 'chromium');
  const result = await runSpecs({ ...options, filter }, { buildWebdriver: () => driver });
  if (result.overallStatus === 'incomplete') console.error(`Incomplete: ${result.incompleteReason}`);
  process.stdout.write('', () => process.exit());
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
