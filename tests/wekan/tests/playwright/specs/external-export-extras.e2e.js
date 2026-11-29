'use strict';
// Export to other tools carries a card's comments and checklists when
// selected, from the real server - including Kanboard, which moved onto the
// shared export route.
const { test, expect } = require('../fixtures');
const db = require('../helpers/db');

test('Kanboard and Asana exports carry comments and checklists, and the selection removes them', async ({ request, user, board }) => {
  const card = db.findOne('cards', { boardId: board.boardId, title: 'Alpha Card' });
  const checklistId = db.uid('cl');
  db.insertOne('card_comments', { _id: db.uid('cm'), boardId: board.boardId, cardId: card._id, userId: user.id,
    text: 'Exported comment', createdAt: new Date('2026-09-02T00:00:00Z'), modifiedAt: new Date() });
  db.insertOne('checklists', { _id: checklistId, cardId: card._id, title: 'Steps', sort: 0, createdAt: new Date(), modifiedAt: new Date() });
  db.insertOne('checklistItems', { _id: db.uid('ci'), checklistId, cardId: card._id, title: 'Check valve', isFinished: true, sort: 0,
    createdAt: new Date(), modifiedAt: new Date() });
  const get = async (format, fields) => {
    const query = `authToken=${encodeURIComponent(user.token)}${fields ? `&fields=${fields}` : ''}`;
    const res = await request.get(`/api/boards/${board.boardId}/export/${format}?${query}`);
    expect(res.status()).toBe(200);
    return res.json();
  };

  const kanboard = await get('kanboard');
  const task = kanboard.tasks.find(t => t.title === 'Alpha Card');
  expect(task.comments).toEqual([expect.objectContaining({ comment: 'Exported comment' })]);
  expect(task.subtasks).toEqual([{ title: 'Check valve', status: 2 }]);

  const asana = await get('asana');
  const asanaTask = asana.data.find(t => t.name === 'Alpha Card');
  expect(asanaTask.stories.map(s => s.text)).toEqual(['Exported comment']);
  expect(asanaTask.subtasks).toEqual([{ name: 'Check valve', completed: true }]);

  // Negative: without comments and checklists in the selection, neither is there.
  const selected = await get('kanboard', 'description,labels');
  const bare = selected.tasks.find(t => t.title === 'Alpha Card');
  expect(bare.comments).toBeUndefined();
  expect(bare.subtasks).toBeUndefined();
});

