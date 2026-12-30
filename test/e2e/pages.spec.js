'use strict';

const fs = require('fs');
const path = require('path');
const { test, expect } = require('./fixtures');

const pages = fs.readdirSync(path.resolve(__dirname, '../../build/site')).filter(file => file.endsWith('.html'));

for (const file of pages) {
  test(`${file} loads without errors`, async ({ page, baseURL }) => {
    await page.goto(file);
    expect(await page.evaluate(() => !!window.jQuery)).toBe(baseURL.endsWith('/jquery/'));
    if (file !== 'index.html') await expect(page.locator('#example')).not.toContainText('{{');
  });
}
