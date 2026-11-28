'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Scrum settings merge Card Settings visibility and reject stale changes', async ({ boardPage: page, board, user2 }) => {
  const id = board.boardId;
  const stored = () => db.findOne('boards', { _id: id });
  const configure = (changes, revision) =>
    page.request.post('/_methods/scrum.configure', { data: [id, changes, revision] });
  const showCardSettings = async () => {
    await page.evaluate(() => {
      Popup.close();
      Popup.open('boardCardSettings').call({ currentData: () => ({}) }, {
        currentTarget: document.body, target: document.body, preventDefault() {}, stopPropagation() {},
      });
    });
    return page.locator('.js-pop-over[data-popup="boardCardSettingsPopup"]');
  };

  const initial = stored().scrumRevision || 0;
  const saved = await configure({
    enabled: true, productGoal: 'Review notes — 日本語', workingDays: [1, 3, 3, 5],
    visibility: { cardSprint: true },
  }, initial);
  expect((await saved.json()).result).toMatchObject({
    settingsRevision: initial + 1,
    settings: { enabled: true, workingDays: [1, 3, 5], visibility: { cardSprint: true } },
  });

  await page.reload();
  const settings = await showCardSettings();
  const card = settings.locator('[data-scrum="cardSprint"] [role="checkbox"]');
  const mini = settings.locator('[data-scrum="minicardSprint"] [role="checkbox"]');
  await expect(card).toHaveAttribute('aria-checked', 'true');
  await expect(mini).toHaveAttribute('aria-checked', 'false');
  await mini.click();
  await expect.poll(() => stored().scrumRevision).toBe(initial + 2);
  expect(stored().scrum).toMatchObject({
    productGoal: 'Review notes — 日本語', visibility: { cardSprint: true, minicardSprint: true },
  });

  const stale = await configure({ visibility: { cardSprint: false } }, initial + 1);
  expect((await stale.json()).error).toBe('scrum-conflict');
  const invalid = await configure({ visibility: { cardSprint: 'yes' } }, initial + 2);
  expect((await invalid.json()).error).toBe('invalid-scrum');
  const active = `active-${id}`;
  db.insertOne('scrumSprints', { _id: active, boardId: id, name: 'In progress', state: 'active' });
  try {
    const locked = await configure({ estimateUnit: 'hours' }, initial + 2);
    expect((await locked.json()).error).toBe('invalid-scrum');
  } finally {
    db.deleteMany('scrumSprints', { _id: active, boardId: id });
  }

  db.updateOne('boards', { _id: id }, { $push: {
    members: { userId: user2.id, isActive: true, isAdmin: false, isReadOnly: true },
  } });
  await loginWithToken(page, user2.id, user2.token);
  const denied = await configure({ enabled: false }, initial + 2);
  expect((await denied.json()).error).toBeTruthy();
  expect(stored().scrum.enabled).toBe(true);
  expect(stored().scrumRevision).toBe(initial + 2);
  expect(stored().scrum.visibility.cardSprint).toBe(true);
});
