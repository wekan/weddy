'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

for (const [pane, field, method, input] of [
  ['email', 'allowEmailChange', 'setAllowEmailChange', 'email'],
  ['login', 'allowUserNameChange', 'setAllowUserNameChange', 'username'],
]) test(pane + ' settings control member profile editing and reject non-admin writes', { tag: '@site-wide' }, async ({ page, adminUser, user, browser }) => {
  const selector = { _id: 'accounts-' + field };
  const saved = db.findOne('accountSettings', selector);
  await loginWithToken(page, adminUser.id, adminUser.token);
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const member = await context.newPage();
    await loginWithToken(member, user.id, user.token);
    expect((await member.goto('/admin/settings/' + pane)).status()).toBe(404);
    await member.goto('/');
    const change = (client, value) => client.evaluate(async ([method, enabled]) => {
      try {
        await window.Meteor.callAsync(method, enabled);
        return true;
      } catch {
        return false;
      }
    }, [method, value]);
    await page.goto('/admin/settings/appearance');
    await page.locator('a[href="/admin/settings/' + pane + '"]').first().click();
    const form = page.locator('.js-admin-' + input + '-change');
    await expect(form).toBeVisible();
    if (pane === 'email') await expect(page.locator('#mailDomainNamevalue')).toBeVisible();
    for (const enabled of [true, false]) {
      await form.locator('input').setChecked(enabled);
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      await expect(form.locator('input')).toBeChecked({ checked: enabled });
      expect(await change(member, !enabled)).toBe(false);
      expect(await change(page, 'yes')).toBe(false);
      expect(db.findOne('accountSettings', selector).booleanValue).toBe(enabled);
      await member.reload();
      expect(await member.evaluate(input => document.querySelector('template[data-pop="edit-profile"]')
        .content.querySelector('.js-profile-' + input).readOnly, input)).toBe(!enabled);
    }
  } finally {
    await context.close();
    if (saved) db.updateOne('accountSettings', selector, { $set: { booleanValue: saved.booleanValue } });
    else db.deleteMany('accountSettings', selector);
  }
});

test('Login settings save password recovery independently of registration', { tag: '@site-wide' }, async ({ page, adminUser }) => {
  const saved = db.findOne('settings', {});
  const selector = { _id: saved._id };
  await loginWithToken(page, adminUser.id, adminUser.token);
  try {
    await page.goto('/admin/settings/login');
    const form = page.locator('.js-admin-forgot');
    for (const enabled of [false, true]) {
      await form.locator('input').setChecked(enabled);
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      await expect(form.locator('input')).toBeChecked({ checked: enabled });
      const current = db.findOne('settings', selector);
      expect(current.disableForgotPassword).toBe(!enabled);
      expect(current.disableRegistration).toBe(saved.disableRegistration);
    }
  } finally {
    db.updateOne('settings', selector, saved.disableForgotPassword === undefined
      ? { $unset: { disableForgotPassword: '' } }
      : { $set: { disableForgotPassword: saved.disableForgotPassword } });
  }
});

