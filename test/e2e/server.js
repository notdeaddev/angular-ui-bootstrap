'use strict';

// Serves build/site with a strict Content Security Policy:
//   /jqlite/   with Trusted Types
//   /jquery/   with jQuery, which does not support Trusted Types in version 3

const fs = require('fs');
const http = require('http');
const path = require('path');

const siteDir = path.resolve(__dirname, '../../build/site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const policy = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'";
const trustedTypes = "require-trusted-types-for 'script'; trusted-types angularjs";

function read(name) {
  if (name === 'jquery.js') return fs.readFileSync(require.resolve('jquery'));
  return fs.readFileSync(path.join(siteDir, path.normalize(`/${name || 'index.html'}`)));
}

http
  .createServer((request, response) => {
    const [, folder, name] = new URL(request.url, 'http://localhost').pathname.split(/^\/(jqlite|jquery)\//);
    try {
      const type = types[path.extname(name || 'index.html')] || 'application/octet-stream';
      let content = read(name);
      if (folder === 'jquery' && type.startsWith('text/html')) {
        content = content.toString().replace('<script', '<script src="jquery.js"></script>\n<script');
      }
      response.writeHead(200, {
        'Content-Type': type,
        'Content-Security-Policy': folder === 'jquery' ? policy : `${policy}; ${trustedTypes}`
      });
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  })
  .listen(process.env.E2E_PORT || 8001);
