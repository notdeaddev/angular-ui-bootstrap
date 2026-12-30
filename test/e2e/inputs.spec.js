'use strict';

const { test, expect } = require('./fixtures');

test.describe('typeahead', () => {
  test.beforeEach(({ page }) => page.goto('typeahead.html'));

  test('selects a match with the keyboard and with the mouse', async ({ page }) => {
    const input = page.locator('input[ng-model="selected"]');
    const popup = page.locator('input[ng-model="selected"] + ul');
    const model = page.locator('#example pre').first();

    await input.pressSequentially('ala');
    await expect(popup.locator('li')).toHaveText(['Alabama', 'Alaska']);
    await expect(popup.locator('strong').first()).toHaveText('Ala');
    await expect(popup.locator('li').first()).toHaveClass(/active/);
    const [inputBox, popupBox] = [await input.boundingBox(), await popup.boundingBox()];
    expect(Math.abs(popupBox.x - inputBox.x)).toBeLessThan(2);
    expect(Math.abs(popupBox.y - inputBox.y - inputBox.height)).toBeLessThan(5);

    await input.press('ArrowDown');
    await expect(popup.locator('li').last()).toHaveClass(/active/);
    await input.press('Enter');
    await expect(popup).toBeHidden();
    await expect(input).toHaveValue('Alaska');
    await expect(model).toHaveText('Model: "Alaska"');

    await input.fill('ver');
    await popup.getByText('Vermont').click();
    await expect(input).toHaveValue('Vermont');
    await expect(input).toBeFocused();
    await expect(model).toHaveText('Model: "Vermont"');
  });

  test('closes with Escape and with a click outside', async ({ page }) => {
    const input = page.locator('input[ng-model="selected"]');
    const popup = page.locator('input[ng-model="selected"] + ul');

    await input.fill('o');
    await expect(popup).toBeVisible();
    await input.press('Escape');
    await expect(popup).toBeHidden();

    await input.fill('oh');
    await expect(popup).toBeVisible();
    await page.locator('h1').click();
    await expect(popup).toBeHidden();
    await expect(input).toHaveValue('oh');
  });

  test('shows when it loads, and when there are no results', async ({ page }) => {
    const input = page.locator('input[ng-model="asyncSelected"]');
    const loading = page.locator('.glyphicon-refresh');
    const noResults = page.locator('#example').getByText('No Results Found');

    await input.fill('zzz');
    await expect(loading).toBeVisible();
    await expect(noResults).toBeVisible();
    await expect(loading).toBeHidden();
    await input.fill('');
    await expect(noResults).toBeHidden();

    await input.fill('uta');
    await page.locator('input[ng-model="asyncSelected"] + ul').getByText('Utah').click();
    await expect(input).toHaveValue('Utah');
    await expect(loading).toBeHidden();
  });

  test('does not move the page at the start of a click when it is not editable', async ({ page }) => {
    await page.evaluate(() => {
      const create = (name, attributes, ...children) => {
        const element = document.createElement(name);
        for (const attribute in attributes) element.setAttribute(attribute, attributes[attribute]);
        element.append(...children);
        return element;
      };
      const input = create('input', {
        'ng-model': 'customer',
        'uib-typeahead': 'item for item in search($viewValue)',
        'typeahead-editable': 'false',
        'typeahead-loading': 'loading',
        'typeahead-no-results': 'noResults'
      });
      const test = create(
        'div',
        { id: 'test' },
        input,
        create('p', { 'ng-if': 'loading' }, 'Loading'),
        create(
          'p',
          { 'ng-if': 'noResults' },
          'No results. ',
          create('a', { 'ng-click': 'clicked.push("add")' }, 'Add')
        ),
        create('button', { 'ng-click': 'clicked.push("save")' }, 'Save'),
        create('pre', { 'ng-bind': 'clicked.join()' })
      );
      const example = document.querySelector('#example');
      example.prepend(test);
      window.angular
        .element(example)
        .injector()
        .invoke([
          '$compile',
          '$rootScope',
          '$q',
          ($compile, $rootScope, $q) => {
            const scope = $rootScope.$new();
            scope.clicked = [];
            scope.search = text => (text === 'slow' ? $q.defer().promise : []);
            $compile(test)(scope);
            scope.$digest();
          }
        ]);
    });
    const input = page.locator('#test input');
    const clicked = page.locator('#test pre');

    await input.fill('zzz');
    await page.locator('#test a').click();
    await expect(clicked).toHaveText('add');
    await expect(input).toHaveValue('');

    await input.fill('zzz');
    await page.locator('#test button').click();
    await expect(clicked).toHaveText('add,save');

    await input.fill('slow');
    await expect(page.locator('#test').getByText('Loading')).toBeVisible();
    await page.locator('#test button').click();
    await expect(clicked).toHaveText('add,save,save');
  });

  test('supports debounced models, hints and custom templates', async ({ page }) => {
    const debounced = page.locator('input[ng-model="ngModelOptionsSelected"]');
    await debounced.fill('tex');
    await expect(page.locator('input[ng-model="ngModelOptionsSelected"] + ul')).toBeVisible();
    await debounced.press('Tab');
    await expect(debounced).toHaveValue('Texas');

    const input = page.getByPlaceholder('Custom template');
    const popup = page.locator('[placeholder="Custom template"] + ul');
    await input.focus();
    await expect(popup.locator('li')).toHaveCount(8);
    await input.fill('del');
    await expect(popup.locator('li')).toHaveText(/Delaware\s+\(Dover\)/);
    await expect(page.locator('input[ng-model="customSelected"]').first()).toHaveValue('delaware');
    await input.press('Enter');
    await expect(input).toHaveValue('Delaware');
    await expect(page.locator('input[ng-model="customSelected"]').first()).toHaveValue('');

    const customPopup = page.locator('.custom-popup-wrapper');
    await page.getByPlaceholder('Custom popup template').fill('ari');
    await expect(customPopup.locator('.message')).toBeVisible();
    await customPopup.getByText('Arizona').click();
    await expect(customPopup).toBeHidden();
    await expect(page.locator('#example pre').nth(4)).toContainText('Phoenix');
  });
});

