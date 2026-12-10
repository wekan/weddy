'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const BoardPage = require('../tests/playwright/pages/BoardPage');

test('mouse and touch move the open card while a caret tap still collapses it', async ({ boardPage: page, board, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch uses the Chromium DevTools protocol');
  await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
  await page.reload();
  await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');
  const card = page.locator('.card-details');
  const caret = card.locator('.card-collapse-toggle');
  await expect(caret).toBeVisible();

  const start = await card.boundingBox();
  const control = await caret.boundingBox();
  const x = Math.round(control.x + control.width / 2);
  const y = Math.round(control.y + control.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 100, y + 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => card.boundingBox()).toMatchObject({ x: start.x - 100, y: start.y + 60 });
  await expect(card).not.toHaveClass(/card-details-collapsed/);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const point = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }]
  });
  await point('touchStart', x - 100, y + 60);
  await point('touchMove', x - 124, y + 80);
  await point('touchMove', x - 160, y + 100);
  await point('touchEnd');
  await expect.poll(() => card.boundingBox()).toMatchObject({ x: start.x - 160, y: start.y + 100 });
  await expect(card).not.toHaveClass(/card-details-collapsed/);

  await point('touchStart', x - 160, y + 100);
  await point('touchEnd');
  await expect(card).toHaveClass(/card-details-collapsed/);
  await card.locator('.card-details-title-edit-zone').click();
  await expect(card.locator('.js-edit-card-title')).toBeVisible();
});

test('the desktop drag preference restricts window dragging to the handle', async ({ boardPage: page, board, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch uses the Chromium DevTools protocol');
  await page.evaluate(async () => {
    localStorage.setItem('wekan-mobile-mode', 'false');
    await Meteor.callAsync('toggleDesktopDragHandles', true);
  });
  await page.reload();
  await new BoardPage(page).clickCard(board.listIds[0], 'Alpha Card');

  const card = page.locator('.card-details');
  const handle = card.locator('.js-card-drag-handle');
  await expect(handle).toBeVisible();
  const before = await card.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const drag = async target => {
    const box = await target.boundingBox();
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    const point = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }]
    });
    await point('touchStart', x, y);
    await point('touchMove', x - 25, y + 20);
    await point('touchMove', x - 90, y + 65);
    await point('touchEnd');
  };
  await drag(card.locator('.card-collapse-toggle'));
  expect(await card.boundingBox()).toEqual(before);
  await drag(handle);
  await expect.poll(() => card.boundingBox()).toMatchObject({ x: before.x - 90, y: before.y + 65 });
});
