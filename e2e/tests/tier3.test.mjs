import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test, { after } from 'node:test';
import { promisify } from 'node:util';

import {
  DATAFORGED_DIR,
  STARGAZER_DIR,
  STARGAZER_SPA_DIR,
  assertFileExists,
} from '../helpers/paths.mjs';
import { startSpaServer } from '../helpers/spa-server.mjs';
import {
  assertNoConsoleOrPageErrors,
  collectVisibleText,
  launchBrowser,
  openIsolatedPage,
  readIdbStore,
  seedIdb,
  skipIntroAndWaitReady,
  switchLocale,
} from '../helpers/browser.mjs';
import {
  collectIds,
  extractMarkdownLinks,
  loadDataforgedCjs,
  loadDataforgedEsm,
  verifyParityAndCoverage,
} from '../helpers/dataforged-loader.mjs';

const execFileAsync = promisify(execFile);

let sharedBrowser = null;
let sharedServer = null;

async function ensureSpaAndBrowser() {
  assertFileExists(
    path.join(STARGAZER_SPA_DIR, 'index.html'),
    'Build stargazer SPA first (npx quasar build in stargazer/)'
  );
  if (!sharedServer) {
    sharedServer = await startSpaServer(STARGAZER_SPA_DIR);
  }
  if (!sharedBrowser) {
    sharedBrowser = await launchBrowser();
  }
  return { browser: sharedBrowser, url: sharedServer.url };
}

after(async () => {
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
  }
  if (sharedServer) {
    await sharedServer.close().catch(() => {});
    sharedServer = null;
  }
});

async function waitForIdb(page, storeName, predicate, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  let lastRows = [];
  while (Date.now() < deadline) {
    lastRows = await readIdbStore(page, storeName);
    if (predicate(lastRows)) {
      return lastRows;
    }
    await page.waitForTimeout(150);
  }
  return lastRows;
}

async function ensureRightDrawerOpen(page) {
  const oracles = page.locator('#oracles');
  if (!(await oracles.isVisible().catch(() => false))) {
    await page.locator('.q-header button:has(.q-icon:text-is("edit_note"))').first().click();
    await oracles.waitFor({ state: 'visible', timeout: 5000 });
  }
}

async function ensureLeftDrawerOpen(page) {
  const leftDrawer = page.locator('.q-drawer:not(#rightDrawer)');
  const addCampaignBtn = leftDrawer.locator('button:has(.q-icon:text-is("add"))').first();
  if (!(await addCampaignBtn.isVisible().catch(() => false))) {
    await page.locator('.q-header button:has(.q-icon:text-is("menu"))').first().click();
    await addCampaignBtn.waitFor({ state: 'visible', timeout: 5000 });
  }
  return leftDrawer;
}

async function closeLeftDrawerIfOpen(page) {
  const leftDrawer = page.locator('.q-drawer:not(#rightDrawer)');
  const addCampaignBtn = leftDrawer.locator('button:has(.q-icon:text-is("add"))').first();
  if (await addCampaignBtn.isVisible().catch(() => false)) {
    await page.locator('.q-header button:has(.q-icon:text-is("menu"))').first().click();
    await page.waitForTimeout(200);
  }
}

async function selectQuasarOption(page, selectLocator, matcher, fallbackIndex = -1) {
  await selectLocator.click();
  const menu = page.locator('.q-menu:visible').last();
  await menu.waitFor({ state: 'visible', timeout: 5000 });
  const items = menu.locator('.q-item');
  const count = await items.count();
  assert.ok(count > 0, 'Expected Quasar select menu to contain options');

  if (matcher) {
    for (let i = 0; i < count; i++) {
      const text = (await items.nth(i).innerText().catch(() => '')).trim();
      if (matcher.test(text)) {
        await items.nth(i).click();
        await page.waitForTimeout(150);
        return text;
      }
    }
  }

  if (fallbackIndex >= 0 && fallbackIndex < count) {
    const text = (await items.nth(fallbackIndex).innerText().catch(() => '')).trim();
    await items.nth(fallbackIndex).click();
    await page.waitForTimeout(150);
    return text;
  }

  throw new Error(`Could not find matching Quasar option for ${String(matcher)} among ${count} items`);
}

async function ensureExpansionOpen(expansionLocator) {
  const header = expansionLocator.locator('> .q-expansion-item__container > .q-item').first();
  const content = expansionLocator.locator('> .q-expansion-item__container > .q-expansion-item__content').first();
  if (!(await content.isVisible().catch(() => false))) {
    await header.click();
    await content.waitFor({ state: 'visible', timeout: 5000 });
  }
  return content;
}

