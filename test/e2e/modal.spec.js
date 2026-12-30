'use strict';

const { test, expect } = require('./fixtures');

const example = page => page.locator('#example');
const button = (page, name) => example(page).getByRole('button', { name, exact: true });

test.describe('modal', () => {
  test.beforeEach(({ page }) => page.goto('modal.html'));

  test('returns the selected item, and gives the focus back', async ({ page }) => {
    const opener = button(page, 'Open me!');
    await opener.click();
    const dialog = page.getByRole('dialog', { name: "I'm a modal!" });
    await expect(dialog).toBeFocused();
    await expect(page.locator('body')).toHaveClass(/modal-open/);
    await dialog.getByRole('link', { name: 'item2' }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/modal-open/);
    await expect(page.getByText('Selection from a modal: item2')).toBeVisible();
    await expect(opener).toBeFocused();
  });

  test('keeps the focus inside, and closes with the escape key', async ({ page }) => {
    await button(page, 'Open a component modal!').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('link', { name: 'item1' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('gives the focus back when it is closed during its animation', async ({ page }) => {
    await button(page, 'Open me!').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal, .modal-backdrop')).toHaveCount(0);
    await expect(button(page, 'Open me!')).toBeFocused();
  });

  test('closes with a click on the backdrop, but not at the end of a text selection', async ({ page }) => {
    await button(page, 'Open me!').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeFocused();
    await dialog.getByText('Selected:').hover();
    await page.mouse.down();
    await page.mouse.move(5, 400);
    await page.mouse.up();
    await expect(page.locator('body > .container')).toHaveAttribute('aria-hidden', 'true');
    await dialog.getByRole('link', { name: 'item3' }).click();
    await expect(dialog).toContainText('Selected: item3');
    await page.mouse.click(5, 400);
    await expect(dialog).toHaveCount(0);
  });

  test('stacks several modals', async ({ page }) => {
    await button(page, 'Open multiple modals at once').click();
    await expect(page.locator('.modal')).toHaveCount(2);
    await expect(page.locator('.modal-backdrop')).toHaveCount(1);
    await expect(page.getByRole('dialog', { name: 'The top modal!' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'The bottom modal!' })).toBeVisible();
    await expect(page.locator('.modal')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal, .modal-backdrop')).toHaveCount(0);
  });
});

test.describe('carousel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('carousel.html');
    await page.locator('#example input[type=number]').fill('0');
  });

  test('changes slides with its buttons and its indicators', async ({ page }) => {
    const slide = page.locator('#example .item.active');
    const indicator = page.locator('#example .carousel-indicators > li');
    await expect(slide).toContainText('Slide 0');
    await page.getByRole('button', { name: 'next' }).click();
    await expect(slide).toContainText('Slide 1');
    await expect(indicator.nth(1)).toHaveClass(/active/);
    await indicator.nth(3).click();
    await expect(slide).toContainText('Slide 3');
    await page.getByRole('button', { name: 'next' }).click();
    await expect(slide).toContainText('Slide 0');
    await page.getByRole('button', { name: 'previous' }).click();
    await expect(slide).toContainText('Slide 3');
  });

  test('adds slides, and stops at the last one without looping', async ({ page }) => {
    await button(page, 'Add Slide').click();
    await page.getByLabel('Disable Slide Looping').check();
    await expect(page.getByRole('button', { name: 'previous' })).toHaveClass(/disabled/);
    await page.locator('#example .carousel-indicators > li').nth(4).click();
    await expect(page.locator('#example .item.active')).toContainText('Slide 4');
    await expect(page.getByRole('button', { name: 'next' })).toHaveClass(/disabled/);
  });

  test('changes slides with a timer', async ({ page }) => {
    await page.locator('#example input[type=number]').fill('50');
    await expect(page.locator('#example .item.active')).toContainText('Slide 2');
  });
});

test('collapse closes and opens', async ({ page }) => {
  await page.goto('collapse.html');
  for (const [name, attribute] of [
    ['Vertically', 'isCollapsed'],
    ['Horizontally', 'isCollapsedHorizontal']
  ]) {
    const content = page.locator(`[uib-collapse=${attribute}]`);
    const { width, height } = await content.boundingBox();
    await button(page, `Toggle collapse ${name}`).click();
    await expect(content).not.toHaveClass(/collapsing/);
    await expect(content).toBeHidden();
    await button(page, `Toggle collapse ${name}`).click();
    await expect(content).toHaveClass(/\bin\b/);
    await expect(content).not.toHaveClass(/collapsing/);
    expect(await content.boundingBox()).toMatchObject({ width, height });
  }
});

test.describe('accordion', () => {
  test.beforeEach(({ page }) => page.goto('accordion.html'));

  test('opens one group at a time', async ({ page }) => {
    const first = example(page).getByText('This content is straight in the template.');
    const second = example(page).getByText('Dynamic Group Body - 1');
    await expect(first).toBeVisible();
    await button(page, 'Dynamic Group Header - 1').click();
    await expect(second).toBeVisible();
    await expect(first).toBeHidden();
    await page.getByLabel('Open only one at a time').uncheck();
    await button(page, 'Static Header, initially expanded').click();
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    await button(page, 'Toggle last panel').click();
    await expect(example(page).getByText('This is just some content')).toBeVisible();
  });

  test('works with the keyboard, and with a double click', async ({ page }) => {
    const heading = button(page, 'Dynamic Group Header - 2');
    const content = example(page).getByText('Dynamic Group Body - 2');
    await heading.focus();
    const scroll = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Space');
    await expect(content).toBeVisible();
    await expect(heading).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    await page.keyboard.press('Enter');
    await expect(content).toBeHidden();
    await heading.dblclick();
    await expect(heading).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toBeHidden();
  });
});

test('alert is added and closed', async ({ page }) => {
  await page.goto('alert.html');
  const alerts = page.locator('#example').getByRole('alert');
  await expect(alerts).toHaveCount(3);
  await button(page, 'Add Alert').click();
  await expect(alerts).toHaveCount(4);
  await alerts.filter({ hasText: 'Oh snap!' }).getByRole('button', { name: 'Close' }).click();
  await expect(alerts).toHaveCount(3);
  await expect(alerts.first()).toContainText('Well done!');
  await expect(alerts.nth(1)).toContainText('Another alert!');
});

test('tabs are selected with a click, the keyboard or `active`', async ({ page }) => {
  await page.goto('tabs.html');
  const tabset = page.locator('#example [active=active]');
  const pane = tabset.locator('.tab-pane.active');
  await expect(pane).toHaveText('Static content');
  await tabset.getByRole('link', { name: 'Dynamic Title 1' }).click();
  await expect(pane).toHaveText('Dynamic content 1');
  await tabset.getByRole('link', { name: 'Dynamic Title 2' }).click();
  await expect(pane).toHaveText('Dynamic content 1');
  await button(page, 'Enable / Disable third tab').click();
  await tabset.getByRole('link', { name: 'Dynamic Title 2' }).focus();
  await page.keyboard.press('Enter');
  await expect(pane).toHaveText('Dynamic content 2');
  await expect(tabset.locator('li.active')).toHaveText('Dynamic Title 2');
  await button(page, 'Select second tab').click();
  await expect(pane).toHaveText('Dynamic content 1');
  const dialog = page.waitForEvent('dialog');
  await tabset.getByRole('link', { name: 'Alert!' }).click({ noWaitAfter: true });
  await (await dialog).accept();
  await expect(pane).toContainText("I've got an HTML heading");
});
