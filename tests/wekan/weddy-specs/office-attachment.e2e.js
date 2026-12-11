'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const { zipSync, strToU8 } = require('fflate');
const ExcelJS = require('@wekanteam/exceljs');

const hasOfficeViewer = process.env.WELITE_OFFICE_VIEWER_DIR ||
  process.env.WELITE_TEST_OFFICE === '1' || process.env.WEDDY_TEST_OFFICE === '1';
test.skip(!hasOfficeViewer, 'Office viewer assets must be staged for this run');

function docx() {
  return Buffer.from(zipSync(Object.fromEntries(Object.entries({
    '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:color w:val="FF00FF"/></w:rPr><w:t>Private report preview</w:t></w:r></w:p><w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>',
  }).map(([name, text]) => [name, strToU8(text)]))));
}

async function xlsx() {
  const workbook = new ExcelJS.Workbook();
  const cell = workbook.addWorksheet('Preview').getCell('A1');
  cell.value = 'Spreadsheet preview';
  cell.font = { color: { argb: 'FFFF00FF' } };
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function pptx() {
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const presentation = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const drawing = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const contentType = 'application/vnd.openxmlformats-officedocument.presentationml';
  const relationships = (type, target) =>
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="${office}/${type}" Target="${target}"/>
    </Relationships>`;
  const parts = {
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/ppt/presentation.xml" ContentType="${contentType}.presentation.main+xml"/>
      <Override PartName="/ppt/slides/slide1.xml" ContentType="${contentType}.slide+xml"/>
    </Types>`,
    '_rels/.rels': relationships('officeDocument', 'ppt/presentation.xml'),
    'ppt/_rels/presentation.xml.rels': relationships('slide', 'slides/slide1.xml'),
    'ppt/presentation.xml': `<p:presentation xmlns:p="${presentation}" xmlns:r="${office}">
      <p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>
      <p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/>
    </p:presentation>`,
    'ppt/slides/slide1.xml': `<p:sld xmlns:p="${presentation}" xmlns:a="${drawing}">
      <p:cSld><p:spTree>
        <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
        <p:grpSpPr/>
        <p:sp>
          <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
          <p:spPr>
            <a:xfrm><a:off x="914400" y="914400"/><a:ext cx="7315200" cy="914400"/></a:xfrm>
            <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          </p:spPr>
          <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr><a:solidFill><a:srgbClr val="FF00FF"/></a:solidFill></a:rPr><a:t>Presentation preview</a:t></a:r></a:p></p:txBody>
        </p:sp>
      </p:spTree></p:cSld>
    </p:sld>`,
  };
  return Buffer.from(zipSync(Object.fromEntries(
    Object.entries(parts).map(([name, text]) => [name, strToU8(text)]),
  )));
}

for (const [extension, type, fixture] of [
  ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', docx],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsx],
  ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', pptx],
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
    const canvas = page.locator('#office-viewer canvas').first();
    await expect(canvas).toBeVisible({timeout: 30000});
    // The viewer paints in a worker. Read the screenshot to check for fixture
    // text without taking ownership of its canvas or using a platform baseline.
    await expect.poll(async () => {
      const screenshot = await canvas.screenshot({ timeout: 5000 });
      return page.evaluate(async (png) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + png;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] > 200 && data[i + 1] < 100 && data[i + 2] > 200) return true;
        }
        return false;
      }, screenshot.toString('base64'));
    }, { timeout: 30000, message: 'Office canvas should paint magenta fixture text' }).toBe(true);
    await page.locator('#viewer-close').click();
    await expect(page.locator('#office-viewer canvas')).toHaveCount(0);
  });
}
