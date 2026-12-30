'use strict';

const base = require('@playwright/test');

exports.expect = base.expect;

// Fails a test if its page reports an error
exports.test = base.test.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      // One test uses the quirks mode, and Firefox warns about it
      const isExpected = /Quirks Mode/.test(message.text());
      if (['error', 'warning'].includes(message.type()) && !isExpected) errors.push(message.text());
    });
    await use(page);
    base.expect(errors).toEqual([]);
  }
});
