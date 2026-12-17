'use strict';
const { test, expect } = require('../tests/playwright/fixtures');
const { loginWithToken } = require('../tests/playwright/helpers/auth');

test('Shop issuer fields survive a reload and reject invalid issuer details atomically', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  await page.goto(url);
  const fields = {
    billingIssuerCountry: 'FI', billingIssuerEmail: 'shop@example.org',
    billingIssuerPhone: '+358 123', billingIssuerWebsite: 'https://example.org/?q=a&b=c',
    billingIssuerName: 'Test <Store>', billingIssuerBusinessID: 'BIZ-123',
    billingIssuerVATID: 'VAT-456', billingIssuerAddress: 'A & B\nSuite 4', billingFooter: 'Thank you',
  };
  await expect(page.getByLabel('Y-tunnus')).toBeVisible();
  for (const [name, value] of Object.entries(fields)) await page.locator('[name=' + name + ']').fill(value);
  await page.locator('[name=billingIssuerCountry]').fill('fi');
  const form = page.locator('form').filter({ has: page.locator('[name=billingIssuerName]') });
  await form.locator('[type=submit]').click();
  await page.waitForLoadState('domcontentloaded');
  await page.goto(url);
  for (const [name, value] of Object.entries(fields)) await expect(page.locator('[name=' + name + ']')).toHaveValue(value);
  for (const invalid of [
    { billingIssuerBusinessID: 'a\nb' }, { billingIssuerBusinessID: 'x'.repeat(51) },
    { billingIssuerCountry: 'F1' }, { billingIssuerCountry: 'USA' },
    { billingIssuerEmail: 'a\nb' }, { billingIssuerPhone: '1'.repeat(51) },
    { billingIssuerWebsite: 'x'.repeat(201) },
  ]) {
    const res = await page.request.post(url, { form: { currency: 'EUR', ...invalid, billingIssuerName: 'Changed' } });
    expect(res.status()).toBe(400);
  }
  await page.reload();
  await expect(page.locator('[name=billingIssuerName]')).toHaveValue(fields.billingIssuerName);
  await expect(page.locator('[name=billingIssuerBusinessID]')).toHaveValue(fields.billingIssuerBusinessID);
});

test('another account cannot read or change Shop issuer details', async ({ page, board, user2 }) => {
  await loginWithToken(page, user2.id, user2.token);
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  expect([403, 404]).toContain((await page.request.get(url)).status());
  expect([403, 404]).toContain((await page.request.post(url, { form: { currency: 'EUR', billingIssuerName: 'Denied' } })).status());
});

test('Shop terms preserve zero, enforce bounds and reset to defaults', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.goto(url);
  const days = page.locator('[name=paymentTermsDays]');
  const rate = page.locator('[name=penaltyInterestPercent]');
  async function checkTerms(d, r) {
    await expect(days).toHaveValue(d);
    await expect(rate).toHaveValue(r);
  }
  async function save(d, r) {
    await days.fill(d);
    await rate.fill(r);
    const saved = page.waitForResponse(res => res.url().endsWith('/shop/settings') && res.request().method() === 'POST');
    await page.locator('form').filter({ has: days }).locator('[type=submit]').click();
    expect((await saved).status()).toBe(303);
    await page.goto(url);
  }
  await checkTerms('14', '0');
  await save('0', '7.25');
  await checkTerms('0', '7.25');
  for (const [d, r] of [['-1', '0'], ['1.5', '0'], ['366', '0'], ['1', '100.01'], ['1', '-1'], ['1', 'NaN']]) {
    const res = await page.request.post(url, { form: { currency: 'EUR', paymentTermsDays: d, penaltyInterestPercent: r } });
    expect(res.status()).toBe(400);
  }
  await page.reload();
  await checkTerms('0', '7.25');
  await save('365', '100');
  await checkTerms('365', '100');
  await save('', '');
  await checkTerms('14', '0');
});

test('Shop reverse charge preserves the configured VAT rate and pricing mode', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  await page.goto(url);
  const reverse = page.getByLabel('Käännetty verovelvollisuus');
  const included = page.locator('[name=pricesIncludeVat]');
  const rate = page.locator('[name=vatPercent]');
  const save = async () => {
    const saved = page.waitForResponse(res => res.url().endsWith('/shop/settings') && res.request().method() === 'POST');
    await page.locator('form').filter({ has: rate }).locator('[type=submit]').click();
    expect((await saved).status()).toBe(303);
    await page.goto(url);
  };
  await expect(reverse).not.toBeChecked();
  await expect(included).toBeChecked();
  await included.uncheck();
  await rate.fill('25.5');
  await reverse.check();
  await save();
  await expect(reverse).toBeChecked();
  await expect(rate).toHaveValue('25.5');
  for (const invalid of [{ vatPercent: '101' }, { reverseCharge: 'false' }]) {
    const res = await page.request.post(url, { form: { currency: 'EUR', reverseChargePresent: '1', ...invalid } });
    expect(res.status()).toBe(400);
  }
  await page.reload();
  await expect(reverse).toBeChecked();
  await reverse.uncheck();
  await save();
  await expect(reverse).not.toBeChecked();
  await expect(included).not.toBeChecked();
  await expect(rate).toHaveValue('25.5');
});

test('Shop manual methods retain instructions, support disabling and reject incomplete pairs', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  await page.goto(url);
  const input = name => page.locator('[name="' + name + '"]');
  const save = async () => {
    const saved = page.waitForResponse(res => res.url().endsWith('/shop/settings') && res.request().method() === 'POST');
    await page.locator('form').filter({ has: input('bankDetails') }).locator('[type=submit]').click();
    expect((await saved).status()).toBe(303);
    await page.goto(url);
  };
  const values = {
    bankName: 'Sample & Co', bankDetails: 'Bank <reference>\nSecond line',
    chequeDetails: 'By post', invoiceDetails: 'Sent by email', cashDetails: 'At pickup',
    otherLabel: 'Voucher', otherDetails: 'Present voucher',
  };
  await expect(page.getByRole('group', { name: 'Käteinen' })).toBeVisible();
  for (const [key, value] of Object.entries(values)) await input(key).fill(value);
  await input('cashDetailsEnabled').uncheck();
  await save();
  for (const [key, value] of Object.entries(values)) await expect(input(key)).toHaveValue(value);
  await expect(input('cashDetailsEnabled')).not.toBeChecked();
  for (const invalid of [{ bankDetails: 'No name' }, { otherLabel: 'No details', otherDetails: '' }, { cashDetails: 'x'.repeat(2001) }]) {
    const res = await page.request.post(url, { form: { currency: 'EUR', chequeDetails: 'Changed', ...invalid } });
    expect(res.status()).toBe(400);
  }
  await page.reload();
  await expect(input('chequeDetails')).toHaveValue(values.chequeDetails);
  await input('cashDetailsEnabled').check();
  await input('otherLabel').fill('');
  await input('otherDetails').fill('');
  await save();
  await expect(input('cashDetailsEnabled')).toBeChecked();
  await expect(input('cashDetails')).toHaveValue(values.cashDetails);
  await expect(input('otherDetails')).toHaveValue('');
  await expect(input('bankDetails')).toHaveValue(values.bankDetails);
});

