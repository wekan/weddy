'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const BoardPage = require('../tests/playwright/pages/BoardPage');
const db = require('../tests/playwright/helpers/db');

test('mouse and touch move the open card while a caret tap still collapses it', async ({ boardPage: page, board, user, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch uses the Chromium DevTools protocol');
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCardNumber: true, key: 'DESK' } });
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': false } });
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

  const number = card.locator('.card-number');
  await expect(number).toHaveText('DESK-1');
  const numberBox = await number.boundingBox();
  const from = { x: Math.round(numberBox.x + numberBox.width / 2), y: Math.round(numberBox.y + numberBox.height / 2) };
  await touchDrag(cdp, from, { x: from.x + 45, y: from.y + 30 });
  await expect.poll(() => card.boundingBox()).toMatchObject({ x: start.x - 115, y: start.y + 130 });

  await point('touchStart', x - 115, y + 130);
  await point('touchEnd');
  await expect(card).toHaveClass(/card-details-collapsed/);
  await card.locator('.card-details-title-edit-zone').click();
  await expect(card.locator('.js-edit-card-title')).toBeVisible();
});

test('the desktop drag preference restricts window dragging to the handle', async ({ boardPage: page, board, user, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch uses the Chromium DevTools protocol');
  db.updateOne('boards', { _id: board.boardId }, { $set: { allowsCardNumber: true } });
  db.updateOne('users', { _id: user.id }, { $set: { 'profile.showDesktopDragHandles': true } });
  await page.evaluate(() => localStorage.setItem('wekan-mobile-mode', 'false'));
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
  await drag(card.locator('.card-number'));
  expect(await card.boundingBox()).toEqual(before);
  await drag(handle);
  await expect.poll(() => card.boundingBox()).toMatchObject({ x: before.x - 90, y: before.y + 65 });
});

async function touchDrag(cdp, from, to, steps = 12) {
  const point = (x, y) => ({ x, y, id: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(from.x, from.y)] });
  for (let i = 1; i <= steps; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [point(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps)],
    });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('a popup moves under a finger by its title bar', async ({ boardPage: page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the touch comes from the DevTools protocol');
  await page.locator('.js-open-header-member-menu').first().click();
  const header = page.locator('.pop-over .header').first();
  await expect(header).toBeVisible();
  const box = () => page.evaluate(() => { const b = document.querySelector('.pop-over').getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y) }; });
  const before = await box();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  // The title bar beside its title, away from the back and close buttons.
  const h = await header.boundingBox();
  const from = { x: Math.round(h.x + h.width / 2), y: Math.round(h.y + h.height / 2) };
  // Toward the side with room: a drag keeps the popup 12px inside the window
  // (popup.js), and where the menu opens depends on the header's layout.
  const dx = await page.evaluate(() => {
    const b = document.querySelector('.pop-over').getBoundingClientRect();
    const start = Math.floor(b.left - 12);
    const end = Math.floor(window.innerWidth - b.right - 12);
    return start >= end ? -Math.min(90, start) : Math.min(90, end);
  });
  expect(Math.abs(dx), 'room to move it at all').toBeGreaterThanOrEqual(10);
  const popup = await page.locator('.pop-over').boundingBox();
  const viewport = page.viewportSize();
  const dy = Math.min(70, Math.floor(viewport.height - popup.y - popup.height - 12));
  expect(dy).toBeGreaterThan(0);
  await touchDrag(cdp, from, { x: from.x + dx, y: from.y + dy });
  await expect.poll(box, { message: 'a finger on the title bar moves the popup' }).toMatchObject({ x: before.x + dx, y: before.y + dy });
});
