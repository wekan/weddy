'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

async function replaceCardFields(request, path, headers, data) {
  const current = await request.get(path, { headers });
  expect(current.status()).toBe(200);
  const etag = current.headers().etag;
  expect(etag).toBeTruthy();
  return request.put(path, { headers: { ...headers, 'If-Match': etag }, data });
}

test('Card History shows board label and active member names', async ({ page, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId });
  const labelId = db.uid('label');
  const unnamedLabelId = db.uid('unnamed-label');
  const unknownUserId = db.uid('unknown-user');
  const labelRow = db.uid('label-history');
  const memberRow = db.uid('member-history');

  db.updateOne('boards', { _id: board.boardId }, {
    $set: { labels: [
      { _id: labelId, name: 'Ready <now>', color: 'green' },
      { _id: unnamedLabelId, name: '', color: 'purple' },
    ] },
  });
  for (const row of [
    { _id: labelRow, group: 'labels', newContent: { field: 'labelIds', value: [labelId, unnamedLabelId] } },
    { _id: memberRow, group: 'members', newContent: { field: 'members', value: [user.id, unknownUserId] } },
  ]) {
    db.insertOne('changeHistory', {
      ...row, boardId: board.boardId, cardId: card._id, entityId: card._id, entityType: 'card',
      userId: user.id, changeType: 'edited', createdAt: new Date(),
    });
  }
  try {
    await loginWithToken(page, user.id, user.token);
    const url = '/b/' + board.boardId + '/history?card=' + card._id;
    await page.goto(url);
    const labels = page.locator('.js-history-row[data-id="' + labelRow + '"]');
    const members = page.locator('.js-history-row[data-id="' + memberRow + '"]');
    await expect(labels).toContainText('Ready <now>');
    await expect(labels).toContainText('purple');
    await expect(members).toContainText(user.username);
    await expect(members).toContainText(unknownUserId);
  } finally {
    db.deleteMany('changeHistory', { _id: { $in: [labelRow, memberRow] } });
  }
});

async function replayCardSet(page, boardId, read, before, after) {
  for (const [method, key, value] of [
    ['undoLast', 'undone', before], ['redoLast', 'redone', after],
  ]) {
    const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ result: { [key]: true } });
    await expect.poll(read).toEqual(value);
  }
}

for (const source of ['the card', 'REST']) {
  test(`Card History records and restores card labels from ${source}`, async ({ page, user, board }) => {
    const boardId = board.boardId;
    const { _id: cardId, listId } = db.findOne('cards', { boardId });
    const labelId = db.uid('label');
    const secondLabelId = db.uid('label');
    const labelIds = [labelId, secondLabelId].sort();
    const rows = { boardId, cardId, group: 'labels', 'newContent.field': 'labelIds' };
    db.updateOne('boards', { _id: boardId }, {
      $set: { labels: [
        { _id: labelId, name: 'Ready for review', color: 'green' },
        { _id: secondLabelId, name: 'Needs approval', color: 'purple' },
      ] },
    });
    try {
      await loginWithToken(page, user.id, user.token);
      async function toggle(id, labelIds) {
        if (source === 'REST') {
          const response = await replaceCardFields(page.request,
            `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`,
            { Authorization: `Bearer ${user.token}` }, { labelIds });
          expect(response.status()).toBe(200);
          return;
        }
        const response = await page.request.post(`/b/${boardId}/cards/${cardId}/labels/${id}`);
        expect(response.ok()).toBe(true);
      }
      await toggle(labelId, [labelId]);
      await toggle(secondLabelId, labelIds);
      const populated = db.findOne('changeHistory', { ...rows, 'newContent.value': { $all: labelIds } });
      expect(populated?.newContent.value.slice().sort()).toEqual(labelIds);
      await replayCardSet(page, boardId, () => db.findOne('cards', { _id: cardId }).labelIds?.slice().sort(),
        [labelId], labelIds);
      await toggle(secondLabelId, [labelId]);
      await toggle(labelId, []);
      const cleared = db.findOne('changeHistory', { ...rows, 'newContent.value': [] });
      expect(cleared?.previousContent.value).toEqual([labelId]);

      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      const entry = page.locator(`.js-history-row[data-id="${populated._id}"]`);
      await expect(entry.locator('.history-content')).toContainText('Ready for review');
      await expect(entry.locator('.history-content')).toContainText('Needs approval');
      for (const [row, expected] of [[populated, labelIds], [cleared, []]]) {
        await page.locator(`.js-history-select[value="${row._id}"]`).check();
        await page.locator('.js-history-restore').click();
        await expect.poll(() => db.findOne('cards', { _id: cardId }).labelIds?.slice().sort()).toEqual(expected);
        await expect.poll(() => db.findOne('changeHistory', { ...rows, restoredFromId: row._id }))
          .toMatchObject({ changeType: 'restored', newContent: { value: row.newContent.value } });
      }
    } finally {
      db.deleteMany('changeHistory', rows);
    }
  });
}