test('Todoist CSV preserves date columns and honors selected checklist and comment fields', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const checklistId = db.uid('cl');
  const now = new Date();
  db.updateOne('cards', { _id: cardId }, { $set: {
    startAt: new Date('2026-12-01T00:00:00Z'),
    dueAt: new Date('2026-12-03T00:00:00Z'),
  } });
  db.insertOne('checklists', { _id: checklistId, boardId, cardId, title: 'Steps', sort: 0, createdAt: now, modifiedAt: now });
  db.insertOne('checklistItems', {
    _id: db.uid('ci'), checklistId, boardId, cardId, title: 'Inspect valve', isFinished: false,
    sort: 0, createdAt: now, modifiedAt: now,
  });
  db.insertOne('card_comments', {
    _id: db.uid('cm'), boardId, cardId, userId: user.id, text: 'Exported Todoist note',
    createdAt: now, modifiedAt: now,
  });
  async function exportRows(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/todoist`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/csv');
    return (await response.text()).trim().split(/\r?\n/).map(line => line.split(','));
  }
  const rows = await exportRows('dates,checklists,comments');
  expect(rows[0].slice(7, 14)).toEqual(['DATE', 'DATE_LANG', 'TIMEZONE', 'DURATION', 'DURATION_UNIT', 'DEADLINE', 'DEADLINE_LANG']);
  expect(rows.find(row => row[0] === 'task' && row[1] === 'Alpha Card').slice(7, 14))
    .toEqual(['2026-12-01', 'en', 'UTC', '', '', '2026-12-03', 'en']);
  expect(rows.find(row => row[0] === 'task' && row[1] === 'Inspect valve')?.[4]).toBe('2');
  expect(rows.some(row => row[0] === 'note' && row[1] === 'Exported Todoist note')).toBe(true);
  const selected = await exportRows('dates');
  expect(selected.find(row => row[0] === 'task' && row[1] === 'Alpha Card')?.[13]).toBe('en');
  expect(selected.some(row => ['Inspect valve', 'Exported Todoist note'].includes(row[1]))).toBe(false);
});

test('TickTick CSV exports folder, priority and recurrence only when selected', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    { _id: db.uid('folder'), name: 'Folder', value: 'folder-option', label: 'Operations' },
    { _id: db.uid('priority'), name: 'Priority', value: 'priority-option', label: 'High' },
  ];
  for (const { _id, name, value, label } of fields) {
    db.insertOne('customFields', {
      _id, name, type: 'dropdown', boardIds: [boardId],
      settings: { dropdownItems: [{ _id: value, name: label }] },
    });
  }
  db.updateOne('cards', { _id: cardId }, { $set: {
    recurrenceInterval: 'weekly',
    customFields: fields.map(({ _id, value }) => ({ _id, value })),
  } });
  async function exportTask(selection) {
    const response = await request.get(`/api/boards/${boardId}/export/ticktick`, {
      params: { authToken: user.token, fields: selection },
    });
    expect(response.status()).toBe(200);
    const task = (await response.text()).split(/\r?\n/).find(line => line.startsWith('"') && line.split('","')[2] === 'Alpha Card');
    expect(task).toBeDefined();
    const cells = task.slice(1, -1).split('","');
    return { folder: cells[0], repeat: cells[10], priority: cells[11] };
  }
  expect(await exportTask('custom-fields,dates')).toEqual({
    folder: 'Operations', repeat: 'RRULE:FREQ=WEEKLY;INTERVAL=1', priority: '5',
  });
  expect(await exportTask('description')).toEqual({ folder: '', repeat: '', priority: '0' });
});

test('ClickUp CSV maps numeric priorities and respects custom field selection', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const priority = db.uid('priority');
  const reference = db.uid('reference');
  db.insertOne('customFields', { _id: priority, name: 'Priority', type: 'number', boardIds: [boardId] });
  db.insertOne('customFields', { _id: reference, name: 'Batch reference', type: 'text', boardIds: [boardId] });
  async function exportTask(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/clickup`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    const [header, ...rows] = (await response.text()).trim().split(/\r?\n/).map(line => line.split(','));
    const task = rows.find(row => row[0] === cardId);
    expect(task).toBeDefined();
    return Object.fromEntries(header.map((column, index) => [column, task[index]]));
  }
  for (const [value, expected] of [[1, 'urgent'], [2, 'high'], [3, 'normal'], [4, 'low'], [5, '']]) {
    db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
      { _id: priority, value }, { _id: reference, value: 'Batch 42' },
    ] } });
    expect(await exportTask('custom-fields')).toMatchObject({ Priority: expected, 'Batch reference': 'Batch 42' });
  }
  const selected = await exportTask('description');
  expect(selected.Priority).toBe('');
  expect(selected).not.toHaveProperty('Batch reference');
});

test('ClickUp CSV uses dropdown labels for single and multiple selections', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const priority = db.uid('priority');
  const areas = db.uid('areas');
  db.insertOne('customFields', {
    _id: priority, name: 'Priority', type: 'dropdown', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'p1', name: 'High' }] },
  });
  db.insertOne('customFields', {
    _id: areas, name: 'Areas', type: 'dropdownMultiSelect', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'a1', name: 'Office' }, { _id: 'a2', name: 'Factory' }] },
  });
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: priority, value: 'p1' }, { _id: areas, value: ['a1', 'a2'] },
  ] } });
  const response = await request.get(`/api/boards/${boardId}/export/clickup`, {
    params: { authToken: user.token, fields: 'custom-fields' },
  });
  expect(response.status()).toBe(200);
  const [header, ...rows] = (await response.text()).trim().split(/\r?\n/);
  expect(header.split(',')).toContain('Areas');
  const row = rows.find(line => line.startsWith(cardId + ','));
  expect(row).toBeDefined();
  expect(row.split(',')[18]).toBe('high');
  expect(row).toContain('"Office, Factory"');
});