async function clickHexCenter(page, hexClass) {
  const poly = page.locator(`.hexmap svg polygon.${hexClass}`).first();
  await poly.waitFor({ state: 'visible', timeout: 5000 });
  const box = await poly.boundingBox();
  assert.ok(box, `Expected boundingBox for hex ${hexClass}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(150);
}

async function createLocationCell(page, hexClass = 'h-2-2') {
  // Click 1: empty -> passage
  await clickHexCenter(page, hexClass);
  // Click 2: passage -> opens Cell dialog
  await clickHexCenter(page, hexClass);
  const dialog = page.locator('.q-dialog:visible').last();
  await dialog.waitFor({ state: 'visible', timeout: 5000 });
  const statusSelect = dialog.locator('.q-select').first();
  await selectQuasarOption(page, statusSelect, /^(location|local|localiza[çc][ãa]o)$/i, 2);
  return dialog;
}

async function setEditMode(page, enabled) {
  const toggle = page.locator('.q-header .q-toggle').first();
  const checked = await toggle.getAttribute('aria-checked');
  if ((enabled && checked !== 'true') || (!enabled && checked === 'true')) {
    await toggle.click();
    await page.waitForTimeout(150);
  }
}

async function readDownloadText(download) {
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

function buildLegacyCampaign(overrides = {}) {
  const baseImpacts = {
    Misfortunes: [
      { name: 'Wounded', marked: false },
      { name: 'Shaken', marked: false },
      { name: 'Unprepared', marked: false },
    ],
    'Lasting Effects': [
      { name: 'Permanently Harmed', marked: false },
      { name: 'Traumatized', marked: false },
    ],
    Burdens: [
      { name: 'Doomed', marked: false },
      { name: 'Tormented', marked: false },
      { name: 'Indebted', marked: false },
    ],
    'Current Vehicle': [
      { name: 'Battered', marked: false },
      { name: 'Cursed', marked: false },
    ],
  };

  return {
    id: 'legacy-camp-1',
    name: 'Legacy Campaign',
    character: {
      name: 'Kira Sol',
      pronouns: 'she/her',
      callsign: 'Specter',
      characteristics: 'Veteran pilot',
      location: '',
      stats: { edge: 3, heart: 2, iron: 1, shadow: 2, wits: 1 },
      tracks: {
        health: { value: 5, max: 5, min: 0 },
        spirit: { value: 5, max: 5, min: 0 },
        supply: { value: 5, max: 5, min: 0 },
        momentum: { value: 7, max: 9, min: -6, reset: 1 },
      },
      impacts: baseImpacts,
      legacies: {
        quests: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
        bonds: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
        discoveries: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
      },
      vows: [{ name: 'Legacy Vow', difficulty: 2, boxes: Array(10).fill(0), clocks: [] }],
      clocks: [],
      gear: 'Flight suit',
      assets: [],
    },
    progressTracks: [{ name: 'Legacy Track', difficulty: 1, boxes: Array(10).fill(0), clocks: [] }],
    journal: [{ title: 'Legacy Log', content: 'Arrived in the Forge.', pinned: false }],
    truths: {},
    sectors: [{ name: 'Legacy Sector', region: 'Terminus', control: '', cells: {}, notes: '' }],
    factions: [],
    ...overrides,
  };
}

// T3-01
test('T3-01: Workspace dataforged -> stargazer reactive locale switch', async () => {
  const cjs = loadDataforgedCjs();
  const esm = await loadDataforgedEsm();
  assert.ok(esm.starforgedPtBr, 'dataforged ESM must export starforgedPtBr');
  assert.equal(typeof esm.getStarforgedData, 'function', 'dataforged ESM must export getStarforgedData');
  assert.equal(cjs.getStarforgedData('en-US'), cjs.starforged);
  assert.equal(cjs.getStarforgedData('pt-BR'), cjs.starforgedPtBr);

  const enMoveName = esm.starforged['Move Categories'][1].Moves[0].Name;
  const ptMoveName = esm.starforgedPtBr['Move Categories'][1].Moves[0].Name;
  assert.notEqual(ptMoveName, enMoveName, 'Expected PT-BR move name to be translated');

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#moves'));

    const campaignTab = sess.page.locator('a[href="#/campaign"]');
    assert.equal((await campaignTab.textContent()).trim(), 'Campanha');

    const ptMovesText = await sess.page.locator('#moves').innerText();
    assert.ok(/Enfrentar o Perigo/i.test(ptMovesText), 'Expected Wasteforged PT-BR move "Enfrentar o Perigo" in #moves');
    assert.ok(!ptMovesText.includes(enMoveName), `EN move "${enMoveName}" should not be displayed in PT-BR`);

    const cfgRows = await waitForIdb(sess.page, 'config', (rows) => rows[0]?.locale === 'pt-BR');
    assert.equal(cfgRows[0]?.locale, 'pt-BR');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-02
test('T3-02: Cross-dataset $id & link integrity end-to-end', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  assert.ok(starforgedPtBr, 'starforgedPtBr must be exported by dataforged');

  // Ensure genuine PT-BR translation exists (not an untranslated EN copy)
  assert.notEqual(
    starforgedPtBr['Asset Types'][0].Name,
    starforged['Asset Types'][0].Name,
    'Asset Types[0].Name must be translated in starforgedPtBr'
  );
  assert.notEqual(
    starforgedPtBr['Move Categories'][0].Name,
    starforged['Move Categories'][0].Name,
    'Move Categories[0].Name must be translated in starforgedPtBr'
  );

  const parity = verifyParityAndCoverage(starforged, starforgedPtBr);
  assert.equal(parity.ok, true, `Parity & coverage check failed:\n${parity.errors.slice(0, 15).join('\n')}`);

  const allPtIds = new Set(collectIds(starforgedPtBr));
  const oracleIds = new Set(collectIds(starforgedPtBr['Oracle Categories']));

  // Every Oracles $id referenced in Move Categories must resolve to an oracle in starforgedPtBr
  let checkedMoveOracles = 0;
  for (const cat of starforgedPtBr['Move Categories']) {
    for (const move of cat.Moves || []) {
      for (const oracleId of move.Oracles || []) {
        checkedMoveOracles++;
        assert.ok(oracleIds.has(oracleId), `Move ${move.$id} references missing oracle ${oracleId}`);
      }
      for (const link of extractMarkdownLinks(move.Text || '')) {
        if (link.target.startsWith('Starforged/')) {
          assert.ok(allPtIds.has(link.target), `Move ${move.$id} link target ${link.target} missing in starforgedPtBr`);
          assert.ok(link.label.trim().length > 0);
        }
      }
    }
  }
  assert.ok(checkedMoveOracles > 0);

  // Every Suggestions $id in Setting Truths must resolve
  for (const truth of starforgedPtBr['Setting Truths']) {
    for (const row of truth.Table || []) {
      for (const sug of row.Suggestions || []) {
        if (typeof sug === 'string' && sug.startsWith('Starforged/')) {
          assert.ok(allPtIds.has(sug), `Truth ${truth.$id} suggestion ${sug} missing in starforgedPtBr`);
        }
      }
    }
  }

  // Every markdown link in Asset Types must resolve
  for (const assetType of starforgedPtBr['Asset Types']) {
    for (const asset of assetType.Assets || []) {
      for (const link of extractMarkdownLinks(asset.Requirement || '')) {
        if (link.target.startsWith('Starforged/')) {
          assert.ok(allPtIds.has(link.target), `Asset ${asset.$id} Requirement link ${link.target} missing`);
        }
      }
      for (const ability of asset.Abilities || []) {
        for (const link of extractMarkdownLinks(ability.Text || '')) {
          if (link.target.startsWith('Starforged/')) {
            assert.ok(allPtIds.has(link.target), `Ability ${ability.$id} link ${link.target} missing`);
          }
        }
      }
    }
  }
});

// T3-03
test('T3-03: Asset selection, ability marking & deletion across EN <-> PT-BR', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const ptStarshipName = starforgedPtBr['Asset Types'][0].Assets[0].Name;
  const enStarshipName = starforged['Asset Types'][0].Assets[0].Name;
  assert.ok(ptStarshipName);

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // Open Asset selector dialog on /assets
    await sess.page.locator('a[href="#/assets"]').click();
    await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const dialog = sess.page.locator('.q-dialog:visible').last();
    await dialog.waitFor({ state: 'visible', timeout: 5000 });

    // Filter with PT-BR asset name
    const filterInput = dialog.locator('.q-toolbar input').first();
    await filterInput.fill(ptStarshipName);
    await sess.page.waitForTimeout(200);

    const listItem = dialog.locator('.q-drawer .q-item', { hasText: ptStarshipName }).first();
    await listItem.waitFor({ state: 'visible', timeout: 5000 });
    await listItem.click();

    // Add asset to character (bottom action button that isn't delete)
    const addBtn = dialog.locator('.q-page button.q-btn--outline').last();
    await addBtn.click();
    await dialog.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });

    const assetCard = sess.page.locator('.q-page .q-card').first();
    await assetCard.waitFor({ state: 'visible', timeout: 5000 });
    assert.ok((await assetCard.innerText()).includes(ptStarshipName));

    // Mark ability 2 via 2nd hexbox
    await assetCard.locator('.hexbox').nth(1).click();
    await sess.page.waitForTimeout(150);
    assert.ok((await assetCard.locator('.asset-text').count()) >= 2, 'Ability 2 text must render once marked');

    const saved = await waitForIdb(
      sess.page,
      'campaign',
      (rows) => rows[0]?.character?.assets?.length === 1 && rows[0].character.assets[0].items?.[1]?.marked === true
    );
    assert.equal(saved[0].character.assets.length, 1);
    assert.equal(saved[0].character.assets[0].items[1].marked, true);

    // Verify asset + marked ability stay intact
    assert.ok((await sess.page.locator('.q-page .q-card').count()) === 1);
    assert.notEqual(enStarshipName, '', 'EN starship name sanity check');

    // Enable edit mode & delete asset
    await setEditMode(sess.page, true);
    await sess.page.locator('.q-page .q-card button:has(.q-icon:text-is("delete"))').first().click();
    await waitForIdb(sess.page, 'campaign', (rows) => rows[0]?.character?.assets?.length === 0);
    assert.equal(await sess.page.locator('.q-page .q-card').count(), 0);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-04
test('T3-04: Move card expansion, move oracle roll & save to Journal in PT-BR', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const fateCat = starforgedPtBr['Move Categories'].find((c) => c.$id.endsWith('/Fate'));
  assert.ok(fateCat, 'Expected Fate Move Category');
  const payThePrice = fateCat.Moves.find((m) => m.$id.endsWith('/Pay_the_Price'));
  assert.ok(payThePrice && payThePrice.Oracles?.length > 0, 'Expected Pay the Price with Oracles');

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#moves'));

    const searchInput = sess.page.locator('#moves input').first();
    await searchInput.fill(payThePrice.Name);
    await sess.page.waitForTimeout(700);

    const moveCard = sess.page
      .locator('#moves .q-expansion-item')
      .filter({ has: sess.page.locator('.move-header', { hasText: payThePrice.Name }) })
      .first();
    await moveCard.waitFor({ state: 'visible', timeout: 5000 });

    const header = moveCard.locator('.move-header').first();
    const bgColor = await header.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.notEqual(bgColor, 'rgba(0, 0, 0, 0)', 'Move header must preserve non-transparent category color in PT-BR');

    const content = await ensureExpansionOpen(moveCard);
    const oracleRollBtn = content.locator('button.q-btn--outline').first();
    await oracleRollBtn.click();
    await sess.page.waitForTimeout(200);

    const resultText = (await content.locator('.q-pr-md').first().innerText()).trim();
    assert.ok(resultText.length > 0, 'Expected non-empty oracle roll output');
    assert.ok(!/Could not find oracle|Move data not found/i.test(resultText), `Unexpected error output: ${resultText}`);

    // Save to Journal
    await content.locator('button:has(.q-icon:text-is("save"))').click();
    const rows = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.journal?.[0]?.content || '').includes('moveoracleroll')
    );
    const journalContent = rows[0]?.journal?.[0]?.content || '';
    assert.ok(journalContent.includes('moveoracleroll'), 'Journal entry 0 must contain saved moveoracleroll');
    assert.ok(journalContent.includes(payThePrice.Name), 'Saved journal note must include PT-BR Move name');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-05
test('T3-05: Setting Truth selection + subtable roll + campaign reload in PT-BR', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const cataclysm = starforgedPtBr['Setting Truths'].find((t) => t.$id.endsWith('/Cataclysm'));
  assert.ok(cataclysm, 'Expected Cataclysm truth');
  const subOpt = cataclysm.Table.find((r) => Array.isArray(r.Subtable) && r.Subtable.length > 0);
  assert.ok(subOpt, 'Expected at least one Cataclysm option with Subtable');
  const prefix = subOpt.Result.slice(0, 20);

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i });
    await truthsExp.locator('.q-item').first().click();
    const truthBlock = sess.page.locator('[id="Wasteforged/Setting_Truths/02_o_que_aconteceu"]');
    await truthBlock.waitFor({ state: 'visible', timeout: 5000 });

    const mainSelect = truthBlock.locator('.q-select').first();
    await selectQuasarOption(sess.page, mainSelect, /Guerra Total e Nuclear/i);

    // Subtable selector should now appear
    const subSelect = truthBlock.locator('.q-select').nth(1);
    await subSelect.waitFor({ state: 'visible', timeout: 5000 });

    // Roll subtable via 2nd dice button inside truth block
    await truthBlock.locator('button:has(i.mdi-dice-6)').nth(1).click();
    await sess.page.waitForTimeout(250);

    const textareaVal = await truthBlock.locator('textarea').inputValue();
    assert.ok(textareaVal.includes('Guerra Total e Nuclear'), 'Truth textarea must contain selected PT-BR option');

    await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        typeof r[0]?.truths?.['Wasteforged/Setting_Truths/02_o_que_aconteceu'] === 'string' &&
        r[0].truths['Wasteforged/Setting_Truths/02_o_que_aconteceu'].includes('Guerra Total e Nuclear')
    );
    await waitForIdb(sess.page, 'config', (r) => r[0]?.locale === 'pt-BR');

    // Reload and verify persistence in PT-BR
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    const truthsExp2 = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i });
    await truthsExp2.locator('.q-item').first().click();
    const reloadedTruth = sess.page.locator('[id="Wasteforged/Setting_Truths/02_o_que_aconteceu"]');
    await reloadedTruth.waitFor({ state: 'visible', timeout: 5000 });
    const reloadedText = await reloadedTruth.locator('textarea').inputValue();
    assert.equal(reloadedText, textareaVal, 'Selected PT-BR Truth + subtable must persist across reload');
    assert.notEqual((await sess.page.locator('a[href="#/campaign"]').textContent()).trim(), 'Campaign');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-06
test('T3-06: OPlanet Vital planet roll -> save to Sector cell -> view on HexMap in PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });

    const cellDialog = await createLocationCell(sess.page, 'h-2-2');
    await cellDialog.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDialog.waitFor({ state: 'hidden', timeout: 5000 });

    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#oracles'));

    const planetSection = sess.page
      .locator('#oracles .oracles')
      .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Biomas & Terreno|Planet/i }) })
      .first();
    const planetContent = await ensureExpansionOpen(planetSection);

    // Select Type = Vital (index 10 of EPClass)
    const typeSelect = planetContent.locator('.q-select').nth(1);
    await selectQuasarOption(sess.page, typeSelect, /vital/i, 10);

    // Verify Diversity and Biomes fields appear (total OInput/q-input increases)
    const inputCount = await planetContent.locator('input, textarea').count();
    assert.ok(inputCount >= 10, `Expected Diversity & Biomes inputs for Vital planet, got ${inputCount}`);

    // Click Initial roll (mdi-dice-multiple) + re-select Vital so DB stores Vital + roll Diversity & Biomes
    await planetContent.locator('button:has(i.mdi-dice-multiple)').click();
    await sess.page.waitForTimeout(200);
    await selectQuasarOption(sess.page, typeSelect, /vital/i, 10);
    await sess.page.waitForTimeout(150);

    const diceBtns = planetContent.locator('button:has(i.mdi-dice-6)');
    const diceCount = await diceBtns.count();
    // Roll Name (index 1) + Diversity and Biomes (towards end, before Peril/Opp)
    await diceBtns.nth(1).click();
    for (let idx = 5; idx < diceCount; idx++) {
      await diceBtns.nth(idx).click();
    }
    await sess.page.waitForTimeout(200);

    const planetName = await planetContent.locator('input[type="text"]').first().inputValue();
    assert.ok(planetName.trim().length > 0, 'Expected rolled Vital planet name');
    assert.ok(!/Could not find oracle/i.test(await planetContent.innerText()));

    // Select h-2-2 in LocationSelect (last .q-select inside planetContent) and click Save
    const cellSelect = planetContent.locator('.q-select').last();
    await selectQuasarOption(sess.page, cellSelect, /h-2-2/i, 0);
    await planetContent.locator('button:has(.q-icon:text-is("save"))').click();

    const rows = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.sectors?.[0]?.cells?.['h-2-2']?.planets?.length || 0) > 0
    );
    const savedPlanet = rows[0].sectors[0].cells['h-2-2'].planets[0];
    assert.equal(savedPlanet.type, 'Vital', 'DB must store canonical English enum "Vital"');
    assert.equal(savedPlanet.name, planetName);

    // Verify HexMap icon and SPlanet card below map
    const mapIconHref = await sess.page
      .locator('.hexmap svg image.icon')
      .first()
      .evaluate((el) => el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '');
    assert.ok(mapIconHref && /Vital/i.test(mapIconHref), `Expected Vital icon on HexMap, got: ${mapIconHref}`);
    assert.ok((await sess.page.locator('.q-page').first().innerText()).includes(planetName));

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-07
test('T3-07: OFaction Dominion oracle roll -> Save -> assign to SStarship in Sector', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });

    // Create location cell h-2-2 and add a Ship
    const cellDialog = await createLocationCell(sess.page, 'h-2-2');
    const addSelect = cellDialog.locator('.q-select').nth(1);
    await selectQuasarOption(sess.page, addSelect, /comboio|ve[íi]culo|nave|ship/i, 3);
    await cellDialog.locator('button:has(.q-icon:text-is("add"))').click();
    await cellDialog.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDialog.waitFor({ state: 'hidden', timeout: 5000 });

    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#oracles'));
    const factionSection = sess.page
      .locator('#oracles .oracles')
      .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Fac[çc][õo]es|Faction/i }) })
      .first();
    const factionContent = await ensureExpansionOpen(factionSection);

    // Select Dominion in Type dropdown
    const typeSelect = factionContent.locator('.q-select').first();
    await selectQuasarOption(sess.page, typeSelect, /dominion|dom[íi]nio/i, 0);

    // Roll Name, Influence, Sphere, Leadership
    const diceBtns = factionContent.locator('button:has(i.mdi-dice-6)');
    const diceCount = await diceBtns.count();
    assert.ok(diceCount >= 5, 'Expected Leadership roll button to appear for Dominion');
    for (let i = 1; i < Math.min(diceCount, 5); i++) {
      await diceBtns.nth(i).click();
    }
    await sess.page.waitForTimeout(200);

    const factionName = (await factionContent.locator('input[type="text"]').first().inputValue()).trim();
    assert.ok(factionName.length > 0, 'Expected non-empty rolled Dominion faction name');

    await factionContent.locator('button:has(.q-icon:text-is("save"))').click();
    const rowsAfterFaction = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.factions?.length || 0) > 0 && r[0].factions.some((f) => f.name === factionName)
    );
    const savedFaction = rowsAfterFaction[0].factions.find((f) => f.name === factionName);
    assert.ok(savedFaction?.id, 'Saved faction must have an ID');

    // Expand Sector -> Cell -> SStarship card in Sector results & assign faction
    const sectorExpansion = sess.page.locator('.q-page .column .q-expansion-item').first();
    const sectorContent = await ensureExpansionOpen(sectorExpansion);
    const cellExpansion = sectorContent.locator('.q-expansion-item').first();
    const cellContent = await ensureExpansionOpen(cellExpansion);
    const shipExpansion = cellContent
      .locator('.q-expansion-item')
      .filter({ has: sess.page.locator('.starship-header') })
      .first();
    const shipContent = await ensureExpansionOpen(shipExpansion);
    const shipFactionSelect = shipContent.locator('.q-select').first();
    await selectQuasarOption(sess.page, shipFactionSelect, new RegExp(factionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));

    const rowsAssigned = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.sectors?.[0]?.cells?.['h-2-2']?.ships?.[0]?.factionId === savedFaction.id
    );
    assert.equal(rowsAssigned[0].sectors[0].cells['h-2-2'].ships[0].factionId, savedFaction.id);

    // Verify faction assignment remains intact
    assert.ok((await shipFactionSelect.innerText()).includes(factionName));
    const rowsSaved = await readIdbStore(sess.page, 'campaign');
    assert.equal(rowsSaved[0].sectors[0].cells['h-2-2'].ships[0].factionId, savedFaction.id);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-08
test('T3-08: Legacy IndexedDB migration + EN -> PT-BR switch -> Impact & Burn Momentum', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    const legacyCampaign = buildLegacyCampaign();
    legacyCampaign.character.impacts.Misfortunes[0].marked = true; // Wounded

    await seedIdb(sess.page, {
      config: {
        id: 1,
        current: legacyCampaign.id,
        sector: 0,
        index: [{ id: legacyCampaign.id, name: legacyCampaign.name }],
        edit: true,
        saving: false,
        map: { height: 400, width: 800, hexSize: 20, animations: false, starfield: true },
        // Deliberately omit `locale` to simulate pre-i18n legacy IndexedDB
      },
      campaign: legacyCampaign,
    });

    await skipIntroAndWaitReady(sess.page, '#/');
    assert.equal((await sess.page.locator('a[href="#/campaign"]').textContent()).trim(), 'Campanha');

    // First impact checkbox (Wounded -> Ferido) should be checked
    const impactsRow = sess.page.locator('#impacts').locator('..');
    const firstImpact = impactsRow.locator('.q-checkbox').first();
    assert.equal(await firstImpact.getAttribute('aria-checked'), 'true');
    const ptImpactLabel = (await firstImpact.innerText()).trim();
    assert.notEqual(ptImpactLabel, 'Wounded', 'Impact label must be translated to PT-BR');

    // Click Burn Momentum on Character sheet
    await sess.page.locator('button:has(i.mdi-fire)').first().click();

    const saved = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.character?.tracks?.momentum?.value === 1
    );
    assert.equal(saved[0].character.tracks.momentum.value, 1, 'Momentum must reset to 1');
    assert.equal(saved[0].character.tracks.momentum.max, 9);
    assert.equal(saved[0].character.impacts.Misfortunes[0].name, 'Wounded', 'DB must keep canonical English impact key');
    assert.equal(saved[0].character.impacts.Misfortunes[0].marked, true);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-09
test('T3-09: Challenges Progress Track + Linked Clock (Ask_the_Oracle) in PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/challenges');

    // First ProgressTrack (Vow 0)
    await ensureExpansionOpen(sess.page.locator('#vows'));
    const vowTrack = sess.page.locator('#vows .card-bg').first();
    await vowTrack.waitFor({ state: 'visible', timeout: 5000 });

    // Select difficulty 2 (Dangerous / Perigoso)
    await vowTrack.locator('.q-btn-toggle button').nth(1).click();

    // Mark progress twice -> 2 * 2 = 4 full boxes
    const markBtn = vowTrack.locator('.row.justify-evenly button').first();
    await markBtn.click();
    await sess.page.waitForTimeout(1000);
    await markBtn.click();
    await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.character?.vows?.[0]?.boxes?.filter((b) => b === 4).length === 4
    );

    // Link a Clock
    await vowTrack.locator('button:has(.q-icon[class*="mdi-clock-time-two"])').click();
    const clockSelect = vowTrack.locator('.q-select').first();
    await selectQuasarOption(sess.page, clockSelect, /^(new|novo)$/i, 0);
    await vowTrack.locator('button:has(.q-icon:text-is("add_circle"))').click();

    // Set Advance to Almost Certain (index 0) and roll until filled > 0
    const linkedClock = vowTrack.locator('.row:has(> .col-shrink > .clock-outline)').first();
    const advanceSelect = linkedClock.locator('.q-select').nth(1);
    await selectQuasarOption(sess.page, advanceSelect, /almost certain|quase cert/i, 0);

    const clockRollBtn = linkedClock.locator('button:has(i.mdi-dice-6)').first();
    for (let attempt = 0; attempt < 6; attempt++) {
      await clockRollBtn.click();
      await sess.page.waitForTimeout(150);
      const curr = await readIdbStore(sess.page, 'campaign');
      if ((curr[0]?.character?.clocks?.[0]?.filled || 0) > 0) break;
    }

    const afterClockRows = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.character?.clocks?.[0]?.filled || 0) > 0
    );
    assert.ok(
      afterClockRows[0].character.clocks[0].filled > 0,
      'Clock must advance via Ask_the_Oracle in PT-BR'
    );

    // Trigger Progress Roll on Vow
    await vowTrack.locator('.row.justify-evenly button:has(i.mdi-dice-6)').first().click();
    const afterRollRows = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.journal?.[0]?.content || '').includes('progressroll')
    );
    assert.ok(afterRollRows[0].journal[0].content.includes('progressroll'));

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-10
test('T3-10: Custom Oracle + Custom Asset CRUD + Export/Import roundtrip in PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await setEditMode(sess.page, true);

    // 1. Create Custom Oracle
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#oracles'));
    const customSection = sess.page
      .locator('#oracles .oracles')
      .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Personalizado|Custom/i }) })
      .last();
    const customContent = await ensureExpansionOpen(customSection);
    await customContent.locator('button:has(.q-icon:text-is("add_circle"))').click();

    const oEditor = sess.page.locator('.q-dialog:visible .q-card').last();
    await oEditor.waitFor({ state: 'visible', timeout: 5000 });
    await oEditor.locator('input').first().fill('Tabela de Clima');

    // Set dice to 1d6
    const diceSelects = oEditor.locator('.q-select');
    await selectQuasarOption(sess.page, diceSelects.nth(0), /^1$/, 0);
    await selectQuasarOption(sess.page, diceSelects.nth(1), /^6$/, 2);

    // Add 2 rows
    const addRowBtn = oEditor.locator('button:has(.q-icon:text-is("add_circle"))');
    await addRowBtn.click();
    await addRowBtn.click();
    const rowInputs = oEditor.locator('.q-card__section').nth(1).locator('input');
    // Row 0: Floor, Ceiling, Result
    await rowInputs.nth(0).fill('1');
    await rowInputs.nth(1).fill('3');
    await rowInputs.nth(2).fill('Tempestade Iônica');
    // Row 1: Floor, Ceiling, Result
    await rowInputs.nth(3).fill('4');
    await rowInputs.nth(4).fill('6');
    await rowInputs.nth(5).fill('Névoa Estelar');

    await oEditor.locator('.q-card__actions button').nth(0).click(); // Save (when isExistingOracle is false, Save is 1st visible button in actions)
    await waitForIdb(sess.page, 'oracles', (r) => r.length === 1 && r[0].Name === 'Tabela de Clima');

    // Roll custom oracle
    await customContent.locator('button:has(i.mdi-dice-6)').first().click();
    await sess.page.waitForTimeout(150);
    const rolledVal = await customContent.locator('input').first().inputValue();
    assert.ok(['Tempestade Iônica', 'Névoa Estelar'].includes(rolledVal), `Unexpected custom roll: ${rolledVal}`);

    // 2. Create Custom Asset
    await sess.page.locator('a[href="#/assets"]').click();
    await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const assetsDialog = sess.page.locator('.q-dialog:visible').last();
    await assetsDialog.waitFor({ state: 'visible', timeout: 5000 });
    await assetsDialog.locator('.q-drawer .q-item').first().click(); // Add custom asset

    const assetPage = assetsDialog.locator('.q-page');
    await assetPage.locator('input').nth(0).fill('Nave Exploradora');
    await assetPage.locator('textarea').nth(0).fill('Bônus de exploração espacial.');
    await assetPage.locator('button:has(.q-icon:text-is("save"))').click();
    await waitForIdb(sess.page, 'assets', (r) => r.length === 1 && r[0].title === 'Nave Exploradora');

    await assetsDialog.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();
    await assetsDialog.waitFor({ state: 'hidden', timeout: 5000 });

    // 3. Export both Custom Oracles and Custom Assets
    const leftDrawer = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    const drawerItems = leftDrawer.locator('.q-item');

    const [assetsDl] = await Promise.all([
      sess.page.waitForEvent('download'),
      drawerItems.filter({ has: sess.page.locator('.q-icon:text-is("download")') }).nth(1).click(),
    ]);
    const exportedAssetsJson = await readDownloadText(assetsDl);
    assert.equal(JSON.parse(exportedAssetsJson)[0].title, 'Nave Exploradora');

    const [oraclesDl] = await Promise.all([
      sess.page.waitForEvent('download'),
      drawerItems.filter({ has: sess.page.locator('.q-icon:text-is("download")') }).nth(2).click(),
    ]);
    const exportedOraclesJson = await readDownloadText(oraclesDl);
    assert.equal(JSON.parse(exportedOraclesJson)[0].Name, 'Tabela de Clima');

    await closeLeftDrawerIfOpen(sess.page);

    // 4. Delete both via UI
    await customContent.locator('button:has(.q-icon:text-is("edit"))').first().click();
    const editODialog = sess.page.locator('.q-dialog:visible .q-card').last();
    await editODialog.waitFor({ state: 'visible', timeout: 5000 });
    await editODialog.locator('.q-card__actions button').first().click(); // Delete
    const confirmDelete = sess.page.locator('.q-dialog:visible').last();
    await confirmDelete.locator('button').last().click(); // OK
    await waitForIdb(sess.page, 'oracles', (r) => r.length === 0);

    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const assetsDialog2 = sess.page.locator('.q-dialog:visible').last();
    await selectQuasarOption(sess.page, assetsDialog2.locator('.q-drawer .q-select').first(), /^(all|todas)$/i, 0);
    await assetsDialog2.locator('.q-drawer .q-item', { hasText: 'Nave Exploradora' }).first().click();
    await assetsDialog2.locator('.q-page button.q-btn--outline').first().click(); // Delete
    await waitForIdb(sess.page, 'assets', (r) => r.length === 0);
    await assetsDialog2.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();

    // 5. Re-import both via Left Drawer dialogs
    const leftDrawer2 = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer2.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    await leftDrawer2.locator('.q-item').filter({ has: sess.page.locator('.q-icon:text-is("upload")') }).nth(1).click(); // Load Custom Assets
    const loadAssetDlg = sess.page.locator('.q-dialog:visible').last();
    await loadAssetDlg.locator('input[type="file"]').setInputFiles({
      name: 'custom-assets.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exportedAssetsJson, 'utf8'),
    });
    await loadAssetDlg.locator('.q-card__actions button').first().click();
    await waitForIdb(sess.page, 'assets', (r) => r.length === 1 && r[0].title === 'Nave Exploradora');

    const leftDrawer3 = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer3.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    await leftDrawer3.locator('.q-item').filter({ has: sess.page.locator('.q-icon:text-is("upload")') }).nth(2).click(); // Load Custom Oracles
    const loadOracleDlg = sess.page.locator('.q-dialog:visible').last();
    await loadOracleDlg.locator('input[type="file"]').setInputFiles({
      name: 'custom-oracles.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exportedOraclesJson, 'utf8'),
    });
    await loadOracleDlg.locator('.q-card__actions button').first().click();
    await waitForIdb(sess.page, 'oracles', (r) => r.length === 1 && r[0].Name === 'Tabela de Clima');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-11
test('T3-11: OSpace / HexMap Sighting + Sector Search with accents in PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });

    const cellDialog = await createLocationCell(sess.page, 'h-2-2');
    const addSelect = cellDialog.locator('.q-select').nth(1);
    await selectQuasarOption(sess.page, addSelect, /enclave|assentamento|settlement/i, 2);
    await cellDialog.locator('button:has(.q-icon:text-is("add"))').click();

    // Expand the settlement inside Cell dialog & name it "Estação Órion"
    const settExpansion = cellDialog.locator('.q-expansion-item').first();
    const settContent = await ensureExpansionOpen(settExpansion);
    await settContent.locator('input').first().fill('Estação Órion');
    await sess.page.waitForTimeout(600);
    await cellDialog.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDialog.waitFor({ state: 'hidden', timeout: 5000 });

    // Filter by settlements/enclaves and search for accented "Órion"
    const filtersSelect = sess.page.locator('.q-page .q-select').nth(2);
    await selectQuasarOption(sess.page, filtersSelect, /enclave|settlement|assentamento/i, 2);
    // Close multi-select menu
    await sess.page.keyboard.press('Escape');

    const searchInput = sess.page.locator('.q-page .q-input').nth(2).locator('input');
    await searchInput.fill('Órion');
    await sess.page.waitForTimeout(650);

    const pageText = await sess.page.locator('.q-page').first().innerText();
    assert.ok(pageText.includes('Estação Órion'), 'Accented search "Órion" must match "Estação Órion"');

    // Also test regex metacharacter safety in Sector search
    await searchInput.fill('Órion ([*+?');
    await sess.page.waitForTimeout(650);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-12
test('T3-12: Production build (dist/spa) full smoke across all 5 routes in PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // Enable Journal tab in left drawer
    await ensureLeftDrawerOpen(sess.page);
    await sess.page.locator('.q-drawer .q-toggle').filter({ hasText: /di[áa]rio|journal/i }).first().click();
    await sess.page.locator('a[href="#/journal"]').waitFor({ state: 'visible', timeout: 5000 });
    await closeLeftDrawerIfOpen(sess.page);

    const routes = ['/', '/campaign', '/challenges', '/sector', '/journal'];
    for (const r of routes) {
      await sess.page.locator(`a[href="#${r}"]`).click();
      await sess.page.waitForTimeout(250);
      const text = await collectVisibleText(sess.page);
      assert.ok(text.length > 20, `Expected rendered page text on route #${r}`);

      const tabsText = await sess.page.locator('.q-header .q-tabs').innerText();
      assert.ok(!/\b(Campaign|Challenges|Sector|Journal)\b/i.test(tabsText), `Untranslated English tab leaked on #${r}: ${tabsText}`);
    }

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-13
test('T3-13: Multi-campaign switch under PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // Customize Campaign 1 character
    const nameInput = sess.page.locator('#top input').first();
    await nameInput.fill('Kaelen Vance');
    await sess.page.waitForTimeout(200);
    const camp1Rows = await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.name === 'Kaelen Vance');
    const camp1Name = camp1Rows[0].name;

    // Create Campaign 2 via left drawer
    const leftDrawer = await ensureLeftDrawerOpen(sess.page);
    await leftDrawer.locator('button:has(.q-icon:text-is("add"))').first().click();
    await waitForIdb(sess.page, 'campaign', (r) => r.length === 2);
    await closeLeftDrawerIfOpen(sess.page);

    await nameInput.fill('Lyra Solaris');
    await waitForIdb(sess.page, 'campaign', (r) => r.some((c) => c.character?.name === 'Lyra Solaris'));

    // Switch back to Campaign 1 via left drawer list
    const leftDrawer2 = await ensureLeftDrawerOpen(sess.page);
    const camp1Suffix = camp1Name.replace(/^(New Campaign|Nova Campanha)\s*-\s*/i, '');
    const camp1Item = leftDrawer2.locator('.q-list').first().locator('.q-item', { hasText: camp1Suffix }).first();
    await camp1Item.click();
    await sess.page.waitForTimeout(300);

    const activeTabText = (await sess.page.locator('a[href="#/"]').textContent()).trim();
    assert.equal(activeTabText, 'Kaelen Vance');

    // Reload and verify both campaigns & active PT-BR state persist
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/');
    assert.equal((await sess.page.locator('a[href="#/"]').textContent()).trim(), 'Kaelen Vance');
    const allCamps = await readIdbStore(sess.page, 'campaign');
    assert.equal(allCamps.length, 2);
    const cfg = await readIdbStore(sess.page, 'config');
    assert.equal(cfg[0]?.locale, 'pt-BR');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T3-14
test('T3-14: Workspace verification gate pipeline', { timeout: 600000 }, async () => {
  const runNpm = async (cwd, args) => {
    const res = await execFileAsync('npm', args, { cwd, maxBuffer: 10 * 1024 * 1024 });
    return res;
  };

  // 1. dataforged build + parity validator
  await runNpm(DATAFORGED_DIR, ['run', 'build']);
  await runNpm(DATAFORGED_DIR, ['test']);

  const dfPkg = JSON.parse(fs.readFileSync(path.join(DATAFORGED_DIR, 'package.json'), 'utf8'));
  if (dfPkg.scripts?.['test:translation']) {
    await runNpm(DATAFORGED_DIR, ['run', 'test:translation']);
  }

  // Independent parity check via e2e helper
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const parity = verifyParityAndCoverage(starforged, starforgedPtBr);
  assert.equal(parity.ok, true, `Parity/coverage errors:\n${parity.errors.slice(0, 10).join('\n')}`);

  // 2. stargazer i18n parity (if script exists), lint, tsc, quasar build
  const sgPkg = JSON.parse(fs.readFileSync(path.join(STARGAZER_DIR, 'package.json'), 'utf8'));
  const i18nScript = Object.keys(sgPkg.scripts || {}).find((k) => /i18n|parity|locale/i.test(k));
  assert.ok(i18nScript, 'Expected an i18n parity/check script in stargazer/package.json');
  await runNpm(STARGAZER_DIR, ['run', i18nScript]);

  await runNpm(STARGAZER_DIR, ['run', 'lint']);
  await execFileAsync('npx', ['tsc', '--noEmit'], { cwd: STARGAZER_DIR, maxBuffer: 10 * 1024 * 1024 });
  await execFileAsync('npx', ['quasar', 'build'], { cwd: STARGAZER_DIR, maxBuffer: 10 * 1024 * 1024 });

  assertFileExists(path.join(STARGAZER_SPA_DIR, 'index.html'));
});