test('Login settings require a matching invitation when self-registration is closed', { tag: '@site-wide' }, async ({ page, adminUser, board, browser }) => {
  const saved = db.findOne('settings', {});
  const username = db.uid('invite').toLowerCase();
  const email = username + '@example.invalid';
  const code = db.uid('code');
  const id = db.uid('inv');
  await loginWithToken(page, adminUser.id, adminUser.token);
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    await page.goto('/admin/settings/login');
    const form = page.locator('.js-admin-registration');
    const toggle = async enabled => {
      await form.locator('input').setChecked(enabled);
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      await expect(form.locator('input')).toBeChecked({ checked: enabled });
      expect(db.findOne('settings', { _id: saved._id }).disableRegistration).toBe(!enabled);
    };
    await toggle(false);
    const visitor = await context.newPage();
    await visitor.goto('/sign-up');
    await expect(visitor.locator('[name=invitationcode]')).toBeVisible();
    db.insertOne('invitation_codes', { _id: id, email, code, valid: true, boardsToBeInvited: [board.boardId] });
    const password = 'Test-signup-345!';
    const signup = extra => visitor.request.post('/sign-up', {
      form: { username, email, password, password2: password, confirm: password, ...extra },
      headers: { Origin: new URL(page.url()).origin }, maxRedirects: 0,
    });
    for (const bad of [{}, { invitationcode: 'wrongcode' }, { invitationcode: code, email: 'wrong@example.invalid' }]) {
      expect((await signup(bad)).status()).toBe(403);
      expect(db.find('users', { username })).toHaveLength(0);
      expect(db.findOne('invitation_codes', { _id: id }).valid).toBe(true);
    }
    const result = await signup({ invitationcode: code });
    expect([200, 302, 303]).toContain(result.status());
    const account = db.findOne('users', { username });
    expect(account.profile.invitedBoards).toContain(board.boardId);
    expect(db.findOne('boards', { _id: board.boardId }).members).toContainEqual(
      expect.objectContaining({ userId: account._id, isActive: true }));
    expect(db.findOne('invitation_codes', { _id: id }).valid).toBe(false);
    await toggle(true);
    await context.clearCookies();
    await visitor.goto('/sign-up');
    await expect(visitor.locator('[name=invitationcode]')).toHaveCount(0);
  } finally {
    await context.close();
    db.updateOne('settings', { _id: saved._id }, 'disableRegistration' in saved
      ? { $set: { disableRegistration: saved.disableRegistration } } : { $unset: { disableRegistration: 1 } });
    db.deleteMany('invitation_codes', { _id: id });
    db.deleteMany('users', { username });
  }
});

test('site admins can limit invitations to an email domain without changing features', { tag: '@site-wide' }, async ({ page, adminUser }) => {
  const saved = db.findOne('settings', {});
  const selector = { _id: saved._id };
  await loginWithToken(page, adminUser.id, adminUser.token);
  try {
    await page.goto('/admin/settings/features');
    const form = page.locator('.js-admin-domain-invites');
    for (const enabled of [true, false]) {
      await form.locator('#allowDomainInvitations').setChecked(enabled);
      await form.locator('#mailDomainNamevalue').fill('  example.invalid  ');
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      await expect(form.locator('#allowDomainInvitations')).toBeChecked({ checked: enabled });
      await expect(form.locator('#mailDomainNamevalue')).toHaveValue('example.invalid');
      const current = db.findOne('settings', selector);
      expect(current.featureStates).toEqual(saved.featureStates);
      expect(current.allowDomainInvitations).toBe(enabled);
    }
  } finally {
    for (const name of ['allowDomainInvitations', 'mailDomainName']) {
      db.updateOne('settings', selector, name in saved ? { $set: { [name]: saved[name] } } : { $unset: { [name]: 1 } });
    }
  }
});

test('site admins can switch billing independently of meeting settings', { tag: '@site-wide' }, async ({ page, adminUser, user }) => {
  const saved = db.findOne('settings', {});
  const read = () => db.findOne('settings', { _id: saved._id }).featureStates;
  await loginWithToken(page, user.id, user.token);
  expect((await page.goto('/admin/settings/features')).status()).toBe(404);
  await loginWithToken(page, adminUser.id, adminUser.token);
  try {
    await page.goto('/admin/settings/features');
    const form = page.locator('.js-admin-billing-feature');
    const billing = form.getByRole('checkbox', { name: 'Budget and billing' });
    for (const enabled of [false, true]) {
      await billing.setChecked(enabled);
      await Promise.all([page.waitForEvent('load'), form.locator('button').click()]);
      await expect(billing).toBeChecked({ checked: enabled });
      expect(read()).toEqual({ ...saved.featureStates, billing: enabled });
    }
  } finally {
    db.updateOne('settings', { _id: saved._id }, saved.featureStates
      ? { $set: { featureStates: saved.featureStates } } : { $unset: { featureStates: 1 } });
  }
});