test('pagination follows the user and the model', async ({ page }) => {
  await page.goto('pagination.html');
  const first = page.locator('#example ul').first();
  const selected = page.locator('#example').getByText('The selected page no:');
  await expect(first.locator('.active')).toHaveText('4');

  await first.getByText('Next').click();
  await expect(selected).toHaveText('The selected page no: 5');
  await first.getByText('7', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(selected).toHaveText('The selected page no: 7');
  await expect(first.locator('.pagination-next')).toHaveClass(/disabled/);
  await expect(first.locator('.pagination-next a')).toHaveAttribute('tabindex', '-1');

  await page.getByRole('button', { name: 'Set current page to: 3' }).click();
  await expect(first.locator('.active')).toHaveText('3');
  await expect(first.locator('.pagination-next a')).not.toHaveAttribute('tabindex');

  const numbered = page.locator('#example ul[boundary-link-numbers]').first();
  await numbered.getByText('18').click();
  await expect(page.locator('#example').getByText('Page: 18 / 18')).toBeVisible();
  await expect(numbered.locator('.pagination-page')).toHaveText(['1', '...', '14', '15', '16', '17', '18']);
});

test('pager goes to the previous and next pages', async ({ page }) => {
  await page.goto('pager.html');
  const current = page.locator('#example pre');
  const next = page.locator('#example .next');

  await page.locator('#example .previous a').click();
  await expect(current).toHaveText('You are currently on page 3');
  for (let i = 4; i <= 7; i++) {
    await next.locator('a').click();
    await expect(current).toHaveText(`You are currently on page ${i}`);
  }
  await expect(next).toHaveClass(/disabled/);
});

test('rating changes with the mouse and the keyboard', async ({ page }) => {
  await page.goto('rating.html');
  const slider = page.getByRole('slider').first();
  const stars = slider.locator('i');
  const rate = page.locator('#example pre b').first();
  await expect(stars).toHaveCount(10);
  await expect(rate).toHaveText('7');

  await stars.nth(1).hover();
  await expect(page.locator('#example .label')).toHaveText('20%');
  await expect(slider.locator('.glyphicon-star')).toHaveCount(2);
  await stars.nth(1).click();
  await expect(rate).toHaveText('2');
  await page.locator('h1').hover();
  await expect(page.locator('#example .label')).toBeHidden();

  await slider.press('ArrowRight');
  await expect(rate).toHaveText('3');
  await slider.press('ArrowDown');
  await expect(rate).toHaveText('2');
  await expect(slider).toHaveAttribute('aria-valuenow', '2');

  await page.getByRole('button', { name: 'Toggle Readonly' }).click();
  await stars.nth(4).click();
  await slider.press('ArrowRight');
  await expect(rate).toHaveText('2');
});

test('progressbar shows its values', async ({ page }) => {
  await page.goto('progressbar.html');
  const bars = page.getByRole('progressbar');
  await expect(bars.nth(0)).toHaveAttribute('style', 'width: 55%;');
  await expect(bars.nth(2)).toHaveAttribute('aria-valuetext', '83%');

  await page.getByRole('button', { name: 'Randomize' }).first().click();
  const text = await bars.nth(3).textContent();
  await expect(bars.nth(3)).toHaveAttribute('style', `width: ${parseInt(text, 10) / 2}%;`);
  await expect(bars.nth(4)).toHaveAttribute('style', /transition: none/);

  await page.getByRole('button', { name: 'Randomize' }).last().click();
  const widths = await bars.evaluateAll(elements => elements.slice(6).map(element => parseFloat(element.style.width)));
  expect(widths.length).toBeGreaterThan(0);
  expect(Math.min(...widths)).toBeGreaterThan(0);
  expect(widths.reduce((total, width) => total + width)).toBeLessThan(100.1);
});

test('buttons change their models', async ({ page }) => {
  await page.goto('buttons.html');
  const example = page.locator('#example');
  const single = example.getByRole('button', { name: 'Single Toggle' });
  await expect(single).toHaveClass(/active/);
  await single.press('Space');
  await expect(single).not.toHaveClass(/active/);
  await expect(example.locator('pre').first()).toHaveText('0');

  const group = index => example.locator('.btn-group').nth(index);
  await group(0).getByText('Left').click();
  await group(0).getByText('Middle').click();
  await expect(example.getByText('Results:')).toHaveText('Results: ["left"]');

  const radio = example.locator('pre').last();
  await group(1).getByText('Right').click();
  await expect(radio).toHaveText('Right');
  await expect(group(2).getByText('Right')).toHaveClass(/active/);
  await group(2).getByText('Right').click();
  await expect(radio).toHaveText('Right');
  await example.getByRole('button', { name: 'Toggle uncheckable' }).click();
  await group(2).getByText('Right').click();
  await expect(radio).toHaveText('null');
});
