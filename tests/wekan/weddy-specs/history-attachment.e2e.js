'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Card History restores a removed attachment and its original bytes', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const cardId = db.findOne('cards', { boardId })._id;
  const name = 'review-notes.txt';
  const bytes = Buffer.from('Review notes.');
  const scope = { 'meta.cardId': cardId, name };
  try {
    await page.goto(`/b/${boardId}/${board.slug}/${cardId}`);
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: 'text/plain', buffer: bytes,
    });
    await expect.poll(() => db.findOne('attachments', scope)?._id).toBeTruthy();
    const { _id: id } = db.findOne('attachments', scope);
    const upload = db.findOne('changeHistory', { boardId, cardId, entityId: id, changeType: 'added' });
    expect(upload).toMatchObject({
      entityType: 'attachment', group: 'attachments', newContent: { document: { _id: id, name } },
    });
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await expect(page.locator(`.js-history-row[data-id="${upload._id}"] .history-content`)).toHaveText(name);
    const renamed = 'newer-notes.txt';
    db.updateOne('attachments', { _id: id }, { $set: { name: renamed } });
    const conflict = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect((await conflict.json()).result?.undone).not.toBe(true);
    expect(db.findOne('attachments', { _id: id })).toMatchObject({ name: renamed });
    const renamedFile = await page.request.get(`/cdn/storage/attachments/${id}/original/${renamed}`);
    expect(renamedFile.status()).toBe(200);
    expect(await renamedFile.body()).toEqual(bytes);
    db.updateOne('attachments', { _id: id }, { $set: { name } });
    const undoUpload = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undoUpload.json()).toMatchObject({ result: { undone: true } });
    const fileURL = `/cdn/storage/attachments/${id}/original/${name}`;
    expect((await page.request.get(fileURL)).status()).toBe(404);
    const redoUpload = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redoUpload.json()).toMatchObject({ result: { redone: true } });
    expect(await (await page.request.get(fileURL)).body()).toEqual(bytes);
    const undoAgain = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undoAgain.json()).toMatchObject({ result: { undone: true } });
    await page.reload();
    const uploadEntry = page.locator(`.js-history-row[data-id="${upload._id}"]`);
    await uploadEntry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('changeHistory', {
      boardId, cardId, entityId: id, restoredFromId: upload._id,
    })).toMatchObject({
      group: 'lifecycle', changeType: 'restored',
      previousContent: { deleted: true, name }, newContent: { deleted: false, name },
    });
    expect(await (await page.request.get(fileURL)).body()).toEqual(bytes);
    const retry = await page.request.post('/_methods/changeHistory.restore', { data: [[upload._id]] });
    expect(await retry.json()).toMatchObject({ result: { restored: 0 } });
    const response = await page.request.delete(`/api/attachment/delete/${id}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(response.status()).toBe(200);

    const removal = db.findOne('changeHistory', { boardId, cardId, entityId: id, changeType: 'removed' });
    expect(removal?.previousContent).toMatchObject({ name, deleted: false });
    const undoDelete = await page.request.post('/_methods/changeHistory.undoLast', { data: [boardId] });
    expect(await undoDelete.json()).toMatchObject({ result: { undone: true } });
    expect(await (await page.request.get(fileURL)).body()).toEqual(bytes);
    db.updateOne('attachments', { _id: id }, { $set: { name: renamed } });
    const redoConflict = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect((await redoConflict.json()).result?.redone).not.toBe(true);
    expect(db.findOne('attachments', { _id: id })).toMatchObject({ name: renamed });
    const renamedAfterUndo = await page.request.get(`/cdn/storage/attachments/${id}/original/${renamed}`);
    expect(renamedAfterUndo.status()).toBe(200);
    expect(await renamedAfterUndo.body()).toEqual(bytes);
    db.updateOne('attachments', { _id: id }, { $set: { name } });
    const redoDelete = await page.request.post('/_methods/changeHistory.redoLast', { data: [boardId] });
    expect(await redoDelete.json()).toMatchObject({ result: { redone: true } });
    expect((await page.request.get(fileURL)).status()).toBe(404);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const row = page.locator(`.js-history-row[data-id="${removal._id}"]`);
    await expect(row.locator('.history-content')).toContainText(`${name} — Removed`);
    await row.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('changeHistory', {
      boardId, cardId, entityId: id, restoredFromId: removal._id,
    })).toMatchObject({ changeType: 'restored', newContent: { deleted: false } });
    const restored = db.findOne('changeHistory', { boardId, entityId: id, restoredFromId: removal._id });
    await page.reload();
    await expect(page.locator(`.js-history-row[data-id="${restored._id}"] .history-content`))
      .toContainText(`${name} — Restored`);
    const download = await page.request.get(`/cdn/storage/attachments/${id}/original/${name}`);
    expect(download.status()).toBe(200);
    expect(await download.body()).toEqual(bytes);
    const replay = method => page.evaluate(([method, boardId]) =>
      Meteor.callAsync('changeHistory.' + method, boardId), [method, boardId]);
    expect(await replay('undoLast')).toMatchObject({ undone: true });
    expect((await page.request.get(`/cdn/storage/attachments/${id}/original/${name}`)).status()).toBe(404);
    expect(await replay('redoLast')).toMatchObject({ redone: true });
    const replayed = await page.request.get(`/cdn/storage/attachments/${id}/original/${name}`);
    expect(replayed.status()).toBe(200);
    expect(await replayed.body()).toEqual(bytes);
    const rename = await page.request.post(`/b/${boardId}/cards/${cardId}/attachments/${id}/rename`, {
      form: { name: 'revised-notes' },
    });
    expect(rename.ok()).toBe(true);
    await page.reload();
    await expect(page.locator('.history-content').filter({ hasText: 'revised-notes.txt' }))
      .toContainText(`${name} → revised-notes.txt`);
    const revisedName = 'revised-notes.txt';
    const revisedURL = `/cdn/storage/attachments/${id}/original/${revisedName}`;
    const assertRenameConflict = async (method, result, expectedName) => {
      db.updateOne('attachments', { _id: id }, { $set: { name: renamed } });
      const response = await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] });
      const outcome = await response.json();
      if (outcome.error) expect(outcome.error).toBe('history-conflict');
      else expect(outcome.result[result]).toBe(false);
      expect(db.findOne('attachments', { _id: id }).name).toBe(renamed);
      const file = await page.request.get(`/cdn/storage/attachments/${id}/original/${renamed}`);
      expect(file.status()).toBe(200);
      expect(await file.body()).toEqual(bytes);
      db.updateOne('attachments', { _id: id }, { $set: { name: expectedName } });
    };
    await assertRenameConflict('undoLast', 'undone', revisedName);
    expect(await replay('undoLast')).toMatchObject({ undone: true });
    expect(db.findOne('attachments', { _id: id })).toMatchObject({ name });
    expect(await (await page.request.get(fileURL)).body()).toEqual(bytes);
    await assertRenameConflict('redoLast', 'redone', name);
    expect(await replay('redoLast')).toMatchObject({ redone: true });
    expect(db.findOne('attachments', { _id: id })).toMatchObject({ name: revisedName });
    expect(await (await page.request.get(revisedURL)).body()).toEqual(bytes);
    const renameEntry = db.findOne('changeHistory', {
      boardId, cardId, entityId: id, group: 'attachments', changeType: 'edited',
    });
    expect(await replay('undoLast')).toMatchObject({ undone: true });
    await page.reload();
    await page.locator(`.js-history-row[data-id="${renameEntry._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('attachments', { _id: id })?.name).toBe(revisedName);
    expect(await (await page.request.get(revisedURL)).body()).toEqual(bytes);
    expect(db.findOne('changeHistory', { boardId, entityId: id, restoredFromId: renameEntry._id })).toMatchObject({
      previousContent: { field: 'name', value: name },
      newContent: { field: 'name', value: revisedName },
    });
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, entityType: 'attachment' });
    db.deleteMany('attachments', { 'meta.cardId': cardId });
  }
});

