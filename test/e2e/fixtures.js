'use strict';

const base = require('@playwright/test');

exports.expect = base.expect;

// Fails a test if its page reports an error
exports.test = base.test.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type())) errors.push(message.text());
    });
    await use(page);
    base.expect(errors).toEqual([]);
  }
});
