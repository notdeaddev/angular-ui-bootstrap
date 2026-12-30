#!/usr/bin/env node
'use strict';

// Builds the web site in build/site, with one page for each src/<component>/docs. Needs dist/.

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const pkg = require('../package.json');

const rootDir = path.resolve(__dirname, '..');
const siteDir = path.join(rootDir, 'build/site');
const read = file => fs.readFileSync(path.join(rootDir, file), 'utf8');
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const components = fs
  .readdirSync(path.join(rootDir, 'src'))
  .filter(name => fs.existsSync(path.join(rootDir, 'src', name, 'docs')))
  .sort();
const titleOf = name => (name[0].toUpperCase() + name.slice(1)).replace(/(?<=[a-z])(?=[A-Z])/g, ' ');

const libraries = {
  'angular.js': 'angular/angular.min.js',
  'angular-animate.js': 'angular-animate/angular-animate.min.js',
  'angular-sanitize.js': 'angular-sanitize/angular-sanitize.min.js',
  'angular-touch.js': 'angular-touch/angular-touch.min.js',
  'angular-csp.css': 'angular/angular-csp.css',
  'css/bootstrap.css': 'bootstrap/dist/css/bootstrap.min.css',
  fonts: 'bootstrap/dist/fonts'
};

// The pages work with a strict Content Security Policy: no inline scripts, and the styles of the components in a file
const page = (current, title, content, script = '') => `<!doctype html>
<html lang="en" ng-app="ui.bootstrap.demo" ng-csp>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="css/bootstrap.css">
  <link rel="stylesheet" href="angular-csp.css">
  <link rel="stylesheet" href="ui-bootstrap-csp.css">
  <link rel="stylesheet" href="site.css">
</head>
<body>
<div class="container">
  <div class="row">
    <nav class="col-sm-3">
      <h4><a href="./">UI Bootstrap ${pkg.version}</a></h4>
      <ul class="nav nav-pills nav-stacked">
        ${components
          .map(
            name => `<li${name === current ? ' class="active"' : ''}><a href="${name}.html">${titleOf(name)}</a></li>`
          )
          .join('\n        ')}
      </ul>
    </nav>
    <main class="col-sm-9">
${content}
    </main>
  </div>
</div>
<script src="angular.js"></script>
<script src="angular-animate.js"></script>
<script src="angular-sanitize.js"></script>
<script src="angular-touch.js"></script>
<script src="ui-bootstrap-tpls.js"></script>
<script src="site.js"></script>${script}
</body>
</html>
`;

const componentPage = name => {
  const [html, js, readme] = ['demo.html', 'demo.js', 'readme.md'].map(file => read(`src/${name}/docs/${file}`));
  return page(
    name,
    `${titleOf(name)} - UI Bootstrap`,
    `<h1>${titleOf(name)} <small>ui.bootstrap.${name}</small></h1>
<section id="example">
${html}
</section>
<h2>Source of the example</h2>
<pre class="pre-scrollable" ng-non-bindable>${escapeHtml(html)}</pre>
<pre class="pre-scrollable" ng-non-bindable>${escapeHtml(js)}</pre>
<h2>Documentation</h2>
<div ng-non-bindable>
${marked.parse(readme)}
</div>`,
    `\n<script src="${name}.js"></script>`
  );
};

fs.rmSync(siteDir, { recursive: true, force: true });
fs.cpSync(path.join(rootDir, 'dist'), siteDir, { recursive: true });
fs.cpSync(path.join(rootDir, 'docs/site'), siteDir, { recursive: true });
for (const [to, from] of Object.entries(libraries)) {
  fs.cpSync(path.join(rootDir, 'node_modules', from), path.join(siteDir, to), { recursive: true });
}
for (const name of components) {
  fs.writeFileSync(path.join(siteDir, `${name}.html`), componentPage(name));
  fs.copyFileSync(path.join(rootDir, 'src', name, 'docs/demo.js'), path.join(siteDir, `${name}.js`));
}
const start = `<div ng-non-bindable>\n${marked.parse(read('README.md'))}\n</div>`;
fs.writeFileSync(path.join(siteDir, 'index.html'), page('', 'UI Bootstrap', start));
console.log(`Built ${components.length + 1} pages in ${siteDir}`);