test('Shop online methods keep a fixed HTTPS host and preserve manual instructions', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  await page.goto(url);
  const input = name => page.locator('[name="' + name + '"]');
  const save = async () => {
    const saved = page.waitForResponse(res => res.url().endsWith('/shop/settings') && res.request().method() === 'POST');
    await page.locator('form').filter({ has: input('paymentLink') }).locator('[type=submit]').click();
    expect((await saved).status()).toBe(303);
    await page.goto(url);
  };
  const link = 'https://pay.example.org/{number}?total={amount}&currency={currency}&ref={reference}';
  await expect(page.getByLabel('PayPal.me-nimi')).toBeVisible();
  await input('cashDetails').fill('At pickup');
  await input('paymentLink').fill(link);
  await input('paymentLinkLabel').fill('Card & wallet');
  await input('paypalUser').fill('Shop123');
  await input('swishPayee').fill('123 456-7890');
  await input('upiName').fill('Tea & Co');
  await input('upiVPA').fill('shop.01@bank');
  await input('pixName').fill('Loja São João');
  await input('pixKey').fill('a@b.br');
  await input('pixCity').fill('São Paulo');
  await input('promptpayTarget').fill('081-234-5678');
  await input('paynowProxy').fill('91234567');
  await input('paynowName').fill('Shop Pte Ltd');
  await input('vietqrBIN').fill('970436');
  await input('vietqrAccount').fill('0011001932418');
  await input('fpsProxy').fill('+852 91234567');
  await input('fpsName').fill('Test');
  await input('vietqrEnabled').uncheck();
  await input('fpsEnabled').uncheck();
  await input('promptpayEnabled').uncheck();
  await input('paynowEnabled').uncheck();
  await input('pixEnabled').uncheck();
  await input('upiEnabled').uncheck();
  await input('swishEnabled').uncheck();
  await input('paypalEnabled').uncheck();
  await save();
  await expect(input('vietqrEnabled')).not.toBeChecked();
  await expect(input('fpsEnabled')).not.toBeChecked();
  await expect(input('vietqrAccount')).toHaveValue('0011001932418');
  await expect(input('vietqrBIN')).toHaveValue('970436');
  await expect(input('fpsProxy')).toHaveValue('+852 91234567');
  await expect(input('fpsName')).toHaveValue('Test');
  await expect(input('promptpayEnabled')).not.toBeChecked();
  await expect(input('paynowEnabled')).not.toBeChecked();
  await expect(input('promptpayTarget')).toHaveValue('081-234-5678');
  await expect(input('paynowProxy')).toHaveValue('91234567');
  await expect(input('paynowName')).toHaveValue('Shop Pte Ltd');
  await expect(input('pixEnabled')).not.toBeChecked();
  await expect(input('pixKey')).toHaveValue('a@b.br');
  await expect(input('pixCity')).toHaveValue('São Paulo');
  await expect(input('pixName')).toHaveValue('Loja São João');
  await expect(input('upiEnabled')).not.toBeChecked();
  await expect(input('upiVPA')).toHaveValue('shop.01@bank');
  await expect(input('upiName')).toHaveValue('Tea & Co');
  await expect(input('swishEnabled')).not.toBeChecked();
  await expect(input('swishPayee')).toHaveValue('1234567890');
  await expect(input('paypalEnabled')).not.toBeChecked();
  await expect(input('paymentLink')).toHaveValue(link);
  await expect(input('paymentLinkLabel')).toHaveValue('Card & wallet');
  await expect(input('paypalUser')).toHaveValue('Shop123');
  for (const invalid of [
    { paymentLink: 'http://pay.example.org' }, { paymentLink: 'https://user@pay.example.org' },
    { paymentLink: 'https://{number}.example.org' }, { paymentLink: 'https:///missing' },
    { vietqrBIN: '97043', vietqrAccount: '0123' }, { vietqrBIN: '970436', vietqrAccount: '123-4' },
    { fpsProxy: '+852-123' }, { fpsProxy: 'a@@b.hk' }, { fpsProxy: '', fpsName: 'Test' },
    { promptpayTarget: '12' }, { promptpayTarget: '0812345678x' },
    { paynowProxy: '91234567', paynowName: '' }, { paynowProxy: 'abc', paynowName: 'Test' },
    { pixKey: 'a@b.br', pixName: 'Loja' },
    { pixKey: 'a'.repeat(78), pixName: 'Loja', pixCity: 'Rio' },
    { pixKey: 'a@b.br', pixName: 'Loja', pixCity: 'x'.repeat(16) },
    { upiVPA: 'x@bank', upiName: 'Tea' }, { upiVPA: 'shop@1bank', upiName: 'Tea' },
    { upiVPA: 'shop@bank&am=1', upiName: 'Tea' }, { upiVPA: 'shop@bank', upiName: '' },
    { upiVPA: 'shop@bank', upiName: 'a'.repeat(100) },
    { swishPayee: '12345' }, { swishPayee: '123456;0' }, { swishPayee: '9'.repeat(16) },
    { paypalUser: 'a/b' }, { paypalUser: 'a'.repeat(21) },
  ]) {
    const res = await page.request.post(url, { form: { currency: 'EUR', cashDetails: 'Changed', ...invalid } });
    expect(res.status()).toBe(400);
  }
  await page.reload();
  await expect(input('cashDetails')).toHaveValue('At pickup');
  await input('paypalEnabled').check();
  await input('paymentLinkEnabled').uncheck();
  await save();
  await expect(input('paymentLinkEnabled')).not.toBeChecked();
  await expect(input('paymentLink')).toHaveValue(link);
  await expect(input('paypalEnabled')).toBeChecked();
  await input('paymentLink').fill('');
  for (const field of ['pixKey', 'pixName', 'pixCity', 'promptpayTarget', 'paynowProxy', 'paynowName', 'fpsName', 'fpsProxy', 'vietqrBIN', 'vietqrAccount']) await input(field).fill('');
  await input('upiVPA').fill('');
  await input('upiName').fill('');
  await input('paypalUser').fill('');
  await save();
  await expect(input('paymentLink')).toHaveValue('');
  await expect(input('paymentLinkLabel')).toHaveValue('');
  await expect(input('vietqrAccount')).toHaveValue('');
  await expect(input('fpsProxy')).toHaveValue('');
  await expect(input('promptpayTarget')).toHaveValue('');
  await expect(input('paynowProxy')).toHaveValue('');
  await expect(input('pixKey')).toHaveValue('');
  await expect(input('upiVPA')).toHaveValue('');
  await expect(input('upiName')).toHaveValue('');
  await expect(input('paypalUser')).toHaveValue('');
  await expect(input('cashDetails')).toHaveValue('At pickup');
});

const swissRecipient = {
  swissIBAN: 'CH5604835012345678009', swissName: 'Robert Schneider AG', swissStreet: 'Rue du Lac',
  swissBuilding: '1268', swissPostcode: '2501', swissTown: 'Biel', swissCountry: 'CH',
};

