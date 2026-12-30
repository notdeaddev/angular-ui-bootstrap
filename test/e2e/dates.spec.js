'use strict';

const { test, expect } = require('./fixtures');

// Opens the page of a component on the given day
async function open(page, name, time) {
  await page.clock.setFixedTime(new Date(time));
  await page.goto(`${name}.html`);
}

test.describe('timepicker', () => {
  const hours = page => page.getByPlaceholder('HH');
  const minutes = page => page.getByPlaceholder('MM');
  const button = (page, name) => page.locator(`.uib-${name} a`);
  const time = page => page.locator('.alert-info');

  test.describe('on the days when daylight saving time changes', () => {
    test.use({ timezoneId: 'Europe/Paris' });

    test('passes the hour that exists twice', async ({ page }) => {
      await open(page, 'timepicker', '2026-10-25T02:45:00+02:00');
      await button(page, 'increment.minutes').click();
      await expect(minutes(page)).toHaveValue('00');
      await expect(hours(page)).toHaveValue('02');
      await button(page, 'increment.hours').click();
      await expect(hours(page)).toHaveValue('03');
      for (const hour of ['02', '02', '01']) {
        await button(page, 'decrement.hours').click();
        await expect(hours(page)).toHaveValue(hour);
      }
    });

    test('keeps the hour when the user changes AM or PM', async ({ page }) => {
      await open(page, 'timepicker', '2026-03-29T01:30:00+01:00');
      const meridian = page.locator('.am-pm button');
      await meridian.click();
      await expect(time(page)).toHaveText('Time is: 1:30 PM');
      await meridian.click();
      await expect(time(page)).toHaveText('Time is: 1:30 AM');
    });
  });
});
