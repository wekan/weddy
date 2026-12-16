'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { openBoard, loginWithToken } = require('../tests/playwright/helpers/auth');
const BoardPage = require('../tests/playwright/pages/BoardPage');

test('Admin Appearance sets and clears the card details default width', async ({ boardPage: member, board, browser, adminUser }) => {
  const saved = db.findOne('settings', {});
  const context = await browser.newContext();
  try {
    await member.setViewportSize({ width: 1200, height: 900 });
    const admin = await context.newPage();
    await loginWithToken(admin, adminUser.id, adminUser.token);
    await admin.goto('/admin/settings/appearance');
    const form = admin.locator('.js-card-details-default-width-form');
    await form.locator('input').fill('65');
    await form.locator('button').click();
    await expect.poll(() => db.findOne('settings', { _id: saved._id }).cardDetailsDefaultWidthPercent).toBe(65);
    await openBoard(member, board.boardId, board.slug);
    await new BoardPage(member).clickCard(board.listIds[0], 'Alpha Card');
    const card = member.locator('.js-card-details');
    await expect(card).toHaveAttribute('data-default-width', '65');
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(780);
    const invalid = await admin.request.post('/admin/settings/card-details-width', { form: { width: '29' } });
    expect(invalid.status()).toBe(400);
    const denied = await member.request.post('/admin/settings/card-details-width', { form: { width: '70' } });
    expect(denied.status()).toBe(404);
    await form.locator('input').fill('');
    await form.locator('button').click();
    await expect.poll(() => db.findOne('settings', { _id: saved._id }).cardDetailsDefaultWidthPercent).toBeUndefined();
    await openBoard(member, board.boardId, board.slug);
    await new BoardPage(member).clickCard(board.listIds[0], 'Alpha Card');
    await expect(card).not.toHaveAttribute('data-default-width', '65');
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.cardDetailsDefaultWidthPercent === undefined
      ? { $unset: { cardDetailsDefaultWidthPercent: '' } }
      : { $set: { cardDetailsDefaultWidthPercent: saved.cardDetailsDefaultWidthPercent } });
    await context.close();
  }
});

test('Personal card details width persists for one member and can be reset', async ({ boardPage: member, board, browser, user2 }) => {
  const saved = db.findOne('settings', {});
  const context = await browser.newContext();
  try {
    db.updateOne('settings', { _id: saved._id }, { $set: { cardDetailsDefaultWidthPercent: 65 } });
    await member.setViewportSize({ width: 1200, height: 900 });
    await openBoard(member, board.boardId, board.slug);
    await new BoardPage(member).clickCard(board.listIds[0], 'Alpha Card');
    const card = member.locator('.js-card-details');
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(780);
    const handle = card.locator('.js-card-details-resize');
    const box = await handle.boundingBox();
    await member.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await member.mouse.down();
    await member.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 4 });
    await member.mouse.up();
    await expect.poll(() => db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(680);
    await openBoard(member, board.boardId, board.slug);
    await new BoardPage(member).clickCard(board.listIds[1], 'Beta Card');
    await expect(card).toHaveAttribute('data-user-width', '680');
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(680);
    await handle.press('ArrowLeft');
    await expect(card).toHaveAttribute('data-user-width', '696');
    await expect.poll(() => db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(696);
    await member.setViewportSize({ width: 390, height: 800 });
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(374);
    await expect(card).toHaveAttribute('data-user-width', '696');
    await member.setViewportSize({ width: 280, height: 800 });
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(264);
    await handle.press('ArrowLeft');
    await expect(card).toHaveAttribute('data-user-width', '696');
    expect(db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(696);
    await member.setViewportSize({ width: 1200, height: 900 });
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(696);
    await handle.evaluate(element => element.addEventListener('pointerdown', event => {
      element.dataset.resizePointer = String(event.pointerId);
    }, { once: true }));
    const cancelBox = await handle.boundingBox();
    const x = cancelBox.x + cancelBox.width / 2;
    const y = cancelBox.y + cancelBox.height / 2;
    await member.mouse.move(x, y);
    await member.mouse.down();
    await member.mouse.move(x + 40, y, { steps: 4 });
    await expect(card).toHaveAttribute('data-user-width', '656');
    await handle.evaluate(element => element.dispatchEvent(new PointerEvent('pointercancel', {
      pointerId: Number(element.dataset.resizePointer), bubbles: true,
    })));
    await member.mouse.up();
    await expect(card).toHaveAttribute('data-user-width', '696');
    expect(db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(696);
    db.addBoardMember({ boardId: board.boardId, userId: user2.id });
    const other = await context.newPage();
    await other.setViewportSize({ width: 1200, height: 900 });
    await loginWithToken(other, user2.id, user2.token);
    await openBoard(other, board.boardId, board.slug);
    await new BoardPage(other).clickCard(board.listIds[0], 'Alpha Card');
    const otherCard = other.locator('.js-card-details');
    await expect.poll(() => otherCard.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(780);
    expect(db.findOne('users', { _id: user2.id }).profile?.cardDetailsWidth).toBeUndefined();
    await member.evaluate(() => Meteor.callAsync('setLanguage', 'ar'));
    await openBoard(member, board.boardId, board.slug);
    await expect(member.locator('html')).toHaveAttribute('dir', 'rtl');
    await new BoardPage(member).clickCard(board.listIds[0], 'Alpha Card');
    await handle.press('ArrowRight');
    await expect(card).toHaveAttribute('data-user-width', '712');
    await expect.poll(() => db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(712);
    await handle.press('ArrowLeft');
    await expect(card).toHaveAttribute('data-user-width', '696');
    await card.locator('.js-reset-card-details-width').click();
    await expect(card).toHaveAttribute('data-user-width', '');
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBe(780);
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.cardDetailsDefaultWidthPercent === undefined
      ? { $unset: { cardDetailsDefaultWidthPercent: '' } }
      : { $set: { cardDetailsDefaultWidthPercent: saved.cardDetailsDefaultWidthPercent } });
    await context.close();
  }
});

test('Card details uses saved widths from earlier installations', async ({ boardPage: member, board }) => {
  await member.setViewportSize({ width: 1200, height: 900 });
  for (const [saved, expected] of [[612.5, '613'], [200, '280'], [15000, '10000']]) {
    db.updateOne('users', { _id: board.owner.id }, { $set: { 'profile.cardDetailsWidth': saved } });
    await openBoard(member, board.boardId, board.slug);
    await new BoardPage(member).clickCard(board.listIds[0], 'Alpha Card');
    const card = member.locator('.js-card-details');
    await expect(card).toHaveAttribute('data-user-width', expected);
    await expect.poll(() => card.evaluate(node => Math.round(node.getBoundingClientRect().width)))
      .toBe(Math.min(Number(expected), 1184));
    expect(db.findOne('users', { _id: board.owner.id }).profile.cardDetailsWidth).toBe(saved);
  }
});