test('Redmine CSV exports readable dropdown values and omits unselected fields', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    { name: 'Priority', value: 'p1', label: 'Urgent' },
    { name: 'Category', value: 'c1', label: 'Maintenance' },
  ].map(field => ({ ...field, _id: db.uid('field') }));
  for (const { _id, name, value, label } of fields) {
    db.insertOne('customFields', {
      _id, name, type: 'dropdown', boardIds: [boardId],
      settings: { dropdownItems: [{ _id: value, name: label }] },
    });
  }
  db.updateOne('cards', { _id: cardId }, { $set: {
    customFields: fields.map(({ _id, value }) => ({ _id, value })),
  } });
  async function exportTask(selection) {
    const response = await request.get(`/api/boards/${boardId}/export/redmine`, {
      params: { authToken: user.token, fields: selection },
    });
    expect(response.status()).toBe(200);
    const row = (await response.text()).split(/\r?\n/).find(line => line.startsWith(cardId + ','));
    expect(row).toBeDefined();
    const cells = row.split(',');
    return { priority: cells[4], category: cells[9] };
  }
  expect(await exportTask('custom-fields')).toEqual({ priority: 'Urgent', category: 'Maintenance' });
  expect(await exportTask('description')).toEqual({ priority: '', category: '' });
});

test('Linear CSV preserves dropdown priority and integer estimate when selected', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const priority = db.uid('priority');
  const estimate = db.uid('estimate');
  db.insertOne('customFields', {
    _id: priority, name: 'Priority', type: 'dropdown', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'urgent-option', name: 'Urgent' }] },
  });
  db.insertOne('customFields', { _id: estimate, name: 'Estimate', type: 'number', boardIds: [boardId] });
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: priority, value: 'urgent-option' }, { _id: estimate, value: 8 },
  ] } });
  async function exportTask(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/linear`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    const row = (await response.text()).split(/\r?\n/).find(line => line.startsWith(cardId + ','));
    expect(row).toBeDefined();
    return row.split(',').slice(5, 7);
  }
  expect(await exportTask('custom-fields')).toEqual(['8', 'Urgent']);
  expect(await exportTask('description')).toEqual(['', 'No priority']);
});

test('Quire CSV resolves a dropdown priority and defaults to Medium when excluded', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fieldId = db.uid('priority');
  db.insertOne('customFields', {
    _id: fieldId, name: 'Priority', type: 'dropdown', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'urgent-option', name: 'Urgent' }] },
  });
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: fieldId, value: 'urgent-option' },
  ] } });
  async function priority(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/quire`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    const rows = (await response.text()).split(/\r?\n/).map(line => line.split(','));
    expect(rows[0][5]).toBe('Priority');
    return rows.find(row => row[2] === 'Alpha Card')?.[5];
  }
  expect(await priority('custom-fields')).toBe('Urgent');
  expect(await priority('description')).toBe('Medium');
});