for (const [field, source] of [['members', 'the card'], ['members', 'REST'], ['assignees', 'REST'],
  ['members', 'REST replacement'], ['assignees', 'REST replacement']]) {
  test(`Card History records and restores ${field} changes from ${source}`, async ({ page, user, board }) => {
    const boardId = board.boardId;
    const { _id: cardId, listId } = db.findOne('cards', { boardId });
    const rows = { boardId, cardId, group: field, 'newContent.field': field };
    db.updateOne('cards', { _id: cardId }, { $set: { [field]: [] } });
    try {
      await loginWithToken(page, user.id, user.token);
      const headers = { Authorization: `Bearer ${user.token}` };
      const url = source === 'REST'
        ? `/api/boards/${boardId}/lists/${listId}/cards/${cardId}/${field}/${user.id}`
        : `/b/${boardId}/cards/${cardId}/members/${user.id}`;
      const replace = value => replaceCardFields(page.request,
        `/api/boards/${boardId}/lists/${listId}/cards/${cardId}`, headers, { [field]: value });
      const response = source === 'REST replacement'
        ? await replace([user.id])
        : await page.request.post(url, { headers });
      expect(response.ok()).toBe(true);
      const added = db.findOne('changeHistory', { ...rows, 'newContent.value': [user.id] });
      expect(added?.newContent.value).toEqual([user.id]);
      await replayCardSet(page, boardId, () => db.findOne('cards', { _id: cardId })[field], [], [user.id]);
      let removed;
      if (source === 'REST replacement') removed = await replace([]);
      else if (source === 'REST') removed = await page.request.delete(url, { headers });
      else removed = await page.request.post(url);
      expect(removed.ok()).toBe(true);
      const cleared = db.findOne('changeHistory', { ...rows, 'newContent.value': [] });
      expect(cleared?.previousContent.value).toEqual([user.id]);
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      const entry = page.locator(`.js-history-row[data-id="${added._id}"]`);
      await expect(entry.locator('.history-content')).toContainText(user.username);
      for (const [row, value] of [[added, [user.id]], [cleared, []]]) {
        await page.locator(`.js-history-select[value="${row._id}"]`).check();
        await page.locator('.js-history-restore').click();
        await expect.poll(() => db.findOne('cards', { _id: cardId })[field]).toEqual(value);
        await expect.poll(() => db.findOne('changeHistory', { ...rows, restoredFromId: row._id }))
          .toMatchObject({ changeType: 'restored', newContent: { field, value } });
      }
    } finally {
      db.deleteMany('changeHistory', rows);
    }
  });
}

for (const [field, group, role, setting] of [
  ['requesters', 'members', 'requester', 'allowsRequestedBy'],
  ['assigners', 'assignees', 'assigner', 'allowsAssignedBy'],
]) {
  test(`Card History records and restores ${field} changes`, async ({ page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId });
    const rows = { boardId, cardId, group, 'newContent.field': field };
    db.updateOne('boards', { _id: boardId }, { $set: { [setting]: true } });
    db.updateOne('cards', { _id: cardId }, { $set: { [field]: [] } });
    await loginWithToken(page, user.id, user.token);
    const read = () => db.findOne('cards', { _id: cardId })[field];
    try {
      for (const [action, value] of [['add', [user.id]], ['remove', []]]) {
        const submit = () => page.request.post(`/b/${boardId}/cards/${cardId}/people`, {
          form: { field: `${role}-${action}`, value: user.id },
        });
        expect((await submit()).ok()).toBe(true);
        expect(read()).toEqual(value);
        const count = db.find('changeHistory', rows).length;
        expect((await submit()).ok()).toBe(true);
        expect(read()).toEqual(value);
        expect(db.find('changeHistory', rows)).toHaveLength(count);
      }
      const added = db.findOne('changeHistory', { ...rows, 'newContent.value': [user.id] });
      const removed = db.findOne('changeHistory', { ...rows, 'newContent.value': [] });
      expect(added?.previousContent.value).toEqual([]);
      expect(removed?.previousContent.value).toEqual([user.id]);
      await replayCardSet(page, boardId, read, [user.id], []);
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      for (const [entry, summary] of [[added, `— → ${user.username}`], [removed, `${user.username} → —`]]) {
        const row = page.locator(`.js-history-row[data-id="${entry._id}"]`);
        await expect(row.locator('.history-content')).toHaveText(summary);
        await row.locator('.js-history-select').check();
        await page.locator('.js-history-restore').click();
        await expect.poll(read).toEqual(entry.newContent.value);
        await expect.poll(() => db.findOne('changeHistory', { ...rows, restoredFromId: entry._id }))
          .toMatchObject({ changeType: 'restored', newContent: entry.newContent });
      }
    } finally {
      db.deleteMany('changeHistory', rows);
    }
  });
}

