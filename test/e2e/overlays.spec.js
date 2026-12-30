'use strict';

const { test, expect } = require('./fixtures');

const button = (page, name) => page.locator('#example').getByRole('button', { name });
const box = async locator => {
  const { x, y, width, height } = await locator.boundingBox();
  return { left: x, top: y, right: x + width, bottom: y + height };
};

test.describe('dropdown', () => {
  const openMenu = page => page.locator('.dropdown-menu:visible');

  test.beforeEach(({ page }) => page.goto('dropdown.html'));

  test('opens, and closes with a click or Escape', async ({ page }) => {
    const toggle = page.locator('#single-button');
    await toggle.click();
    await expect(openMenu(page)).toHaveCount(1);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(openMenu(page)).toHaveCount(0);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();

    await toggle.click();
    await openMenu(page).getByText('Something else here').click();
    await expect(openMenu(page)).toHaveCount(0);

    await toggle.click();
    await page.locator('h1').click();
    await expect(openMenu(page)).toHaveCount(0);
    await expect(toggle).toBeFocused();

    await toggle.click();
    await page.locator('#split-button').click();
    await expect(openMenu(page)).toHaveCount(0);
    await expect(page.locator('#split-button')).toBeFocused();
  });

  test('moves with the arrow keys, also after another dropdown', async ({ page }) => {
    await page.locator('#single-button').click();
    await button(page, 'Dropdown with keyboard navigation').click();
    // With ngAnimate, the first menu can still be visible, and a link that is not visible cannot have the focus
    const links = page.locator('[aria-labelledby="simple-btn-keyboard-nav"] a');
    await expect(links.nth(0)).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(links.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(links.nth(0)).toBeFocused();
  });

  for (const name of ['Dropdown on Body', 'Dropdown in Container', 'Inline Dropdown']) {
    test(`shows the menu below its toggle: ${name}`, async ({ page }) => {
      const toggle = button(page, name).last();
      await toggle.click();
      await expect(openMenu(page)).toHaveCount(1);
      const [menuBox, toggleBox] = [await box(openMenu(page)), await box(toggle)];
      expect(Math.abs(menuBox.left - toggleBox.left)).toBeLessThan(3);
      expect(Math.abs(menuBox.top - toggleBox.bottom)).toBeLessThan(5);

      await openMenu(page).getByText('Another action').click();
      await expect(openMenu(page)).toHaveCount(0);
      await expect(page.locator('.uib-dropdown-open')).toHaveCount(0);
    });
  }

  test('shows the menu on a body that is positioned, in quirks mode', async ({ page }) => {
    await page.route('**/dropdown.html', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace('<!doctype html>', '') });
    });
    await page.reload();
    expect(await page.evaluate(() => document.compatMode)).toBe('BackCompat');
    await page.evaluate(() => {
      document.body.style.position = 'relative';
      window.scrollTo(0, 50);
    });
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const toggle = button(page, 'Dropdown on Body').last();
    await toggle.click();
    const [menuBox, toggleBox] = [await box(openMenu(page)), await box(toggle)];
    expect(Math.abs(menuBox.top - toggleBox.bottom)).toBeLessThan(5);
  });

  test('shows a menu on the body whose template starts with a comment', async ({ page }) => {
    // Higher than the page, where a menu that is measured at the wrong place adds a scrollbar
    await page.setViewportSize({ width: 1000, height: 4000 });
    await page.evaluate(() => {
      const host = document.createElement('div');
      host.setAttribute('uib-dropdown', '');
      host.setAttribute('dropdown-append-to-body', '');
      const toggle = document.createElement('button');
      toggle.setAttribute('uib-dropdown-toggle', '');
      toggle.textContent = 'With a comment';
      const menu = document.createElement('ul');
      menu.setAttribute('uib-dropdown-menu', '');
      menu.setAttribute('template-url', 'comment.html');
      host.append(toggle, menu);
      const example = document.getElementById('example');
      example.append(host);

      const injector = window.angular.element(example).injector();
      const template = '<!-- Menu --><ul class="dropdown-menu dropdown-menu-right"><li><a href>Item</a></li></ul>';
      injector.get('$templateCache').put('comment.html', template);
      injector.get('$compile')(host)(injector.get('$rootScope'));
    });
    const toggle = button(page, 'With a comment');
    for (let i = 0; i < 2; i++) {
      await toggle.click();
      await expect(openMenu(page)).toHaveText('Item');
      const [menuBox, hostBox] = [await box(openMenu(page)), await box(toggle.locator('..'))];
      expect(Math.abs(menuBox.right - hostBox.right)).toBeLessThan(3);
      expect(Math.abs(menuBox.top - hostBox.bottom)).toBeLessThan(5);
      await toggle.click();
      await expect(openMenu(page)).toHaveCount(0);
    }
  });

  test('loads the menu from a template each time it opens', async ({ page }) => {
    for (let i = 0; i < 2; i++) {
      await button(page, 'Dropdown using template').click();
      await expect(openMenu(page).getByText('Action in Template', { exact: true })).toHaveCount(1);
      await button(page, 'Dropdown using template').click();
      await expect(openMenu(page)).toHaveCount(0);
    }
  });
});