test('Pivotal Tracker CSV exports dropdown priority and nonnegative estimates', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const priority = db.uid('priority');
  const estimate = db.uid('estimate');
  db.insertOne('customFields', {
    _id: priority, name: 'Priority', type: 'dropdown', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'priority-option', name: 'P1 - High' }] },
  });
  db.insertOne('customFields', { _id: estimate, name: 'Estimate', type: 'number', boardIds: [boardId] });
  const setEstimate = value => db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: priority, value: 'priority-option' }, { _id: estimate, value },
  ] } });
  async function exportTask(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/pivotal`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    const row = (await response.text()).split(/\r?\n/).find(line => line.startsWith('Alpha Card,'));
    expect(row).toBeDefined();
    return row.split(',').slice(3, 5);
  }
  setEstimate(4);
  expect(await exportTask('custom-fields')).toEqual(['4', 'P1 - High']);
  expect(await exportTask('description')).toEqual(['', '']);
  setEstimate(-1);
  expect(await exportTask('custom-fields')).toEqual(['', 'P1 - High']);
});

test('Notion CSV preserves dropdown labels and checkbox captions', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const areas = db.uid('areas');
  const reviewed = db.uid('reviewed');
  const count = db.uid('count');
  db.insertOne('customFields', {
    _id: areas, name: 'Areas', type: 'dropdownMultiSelect', boardIds: [boardId],
    settings: { dropdownItems: [{ _id: 'a1', name: 'Office' }, { _id: 'a2', name: 'Factory' }] },
  });
  db.insertOne('customFields', { _id: reviewed, name: 'Reviewed', type: 'checkbox', boardIds: [boardId] });
  db.insertOne('customFields', { _id: count, name: 'Units', type: 'number', boardIds: [boardId] });
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [
    { _id: areas, value: ['a1', 'a2'] }, { _id: reviewed, value: true }, { _id: count, value: 42 },
  ] } });
  async function exportTask(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/notion`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    const [header, ...rows] = (await response.text()).split(/\r?\n/);
    return { header: header.split(','), row: rows.find(line => line.startsWith('Alpha Card,')) };
  }
  const selected = await exportTask('custom-fields');
  expect(selected.header).toEqual(expect.arrayContaining(['Areas', 'Reviewed', 'Units']));
  expect(selected.row).toContain('"Office, Factory"');
  expect(selected.row).toMatch(/,Yes(?:,|$)/);
  expect(selected.row).toMatch(/,42(?:,|$)/);
  const bare = await exportTask('description');
  expect(bare.header).not.toContain('Areas');
  expect(bare.header).not.toContain('Reviewed');
  expect(bare.header).not.toContain('Units');
});