test('Shop SEPA settings validate recipient details and retain the reference choice', async ({ boardPage: page, board }) => {
  const url = '/b/' + board.boardId + '/' + board.slug + '/shop/settings';
  await page.evaluate(() => Meteor.callAsync('setLanguage', 'fi'));
  await page.goto(url);
  const input = name => page.locator('[name="' + name + '"]');
  const save = async () => {
    const saved = page.waitForResponse(res => res.url().endsWith('/shop/settings') && res.request().method() === 'POST');
    await page.locator('form').filter({ has: input('sepaIBAN') }).locator('[type=submit]').click();
    expect((await saved).status()).toBe(303);
    await page.goto(url);
  };
  await expect(page.getByLabel('IBAN-tilinumero')).toHaveCount(5);
  await expect(input('referenceType')).toHaveValue('rf');
  await expect(input('referenceType').locator('option')).toHaveCount(6);
  await input('referenceType').selectOption('fi');
  await input('sepaName').fill('Test & Co');
  await input('sepaIBAN').fill('de89 3704 0044 0532 0130 00');
  await input('sepaBIC').fill('coba de ff');
  await input('fiBankName').fill('Test Oy');
  await input('fiBankIBAN').fill('fi79 4405 2020 0360 82');
  for (const [field, value] of Object.entries(swissRecipient)) await input(field).fill(value);
  await input('swissEnabled').uncheck();
  await input('fiBankEnabled').uncheck();
  await input('spaydIBAN').fill('cz65 0800 0000 1920 0014 5399');
  await input('spaydBIC').fill('gibaczpx');
  await input('zbpAccount').fill('PL61 1090 1014 0000 0712 1981 2874');
  await input('zbpNIP').fill('526-025-02-74');
  await input('zbpName').fill('Firma');
  await input('spaydEnabled').uncheck();
  await input('zbpEnabled').uncheck();
  await input('mnbIBAN').fill('hu42 1177 3016 1111 1018 0000 0000');
  await input('mnbBIC').fill('gibahuhb');
  await input('mnbName').fill('Kft');
  await input('ipsName').fill('JP EPS BEOGRAD');
  await input('ipsAccount').fill('160-5-11');
  await input('mnbEnabled').uncheck();
  await input('ipsEnabled').uncheck();
  await input('fikCreditor').fill('01234567');
  await input('dk-fikEnabled').uncheck();
  await input('sepaEnabled').uncheck();
  await input('paypalUser').fill('TestSeller');
  await save();
  for (const [field, value] of Object.entries(swissRecipient)) await expect(input(field)).toHaveValue(value);
  await expect(input('swissEnabled')).not.toBeChecked();
  await expect(input('fiBankEnabled')).not.toBeChecked();
  await expect(input('fiBankIBAN')).toHaveValue('FI7944052020036082');
  await expect(input('spaydEnabled')).not.toBeChecked();
  await expect(input('zbpEnabled')).not.toBeChecked();
  await expect(input('spaydIBAN')).toHaveValue('CZ6508000000192000145399');
  await expect(input('spaydBIC')).toHaveValue('GIBACZPX');
  await expect(input('zbpAccount')).toHaveValue('PL61109010140000071219812874');
  await expect(input('zbpNIP')).toHaveValue('526-025-02-74');
  await expect(input('mnbEnabled')).not.toBeChecked();
  await expect(input('ipsEnabled')).not.toBeChecked();
  await expect(input('mnbIBAN')).toHaveValue('HU42117730161111101800000000');
  await expect(input('mnbBIC')).toHaveValue('GIBAHUHB');
  await expect(input('ipsAccount')).toHaveValue('160000000000000511');
  await expect(input('dk-fikEnabled')).not.toBeChecked();
  await expect(input('fikCreditor')).toHaveValue('01234567');
  await expect(input('sepaEnabled')).not.toBeChecked();
  await expect(input('sepaIBAN')).toHaveValue('DE89370400440532013000');
  await expect(input('sepaBIC')).toHaveValue('COBADEFF');
  await expect(input('referenceType')).toHaveValue('fi');
  for (const invalid of [
    { ...swissRecipient, swissIBAN: 'CH4431999123000889013' },
    { ...swissRecipient, swissIBAN: 'CH5604835012345678008' },
    { ...swissRecipient, swissCountry: '1A' }, { ...swissRecipient, swissTown: '' },
    { ...swissRecipient, swissBuilding: '1'.repeat(17) },
    { spaydIBAN: 'CZ6508000000192000145398' }, { spaydIBAN: 'CZ6508000000192000145399', spaydBIC: 'bad' },
    { zbpAccount: '61109010140000071219812875', zbpName: 'Firma' },
    { zbpAccount: '61109010140000071219812874', zbpName: 'Firma', zbpNIP: '123' },
    { mnbIBAN: 'HU42117730161111101800000000', mnbName: 'Kft' },
    { mnbIBAN: 'CZ6508000000192000145399', mnbBIC: 'GIBAHUHB', mnbName: 'Kft' },
    { ipsAccount: '160-55-1', ipsName: 'Test' }, { ipsAccount: '160-5-11', ipsName: '' },
    { bitcoinAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq?amount=1' }, { ethereumAddress: '0x1234' }, { litecoinAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq' },
    { fikCreditor: '1234567' }, { fikCreditor: '1234567x' }, { fikCreditor: '123456789' },
    { fiBankName: 'Test Oy', fiBankIBAN: 'DE89370400440532013000' },
    { fiBankName: 'Test Oy', fiBankIBAN: 'FI7944052020036083' },
    { sepaIBAN: 'DE89370400440532013002' }, { sepaBIC: 'COBA1234' },
    { sepaName: 'A\tB' }, { sepaName: '' }, { sepaName: 'x'.repeat(71) },
    { sepaIBAN: '', sepaName: '', sepaBIC: 'COBADEFF' }, { referenceType: 'invalid' },
  ]) {
    const form = { currency: 'EUR', sepaName: 'Changed', sepaIBAN: 'DE89370400440532013000', ...invalid };
    expect((await page.request.post(url, { form })).status()).toBe(400);
  }
  await page.reload();
  await expect(input('sepaName')).toHaveValue('Test & Co');
  await input('sepaEnabled').check();
  await input('sepaBIC').fill('');
  await save();
  await expect(input('sepaEnabled')).toBeChecked();
  await expect(input('sepaBIC')).toHaveValue('');
  await expect(input('sepaIBAN')).toHaveValue('DE89370400440532013000');
  for (const field of Object.keys(swissRecipient)) await input(field).fill('');
  for (const field of ['spaydIBAN', 'spaydBIC', 'zbpAccount', 'zbpName', 'zbpNIP']) await input(field).fill('');
  for (const field of ['ipsAccount', 'ipsName', 'mnbName', 'mnbIBAN', 'mnbBIC']) await input(field).fill('');
  await input('fikCreditor').fill('');
  await input('sepaName').fill('');
  await input('sepaIBAN').fill('');
  await input('referenceType').selectOption('none');
  await save();
  await expect(input('swissIBAN')).toHaveValue('');
  await expect(input('spaydIBAN')).toHaveValue('');
  await expect(input('zbpAccount')).toHaveValue('');
  await expect(input('mnbIBAN')).toHaveValue('');
  await expect(input('ipsAccount')).toHaveValue('');
  await expect(input('fikCreditor')).toHaveValue('');
  await expect(input('sepaIBAN')).toHaveValue('');
  await expect(input('referenceType')).toHaveValue('none');
  await expect(input('paypalUser')).toHaveValue('TestSeller');
});

test('Shop catalog shows priced products, hides drafts and checks field visibility again', async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const boardId = board.boardId;
  const root = '/b/' + boardId + '/' + board.slug;
  const cards = db.find('cards', { boardId });
  const price = db.uid('price'), stock = db.uid('stock'), sku = db.uid('sku');
  try {
    for (const id of [price, stock, sku]) db.insertOne('customFields', {
      _id: id, boardIds: [boardId], type: id === sku ? 'text' : 'number', name: id, settings: {},
      adminOnly: false, showOnCard: false, automaticallyOnCard: false, alwaysOnCard: false,
      showLabelOnMiniCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date(),
    });
    db.updateOne('cards', { _id: cards[0]._id }, { $set: { title: 'Catalog shirt', description: 'Soft **cotton**',
      customFields: [{ _id: price, value: 12.5 }, { _id: stock, value: 0 }, { _id: sku, value: 'SHIRT-1' }] } });
    const excluded = cards.find(card => card.listId !== cards[0].listId);
    expect(excluded).toBeTruthy();
    db.updateOne('cards', { _id: excluded._id }, { $set: { title: 'Not for sale', customFields: [{ _id: price, value: 1 }] } });
    await page.goto(root + '/shop/settings');
    const form = page.locator('form').filter({ has: page.locator('[name=priceFieldId]') });
    await form.locator('[name=title]').fill('Corner store');
    await form.locator('[name=intro]').fill('Our products');
    await form.locator('[name=currency]').fill('kwd');
    await form.locator('[name=enabled]').check();
    await form.locator(`[name=saleListIds][value="${cards[0].listId}"]`).check();
    for (const [field, id] of Object.entries({ price, stock, sku })) await form.locator('[name=' + field + 'FieldId]').selectOption(id);
    await form.locator('[type=submit]').click();
    await page.goto(root + '?view=shop');
    const shop = page.locator('.shop-view');
    await expect(shop).toContainText('Corner store');
    await expect(shop).toContainText('Our products');
    await expect(shop).not.toContainText('Not for sale');
    await expect(shop.locator('.shop-product')).toHaveCount(1);
    await expect(shop.locator('.shop-price')).toHaveText('12.500 KWD');
    await expect(shop).toContainText('Sold out');
    await shop.getByText('Catalog shirt').click();
    await expect(shop).toContainText('SHIRT-1');
    await expect(shop.locator('strong')).toHaveText('cotton');
    db.updateOne('customFields', { _id: price }, { $set: { adminOnly: true } });
    await page.reload();
    await expect(shop).toBeVisible();
    await expect(shop).not.toContainText('Catalog shirt');
    await expect(shop.locator('.shop-price')).toHaveCount(0);
    const res = await page.request.post(root + '/shop/settings', { form: { currency: 'EUR', priceFieldId: price } });
    expect(res.status()).toBe(400);
  } finally {
    db.deleteMany('customFields', { _id: { $in: [price, stock, sku] } });
  }
});