test('site admins can switch Scrum meeting helpers off and on', { tag: '@site-wide' }, async ({ page, adminUser, user, board, browser }) => {
  const saved = db.findOne('settings', {});
  const read = () => db.findOne('settings', { _id: saved._id }).featureStates;
  await loginWithToken(page, user.id, user.token);
  expect((await page.goto('/admin/settings/features')).status()).toBe(404);
  await loginWithToken(page, adminUser.id, adminUser.token);
  const memberContext = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const memberPage = await memberContext.newPage();
    await loginWithToken(memberPage, user.id, user.token);
    await page.goto('/admin/settings/features');
    const form = page.locator('.js-admin-meeting-features');
    for (const [standup, retrospective] of [[false, true], [true, false], [false, false], [true, true]]) {
      await form.locator('[name=standup]').setChecked(standup);
      await form.locator('[name=retrospective]').setChecked(retrospective);
      await Promise.all([
        page.waitForEvent('load'),
        form.locator('button[type=submit]').click(),
      ]);
      await expect(form.locator('[name=standup]')).toBeChecked({ checked: standup });
      await expect(form.locator('[name=retrospective]')).toBeChecked({ checked: retrospective });
      for (const [boardStandup, boardRetrospective] of [[true, true], [false, true], [true, false]]) {
        db.updateOne('boards', { _id: board.boardId }, {
          $set: { 'scrum.standupTimer': boardStandup, 'scrum.retrospectiveBoard': boardRetrospective },
        });
        const availability = await memberPage.request.get(`/b/${board.boardId}/meeting-features`);
        expect(availability.status()).toBe(200);
        expect(availability.headers()['cache-control']).toBe('no-store');
        expect(await availability.json()).toEqual({
          standup: standup && boardStandup,
          retrospective: retrospective && boardRetrospective,
        });
      }
      if (!retrospective) {
        const denied = await memberPage.request.post(`/b/${board.boardId}/retrospective`, { maxRedirects: 0 });
        expect(denied.status()).toBe(403);
      }
      expect(read()).toEqual({
        ...saved.featureStates, 'standup-timer': standup, 'retrospective-board': retrospective,
      });
    }
    const boardDisabled = await memberPage.request.post(`/b/${board.boardId}/retrospective`, { maxRedirects: 0 });
    expect(boardDisabled.status()).toBe(403);
    db.updateOne('boards', { _id: board.boardId }, { $set: { archived: true } });
    try {
      expect((await memberPage.request.get(`/b/${board.boardId}/meeting-features`)).status()).toBe(404);
      expect((await memberPage.request.post(`/b/${board.boardId}/retrospective`, { maxRedirects: 0 })).status()).toBe(404);
    } finally {
      db.updateOne('boards', { _id: board.boardId }, { $set: { archived: false } });
    }
  } finally {
    await memberContext.close();
    db.updateOne('settings', { _id: saved._id }, saved.featureStates
      ? { $set: { featureStates: saved.featureStates } } : { $unset: { featureStates: 1 } });
  }
});

test('Creating a retrospective opens a private board with the four meeting lists', async ({ boardPage: page, board, user }) => {
  const source = db.findOne('boards', { _id: board.boardId });
  let retrospectiveId;
  try {
    const response = await page.request.post(`/b/${board.boardId}/retrospective`, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    const location = response.headers().location;
    retrospectiveId = new URL(location, page.url()).pathname.split('/')[2];
    expect(retrospectiveId).toBeTruthy();
    expect(retrospectiveId).not.toBe(board.boardId);
    const retrospective = db.findOne('boards', { _id: retrospectiveId });
    expect(retrospective.permission).toBe('private');
    expect(retrospective.title).toContain(source.title);
    expect(retrospective.members).toContainEqual(expect.objectContaining({ userId: user.id, isAdmin: true }));
    expect(db.find('swimlanes', { boardId: retrospectiveId }).map(lane => lane.title)).toEqual(['Default']);
    expect(db.find('lists', { boardId: retrospectiveId }).sort((a, b) => a.sort - b.sort).map(list => list.title))
      .toEqual(['Start doing', 'Stop doing', 'Keep doing', 'Action items']);
    expect(db.find('cards', { boardId: retrospectiveId })).toHaveLength(0);
    const creation = db.find('activities', { boardId: retrospectiveId, activityType: 'createBoard' });
    expect(creation).toEqual([expect.objectContaining({
      userId: user.id, type: 'board', activityTypeId: retrospectiveId,
    })]);
    expect((await page.goto(location)).status()).toBe(200);
  } finally {
    if (retrospectiveId && retrospectiveId !== board.boardId) db.cleanup({ boardIds: [retrospectiveId] });
  }
});
