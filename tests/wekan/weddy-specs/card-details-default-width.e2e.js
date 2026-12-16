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