test('Azure DevOps Boards CSV exports selected work-item fields and checklist HTML', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const card = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const label = db.uid('label');
  const points = db.uid('points');
  const checklist = db.uid('checklist');
  const now = new Date();
  db.updateOne('boards', { _id: boardId }, { $set: { labels: [{ _id: label, name: 'Bug', color: 'red' }] } });
  db.updateOne('lists', { _id: card.listId }, { $set: { title: 'Active' } });
  db.insertOne('customFields', { _id: points, name: 'Story Points', type: 'number', boardIds: [boardId] });
  db.updateOne('cards', { _id: card._id }, { $set: {
    description: 'Check < 5 & scope', labelIds: [label], customFields: [{ _id: points, value: 8 }],
  } });
  db.insertOne('checklists', { _id: checklist, boardId, cardId: card._id, title: 'Steps', sort: 0, createdAt: now, modifiedAt: now });
  db.insertOne('checklistItems', {
    _id: db.uid('item'), checklistId: checklist, boardId, cardId: card._id, title: 'Check valve',
    isFinished: true, sort: 0, createdAt: now, modifiedAt: now,
  });
  async function exportBoard(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/azuredevops`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/csv');
    const [header, ...rows] = (await response.text()).split(/\r?\n/);
    return { header: header.replace(/^\uFEFF/, ''), row: rows.find(line => line.split(',')[2] === 'Alpha Card') };
  }
  const selected = await exportBoard('description,labels,checklists,custom-fields');
  expect(selected.header).toBe('ID,Work Item Type,Title,Assigned To,State,Tags,Description,Story Points');
  expect(selected.row).toMatch(/^,Bug,Alpha Card,,Active,/);
  expect(selected.row).toContain('<p>Check &lt; 5 &amp; scope</p>');
  expect(selected.row).toContain('Check valve');
  expect(selected.row).toMatch(/,8$/);
  const bare = await exportBoard('description');
  expect(bare.header).not.toContain('Story Points');
  expect(bare.row).toMatch(/^,Task,Alpha Card,,Active,/);
  expect(bare.row).not.toContain('Check valve');
});

test('Microsoft Lists CSV exports dates, safe column names and selected custom values', async ({ request, user, board }) => {
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const fields = [
    { name: 'Batch # ID', type: 'number', value: 0 },
    { name: 'Reviewed?', type: 'checkbox', value: false },
    { name: 'Status', type: 'text', value: 'Conflicting status' },
  ].map((field, sort) => ({ ...field, _id: db.uid('field'), sort }));
  for (const { _id, name, type, sort } of fields) {
    db.insertOne('customFields', { _id, name, type, sort, boardIds: [boardId] });
  }
  db.updateOne('cards', { _id: cardId }, { $set: {
    startAt: new Date('2026-12-01T00:00:00Z'),
    dueAt: new Date('2026-12-03T00:00:00Z'),
    customFields: fields.map(({ _id, value }) => ({ _id, value })),
  } });
  async function exportTask(fields) {
    const response = await request.get(`/api/boards/${boardId}/export/mslists`, {
      params: { authToken: user.token, fields },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/csv');
    const [header, ...rows] = (await response.text()).replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.split(','));
    const task = rows.find(row => row[0] === 'Alpha Card');
    expect(task).toBeDefined();
    expect(header.filter(name => name === 'Status')).toHaveLength(1);
    return Object.fromEntries(header.map((name, index) => [name, task[index]]));
  }
  expect(await exportTask('dates,custom-fields')).toMatchObject({
    Status: 'List A', 'Start date': '2026-12-01', 'Due date': '2026-12-03', 'Batch ID': '0', Reviewed: 'FALSE',
  });
  const bare = await exportTask('description');
  expect(bare).toMatchObject({ 'Start date': '', 'Due date': '' });
  expect(bare).not.toHaveProperty('Batch ID');
  expect(bare).not.toHaveProperty('Reviewed');
});

test('board menu downloads both Microsoft CSV formats with the current field selection', async ({ boardPage: page, board }) => {
  const BoardPage = require('../pages/BoardPage');
  const boardId = board.boardId;
  const { _id: cardId } = db.findOne('cards', { boardId, title: 'Alpha Card' });
  const points = db.uid('points');
  db.insertOne('customFields', { _id: points, name: 'Story Points', type: 'number', boardIds: [boardId] });
  db.updateOne('cards', { _id: cardId }, { $set: { customFields: [{ _id: points, value: 13 }] } });

  await new BoardPage(page).openSidebar();
  await page.locator('.board-sidebar .js-open-board-menu').click();
  await page.locator('.js-pop-over .js-export-board').click();
  const popover = page.locator('.js-pop-over');
  const custom = popover.locator('.js-export-field-toggle[data-field="custom-fields"]');

  async function downloadCsv(format) {
    const link = popover.locator(`a[href*="/export/${format}?"]`);
    await expect(link).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const [header, ...rows] = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
    return { columns: header.split(','), row: rows.find(line => line.includes('Alpha Card')) };
  }

  await expect(custom).toHaveAttribute('aria-checked', 'true');
  for (const format of ['azuredevops', 'mslists']) {
    const csv = await downloadCsv(format);
    expect(csv.columns).toContain('Story Points');
    expect(csv.row).toMatch(/,13$/);
  }
  await custom.click();
  await expect(custom).toHaveAttribute('aria-checked', 'false');
  for (const format of ['azuredevops', 'mslists']) {
    const csv = await downloadCsv(format);
    expect(csv.columns).not.toContain('Story Points');
    expect(csv.row).toContain('Alpha Card');
  }
});
