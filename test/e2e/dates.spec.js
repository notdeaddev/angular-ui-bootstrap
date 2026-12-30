'use strict';

const { test, expect } = require('./fixtures');

// Opens the page of a component on the given day
async function open(page, name, time) {
  await page.clock.setFixedTime(new Date(time));
  await page.goto(`${name}.html`);
}

test.describe('datepicker', () => {
  const day = (page, name) => page.getByRole('gridcell', { name, exact: true }).getByRole('button');
  const title = page => page.locator('.uib-title');
  const selected = page => page.locator('pre').first();
  const pressed = async (page, ...keys) => {
    for (const key of keys) await page.keyboard.press(key);
  };

  test('selects a date with the mouse', async ({ page }) => {
    await open(page, 'datepicker', '2026-05-15T10:00');
    await expect(selected(page)).toHaveText('Selected date is: Friday, May 15, 2026');
    await day(page, '20').click();
    await expect(selected(page)).toHaveText('Selected date is: Wednesday, May 20, 2026');
    await expect(day(page, '20')).toHaveClass(/btn-info/);
    await expect(day(page, '15')).not.toHaveClass(/btn-info/);

    // Through the months and the years
    await page.locator('.uib-right').click();
    await expect(title(page)).toHaveText('June 2026');
    await title(page).click();
    await title(page).click();
    await expect(title(page)).toHaveText('2021 - 2040');
    await day(page, '2027').click();
    await day(page, 'February').click();
    await expect(title(page)).toHaveText('February 2027');
    await day(page, '14').click();
    await expect(selected(page)).toHaveText('Selected date is: Sunday, February 14, 2027');
  });

  test('selects a date with the keyboard', async ({ page }) => {
    await open(page, 'datepicker', '2026-01-31T10:00');
    await page.locator('.uib-daypicker').focus();
    await pressed(page, 'ArrowLeft', 'ArrowUp', 'Enter');
    await expect(selected(page)).toHaveText('Selected date is: Friday, January 23, 2026');

    // The focus follows the mode
    await pressed(page, 'End', 'Control+ArrowUp');
    await expect(page.locator('.uib-monthpicker')).toBeFocused();
    await pressed(page, 'ArrowRight', 'Enter');
    await expect(page.locator('.uib-daypicker')).toBeFocused();
    await expect(title(page)).toHaveText('February 2026');
    await pressed(page, 'Enter');
    await expect(selected(page)).toHaveText('Selected date is: Saturday, February 28, 2026');
  });

  test('disables the dates before the minimum', async ({ page }) => {
    await open(page, 'datepicker', '2026-05-15T10:00');
    await expect(day(page, '14')).toBeEnabled();
    await page.getByRole('button', { name: 'Min date' }).click();
    await expect(day(page, '14')).toBeDisabled();
    await expect(day(page, '15')).toBeEnabled();
  });
});