test('Shop categories follow visible products and product images prefer the cover', async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const { solidPng } = require('../tests/playwright/helpers/images');
  const { boardId, slug } = board;
  const root = '/b/' + boardId + '/' + slug;
  const cards = db.find('cards', { boardId });
  const price = db.uid('price');
  const labels = ['Food & Drink', 'Clothing', 'Drafts', 'Hidden category'].map(name => ({ _id: db.uid('label'), name, color: 'blue' }));
  try {
    db.updateOne('boards', { _id: boardId }, { $set: { labels } });
    db.insertOne('customFields', { _id: price, boardIds: [boardId], type: 'number', name: 'Price', settings: {},
      adminOnly: false, showOnCard: false, automaticallyOnCard: false, alwaysOnCard: false,
      showLabelOnMiniCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date() });
    for (const [i, card] of cards.entries()) {
      db.updateOne('cards', { _id: card._id }, { $set: {
        labelIds: i ? [labels[i]._id] : [labels[0]._id, labels[3]._id],
        customFields: i < 2 ? [{ _id: price, value: 5 }] : [],
      } });
    }
    await page.goto(root + '/' + cards[0]._id);
    const gallery = page.locator('.board-wrapper > .js-card-details .card-attachmentGallery');
    for (const width of [9, 17]) {
      const buffer = await solidPng(page, width, 8, 'blue');
      await gallery.locator('.js-add-attachment').click();
      await page.locator('.js-pop-over input.js-attach-file').setInputFiles({ name: width + '.png', mimeType: 'image/png', buffer });
      await expect(gallery.locator('.attachment-item').filter({ hasText: width + '.png' })).toBeVisible();
    }
    const cover = db.findOne('attachments', { 'meta.cardId': cards[0]._id, name: '17.png' });
    db.updateOne('cards', { _id: cards[0]._id }, { $set: { coverId: cover._id } });
    await page.goto(root + '/shop/settings');
    const form = page.locator('form').filter({ has: page.locator('[name=priceFieldId]') });
    await form.locator('[name=enabled]').check();
    await form.locator('[name=priceFieldId]').selectOption(price);
    for (const label of labels.slice(0, 3)) await form.locator(`[name=categoryLabelIds][value="${label._id}"]`).check();
    await form.locator('[type=submit]').click();
    await page.goto(root + '?view=shop');
    const shop = page.locator('.shop-view');
    await expect(shop.locator('.shop-product')).toHaveCount(2);
    await expect(shop).not.toContainText('Drafts');
    await expect(shop).not.toContainText('Hidden category');
    await shop.getByRole('link', { name: 'Food & Drink' }).click();
    await expect(shop.locator('.shop-product')).toHaveCount(1);
    await expect(shop.locator('.shop-product')).toContainText(cards[0].title);
    const image = shop.locator('.shop-product img');
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBe(17);
    await shop.locator('.shop-product h2 a').click();
    await expect(page).toHaveURL(new RegExp('category=' + labels[0]._id));
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBe(17);
    db.updateOne('cards', { _id: cards[0]._id }, { $set: { coverId: '' } });
    db.deleteMany('attachments', { _id: cover._id });
    await page.reload();
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBe(9);
    await shop.getByRole('link', { name: 'Clothing' }).click();
    await expect(shop.locator('.shop-product')).toContainText(cards[1].title);
    await expect(image).toHaveCount(0);
    await page.goto(root + '?view=shop&category=' + labels[3]._id);
    await expect(shop.locator('.shop-product')).toHaveCount(2);
    const bad = await page.request.post(root + '/shop/settings', { form: { currency: 'EUR', categoryLabelIds: 'foreign' } });
    expect(bad.status()).toBe(400);
  } finally {
    db.deleteMany('attachments', { 'meta.cardId': cards[0]._id });
    db.deleteMany('customFields', { _id: price });
  }
});

test('Shop public default opens for visitors and can be cleared', async ({ boardPage: member, browser, board, baseURL }) => {
  const db = require('../tests/playwright/helpers/db');
  const root = '/b/' + board.boardId + '/' + board.slug;
  db.updateOne('boards', { _id: board.boardId }, { $set: {
    permission: 'public',
    boardViewSettings: { 'board-view-shop': { showOnPublic: false } },
  } });
  const visitor = await browser.newPage({ baseURL });
  try {
    await member.goto(root + '/shop/settings');
    const toggle = member.locator('[name=publicDefault]');
    const save = member.locator('form').filter({ has: toggle }).locator('[type=submit]');
    await member.locator('[name=enabled]').check();
    await toggle.check();
    await save.click();
    await member.goto(root);
    await expect(member.locator('.js-toggle-board-view').first()).toBeVisible();
    await visitor.goto(root);
    await expect(visitor.locator('.shop-view')).toBeVisible();
    await member.goto(root + '/shop/settings');
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await save.click();
    await visitor.reload();
    await expect(visitor.locator('.js-toggle-board-view').first()).toBeVisible();
    await expect(visitor.locator('.shop-view')).toHaveCount(0);
  } finally {
    await visitor.close();
  }
});

test('Shop cart uses current prices and stock and removes hidden products', async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const boardId = board.boardId;
  const root = '/b/' + boardId + '/' + board.slug;
  const card = db.find('cards', { boardId })[0];
  const price = db.uid('price'), stock = db.uid('stock');
  const update = (value, units) => db.updateOne('cards', { _id: card._id }, { $set: {
    title: 'Cart shirt', customFields: [{ _id: price, value }, { _id: stock, value: units }],
  } });
  try {
    for (const id of [price, stock]) db.insertOne('customFields', {
      _id: id, boardIds: [boardId], type: 'number', name: id, settings: {},
      adminOnly: false, showOnCard: false, automaticallyOnCard: false, alwaysOnCard: false,
      showLabelOnMiniCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date(),
    });
    update(12.5, 5);
    await page.goto(root + '/shop/settings');
    const form = page.locator('form').filter({ has: page.locator('[name=priceFieldId]') });
    await form.locator('[name=enabled]').check();
    await form.locator('[name=currency]').fill('KWD');
    await form.locator('[name=priceFieldId]').selectOption(price);
    await form.locator('[name=stockFieldId]').selectOption(stock);
    const orders = db.find('lists', { boardId }).find(list => list._id !== card.listId);
    await form.locator('[name=ordersListId]').selectOption(orders._id);
    await form.locator('[name=termsUrl]').fill('https://example.org/shop-terms');
    await form.locator('[name=billingIssuerName]').fill('Merchant & Co');
    const receipt = {
      billingIssuerBusinessID: 'Business-314', billingIssuerVATID: 'VAT-159',
      billingIssuerAddress: 'Market <hall>', billingIssuerEmail: 'seller@example.org',
      billingFooter: 'Thank you & welcome back', paymentTermsDays: '17', penaltyInterestPercent: '6.25',
      bankName: 'Seller bank', bankDetails: 'Use <reference>', cashDetails: 'Disabled cash',
      paymentLinkLabel: 'Online transfer', paymentLink: 'https://pay.example.org/{number}',
      paypalUser: 'ExampleSeller', sepaName: 'Euro seller', sepaIBAN: 'DE89370400440532013000',
    };
    for (const [name, value] of Object.entries(receipt)) await form.locator('[name=' + name + ']').fill(value);
    await form.locator('[name=cashDetailsEnabled]').uncheck();
    await form.locator('[type=submit]').click();
    await page.goto(root + '?view=shop');
    const shop = page.locator('.shop-view');
    await shop.getByText('Cart shirt').click();
    const qty = shop.locator('input[type=number][name=quantity]');
    await qty.fill('2');
    await shop.locator('form:has([name=add]) button').click();
    await expect(shop.locator('.shop-price')).toContainText('25.000 KWD');
    const bad = await page.request.post(root + '/shop/cart', { form: { product: card._id, quantity: '998', add: '1' },
      headers: { Origin: new URL(page.url()).origin } });
    expect(bad.status()).toBe(400);
    update(10.25, 5);
    await page.reload();
    await expect(qty).toHaveValue('2');
    await expect(shop.locator('.shop-price')).toContainText('20.500 KWD');
    await qty.fill('3');
    await shop.locator('form:has(input[type=number]) button').click();
    await expect(shop.locator('.shop-price')).toContainText('30.750 KWD');
    const cartURL = page.url();
    await page.goto(root + '/shop/settings');
    await form.locator('[name=vatPercent]').fill('25.5');
    await form.locator('[name=pricesIncludeVat]').uncheck();
    await form.locator('[type=submit]').click();
    await page.goto(cartURL);
    await expect(shop).toContainText('7.841 KWD');
    await expect(shop.locator('.shop-price')).toContainText('38.591 KWD');
    const checkout = shop.locator('a[href*="checkout=1"]');
    await checkout.click();
    await expect(shop).toContainText('Merchant & Co');
    await expect(shop).toContainText('3 × 10.250 KWD');
    await expect(shop.locator('.shop-price')).toContainText('38.591 KWD');
    await expect(shop.locator('a[href="https://example.org/shop-terms"]')).toBeVisible();
    await expect(qty).toHaveCount(0);
    const review = shop.locator('.shop-checkout-review');
    for (const value of ['Business-314', 'VAT-159', 'Market <hall>', 'seller@example.org', '6.25%']) {
      await expect(shop).toContainText(value);
    }
    for (const value of ['Seller bank', 'Use <reference>', 'Online transfer', 'PayPal', 'Thank you & welcome back']) {
      await expect(review).toContainText(value);
    }
    await expect(review).not.toContainText(/Disabled cash|Euro seller|ExampleSeller|pay\.example/);
    await expect(review.locator('reference')).toHaveCount(0);
    const checkoutURL = page.url();
    await page.goto(root + '/shop/settings');
    await form.locator('[name=currency]').fill('EUR');
    await form.locator('[type=submit]').click();
    await page.goto(checkoutURL);
    await expect(review).toContainText('Euro seller');
    await expect(review).toContainText(receipt.sepaIBAN);
    await page.goto(root + '/shop/settings');
    await form.locator('[name=currency]').fill('KWD');
    await form.locator('[type=submit]').click();
    await page.goto(checkoutURL);
    db.updateOne('lists', { _id: orders._id }, { $set: { archived: true } });
    await page.reload();
    await expect(shop.locator('a[href="https://example.org/shop-terms"]')).toHaveCount(0);
    await expect(checkout).toHaveCount(0);
    db.updateOne('lists', { _id: orders._id }, { $set: { archived: false } });
    await page.goto(cartURL);
    update(10.25, 2);
    await page.reload();
    await expect(shop).toContainText('Sold out');
    await expect(shop.locator('.shop-price')).toContainText('0.000 KWD');
    await expect(checkout).toHaveCount(0);
    db.updateOne('cards', { _id: card._id }, { $set: { customFields: [] } });
    await page.reload();
    await expect(shop).not.toContainText('Cart shirt');
    await shop.locator('form:has([name=quantity][value="0"]) button').click();
    await expect(shop).toContainText('Your cart is empty.');
  } finally {
    db.deleteMany('customFields', { _id: { $in: [price, stock] } });
  }
});

