'use strict';

const { test, expect } = require('../tests/playwright/fixtures');
const db = require('../tests/playwright/helpers/db');
const SearchPage = require('../tests/playwright/pages/SearchPage');

for (const [language, phrases] of [
  ['la', ['habet:-debitum', 'sine die debito', 'Pro ordine descendente', 'cuilibet condicionum',
    'omnibus operatoribus', 'Praedefinite chartae in archivo non quaeruntur.']],
  ['co', ['has:-due', 'senza data di scadenza', 'Per un urdinamentu discendente',
    'ùn distinguenu micca e maiuscule da e minuscule']],
  ['st', ['has:-due', 'palo e felletseng e kgolo ho 0', 'kapa e ka tlase ho 0']],
]) {
  test(`global search help renders the ${language} catalog examples`, async ({ boardPage, user }) => {
    db.updateOne('users', { _id: user.id }, { $set: { 'profile.language': language } });
    await new SearchPage(boardPage).navigateToGlobalSearch();
    await expect(boardPage.locator('html')).toHaveAttribute('lang', language);
    const help = boardPage.locator('.global-search-instructions');
    await help.locator('summary').click();
    for (const phrase of phrases) {
      await expect(help).toContainText(phrase);
    }
    await expect(help).not.toContainText(/__operator_|__predicate_/);
  });
}