for (const [field, group] of [
  ['members', 'members'], ['requesters', 'members'],
  ['assignees', 'assignees'], ['assigners', 'assignees'],
  ['labelIds', 'labels'], ['cardDependencies', 'dependencies'],
]) {
  test(`Card History replays one-sided ${field} changes`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
    const selector = { _id: cardId };
    const label = { _id: db.uid('label'), name: 'Ready', color: 'green' };
    db.updateOne('boards', { _id: boardId }, {
      $set: { allowsRequestedBy: true, allowsAssignedBy: true }, $push: { labels: label },
    });
    const ids = field === 'cardDependencies'
      ? [{ cardId: db.findCardIdByTitle({ boardId, title: 'Beta Card' }), type: 'blocks', color: '#eb144c', icon: 'link' }]
      : [field === 'labelIds' ? label._id : user.id];
    const known = { field, value: ids };
    for (const changeType of ['added', 'removed']) {
      const added = changeType === 'added';
      const _id = db.uid('list-history');
      db.insertOne('changeHistory', {
        _id, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
        group, changeType, createdAt: new Date(), undone: false,
        previousContent: added ? null : known, newContent: added ? known : null,
      });
      try {
        for (const [method, key, full] of [['undoLast', 'undone', added], ['redoLast', 'redone', !added]]) {
          const replay = async () => (await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] })).json();
          const target = full ? [] : ids;
          const newer = field === 'cardDependencies' ? [{ ...ids[0], type: 'duplicates' }] : target;
          db.updateOne('cards', selector, { $set: { [field]: newer } });
          const blocked = await replay();
          if (blocked.error) expect(blocked.error).toBe('history-conflict');
          else expect(blocked.result[key]).toBe(false);
          expect(db.findOne('cards', selector)[field]).toEqual(newer);
          db.updateOne('cards', selector, { $set: { [field]: full ? ids : [] } });
          expect(await replay()).toMatchObject({ result: { [key]: true } });
          expect(db.findOne('cards', selector)[field] ?? []).toEqual(target);
        }
      } finally {
        db.deleteMany('changeHistory', { boardId, _id });
      }
    }
  });

  test(`Card History handles one-sided ${field} snapshots`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const cardId = db.findCardIdByTitle({ boardId, title: 'Alpha Card' });
    const unknown = db.uid('unknown');
    let value = [user.id, unknown];
    let name = `${user.username}, ${unknown}`;
    if (field === 'labelIds') {
      const label = { _id: db.uid('label'), name: 'Ready <today>', color: 'green' };
      db.updateOne('boards', { _id: boardId }, { $push: { labels: label } });
      value = [label._id];
      name = label.name;
    } else if (field === 'cardDependencies') {
      value = [{ cardId: db.findCardIdByTitle({ boardId, title: 'Beta Card' }), type: 'blocks' }];
      name = 'Blocks: Beta Card';
    }
    const known = { field, value };
    const rows = [];
    try {
      for (const [changeType, previousContent, newContent, expected] of [
        ['added', null, known, `— → ${name}`],
        ['removed', known, null, `${name} → —`],
        ['edited', null, known, name],
        ['edited', known, null, name],
        ['edited', known, { field, value: null }, `${name} → —`],
        ['edited', { field, value: null }, known, `— → ${name}`],
        ['edited', known, known, name],
        ['edited', { field: 'other', value: [] }, known, name],
        ['removed', { field, value: [] }, null, '—'],
      ]) {
        const _id = db.uid('list-history');
        db.insertOne('changeHistory', {
          _id, boardId, cardId, entityId: cardId, entityType: 'card', userId: user.id,
          group, changeType, createdAt: new Date(), previousContent, newContent,
        });
        rows.push({ _id, expected });
      }
      await page.goto(`/b/${boardId}/history?card=${cardId}`);
      for (const { _id, expected } of rows) {
        await expect(page.locator(`.js-history-row[data-id="${_id}"] .history-content`)).toHaveText(expected);
      }
    } finally {
      db.deleteMany('changeHistory', { boardId, _id: { $in: rows.map(row => row._id) } });
    }
  });
}