test('Card History shows the filename from a legacy attachment snapshot', async ({ boardPage: page, board, user }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId });
  const id = db.uid('legacy-attachment-history');
  const attachmentId = db.uid('legacy-attachment');
  const name = 'Archived review.pdf';
  db.insertOne('changeHistory', {
    _id: id, boardId, cardId, entityId: attachmentId, entityType: 'attachment',
    group: 'lifecycle', changeType: 'removed', userId: user.id, createdAt: new Date(),
    previousContent: { deleted: false, document: { _id: attachmentId, name } },
    newContent: null,
  });
  try {
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    await expect(page.locator(`.js-history-row[data-id="${id}"] .history-content`))
      .toHaveText(`${name} — Removed`);
  } finally {
    db.deleteMany('changeHistory', { _id: id });
  }
});

for (const [entityType, field] of [['card', 'coverId'], ['board', 'backgroundImageURL']]) {
  test(`History replays ${field} with one snapshot`, async ({ boardPage: page, board, user }) => {
    const { boardId } = board;
    const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
    const entityId = entityType === 'card' ? cardId : boardId;
    const collection = entityType + 's';
    const selector = { _id: entityId };
    const image = db.uid('image');
    const newer = db.uid('image');
    const value = id => id && entityType === 'board' ? `/cdn/storage/attachments/${id}` : id;
    const snapshot = { field, value: value(image) };
    const set = id => db.updateOne(collection, selector, { $set: { [field]: value(id) } });
    const read = () => db.findOne(collection, selector)[field] ?? '';
    try {
      for (const _id of [image, newer]) {
        db.insertOne('attachments', { _id, name: 'image.png', type: 'image/png', userId: user.id, meta: { boardId, cardId } });
      }
      for (const changeType of ['added', 'removed']) {
        const added = changeType === 'added';
        const _id = db.uid('image-history');
        db.insertOne('changeHistory', {
          _id, boardId, entityId, entityType, ...(entityType === 'card' ? { cardId } : {}),
          group: 'attachments', userId: user.id, createdAt: new Date(), undone: false, changeType,
          previousContent: added ? null : snapshot, newContent: added ? snapshot : null,
        });
        try {
          for (const [method, key, full] of [['undoLast', 'undone', added], ['redoLast', 'redone', !added]]) {
            const replay = async () => (await page.request.post('/_methods/changeHistory.' + method, { data: [boardId] })).json();
            set(newer);
            const blocked = await replay();
            if (blocked.error) expect(blocked.error).toBe('history-conflict');
            else expect(blocked.result[key]).toBe(false);
            expect(read()).toBe(value(newer));
            set(full ? image : '');
            expect(await replay()).toMatchObject({ result: { [key]: true } });
            expect(read()).toBe(full ? '' : value(image));
            if (entityType === 'board') expect(db.findOne(collection, selector).backgroundImageId ?? '').toBe(full ? '' : image);
          }
        } finally {
          db.deleteMany('changeHistory', { boardId, _id });
        }
      }
    } finally {
      db.deleteMany('attachments', { _id: { $in: [image, newer] } });
    }
  });
}

