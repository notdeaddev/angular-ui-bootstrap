/* global window, document */
// Creates the npm package in build/package.tgz, installs it as an application does, and loads it in a browser:
// the whole library, each component on its own, and the scripts of dist/.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { chromium } = require('@playwright/test');

const root = path.join(__dirname, '..');
const build = path.join(root, 'build');
const app = path.join(build, 'package-test');
const library = path.join(app, 'node_modules/angular-ui-bootstrap');

async function main() {
  execSync('npm run build', { cwd: root, stdio: 'ignore' });
  fs.rmSync(app, { recursive: true, force: true });
  fs.mkdirSync(library, { recursive: true });
  const [{ filename }] = JSON.parse(execSync('npm pack --json --pack-destination build', { cwd: root }));
  fs.renameSync(path.join(build, filename), path.join(build, 'package.tgz'));
  execSync('tar -xzf ../../../package.tgz --strip-components=1', { cwd: library });

  const angular = fs.readFileSync(require.resolve('angular/angular.js'), 'utf8');
  const components = fs.readdirSync(path.join(library, 'src'));
  const pages = {
    dist: fs.readFileSync(path.join(library, 'dist/ui-bootstrap-tpls.js'), 'utf8'),
    'dist, minified': fs.readFileSync(path.join(library, 'dist/ui-bootstrap-tpls.min.js'), 'utf8'),
    index: bundle("require('angular-ui-bootstrap'); window.moduleName = 'ui.bootstrap';")
  };
  for (const component of components) {
    pages[component] = bundle(`window.moduleName = require('angular-ui-bootstrap/src/${component}');`);
  }

  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  let failures = 0;
  await Promise.all(
    Object.entries(pages).map(async ([name, code]) => {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addScriptTag({ content: angular });
      await page.addScriptTag({ content: code });
      // Creates all the services and directives, to find the missing dependencies
      const message = await page.evaluate(() => {
        try {
          const module = window.moduleName || 'ui.bootstrap';
          const injector = angular.bootstrap(document.createElement('div'), [module], { strictDi: true });
          const visited = {};
          (function visit(name) {
            if (visited[name] || name === 'ng') return;
            visited[name] = true;
            angular.module(name).requires.forEach(visit);
            angular.module(name)._invokeQueue.forEach(([provider, method, [item]]) => {
              if (provider === '$compileProvider') injector.get(`${item}Directive`);
              if (provider === '$filterProvider') injector.get(`${item}Filter`);
              if (provider === '$provide' && method !== 'constant') injector.get(item);
            });
          })(module);
          return Object.keys(visited).length > 1 || module !== 'ui.bootstrap' ? '' : 'no component';
        } catch (error) {
          return error.message;
        }
      });
      if (message) errors.push(message);
      if (errors.length) {
        failures++;
        console.error(`${name}: ${errors.join('\n')}`);
      }
    })
  );
  console.log(`${Object.keys(pages).length} ways to load the package, ${failures} failures`);
  void browser.close(); // slow on some computers
  process.stdout.write('', () => process.exit(failures ? 1 : 0));
}

function bundle(contents) {
  return esbuild
    .buildSync({
      stdin: { contents, resolveDir: app },
      bundle: true,
      write: false,
      outdir: app,
      logLevel: 'error'
    })
    .outputFiles.find(file => file.path.endsWith('.js')).text;
}

main();
