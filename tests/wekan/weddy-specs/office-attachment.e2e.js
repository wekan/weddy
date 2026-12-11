'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { zipSync, strToU8 } = require('fflate');
const ExcelJS = require('@wekanteam/exceljs');

test.skip(!process.env.WELITE_OFFICE_VIEWER_DIR && process.env.WEDDY_TEST_OFFICE !== '1',
  'Office viewer assets must be staged for this run');

function docx() {
  return Buffer.from(zipSync(Object.fromEntries(Object.entries({
    '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Private report preview</w:t></w:r></w:p><w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>',
  }).map(([name, text]) => [name, strToU8(text)]))));
}

async function xlsx() {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet('Preview').getCell('A1').value = 'Spreadsheet preview';
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

for (const [extension, type, fixture] of [
  ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', docx],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsx],
]) {
  test(`an uploaded ${extension} opens in the Office overlay`, async ({ boardPage: page, board }) => {
    const id = db.findCardIdByTitle({boardId: board.boardId, title: 'Alpha Card'});
    const name = `preview.${extension}`;
    await page.goto(`/b/${board.boardId}/${board.slug}/${id}`);
    await page.locator('.card-attachmentGallery .js-add-attachment').click();
    await page.locator('.js-pop-over input.js-attach-file').setInputFiles({
      name, mimeType: type, buffer: await fixture(),
    });
    await page.locator('.attachment-item').filter({ hasText: name }).locator('.open-preview').click();
    await expect(page.locator('#office-viewer canvas').first()).toBeVisible({timeout: 30000});
    await page.locator('#viewer-close').click();
    await expect(page.locator('#office-viewer canvas')).toHaveCount(0);
  });
}