test('Card History records setting and clearing an attachment cover', async ({ boardPage: page, board, user }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const id = db.uid('attachment');
  const scope = { boardId, cardId, entityType: 'card', entityId: cardId, group: 'attachments', changeType: 'edited' };
  try {
    db.insertOne('attachments', {
      _id: id, name: 'cover.png', type: 'image/png', userId: user.id,
      meta: { boardId, cardId },
    });
    const set = await page.request.post(`/b/${boardId}/cards/${cardId}/attachments/${id}/cover`);
    expect(set.ok()).toBe(true);
    expect(db.findOne('cards', { _id: cardId })).toMatchObject({ coverId: id });
    const clear = await page.request.post(`/b/${boardId}/cards/${cardId}/attachments/${id}/cover`);
    expect(clear.ok()).toBe(true);
    expect(db.findOne('cards', { _id: cardId }).coverId ?? '').toBe('');
    expect(db.find('changeHistory', scope)).toEqual(expect.arrayContaining([
      expect.objectContaining({ previousContent: { field: 'coverId', value: '' }, newContent: { field: 'coverId', value: id } }),
      expect.objectContaining({ previousContent: { field: 'coverId', value: id }, newContent: { field: 'coverId', value: '' } }),
    ]));
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    const newerCoverId = db.uid('newer-cover');
    db.insertOne('attachments', {
      _id: newerCoverId, name: 'newer.png', type: 'image/png', userId: user.id,
      meta: { boardId, cardId },
    });
    try {
      for (const [direction, key, expectedBefore, expectedAfter] of [
        ['undo', 'undone', '', id],
        ['redo', 'redone', id, ''],
      ]) {
        db.updateOne('cards', { _id: cardId }, { $set: { coverId: newerCoverId } });
        expect((await replay(direction)).result?.[key]).not.toBe(true);
        expect(db.findOne('cards', { _id: cardId }).coverId).toBe(newerCoverId);
        db.updateOne('cards', { _id: cardId }, { $set: { coverId: expectedBefore } });
        expect(await replay(direction)).toMatchObject({ result: { [key]: true } });
        expect(db.findOne('cards', { _id: cardId }).coverId ?? '').toBe(expectedAfter);
      }
    } finally {
      db.deleteOne('attachments', { _id: newerCoverId });
    }
    const coverRow = db.find('changeHistory', scope).find(row => row.newContent.value === id);
    await page.goto(`/b/${boardId}/history?card=${cardId}`);
    const coverEntry = page.locator(`.js-history-row[data-id="${coverRow._id}"]`);
    await expect(coverEntry.locator('.history-content')).toHaveText('— → cover.png');
    const clearRow = db.find('changeHistory', scope).find(row => row.newContent.value === '');
    await expect(page.locator(`.js-history-row[data-id="${clearRow._id}"] .history-content`)).toHaveText('cover.png → —');
    await page.locator(`.js-history-row[data-id="${coverRow._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).coverId).toBe(id);
    expect(db.findOne('changeHistory', { boardId, entityId: cardId, restoredFromId: coverRow._id })).toMatchObject({
      newContent: { field: 'coverId', value: id },
    });
    const clearEntry = page.locator(`.js-history-row[data-id="${clearRow._id}"]`);
    await clearEntry.locator('.js-history-select').check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('cards', { _id: cardId }).coverId ?? '').toBe('');
    expect(db.findOne('changeHistory', { boardId, entityId: cardId, restoredFromId: clearRow._id })).toMatchObject({
      previousContent: { field: 'coverId', value: id },
      newContent: { field: 'coverId', value: '' },
    });
    const replacement = db.uid('attachment');
    const deletion = await page.request.delete(`/api/attachment/delete/${id}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(deletion.status()).toBe(200);
    db.insertOne('attachments', {
      _id: replacement, name: 'replacement.png', type: 'image/png', userId: user.id,
      meta: { boardId, cardId },
    });
    try {
      const setReplacement = await page.request.post(`/b/${boardId}/cards/${cardId}/attachments/${replacement}/cover`);
      expect(setReplacement.ok()).toBe(true);
      const unavailable = await page.request.post('/_methods/changeHistory.restore', { data: [[coverRow._id]] });
      expect(await unavailable.json()).toMatchObject({ result: { restored: 0 } });
      expect(db.findOne('cards', { _id: cardId }).coverId).toBe(replacement);
      const otherCard = db.findOne('cards', { boardId, title: 'Beta Card' });
      db.updateOne('attachments', { _id: id }, {
        $set: { 'meta.cardId': otherCard._id }, $unset: { deletedAt: '' },
      });
      expect(db.findOne('attachments', { _id: id }).meta.cardId).toBe(otherCard._id);
      const foreign = await page.request.post('/_methods/changeHistory.restore', { data: [[coverRow._id]] });
      expect(await foreign.json()).toMatchObject({ result: { restored: 0 } });
      expect(db.findOne('cards', { _id: cardId }).coverId).toBe(replacement);
    } finally {
      db.deleteOne('attachments', { _id: replacement });
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, cardId, $or: [{ entityId: cardId }, { entityId: id }] });
    db.updateOne('cards', { _id: cardId }, { $unset: { coverId: '' } });
    db.deleteOne('attachments', { _id: id });
  }
});