test.describe('tooltip', () => {
  const tooltip = page => page.locator('.tooltip');

  test.beforeEach(({ page }) => page.goto('tooltip.html'));

  test('opens beside the element while the mouse is over it', async ({ page }) => {
    for (const placement of ['top', 'right', 'bottom-left']) {
      await page.locator('#example select').selectOption({ label: placement });
      const target = button(page, `Tooltip ${placement}`);
      await target.hover();
      await expect(tooltip(page)).toHaveText(`On the ${placement}`);
      await expect(tooltip(page)).not.toHaveClass(/uib-position-measure/);

      const [tip, host] = [await box(tooltip(page)), await box(target)];
      if (placement === 'top') expect(Math.abs(tip.bottom - host.top)).toBeLessThan(5);
      if (placement === 'right') expect(Math.abs(tip.left - host.right)).toBeLessThan(5);
      if (placement === 'bottom-left') expect(Math.abs(tip.left - host.left)).toBeLessThan(5);

      await page.locator('h1').hover();
      await expect(tooltip(page)).toHaveCount(0);
    }
  });

  test('shows HTML and templates, and closes with Escape', async ({ page }) => {
    await page.getByRole('link', { name: 'scope variable' }).hover();
    await expect(tooltip(page).locator('b')).toHaveText('bold');
    await page.keyboard.press('Escape');
    await expect(tooltip(page)).toHaveCount(0);

    await page.getByRole('link', { name: 'Custom template' }).hover();
    await expect(tooltip(page)).toHaveText('Special Tooltip with markup and dynamic');
  });

  test('opens with the focus, or with an expression', async ({ page }) => {
    await page.locator('input[value="Click me!"]').focus();
    await expect(tooltip(page)).toHaveText('See? Now click away...');
    await page.keyboard.press('Tab');
    await expect(tooltip(page)).toHaveCount(0);

    await button(page, 'Toggle tooltip').click();
    await expect(tooltip(page)).toHaveText('Hello!');
    await button(page, 'Toggle tooltip').click();
    await expect(tooltip(page)).toHaveCount(0);
  });
});

test.describe('popover', () => {
  const popover = page => page.locator('.popover');

  test.beforeEach(({ page }) => page.goto('popover.html'));

  test('opens and closes with a click, and has a live template', async ({ page }) => {
    const toggle = button(page, 'Popover With Template');
    await toggle.click();
    await expect(popover(page).locator('.popover-title')).toHaveText('Title');
    await popover(page).locator('input').fill('Another title');
    await expect(popover(page).locator('.popover-title')).toHaveText('Another title');

    await toggle.click();
    await expect(popover(page)).toHaveCount(0);
  });

  test('changes its placement', async ({ page }) => {
    await page.locator('#example select').selectOption({ label: 'right-bottom' });
    const toggle = button(page, 'Popover right-bottom');
    await toggle.click();
    await expect(popover(page)).toHaveClass(/right-bottom/);
    await expect(popover(page)).not.toHaveClass(/uib-position-measure/);
    const [popoverBox, toggleBox] = [await box(popover(page)), await box(toggle)];
    expect(popoverBox.left).toBeGreaterThanOrEqual(toggleBox.right);
    expect(Math.abs(popoverBox.bottom - toggleBox.bottom)).toBeLessThan(3);
  });
});

test('position measures the example', async ({ page }) => {
  await page.goto('position.html');
  await button(page, 'Get values').click();
  const example = page.locator('#example');
  await expect(example).toContainText('offsetParent: type: DIV, id: posdemoparent');
  await expect(example).toContainText('scrollParent: type: DIV, id: posdemoparent');
  await expect(example).toContainText('"placement":"bottom-left"');

  await page.getByLabel('Parent relative').uncheck();
  await page.getByLabel('Parent scrollable').uncheck();
  await button(page, 'Get values').click();
  await expect(example).toContainText('offsetParent: type: MAIN');
  await expect(example).toContainText('scrollParent: type: HTML');
});
