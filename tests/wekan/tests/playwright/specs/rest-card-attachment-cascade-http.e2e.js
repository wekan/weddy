'use strict';

const { test, expect } = require('../fixtures');
const db = require('../helpers/db');

for (const bulk of [false, true]) {
  test(`${bulk ? 'bulk' : 'single'} REST card deletion preserves attachment bytes and leaves sibling files unchanged`, async ({
    request, user, user2, board,
  }) => {
    const base = `/api/boards/${board.boardId}`;
    const headers = { Authorization: `Bearer ${user.token}` };
    const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
    const sibling = db.findOne('cards', { boardId: board.boardId, title: 'Beta Card' });
    const contents = Buffer.from('Attachment contents for card deletion');
    async function upload(target, fileName) {
      const query = new URLSearchParams({
        boardId: board.boardId, swimlaneId: board.swimlaneId, listId: target.listId,
        cardId: target._id, fileName, fileType: 'text/plain',
      });
      const response = await request.post(`/api/attachment/upload?${query}`, {
        headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: contents,
      });
      expect(response.status()).toBe(200);
      return (await response.json()).attachmentId;
    }

    const active = await upload(card, 'active.txt');
    const earlier = await upload(card, 'earlier.txt');
    const retained = await upload(sibling, 'sibling.txt');
    expect((await request.delete(`/api/attachment/delete/${earlier}`, { headers })).status()).toBe(200);
    const findAttachment = id => db.findOne('attachments', { _id: id });
    const before = findAttachment(active);
    const earlierBefore = findAttachment(earlier);
    const retainedBefore = findAttachment(retained);
    const route = bulk ? `${base}/cards/bulk` : `${base}/lists/${card.listId}/cards/${card._id}`;
    const data = bulk ? { cardIds: [card._id] } : undefined;
    expect((await request.delete(route, {
      headers: { Authorization: `Bearer ${user2.token}` }, data,
    })).status()).toBe(403);
    expect(findAttachment(active)).toEqual(before);

    const deleted = await request.delete(route, { headers, data });
    expect(deleted.status()).toBe(200);
    expect(await deleted.json()).toEqual(bulk ? { deleted: [card._id], notFound: [] } : { _id: card._id });
    expect(db.findOne('cards', { _id: card._id })).toBeNull();
    expect(findAttachment(active)).toMatchObject({
      deletedBy: user.id, deletedAt: expect.anything(), deleteBatchId: expect.any(String),
      meta: before.meta,
    });
    expect(findAttachment(active).versions).toEqual(before.versions);
    expect(findAttachment(earlier)).toEqual(earlierBefore);
    expect(findAttachment(retained)).toEqual(retainedBefore);
    expect(db.countDocuments('activities', { attachmentId: active, activityType: 'deleteAttachment' })).toBe(1);
    expect(db.countDocuments('changeHistory', { entityType: 'attachment', entityId: active, changeType: 'removed' })).toBe(1);
    const list = await request.get(`/api/attachment/list/${board.boardId}`, { headers });
    expect((await list.json()).attachments.map(item => item.attachmentId)).toEqual([retained]);
    const download = await request.get(`/api/attachment/download/${active}?raw=1`, { headers });
    expect(download.status()).toBe(200);
    expect(await download.body()).toEqual(contents);
  });
}