test('Board History records setting and clearing an attachment background', async ({ boardPage: page, board, user, user2, browser, baseURL }) => {
  const { boardId } = board;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const id = db.uid('attachment');
  const scope = { boardId, entityType: 'board', entityId: boardId, group: 'attachments', changeType: 'edited' };
  const path = `/b/${boardId}/cards/${cardId}/attachments/${id}/background`;
  const imageURL = `/cdn/storage/attachments/${id}`;
  try {
    db.insertOne('attachments', {
      _id: id, name: 'background.png', type: 'image/png', userId: user.id,
      meta: { boardId, cardId },
    });
    expect((await page.request.post(path)).ok()).toBe(true);
    expect(db.findOne('boards', { _id: boardId }).backgroundImageURL).toBe(imageURL);
    expect((await page.request.post(path)).ok()).toBe(true);
    expect(db.findOne('boards', { _id: boardId }).backgroundImageURL ?? '').toBe('');
    expect(db.find('changeHistory', scope)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        previousContent: { field: 'backgroundImageURL', value: '' },
        newContent: { field: 'backgroundImageURL', value: imageURL },
      }),
      expect.objectContaining({
        previousContent: { field: 'backgroundImageURL', value: imageURL },
        newContent: { field: 'backgroundImageURL', value: '' },
      }),
    ]));
    const replay = async direction => (await page.request.post(`/_methods/changeHistory.${direction}Last`, {
      data: [boardId],
    })).json();
    expect(await replay('undo')).toMatchObject({ result: { undone: true } });
    expect(db.findOne('boards', { _id: boardId }).backgroundImageURL).toBe(imageURL);
    expect(await replay('redo')).toMatchObject({ result: { redone: true } });
    expect(db.findOne('boards', { _id: boardId }).backgroundImageURL ?? '').toBe('');
    const saved = db.find('changeHistory', scope).find(row => row.newContent.value === imageURL);
    db.addBoardMember({ boardId, userId: user2.id });
    const restoreAsMember = await browser.newContext({ baseURL });
    try {
      const memberPage = await restoreAsMember.newPage();
      await loginWithToken(memberPage, user2.id, user2.token);
      await memberPage.goto(`/b/${boardId}/history`);
      const memberRow = memberPage.locator(`.js-history-row[data-id="${saved._id}"]`);
      await expect(memberRow.locator('.history-content')).toHaveText('— → background.png');
      await expect(memberRow.locator('.js-history-select')).toHaveCount(0);
      const denied = await memberPage.request.post('/_methods/changeHistory.restore', { data: [[saved._id]] });
      expect(await denied.json()).toMatchObject({ error: 'not-authorized' });
      expect(db.findOne('boards', { _id: boardId }).backgroundImageURL ?? '').toBe('');
    } finally {
      await restoreAsMember.close();
    }
    await page.goto(`/b/${boardId}/history`);
    await expect(page.locator(`.js-history-row[data-id="${saved._id}"] .history-content`)).toHaveText('— → background.png');
    const clearing = db.find('changeHistory', scope).find(row => row.newContent.value === '');
    await expect(page.locator(`.js-history-row[data-id="${clearing._id}"] .history-content`)).toHaveText('background.png → —');
    await page.locator(`.js-history-row[data-id="${saved._id}"] .js-history-select`).check();
    await page.locator('.js-history-restore').click();
    await expect.poll(() => db.findOne('boards', { _id: boardId }).backgroundImageURL).toBe(imageURL);
    expect(db.findOne('changeHistory', { boardId, entityId: boardId, restoredFromId: saved._id })).toMatchObject({
      newContent: { field: 'backgroundImageURL', value: imageURL },
    });
    const replacement = db.uid('attachment');
    const deletion = await page.request.delete(`/api/attachment/delete/${id}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    expect(deletion.status()).toBe(200);
    db.insertOne('attachments', {
      _id: replacement, name: 'replacement-background.png', type: 'image/png', userId: user.id,
      meta: { boardId, cardId },
    });
    try {
      const replacementURL = `/cdn/storage/attachments/${replacement}`;
      const setReplacement = await page.request.post(`/b/${boardId}/cards/${cardId}/attachments/${replacement}/background`);
      expect(setReplacement.ok()).toBe(true);
      const unavailable = await page.request.post('/_methods/changeHistory.restore', { data: [[saved._id]] });
      expect(await unavailable.json()).toMatchObject({ result: { restored: 0 } });
      expect(db.findOne('boards', { _id: boardId }).backgroundImageURL).toBe(replacementURL);
      expect(db.find('changeHistory', { boardId, entityId: boardId, restoredFromId: saved._id })).toHaveLength(1);
    } finally {
      db.deleteOne('attachments', { _id: replacement });
    }
  } finally {
    db.deleteMany('changeHistory', { boardId, entityId: boardId, group: 'attachments' });
    db.updateOne('boards', { _id: boardId }, { $set: { backgroundImageURL: '', backgroundImageId: '' } });
    db.deleteMany('changeHistory', { boardId, entityType: 'attachment', entityId: id });
    db.deleteOne('attachments', { _id: id });
  }
});