test('Shop order settings require a private list separate from sales', async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const boardId = board.boardId;
  const path = '/b/' + boardId + '/' + board.slug + '/shop/settings';
  const [orders, sales] = db.find('lists', { boardId, archived: false });
  await page.goto(path);
  const target = page.locator('select[name=ordersListId]');
  const form = page.locator('form').filter({ has: target });
  const guest = form.locator('[name=guestCheckout]');
  const terms = form.locator('[name=termsUrl]');
  const link = 'https://example.org/terms?a=1&b=2';
  await target.selectOption(orders._id);
  await guest.check();
  await terms.fill(link);
  await form.locator('[name=saleListIds][value="' + sales._id + '"]').check();
  await form.locator('[type=submit]').click();
  await page.goto(path);
  await expect(target).toHaveValue(orders._id);
  await expect(guest).toBeChecked();
  await expect(terms).toHaveValue(link);
  await expect(form.locator('[name=saleListIds][value="' + orders._id + '"]')).toHaveCount(0);
  const post = extra => page.request.post(path, { form: { currency: 'EUR', ordersListId: orders._id, ...extra } });
  for (const invalid of [{ saleListIds: orders._id }, { termsUrl: 'https://buyer@example.org/' },
    { termsUrl: 'javascript:alert(1)' }, { ordersListId: 'missingList' }]) {
    expect((await post(invalid)).status()).toBe(400);
  }
  await page.reload();
  await expect(terms).toHaveValue(link);
  db.updateOne('boards', { _id: boardId }, { $set: { permission: 'public' } });
  await page.reload();
  await expect(target.locator('option[value="' + orders._id + '"]')).toHaveCount(0);
  expect((await post({})).status()).toBe(400);
});