test.describe('datepicker popup', () => {
  const input = page => page.locator('input[uib-datepicker-popup]').first();
  const popup = page => page.locator('.uib-datepicker-popup');
  const day = (page, name) => popup(page).getByRole('gridcell', { name, exact: true }).getByRole('button');
  const openPopup = async page => {
    await page.locator('.glyphicon-calendar').first().click();
    await expect(page.locator('.uib-daypicker')).toBeFocused();
  };

  test.beforeEach(({ page }) => open(page, 'datepickerPopup', '2020-05-15T10:00'));

  test('selects a date in the calendar', async ({ page }) => {
    await expect(input(page)).toHaveValue('15-May-2020');
    await openPopup(page);
    await expect(day(page, '16')).toBeDisabled();
    await day(page, '20').click();
    await expect(popup(page)).toHaveCount(0);
    await expect(input(page)).toHaveValue('20-May-2020');

    await openPopup(page);
    await popup(page).getByRole('button', { name: 'Clear' }).click();
    await expect(input(page)).toHaveValue('');
    await expect(input(page)).toBeFocused();
    await openPopup(page);
    await popup(page).getByRole('button', { name: 'Today' }).click();
    await expect(input(page)).toHaveValue('15-May-2020');
  });

  test('is shown under the input, and closes', async ({ page }) => {
    await openPopup(page);
    const [inputBox, popupBox] = [await input(page).boundingBox(), await popup(page).boundingBox()];
    expect(Math.abs(popupBox.x - inputBox.x)).toBeLessThan(2);
    expect(Math.abs(popupBox.y - inputBox.y - inputBox.height)).toBeLessThan(5);

    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.uib-daypicker')).toBeFocused();
    await page.locator('h1').click();
    await expect(popup(page)).toHaveCount(0);
  });

  test('accepts a date that the user types', async ({ page }) => {
    await input(page).fill('3/9/2020'); // the alternative format
    await expect(page.locator('pre').first()).toHaveText('Selected date is: Monday, March 9, 2020');
    await input(page).fill('30-February-2020');
    await expect(input(page)).toHaveClass(/ng-invalid-date/);
    await page.locator('select').selectOption({ label: 'yyyy/MM/dd' });
    await input(page).fill('2020/02/29');
    await expect(input(page)).toHaveClass(/ng-valid-date/);
    await openPopup(page);
    await expect(page.locator('.uib-title')).toHaveText('February 2020');
    await expect(popup(page).locator('.btn-info:not(.uib-datepicker-current)')).toHaveText('29');
  });
});

test('dateparser formats and parses the date', async ({ page }) => {
  await open(page, 'dateparser', '2026-05-15T10:00');
  const [format, date] = [page.getByRole('textbox').first(), page.getByRole('textbox').nth(1)];
  await expect(date).toHaveValue('2026/05/15');
  await format.fill("EEEE d MMMM yyyy 'at' h:mm a");
  await expect(date).toHaveValue('Friday 15 May 2026 at 10:00 AM');
  await date.fill('Saturday 16 May 2026 at 3:30 PM');
  await format.fill('dd/MM/yy HH:mm');
  await expect(date).toHaveValue('16/05/26 15:30');
});

test.describe('timepicker', () => {
  const hours = page => page.getByPlaceholder('HH');
  const minutes = page => page.getByPlaceholder('MM');
  const button = (page, name) => page.locator(`.uib-${name} a`);
  const time = page => page.locator('.alert-info');

  test('changes the time with the buttons, the keyboard and the wheel', async ({ page }) => {
    await open(page, 'timepicker', '2026-05-15T10:20');
    await expect(time(page)).toHaveText('Time is: 10:20 AM');
    await button(page, 'increment.hours').click();
    await button(page, 'decrement.minutes').click();
    await expect(time(page)).toHaveText('Time is: 11:05 AM');
    await hours(page).focus();
    await page.keyboard.press('ArrowUp');
    await expect(time(page)).toHaveText('Time is: 12:05 PM');
    await minutes(page).hover();
    await page.mouse.wheel(0, 100);
    await expect(time(page)).toHaveText('Time is: 11:50 AM');
    await page.getByRole('button', { name: 'AM', exact: true }).click();
    await expect(time(page)).toHaveText('Time is: 11:50 PM');
    await page.getByRole('button', { name: '12H / 24H' }).click();
    await expect(hours(page)).toHaveValue('23');
  });

  test('accepts a time that the user types', async ({ page }) => {
    await open(page, 'timepicker', '2026-05-15T10:20');
    const invalid = page.locator('.has-error');
    await hours(page).fill('7');
    await expect(time(page)).toHaveText('Time is: 7:20 AM');
    await minutes(page).fill('99');
    await expect(hours(page)).toHaveValue('07');
    await expect(invalid).toHaveCount(1);
    await hours(page).fill('');
    await minutes(page).fill('');
    await expect(invalid).toHaveCount(2);
    await minutes(page).blur();
    await expect(invalid).toHaveCount(0);
  });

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
