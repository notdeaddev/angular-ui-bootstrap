#!/usr/bin/env node
'use strict';

// Builds dist/ and template/**/*.html.js

const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const pkg = require('../package.json');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const banner = `/*
 * ${pkg.name}
 * ${pkg.homepage}

 * Version: ${pkg.version}
 * License: ${pkg.license}
 */`;

const read = file => fs.readFileSync(path.join(rootDir, file), 'utf8');
const list = pattern =>
  fs
    .globSync(pattern, { cwd: rootDir })
    .map(file => file.replaceAll('\\', '/'))
    .sort();
const quote = names => names.map(name => `"${name}"`).join(',');

// The components, each one after its dependencies
function getModules() {
  const modules = new Map();

  function add(name) {
    if (modules.has(name)) return;
    const code = read(`src/${name}/${name === 'datepickerPopup' ? 'popup' : name}.js`);
    const dependencies = code.match(/angular\.module\([^[]*\[([^\]]*)\]/)[1];
    for (const [, dependency] of dependencies.matchAll(/ui\.bootstrap\.(\w+)/g)) add(dependency);
    modules.set(name, {
      name,
      code,
      css: list(`src/${name}/*.css`).map(read),
      templates: list(`template/${name}/*.html`)
    });
  }

  fs.readdirSync(path.join(rootDir, 'src')).sort().forEach(add);
  return [...modules.values()];
}

function templateToJs(file) {
  const id = `uib/${file}`;
  const content = read(file)
    .split('\n')
    .map(line => `    ${JSON.stringify(line)}`)
    .join(' +\n')
    .replace(/" \+\n/g, '\\n" +\n');
  return `angular.module("${id}", []).run(["$templateCache", function ($templateCache) {
  $templateCache.put("${id}",
${content});
}]);
`;
}

// Adds the styles to the page, unless its Content Security Policy forbids it: it then has to load the CSS file
function cssToJs(name, css) {
  const { code } = esbuild.transformSync(css, { loader: 'css', minify: true, target: 'chrome1' });
  const flag = `angular.$$uib${name[0].toUpperCase()}${name.slice(1)}Css`;
  return `angular.module('ui.bootstrap.${name}').run(function() {!angular.$$csp().noInlineStyle && !${flag} && angular.element(document).find('head').prepend(angular.element('<style></style>').text('${code.trim().replace(/[\\']/g, '\\$&')}')); ${flag} = true; });`;
}

function write(name, code) {
  fs.writeFileSync(path.join(distDir, name), code);
  if (!name.endsWith('.js')) return;
  const minified = esbuild.transformSync(code, { minify: true, target: 'es5', legalComments: 'none' }).code;
  fs.writeFileSync(path.join(distDir, name.replace(/\.js$/, '.min.js')), `${banner}\n${minified}`);
}

function build() {
  const modules = getModules();
  const names = quote(modules.map(({ name }) => `ui.bootstrap.${name}`));
  const templates = modules.flatMap(module => module.templates);
  const templatesJs = templates.map(templateToJs);
  const css = modules.flatMap(module => module.css);
  const cssJs = modules.flatMap(({ name, css }) => css.map(content => cssToJs(name, content))).join('\n');
  const code = modules.map(module => module.code);

  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir);
  templates.forEach((file, i) => fs.writeFileSync(path.join(rootDir, `${file}.js`), templatesJs[i]));

  write('ui-bootstrap.js', `${banner}angular.module("ui.bootstrap", [${names}]);\n${code.join('\n')}${cssJs}`);
  write(
    'ui-bootstrap-tpls.js',
    `${banner}angular.module("ui.bootstrap", ["ui.bootstrap.tpls", ${names}]);\n` +
      `angular.module("ui.bootstrap.tpls", [${quote(templates.map(file => `uib/${file}`))}]);\n` +
      [...code, ...templatesJs].join('\n') +
      cssJs
  );
  write(
    'ui-bootstrap-csp.css',
    `/* Include this file in your html if you are using the CSP mode. */\n\n${css.join('\n')}`
  );
  console.log(`Built UI Bootstrap ${pkg.version}: ${modules.length} modules, ${templates.length} templates`);
}

build();