test('Shop submission validates contact, quote and terms and creates one private card', { tag: '@shared-smtp' }, async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const boardId = board.boardId;
  const root = '/b/' + boardId + '/' + board.slug;
  const card = db.find('cards', { boardId })[0];
  const orders = db.find('lists', { boardId }).find(list => list._id !== card.listId);
  const price = db.uid('price'), stock = db.uid('stock');
  const update = value => db.updateOne('cards', { _id: card._id }, { $set: {
    title: 'Order shirt', customFields: [{ _id: price, value }, { _id: stock, value: 4 }],
  } });
  const saved = () => db.find('cards', { boardId, listId: orders._id }).filter(c => c.title.startsWith('Order '));
  const queueOnly = process.env.WELITE_TEST_RESULTS && !process.env.WEDDY_RECEIPT_URL;
  const { smtpSink } = require('../tests/playwright/helpers/smtpSink');
  const sink = queueOnly ? null : await smtpSink(Number(process.env.WEKAN_TEST_SMTP_PORT));
  const recipient = 'shop-' + boardId.toLowerCase() + '@example.invalid';
  const jobs = () => db.find('ruleEmailJobs', { to: recipient });
  try {
    for (const id of [price, stock]) db.insertOne('customFields', {
      _id: id, boardIds: [boardId], type: 'number', name: id, settings: {},
      adminOnly: false, showOnCard: false, automaticallyOnCard: false, alwaysOnCard: false,
      showLabelOnMiniCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date(),
    });
    db.insertOne('billingProfiles', { _id: db.uid('profile'), boardId, profile: { issuerName: 'Invoice Shop', paymentTermsDays: 21 } });
    update(12.5);
    await page.goto(root + '/shop/settings');
    const settings = page.locator('form:has([name=priceFieldId])');
    await settings.locator('[name=enabled]').check();
    await settings.locator('[name=priceFieldId]').selectOption(price);
    await settings.locator('[name=ordersListId]').selectOption(orders._id);
    await settings.locator('[name=stockFieldId]').selectOption(stock);
    await settings.locator('[name=decrementStock]').uncheck();
    await expect(settings.locator('[name=confirmationEmail]')).toBeChecked();
    await settings.locator('[name=title]').fill('Market Shop');
    await settings.locator('[name=cashDetails]').fill('Pay at pickup');
    await settings.locator('[name=paymentLink]').fill('https://pay.example.org/{number}?total={amount}&currency={currency}&ref={reference}');
    await settings.locator('[name=paymentLinkLabel]').fill('Pay & collect');
    await settings.locator('[name=swishPayee]').fill('1234567890');
    await settings.locator('[name=paypalUser]').fill('MarketSeller');
    const qrAccount = { ...swissRecipient, swissIBAN: 'CH4431999123000889012' };
    for (const [field, value] of Object.entries(qrAccount)) await settings.locator('[name=' + field + ']').fill(value);
    await settings.locator('[name=fiBankName]').fill('Market Oy');
    await settings.locator('[name=fiBankIBAN]').fill('FI7944052020036082');
    await settings.locator('[name=sepaName]').fill('Market Shop');
    await settings.locator('[name=sepaIBAN]').fill('DE89370400440532013000');
    await settings.locator('[name=sepaBIC]').fill('COBADEFF');
    await settings.locator('[name=termsUrl]').fill('https://example.org/terms');
    await settings.locator('[type=submit]').click();
    await page.goto(root + '?view=shop');
    await page.locator('.shop-view').getByText('Order shirt').click();
    await page.locator('form:has([name=add]) button').click();
    await page.locator('.shop-view a[href*="checkout=1"]').click();
    const form = page.locator('form[action$="/shop/order"]');
    await form.locator('[name=name]').fill('Buyer Example');
    await form.locator('[name=email]').fill(recipient);
    await form.locator('[name=phone]').fill('1234567');
    await form.locator('[name=address]').fill('Street 5');
    await form.locator('[name=note]').fill('Wrap separately');
    await form.locator('[name=acceptTerms]').check();
    const values = await form.evaluate(el => Object.fromEntries(new FormData(el)));
    const publish = () => page.request.post('/b/' + boardId + '/visibility', { form: { visibility: 'public' } });
    expect((await publish()).status()).toBe(409);
    const post = extra => page.request.post(root + '/shop/order', {
      form: { ...values, ...extra }, headers: { Origin: new URL(page.url()).origin },
    });
    for (const bad of [{ email: 'invalid' }, { acceptTerms: '' }, { name: '' }, { note: 'x'.repeat(1001) }]) {
      expect((await post(bad)).status()).toBe(400);
    }
    update(15);
    expect((await post({})).status()).toBe(409);
    expect(saved()).toHaveLength(0);
    update(12.5);
    const response = page.waitForResponse(r => r.url().endsWith('/shop/order'));
    await form.locator('button').click();
    expect((await response).status()).toBe(201);
    await expect(page.locator('body')).toContainText('has been received');
    expect(saved()).toHaveLength(1);
    const product = db.find('cards', { _id: card._id })[0];
    expect(Number(product.customFields.find(f => f._id === stock).value)).toBe(4);
    const order = saved()[0];
    expect(order.shopOrder).toMatchObject({
      currency: 'EUR', netMinor: 1250, vatMinor: 0, totalMinor: 1250,
      lines: [{ cardId: card._id, title: 'Order shirt', quantity: 1, unitMinor: 1250, lineMinor: 1250 }],
      invoiceLines: [{ kind: 'product', cardId: card._id, title: '1 × Order shirt', quantity: 1, amountMinor: 1250, unitMinor: 1250 }],
    });
    const owner = db.findOne('boards', { _id: boardId }).shopSettings.updatedBy;
    expect(owner).toBeTruthy();
    const [invoice] = db.find('billingInvoices', { boardId });
    expect(invoice).toMatchObject({
      kind: 'invoice', status: 'sent', createdBy: owner, customer: 'Buyer Example',
      reference: order._id, currency: 'EUR', netMinor: 1250, totalMinor: 1250,
      lines: order.shopOrder.invoiceLines, payments: [],
    });
    expect(invoice.issuer.issuerName).toBe('Invoice Shop');
    expect(Date.parse(invoice.dueDate) - Date.parse(invoice.issueDate)).toBe(21 * 86400000);
    expect(invoice.number).toMatch(/^INV-\d{4}-\d{4,}$/);
    expect(order.shopOrder.invoiceId).toBe(invoice._id);
    expect(order.shopOrder.invoiceNumber).toBe(invoice.number);
    expect(order.description).toContain(invoice.number);
    await expect(page.locator('body')).toContainText(invoice.number);
    const reference = order.description.match(/RF[0-9]{12,}/)?.[0];
    expect(reference).toBeTruthy();
    expect(invoice.paymentReference).toBe(reference);
    await expect(page.locator('body')).toContainText(reference);
    const payment = 'https://pay.example.org/' + order._id + '?total=12.50&currency=EUR&ref=' + reference;
    const paypal = 'https://paypal.me/MarketSeller/12.50EUR';
    for (const [label, url] of [['Pay & collect', payment], ['PayPal', paypal]]) {
      const link = page.getByRole('link', { name: label, exact: true });
      await expect(link).toHaveAttribute('href', url);
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(order.description).toContain(url);
      const image = page.getByRole('img', { name: label, exact: true });
      await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(100);
      if (process.env.WEKAN_TEST_QR_DECODER) {
        const decoded = require('node:child_process').execFileSync(process.env.WEKAN_TEST_QR_DECODER, {
          input: await image.getAttribute('src'), encoding: 'utf8',
        });
        expect(decoded.trim()).toBe(url);
      }
    }
    expect(order.description).not.toContain('1234567890');
    await expect(page.locator('img[alt=Swish]')).toHaveCount(0);
    const digits = '5794405202003608200001250' + reference.slice(2, 4) + reference.slice(4).padStart(21, '0') + '000000';
    await expect(page.getByText(digits, { exact: true })).toBeVisible();
    const bars = await page.locator('img.shop-bank-barcode').evaluate(async img => {
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, -img.naturalHeight / 2);
      const pixels = ctx.getImageData(0, 0, canvas.width, 1).data;
      let bits = '';
      for (let x = 1; x < canvas.width; x += 3) bits += pixels[4 * x] < 128 ? '1' : '0';
      return bits;
    });
    // Code 128 C patterns from WeKan paymentCodes.js.
    const patterns = [
      '11011001100', '11001101100', '11001100110', '10010011000', '10010001100', '10001001100', '10011001000',
      '10011000100', '10001100100', '11001001000', '11001000100', '11000100100', '10110011100', '10011011100',
      '10011001110', '10111001100', '10011101100', '10011100110', '11001110010', '11001011100', '11001001110',
      '11011100100', '11001110100', '11101101110', '11101001100', '11100101100', '11100100110', '11101100100',
      '11100110100', '11100110010', '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
      '10001000110', '10110001000', '10001101000', '10001100010', '11010001000', '11000101000', '11000100010',
      '10110111000', '10110001110', '10001101110', '10111011000', '10111000110', '10001110110', '11101110110',
      '11010001110', '11000101110', '11011101000', '11011100010', '11011101110', '11101011000', '11101000110',
      '11100010110', '11101101000', '11101100010', '11100011010', '11101111010', '11001000010', '11110001010',
      '10100110000', '10100001100', '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
      '10110000100', '10011010000', '10011000010', '10000110100', '10000110010', '11000010010', '11001010000',
      '11110111010', '11000010100', '10001111010', '10100111100', '10010111100', '10010011110', '10111100100',
      '10011110100', '10011110010', '11110100100', '11110010100', '11110010010', '11011011110', '11011110110',
      '11110110110', '10101111000', '10100011110', '10001011110', '10111101000', '10111100010', '11110101000',
      '11110100010', '10111011110', '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
      '11010011100', '1100011101011',
    ];
    const symbols = [105, ...digits.match(/../g).map(Number)];
    symbols.push(symbols.reduce((sum, value, i) => sum + value * (i || 1), 0) % 103, 106);
    expect(bars).toBe('0'.repeat(10) + symbols.map(value => patterns[value]).join('') + '0'.repeat(10));
    const digest = order._id.replace(/^shop-/, '');
    const body = [0, 10].map(i => parseInt(digest.slice(i, i + 10), 16).toString().padStart(13, '0')).join('');
    const carry = [...body].reduce((c, n) => Number('0946827135'[(c + Number(n)) % 10]), 0);
    const qrr = body + ((10 - carry) % 10);
    expect(qrr).toMatch(/^[0-9]{27}$/);
    expect(order.description).toContain('QRR: ' + qrr);
    await expect(page.getByText('QRR: ' + qrr, { exact: true })).toBeVisible();
    const swiss = page.getByRole('img', { name: 'Swiss QR-bill', exact: true });
    await expect.poll(() => swiss.evaluate(img => img.naturalWidth)).toBeGreaterThan(100);
    if (process.env.WEKAN_TEST_QR_DECODER) {
      const decoded = require('node:child_process').execFileSync(process.env.WEKAN_TEST_QR_DECODER, {
        input: await swiss.getAttribute('src'), encoding: 'utf8',
      }).split('\r\n');
      expect(decoded[3]).toBe(qrAccount.swissIBAN);
      expect(decoded.slice(27, 31)).toEqual(['QRR', qrr, order._id, 'EPD']);
    }
    const qr = page.locator('img.shop-payment-qr[alt=SEPA]');
    await expect(qr).toHaveAttribute('src', /^data:image\/png;base64,/);
    await expect.poll(() => qr.evaluate(img => img.naturalWidth)).toBeGreaterThan(100);
    if (process.env.WEKAN_TEST_QR_DECODER) {
      const decoded = require('node:child_process').execFileSync(process.env.WEKAN_TEST_QR_DECODER, {
        input: await qr.getAttribute('src'), encoding: 'utf8',
      });
      expect(decoded.trim()).toBe(['BCD', '002', '1', 'SCT', 'COBADEFF', 'Market Shop',
        'DE89370400440532013000', 'EUR12.50', '', reference].join('\n'));
    }
    for (const value of ['Buyer Example', recipient, 'Street 5', 'Wrap separately', 'Order shirt', '12.50 EUR']) {
      expect(order.description).toContain(value);
    }
    expect([201, 409]).toContain((await post({})).status());
    expect(saved()).toHaveLength(1);
    if (process.env.WELITE_START_RECEIPT_WORKER) require('node:child_process').execFileSync(process.env.WELITE_START_RECEIPT_WORKER);
    const messages = () => queueOnly ? jobs().map(job => job.subject + ' ' + job.text) :
      sink.messages.filter(message => message.recipients.includes(recipient)).map(message => message.data);
    await expect.poll(() => messages().length).toBe(1);
    const [raw] = messages();
    // SMTP uses quoted-printable soft wraps and escapes the query delimiters.
    const message = queueOnly ? raw : raw.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi,
      (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    expect(db.find('billingInvoices', { boardId })).toHaveLength(1);
    for (const value of [invoice.number, order._id, reference, qrr, payment, paypal, 'Market Shop', 'Order shirt', '12.50 EUR', 'Pay at pickup']) expect(message).toContain(value);
    expect(message).not.toContain('Wrap separately');
    await page.goto(root + '?view=shop&cart=1');
    await expect(page.locator('.shop-view')).toContainText('Your cart is empty.');
    await page.goto(root + '/shop/settings');
    await settings.locator('[name=enabled]').uncheck();
    await settings.locator('[name=ordersListId]').selectOption('');
    await settings.locator('[type=submit]').click();
    await page.goto(root + '/shop/settings');
    await expect(settings.locator('[name=ordersListId]')).toHaveValue('');
    expect((await publish()).status()).toBe(409);
  } finally {
    db.deleteMany('billingInvoices', { boardId });
    db.deleteMany('billingProfiles', { boardId });
    if (sink) await sink.close();
    if (queueOnly) db.deleteMany('ruleEmailJobs', { to: recipient });
    db.deleteMany('customFields', { _id: { $in: [price, stock] } });
  }
});

const wallets = { bitcoin: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', ethereum: '0xabababababababababababababababababababab', litecoin: 'ltc1qg42tkwuuxefutzxezdkdel39gfstuap288mfea' };
const walletCurrencies = ['BTC', 'ETH', 'LTC'];
for (const currency of ['SEK', 'INR', 'BRL', 'CHF', 'EUR', 'THB', 'SGD', 'VND', 'HKD', 'CZK', 'PLN', 'HUF', 'RSD', 'DKK', ...walletCurrencies]) test('Shop stock deductions commit with the private order across multiple products in ' + currency, async ({ boardPage: page, board }) => {
  const db = require('../tests/playwright/helpers/db');
  const boardId = board.boardId;
  const root = '/b/' + boardId + '/' + board.slug;
  const cards = db.find('cards', { boardId });
  const [first, second] = cards;
  db.updateOne('cards', { _id: second._id }, { $set: { listId: first.listId } });
  const orders = db.find('lists', { boardId }).find(list => list._id !== first.listId);
  const price = db.uid('price'), stock = db.uid('stock');
  const update = (card, title, value) => db.updateOne('cards', { _id: card._id }, { $set: {
    title, customFields: [{ _id: price, value: 10 }, { _id: stock, value }],
  } });
  const remaining = card => Number(db.find('cards', { _id: card._id })[0].customFields.find(f => f._id === stock).value);
  const saved = () => db.find('cards', { boardId, listId: orders._id }).filter(c => c.title.startsWith('Order '));
  try {
    for (const id of [price, stock]) db.insertOne('customFields', {
      _id: id, boardIds: [boardId], type: 'number', name: id, settings: {},
      adminOnly: false, showOnCard: false, automaticallyOnCard: false, alwaysOnCard: false,
      showLabelOnMiniCard: false, showSumAtTopOfList: false, createdAt: new Date(), modifiedAt: new Date(),
    });
    update(first, 'Stock shirt', 1024.5);
    update(second, 'Stock hat', 2);
    await page.goto(root + '/shop/settings');
    const settings = page.locator('form:has([name=priceFieldId])');
    await settings.locator('[name=enabled]').check();
    await settings.locator('[name=priceFieldId]').selectOption(price);
    await settings.locator('[name=stockFieldId]').selectOption(stock);
    await settings.locator('[name=ordersListId]').selectOption(orders._id);
    await settings.locator('[name=currency]').fill(currency);
    for (const [field, value] of Object.entries(swissRecipient)) await settings.locator('[name=' + field + ']').fill(value);
    if (currency === 'DKK') {
      await settings.locator('[name=vatPercent]').fill('20');
      await settings.locator('[name=pricesIncludeVat]').check();
    }
    if (currency === 'CHF') await settings.locator('[name=referenceType]').selectOption('none');
    await settings.locator('[name=promptpayTarget]').fill('081-234-5678');
    await settings.locator('[name=paynowProxy]').fill('201234567a');
    await settings.locator('[name=paynowName]').fill('Shop Pte Ltd');
    if (currency === 'CZK') await settings.locator('[name=referenceType]').selectOption('fi');
    await settings.locator('[name=mnbName]').fill('Kft');
    await settings.locator('[name=mnbIBAN]').fill('HU42117730161111101800000000');
    await settings.locator('[name=mnbBIC]').fill('GIBAHUHB');
    await settings.locator('[name=ipsAccount]').fill('160-5-11');
    await settings.locator('[name=ipsName]').fill('Test|Co');
    await settings.locator('[name=paymentTermsDays]').fill('3');
    if (walletCurrencies.includes(currency)) {
      await settings.locator('[name=billingIssuerName]').fill('Merchant & Co');
      for (const [kind, address] of Object.entries(wallets)) {
        await settings.locator('[name=' + kind + 'Address]').fill(address);
      }
    }
    await settings.locator('[name=fikCreditor]').fill('01234567');
    await settings.locator('[name=spaydIBAN]').fill('CZ6508000000192000145399');
    await settings.locator('[name=spaydBIC]').fill('GIBACZPX');
    await settings.locator('[name=zbpAccount]').fill('61109010140000071219812874');
    await settings.locator('[name=zbpName]').fill('Firma|Test');
    await settings.locator('[name=zbpNIP]').fill('526-025-02-74');
    await settings.locator('[name=vietqrBIN]').fill('970436');
    await settings.locator('[name=vietqrAccount]').fill('0011001932418');
    await settings.locator('[name=fpsProxy]').fill('shop@example.org');
    await settings.locator('[name=pixKey]').fill('a@b.br');
    await settings.locator('[name=pixName]').fill('Loja São João');
    await settings.locator('[name=pixCity]').fill('São Paulo');
    await settings.locator('[name=upiVPA]').fill('shop.01@bank');
    await settings.locator('[name=upiName]').fill('Tea & Café + 1');
    await settings.locator('[name=swishPayee]').fill('123 456-7890');
    await expect(settings.locator('[name=decrementStock]')).toBeChecked();
    await settings.locator('[name=confirmationEmail]').uncheck();
    await settings.locator('[type=submit]').click();
    await page.goto(root + '/shop/settings');
    await expect(settings.locator('[name=confirmationEmail]')).not.toBeChecked();
    const shop = page.locator('.shop-view');
    for (const title of ['Stock shirt', 'Stock hat']) {
      await page.goto(root + '?view=shop');
      await shop.getByText(title).click();
      await shop.locator('input[type=number][name=quantity]').fill('2');
      await shop.locator('form:has([name=add]) button').click();
    }
    await shop.locator('a[href*="checkout=1"]').click();
    const form = page.locator('form[action$="/shop/order"]');
    await form.locator('[name=name]').fill('Buyer Example');
    await form.locator('[name=email]').fill('buyer@example.org');
    if (currency === 'DKK') {
      await expect(page.locator('body')).toContainText('Creditor number 01234567');
      await expect(page.locator('body')).not.toContainText('+71<');
    }
    const values = await form.evaluate(el => Object.fromEntries(new FormData(el)));
    const post = () => page.request.post(root + '/shop/order', {
      form: values, headers: { Origin: new URL(page.url()).origin },
    });
    update(second, 'Stock hat', 1);
    expect((await post()).status()).toBe(409);
    expect(remaining(first)).toBe(1024.5);
    expect(saved()).toHaveLength(0);
    update(second, 'Stock hat', 2);
    if (process.env.WELITE_TEST_RESULTS) {
      // Fail the second stock write inside the isolated WeLite fixture database.
      const { execFileSync } = require('node:child_process');
      const file = require('node:path').join(process.env.WEKAN_FILES_PATH, 'db', 'wekan.sqlite');
      const sql = query => execFileSync('sqlite3', ['-batch', file, query], { encoding: 'utf8' }).trim();
      const table = sql("SELECT name FROM sqlite_master WHERE type='table' AND name GLOB 'cards_*' LIMIT 1");
      expect(table).toMatch(/^cards_[a-f0-9]+$/i);
      expect(second._id).toMatch(/^[a-zA-Z0-9_-]+$/);
      sql(`CREATE TRIGGER reject_shop_stock BEFORE UPDATE ON "${table}"
        WHEN instr(CAST(OLD._ferretdb_sjson AS TEXT), '${second._id}') > 0
        BEGIN SELECT RAISE(ABORT, 'fixture stock failure'); END;`);
      try {
        expect((await post()).status()).toBe(409);
        expect(remaining(first)).toBe(1024.5);
        expect(remaining(second)).toBe(2);
        expect(saved()).toHaveLength(0);
      } finally {
        sql('DROP TRIGGER reject_shop_stock');
      }
    }
    expect(db.find('billingInvoices', { boardId })).toHaveLength(0);
    const config = db.findOne('settings', {});
    let response;
    try {
      if (currency === 'SEK') db.updateOne('settings', { _id: config._id }, { $set: { 'featureStates.billing': false } });
      response = await post();
    } finally {
      if (currency === 'SEK') db.updateOne('settings', { _id: config._id }, config.featureStates
        ? { $set: { featureStates: config.featureStates } } : { $unset: { featureStates: 1 } });
    }
    expect(response.status()).toBe(201);
    expect(db.find('billingInvoices', { boardId })).toHaveLength(currency === 'SEK' ? 0 : 1);
    await page.setContent(await response.text());
    const order = saved()[0];
    if (walletCurrencies.includes(currency)) {
      const expected = {
        bitcoin: 'bitcoin:' + wallets.bitcoin + '?' + (currency === 'BTC' ? 'amount=40.00000000&' : '') +
          'label=Merchant%20%26%20Co&message=' + order._id,
        ethereum: 'ethereum:' + wallets.ethereum + (currency === 'ETH' ? '?value=40000000000000000000' : ''),
        litecoin: 'litecoin:' + wallets.litecoin + '?' + (currency === 'LTC' ? 'amount=40.00000000&' : '') + 'message=' + order._id,
      };
      for (const [kind, url] of Object.entries(expected)) {
        expect(order.description).toContain(url);
        const link = page.locator('a[href^="' + kind + ':"]');
        await expect(link).toHaveAttribute('href', url);
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        const image = page.locator('img.shop-payment-qr[alt="' + (await link.innerText()) + '"]');
        await expect(image).toHaveCount(1);
        if (process.env.WEKAN_TEST_QR_DECODER) {
          const decoded = require('node:child_process').execFileSync(process.env.WEKAN_TEST_QR_DECODER, {
            input: await image.getAttribute('src'), encoding: 'utf8',
          });
          expect(decoded.trim()).toBe(url);
        }
      }
    } else if (currency === 'DKK') {
      expect(order.shopOrder).toMatchObject({
        currency, netMinor: 3333, vatPercent: 20, vatMinor: 667, totalMinor: 4000,
        invoiceLines: [
          { kind: 'product', quantity: 2, amountMinor: 1667 },
          { kind: 'product', quantity: 2, amountMinor: 1666, unitMinor: 833 },
        ],
      });
      expect(order.shopOrder.invoiceLines[0]).not.toHaveProperty('unitMinor');
      const base = order.description.match(/RF([0-9]{12,})/)[1].slice(-14);
      const sum = [...base].reverse().reduce((total, digit, i) => {
        const n = Number(digit) * (i % 2 ? 1 : 2);
        return total + Math.floor(n / 10) + n % 10;
      }, 0);
      const line = '+71<' + base.padStart(14, '0') + ((10 - sum % 10) % 10) + '+01234567<';
      expect(order.description).toContain(line);
      await expect(page.locator('body')).toContainText(line);
      await expect(page.locator('img.shop-payment-qr')).toHaveCount(0);
    } else {
      expect(order.description).not.toContain('+71<');
      const label = { HUF: 'Hungarian instant transfer QR code', RSD: 'IPS QR code (Serbia)', CZK: 'QR Platba (Czechia)', PLN: 'Polish bank QR code', VND: 'VietQR (Vietnam)', HKD: 'FPS (Hong Kong)', THB: 'PromptPay (Thailand)', SGD: 'PayNow (Singapore)', CHF: 'Swiss QR-bill', EUR: 'Swiss QR-bill', INR: 'UPI', BRL: 'Pix', SEK: 'Swish' }[currency];
      if (currency !== 'BRL') expect(order.description).not.toContain('a@b.br');
      const image = page.getByRole('img', { name: label, exact: true });
      await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(100);
      let payload;
      if (currency === 'CHF' || currency === 'EUR') {
        expect(order.description).toContain(swissRecipient.swissIBAN);
        const ref = currency === 'EUR' ? order.description.match(/RF[0-9]{12,}/)[0] : '';
        const blank = Array(7).fill('');
        payload = ['SPC', '0200', '1', swissRecipient.swissIBAN, 'S', 'Robert Schneider AG', 'Rue du Lac',
          '1268', '2501', 'Biel', 'CH', ...blank, '40.00', currency, ...blank,
          ref ? 'SCOR' : 'NON', ref, order._id, 'EPD'].join('\r\n');
      } else if (currency === 'HUF') {
        expect(order.description).toContain('HU42117730161111101800000000');
        expect(order.description).not.toContain('160000000000000511');
        const due = new Date(Date.now() + (3 * 24 + 1) * 3600000).toISOString().slice(0, 10).replace(/-/g, '');
        payload = ['HCT', '001', '1', 'GIBAHUHB', 'Kft', 'HU42117730161111101800000000', 'HUF40',
          due + '235959+1', '', order._id].join('\n');
      } else if (currency === 'RSD') {
        expect(order.description).toContain('160000000000000511');
        expect(order.description).not.toContain('HU42117730161111101800000000');
        const ref = order.description.match(/RF[0-9]{12,}/)[0];
        payload = 'K:PR|V:01|C:1|R:160000000000000511|N:Test Co|I:RSD40,00|SF:289|S:' +
          order._id.slice(0, 35) + '|RO:' + ref;
      } else if (currency === 'CZK') {
        expect(order.description).toContain('CZ6508000000192000145399');
        expect(order.description).not.toContain('61109010140000071219812874');
        const vs = order.description.match(/Reference:? ([0-9]+)/)[1].slice(-10);
        payload = 'SPD*1.0*ACC:CZ6508000000192000145399+GIBACZPX*AM:40.00*CC:CZK*MSG:' + order._id + '*X-VS:' + vs;
      } else if (currency === 'PLN') {
        expect(order.description).toContain('61109010140000071219812874');
        expect(order.description).not.toContain('CZ6508000000192000145399');
        payload = '5260250274|PL|61109010140000071219812874|004000|Firma Test|' + order._id.slice(0, 32) + '|||';
      } else if (currency === 'THB') {
        expect(order.description).toContain('081-234-5678');
        expect(order.description).not.toContain('201234567a');
        payload = '00020101021229370016A000000677010111011300668123456785303764540540.005802TH6304FF6B';
      } else if (['BRL', 'SGD', 'VND', 'HKD'].includes(currency)) {
        let body;
        if (currency === 'VND') {
          expect(order.description).toContain('0011001932418');
          expect(order.description).not.toContain('shop@example.org');
          body = '00020101021238570010A00000072701270006970436011300110019324180208QRIBFTTA53037045402405802VN' +
            '62290825' + order._id.slice(0, 25) + '6304';
        } else if (currency === 'HKD') {
          expect(order.description).toContain('shop@example.org');
          expect(order.description).not.toContain('0011001932418');
          body = '00020101021226360012hk.com.hkicl0416shop@example.org520400005303344540540.005802HK5902NA6002HK' +
            '62290525' + order._id.slice(0, 25) + '6304';
        } else if (currency === 'SGD') {
          expect(order.description).toContain('201234567a');
          expect(order.description).not.toContain('081-234-5678');
          body = '00020101021226370009SG.PAYNOW010120210201234567A03010520400005303702540540.005802SG' +
            '5912Shop Pte Ltd6009Singapore62290125' + order._id.slice(0, 25) + '6304';
        } else {
          expect(order.description).toContain('a@b.br');
          const tx = order._id.slice(0, 25).replace(/[^a-zA-Z0-9]/g, '');
          body = '00020126280014br.gov.bcb.pix0106a@b.br520400005303986540540.005802BR' +
            '5913Loja Sao Joao6009Sao Paulo62' + (tx.length + 4) + '05' + tx.length + tx + '6304';
        }
        let crc = 65535;
        for (const byte of Buffer.from(body)) {
          crc ^= byte << 8;
          for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 32768 ? 4129 : 0)) & 65535;
        }
        payload = body + crc.toString(16).toUpperCase().padStart(4, '0');
      } else if (currency === 'INR') {
        payload = 'upi://pay?pa=shop.01%40bank&pn=Tea%20%26%20Caf%C3%A9%20%2B%201&am=40.00&cu=INR&tn=' +
          order._id + '&tr=' + order._id.slice(0, 35);
        await expect(page.getByRole('link', { name: 'UPI', exact: true })).toHaveAttribute('href', payload);
        expect(order.description).toContain(payload);
        expect(order.description).not.toContain('1234567890');
      } else {
        payload = 'C1234567890;40.00;' + order._id + ';0';
        expect(order.description).toContain('1234567890');
        expect(order.description).not.toContain('shop.01@bank');
        await expect(page.locator('a[href^="upi:"]')).toHaveCount(0);
      }
      if (process.env.WEKAN_TEST_QR_DECODER) {
        const decoded = require('node:child_process').execFileSync(process.env.WEKAN_TEST_QR_DECODER, {
          input: await image.getAttribute('src'), encoding: 'utf8',
        });
        expect(decoded.trim()).toBe(payload);
      }
    }
    expect(remaining(first)).toBe(1022.5);
    expect(remaining(second)).toBe(0);
    expect(saved()).toHaveLength(1);
    expect(db.find('ruleEmailJobs', { _id: saved()[0]._id })).toHaveLength(0);
    expect([201, 409]).toContain((await post()).status());
    expect(saved()).toHaveLength(1);
    expect(remaining(first)).toBe(1022.5);
    await page.goto(root + '?view=shop');
    await expect(shop).toContainText('Sold out');
  } finally {
    db.deleteMany('billingInvoices', { boardId });
    db.deleteMany('customFields', { _id: { $in: [price, stock] } });
  }
});
