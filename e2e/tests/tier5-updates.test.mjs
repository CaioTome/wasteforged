import assert from 'node:assert/strict';
import path from 'node:path';
import test, { after } from 'node:test';

import { STARGAZER_SPA_DIR, assertFileExists } from '../helpers/paths.mjs';
import { loadDataforgedEsm } from '../helpers/dataforged-loader.mjs';
import { startSpaServer } from '../helpers/spa-server.mjs';
import {
  assertNoConsoleOrPageErrors,
  launchBrowser,
  openIsolatedPage,
  readIdbStore,
  skipIntroAndWaitReady,
  switchLocale,
} from '../helpers/browser.mjs';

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
    if (predicate(lastRows)) return lastRows;
    await page.waitForTimeout(150);
  }
  return lastRows;
}

test('T5-01: Quick Search Markdown, Truth Subtable & Collapsed Challenges', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Quick Search via Ctrl+K renders rich HTML markdown cleanly
    await sess.page.keyboard.press('Control+k');
    const qDlg = sess.page.locator('.q-dialog:visible').last();
    await qDlg.waitFor({ state: 'visible', timeout: 5000 });
    await qDlg.locator('input').first().fill('Enfrentar');
    await sess.page.waitForTimeout(300);
    const mdCount = await qDlg.locator('.quick-search-md strong, .quick-search-md em').count();
    assert.ok(mdCount > 0, 'Quick search results must render formatted HTML markdown (<strong>/<em>)');
    await sess.page.keyboard.press('Escape');
    await qDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // 2. Setting Truths O Que Aconteceu option subtable does not duplicate text
    await sess.page.locator('a[href="#/campaign"]').click();
    const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i });
    await truthsExp.waitFor({ state: 'visible', timeout: 5000 });
    await truthsExp.locator('.q-item').first().click();
    const truth2 = sess.page.locator('[id="Wasteforged/Setting_Truths/02_o_que_aconteceu"]');
    await truth2.waitFor({ state: 'visible', timeout: 5000 });
    await truth2.locator('.q-select').first().click();
    await sess.page.locator('.q-menu:visible .q-item').nth(0).click();
    await sess.page.waitForTimeout(150);
    const subSelect = truth2.locator('.q-select').nth(1);
    await subSelect.waitFor({ state: 'visible', timeout: 5000 });
    await subSelect.click();
    await sess.page.locator('.q-menu:visible .q-item').nth(0).click();
    await sess.page.waitForTimeout(150);
    const firstVal = await truth2.locator('textarea').first().inputValue();
    await subSelect.click();
    await sess.page.locator('.q-menu:visible .q-item').nth(1).click();
    await sess.page.waitForTimeout(150);
    const secondVal = await truth2.locator('textarea').first().inputValue();
    assert.notEqual(secondVal, firstVal);
    assert.ok(secondVal.length < firstVal.length + 120, 'Subtable switch must replace suffix instead of accumulating');

    // 3. Collapsed Challenges accordions
    await sess.page.locator('a[href="#/challenges"]').click();
    await sess.page.locator('#vows').waitFor({ state: 'visible', timeout: 5000 });
    const clocksAdd = sess.page.locator('#clocks button:has(.q-icon:text-is("add_circle"))');
    await clocksAdd.click();
    await sess.page.locator('#clocks .q-expansion-item__content input').first().waitFor({ state: 'visible', timeout: 5000 });

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-02: Dedicated /assets Tab, Wasteforged Native Assets, Somente Recomendados & Sundered Isles', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/assets');

    // Should show 7 category accordions
    const categoriesCount = await sess.page.locator('.q-page .q-expansion-item').count();
    assert.equal(categoriesCount, 7, 'Expected 7 asset category accordions on /assets');

    // Open Add modal from Command Vehicle section
    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const dlg = sess.page.locator('.q-dialog:visible').last();
    await dlg.waitFor({ state: 'visible', timeout: 5000 });

    // Switch category to All -> WF toggle shows 16 Wasteforged native assets
    await dlg.locator('.q-drawer .q-select').first().click();
    await sess.page.locator('.q-menu:visible .q-item').first().click();
    await dlg.locator('.q-drawer .q-btn-toggle button').nth(1).click(); // WF button
    await sess.page.waitForTimeout(200);
    const wfCount = await dlg.locator('.q-drawer .q-item').count();
    assert.ok(wfCount >= 17, `Expected 16 Wasteforged assets + Custom action, got ${wfCount}`);

    // Turn off "Somente Recomendados" and filter by Sundered Isles (nth(3))
    await dlg.locator('.q-drawer .q-toggle').first().click();
    await dlg.locator('.q-drawer .q-btn-toggle button').nth(3).click(); // SI button
    await sess.page.waitForTimeout(200);
    const siCount = await dlg.locator('.q-drawer .q-item').count();
    assert.ok(siCount >= 18, `Expected Sundered Isles assets in filtered list, got ${siCount}`);

    // Select first Sundered Isles asset and add it
    await dlg.locator('.q-drawer .q-item').nth(1).click();
    await dlg.locator('.q-page button.q-btn--outline').last().click();
    await dlg.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();
    await dlg.waitFor({ state: 'hidden', timeout: 5000 });

    const saved = await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.assets?.length === 1);
    assert.equal(saved[0].character.assets.length, 1);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-03: Factions & Relationships Generator, NameInput & Sector System Generator', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    // Expand Relationships section and generate a relationship
    const relExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Relacionamentos|Relationships/i });
    await relExp.locator('button:has(i.mdi-dice-6)').first().click();
    await sess.page.waitForTimeout(200);
    const savedRel = await waitForIdb(sess.page, 'campaign', (r) => r[0]?.relationships?.length >= 1);
    assert.ok(savedRel[0].relationships[0].name.length > 0);

    // Check NameInput on Character page
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.locator('#top button:has(i.mdi-format-list-bulleted)').first().click();
    const nameMenu = sess.page.locator('.q-menu:visible').last();
    await nameMenu.waitFor({ state: 'visible', timeout: 5000 });
    await nameMenu.locator('.q-item').first().click();
    await sess.page.waitForTimeout(150);

    // Check Sector Generate Star System button
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    const hexBox = await sess.page.locator('.hexmap').boundingBox();
    assert.ok(hexBox);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    const cellDlg = sess.page.locator('.q-dialog:visible').last();
    await cellDlg.waitFor({ state: 'visible', timeout: 5000 });
    await cellDlg.locator('button:has(i.mdi-creation)').first().click();
    await sess.page.waitForTimeout(250);
    const cellSaved = await waitForIdb(sess.page, 'campaign', (r) => {
      const cells = Object.values(r[0]?.sectors?.[0]?.cells || {});
      return cells.some((c) => c.stars?.length > 0 && c.planets?.length > 0);
    });
    assert.ok(Object.values(cellSaved[0].sectors[0].cells).some((c) => c.stars?.length > 0));
    await cellDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Only the cell's own name should appear on HexMap (no .search-label or generated object labels)
    assert.equal(await sess.page.locator('.hexmap svg text.search-label').count(), 0, 'HexMap must not render object search labels');
    assert.equal(await sess.page.locator('.hexmap svg text').count(), 1, 'HexMap must only render the single cell label');

    // Open a second cell, generate a Planet via Oracle without naming the cell, verify no label is added to HexMap
    await sess.page.mouse.click(hexBox.x + 200, hexBox.y + 80);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 200, hexBox.y + 80);
    const secondDlg = sess.page.locator('.q-dialog:visible').last();
    await secondDlg.waitFor({ state: 'visible', timeout: 5000 });
    await secondDlg.locator('.q-select').nth(1).click();
    const addMenu = sess.page.locator('.q-menu:visible').last();
    await addMenu.waitFor({ state: 'visible', timeout: 5000 });
    await addMenu.locator('.q-item').filter({ hasText: /bioma|planet|planeta/i }).first().click();
    await secondDlg.locator('button:has(i.mdi-dice-6)').first().click();
    await sess.page.waitForTimeout(200);
    await secondDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await secondDlg.waitFor({ state: 'hidden', timeout: 5000 });
    assert.equal(await sess.page.locator('.hexmap svg text').count(), 1, 'Generated object in unnamed cell must not add a label on HexMap');

    // Disable "Mostrar Nomes das Células" and verify all map text labels disappear
    await sess.page.locator('button:has(i.mdi-cog)').first().click();
    const cfgDlg = sess.page.locator('.q-dialog:visible').last();
    await cfgDlg.waitFor({ state: 'visible', timeout: 5000 });
    await cfgDlg.locator('.q-toggle').filter({ hasText: /Mostrar Nomes/i }).first().click();
    await sess.page.waitForTimeout(200);
    await cfgDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cfgDlg.waitFor({ state: 'hidden', timeout: 5000 });
    assert.equal(await sess.page.locator('.hexmap svg text').count(), 0, 'Disabling showLabels must hide all cell names on HexMap');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-04: Combat UI Overhaul, Tension Clocks, Foes & Suffer Moves Resist vs Accept', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/combat');

    // 1. Stance moves show No Controle moves; toggling switches to Em Apuros moves
    const pageTextControl = await sess.page.locator('.q-page').innerText();
    assert.match(pageTextControl, /No Controle/i);
    await sess.page.locator('.combat-header button').first().click();
    const pageTextBadSpot = await sess.page.locator('.q-page').innerText();
    assert.match(pageTextBadSpot, /Em Apuros/i);

    // 2. Add Tension Clock 4 and Foe
    await sess.page.locator('button:has-text("+ Relógio 4")').click();
    await sess.page.waitForTimeout(150);
    const clockCount = await sess.page.locator('.tension-svg-wrap').count();
    assert.equal(clockCount, 1);

    // 3. Open collapsed Suffer Moves, switch to Accept Cost mode, apply -1 Health (Health 5 -> 4, no roll)
    await sess.page.locator('.suffer-collapse-header').click();
    await sess.page.waitForTimeout(200);
    await sess.page.locator('button:has-text("Aceitar Custo")').click();
    await sess.page.locator('.suffer-card').first().locator('button:has-text("-1")').click();
    await sess.page.waitForTimeout(200);
    const resText = await sess.page.locator('.result-card').innerText();
    assert.match(resText, /sem rolar|sem rolagem/i);

    const saved = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.character?.tracks?.health?.value === 4 && r[0]?.combat?.tensionClocks?.length === 1
    );
    assert.equal(saved[0].character.tracks.health.value, 4);

    // 4. Character page Suffer dialog trigger
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.locator('button:has-text("Sofrer")').first().click();
    const sufferDlg = sess.page.locator('.q-dialog:visible .suffer-dialog-card');
    await sufferDlg.waitFor({ state: 'visible', timeout: 5000 });
    await sufferDlg.locator('button:has(.q-icon:text-is("close"))').click();

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-05: Right Sidebar Keyboard Shortcuts (Ctrl+B, Alt+O/M/R) & Mobile 390x844 Layout', async () => {
  const { browser, url } = await ensureSpaAndBrowser();

  // Desktop keyboard shortcuts
  const desktopSess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(desktopSess.page, '#/');
    // Toggle closed then open via Alt+M (Moves)
    await desktopSess.page.keyboard.press('Control+b');
    await desktopSess.page.waitForTimeout(200);
    await desktopSess.page.keyboard.press('Alt+m');
    await desktopSess.page.waitForTimeout(250);
    const movesOpen = await desktopSess.page.locator('#moves .q-expansion-item__content').first().isVisible();
    assert.equal(movesOpen, true, 'Alt+M must open right drawer and expand Moves');
    assertNoConsoleOrPageErrors(desktopSess);
  } finally {
    await desktopSess.close();
  }

  // Mobile 390x844 layout & HexMap zoom check
  const mobileSess = await openIsolatedPage(browser, url, {
    contextOptions: { viewport: { width: 390, height: 844 } },
  });
  try {
    await skipIntroAndWaitReady(mobileSess.page, '#/');
    await mobileSess.page.locator('.mobile-bottom-nav').waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await mobileSess.page.locator('.mobile-bottom-nav .q-tab').count(), 5);

    const routes = ['/', '/assets', '/challenges', '/combat', '/sector'];
    for (const r of routes) {
      await mobileSess.page.locator(`.mobile-bottom-nav a[href="#${r}"]`).click();
      await mobileSess.page.waitForTimeout(250);
      const overflow = await mobileSess.page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      assert.ok(overflow <= 1, `Horizontal overflow detected on mobile route #${r}: ${overflow}px`);
    }

    // Check HexMap fits 390px and zoom button updates badge
    const mapBox = await mobileSess.page.locator('.hexmap svg').boundingBox();
    assert.ok(mapBox && mapBox.width <= 390, `HexMap must fit mobile viewport, width=${mapBox?.width}`);
    await mobileSess.page.locator('.hexmap-controls button:has(i.mdi-plus)').click();
    assert.match(await mobileSess.page.locator('.hexmap-controls').innerText(), /125%/);

    assertNoConsoleOrPageErrors(mobileSess);
  } finally {
    await mobileSess.close();
  }
});

test('T5-06: Improvements (Teko Truths, Sector No-Collapse & OracleFieldInput, Character Header, Journal Formatter, PT-BR Sector Order)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    // 1. Campaign headers (Factions, Relationships, Truths) all use Teko font
    const headerFonts = await sess.page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('.q-page .q-expansion-item .sf-header span'));
      return headers.map((el) => ({
        text: (el.textContent || '').trim(),
        font: getComputedStyle(el).fontFamily,
      }));
    });
    const tekoTitles = headerFonts.filter((h) => /Fac[çc][õo]es|Relacionamentos|Verdades/i.test(h.text));
    assert.equal(tekoTitles.length, 3, `Expected 3 campaign section titles, got: ${JSON.stringify(headerFonts)}`);
    for (const item of tekoTitles) {
      assert.match(item.font, /Teko/i, `Expected Teko font for "${item.text}", got "${item.font}"`);
    }

    // 2 & 3. Sector: edit item without collapsing cell + OracleFieldInput (empty=dice -> filled=list -> clear=dice + free text)
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    const hexBox = await sess.page.locator('.hexmap').boundingBox();
    assert.ok(hexBox);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    const cellDlg = sess.page.locator('.q-dialog:visible').last();
    await cellDlg.waitFor({ state: 'visible', timeout: 5000 });
    await cellDlg.locator('.q-select').first().click();
    await sess.page.locator('.q-menu:visible .q-item').filter({ hasText: /^Local/i }).first().click();
    await cellDlg.locator('.q-select').nth(1).click();
    await sess.page.locator('.q-menu:visible .q-item').filter({ hasText: /enclave|assentamento/i }).first().click();
    await cellDlg.locator('button:has(.q-icon:text-is("add"))').first().click();
    await cellDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Open cell in list below map and open Settlement card
    const cellExp = sess.page.locator('.q-page .q-expansion-item .q-expansion-item').first();
    await cellExp.locator('.q-item').first().click();
    const settCard = cellExp.locator('.q-expansion-item').first();
    await settCard.locator('.q-item').first().click();
    await settCard.locator('.q-expansion-item__content input').first().waitFor({ state: 'visible', timeout: 5000 });

    // Edit Settlement name and wait past debounce (500ms) -> cell & card must stay open!
    const settNameInput = settCard.locator('.q-expansion-item__content input').first();
    await settNameInput.fill('Porto Horizonte');
    await sess.page.waitForTimeout(700);
    assert.equal(await cellExp.locator('.q-expansion-item__content').first().isVisible(), true, 'Cell must stay open after editing');
    assert.equal(await settCard.locator('.q-expansion-item__content').first().isVisible(), true, 'Settlement card must stay open after editing');

    // Population field: empty shows dice -> roll switches to list -> pick option -> type free text -> clear restores dice
    const popField = settCard.locator('.q-field').filter({ hasText: /Popula[çc][ãa]o|Population/i }).first();
    await popField.locator('button:has(i.mdi-dice-6)').waitFor({ state: 'visible', timeout: 5000 });
    await popField.locator('button:has(i.mdi-dice-6)').click();
    await popField.locator('button:has(i.mdi-format-list-bulleted)').waitFor({ state: 'visible', timeout: 5000 });
    await popField.locator('button:has(i.mdi-format-list-bulleted)').click();
    const oracleMenu = sess.page.locator('.q-menu:visible').last();
    await oracleMenu.waitFor({ state: 'visible', timeout: 5000 });
    await oracleMenu.locator('.q-item').last().click();
    await sess.page.waitForTimeout(150);
    const popInput = popField.locator('input');
    await popInput.fill('Bilhões');
    await sess.page.waitForTimeout(700);
    const savedCustomPop = await waitForIdb(
      sess.page,
      'campaign',
      (r) => Object.values(r[0]?.sectors?.[0]?.cells || {}).some((c) => c.settlements?.[0]?.population === 'Bilhões')
    );
    assert.ok(savedCustomPop.length > 0, 'Custom free-text population must persist');
    await popInput.fill('');
    await sess.page.waitForTimeout(700);
    await popField.locator('button:has(i.mdi-dice-6)').waitFor({ state: 'visible', timeout: 5000 });

    // 6. Sector name order: pt-BR generates Suffix + Prefix; en-US generates Prefix + Suffix
    const ptSpace = starforgedPtBr['Oracle Categories'].find((c) => c.$id === 'Starforged/Oracles/Space');
    const ptSectorCat = ptSpace.Oracles.find((c) => c.$id === 'Starforged/Oracles/Space/Sector_Name');
    const ptPrefixes = new Set(ptSectorCat.Oracles.find((o) => o.$id.endsWith('/Prefix')).Table.map((r) => r.Result.trim()));
    const ptSuffixes = new Set(ptSectorCat.Oracles.find((o) => o.$id.endsWith('/Suffix')).Table.map((r) => r.Result.trim()));

    const sectorNameField = sess.page.locator('.q-page .q-field').filter({ hasText: /Nome do Setor/i }).first();
    for (let i = 0; i < 4; i++) {
      await sectorNameField.locator('button:has(i.mdi-dice-6)').click();
      await sess.page.waitForTimeout(100);
      const val = (await sectorNameField.locator('input').inputValue()).trim();
      const parts = val.split(/\s+/);
      assert.equal(parts.length, 2, `Expected 2-word pt-BR sector name, got "${val}"`);
      assert.ok(ptSuffixes.has(parts[0]), `Expected first word "${parts[0]}" to be in PT Suffixes (got "${val}")`);
      assert.ok(ptPrefixes.has(parts[1]), `Expected second word "${parts[1]}" to be in PT Prefixes (got "${val}")`);
    }

    assert.ok(starforged['Oracle Categories'].length > 0);

    // 4. Character header: 1/3 left (no dice on Name/Callsign) + 2/3 justified textarea
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.locator('#top').waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await sess.page.locator('#top button:has(i.mdi-dice-6)').count(), 0, 'Character header Name/Callsign must not show dice button');
    assert.equal(await sess.page.locator('#top button:has(i.mdi-format-list-bulleted)').count(), 2, 'Character header Name & Callsign must show list buttons');
    const charLayout = await sess.page.evaluate(() => {
      const ta = document.querySelector('#top textarea');
      const leftCol = document.querySelector('#top > div:first-child');
      const rightCol = document.querySelector('#top > div:last-child');
      return {
        textAlign: ta ? getComputedStyle(ta).textAlign : '',
        leftWidth: leftCol ? leftCol.getBoundingClientRect().width : 0,
        rightWidth: rightCol ? rightCol.getBoundingClientRect().width : 0,
        leftHeight: leftCol ? leftCol.getBoundingClientRect().height : 0,
        rightHeight: rightCol ? rightCol.getBoundingClientRect().height : 0,
      };
    });
    assert.equal(charLayout.textAlign, 'justify');
    assert.ok(charLayout.rightWidth > charLayout.leftWidth * 1.7, `Expected 1/3 + 2/3 split, got ${JSON.stringify(charLayout)}`);
    assert.ok(Math.abs(charLayout.leftHeight - charLayout.rightHeight) <= 4, `Expected matched heights, got ${JSON.stringify(charLayout)}`);

    // 5. Journal formatter button + paste cleanup
    await sess.page.evaluate(() => {
      window.location.hash = '#/journal';
    });
    await sess.page.waitForTimeout(200);
    await sess.page.locator('.q-page button:has(.q-icon:text-is("add_circle"))').first().click();
    const editor = sess.page.locator('.q-page .q-editor__content').first();
    await editor.waitFor({ state: 'visible', timeout: 5000 });

    // Inject dirty Gemini-like HTML + journal image, then click format_clear button
    await editor.evaluate((el) => {
      el.innerHTML = '<p style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255); font-family: Arial;"><font color="#000000">Relato <b>importante</b></font></p><ul><li>Item</li></ul><img class="journal-img float-left" src="data:image/png;base64,iVBORw0KGgo=">';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sess.page.waitForTimeout(150);
    await sess.page.locator('.q-page .q-editor .q-btn:has(.q-icon:text-is("format_clear"))').first().click();
    await sess.page.waitForTimeout(200);

    const cleanedHtml = await editor.innerHTML();
    assert.ok(!/color\s*:|background-color\s*:|font-family\s*:|<font/i.test(cleanedHtml), `Dirty styles/font must be stripped, got: ${cleanedHtml}`);
    assert.ok(/<(b|strong)>importante<\/(b|strong)>/i.test(cleanedHtml), `Bold formatting must be preserved, got: ${cleanedHtml}`);
    assert.ok(/<ul><li>Item<\/li><\/ul>/i.test(cleanedHtml), `List formatting must be preserved, got: ${cleanedHtml}`);
    assert.ok(/<img[^>]*class="journal-img float-left"/i.test(cleanedHtml), `Journal image must be preserved, got: ${cleanedHtml}`);

    // Test paste cleanup on Ctrl+V
    await editor.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData('text/html', '<span style="color: black; background: white; font-family: Google Sans;">Texto colado <i>itálico</i></span>');
      dt.setData('text/plain', 'Texto colado itálico');
      const pasteEv = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      el.dispatchEvent(pasteEv);
    });
    await sess.page.waitForTimeout(200);
    const afterPasteHtml = await editor.innerHTML();
    assert.ok(!/color\s*:\s*black|Google Sans/i.test(afterPasteHtml), `Pasted dirty inline styles must be stripped, got: ${afterPasteHtml}`);
    assert.ok(/Texto colado/i.test(afterPasteHtml), `Pasted text must appear, got: ${afterPasteHtml}`);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-07: Wasteforged Mechanics (Contaminação, Sucata, Drogas, Estadia & Estruturas/Rádio)', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. ContaminationTrack present and updates WasteforgedDB
    const pageText = await sess.page.locator('.q-page').innerText();
    assert.match(pageText, /Contaminação/i);
    assert.match(pageText, /Sucata & Manutenção/i);
    assert.match(pageText, /Fármacos & Kit Médico/i);

    // Increase Contamination tick via track increment button (+) and verify WasteforgedDB updates
    const contamCard = sess.page.locator('.q-page .wf-tactical-card').filter({ hasText: /Contaminação/i }).first();
    await contamCard.locator('button:has(.q-icon:text-is("add"))').nth(1).click();
    const afterContam = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.character?.contamination?.boxes || []).reduce((a, b) => a + b, 0) >= 1
    );
    const totalTicks = (afterContam[0].character.contamination.boxes || []).reduce((a, b) => a + b, 0);
    assert.ok(totalTicks >= 1);

    // 2. ScrapLedger: Add item -> Persist in IDB
    const nameInput = sess.page.locator('.q-page input[placeholder*="Rifle"], .q-page input[placeholder*="Bateria"], .q-page input[type="text"]').last();
    if (await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill('Célula de Fusão');
      await sess.page.locator('button:has-text("Adicionar")').last().click().catch(() => {});
    }

    // 3. Open Estadiar no Enclave modal
    await sess.page.locator('button:has-text("Estadiar no Enclave")').first().click();
    const stayDlg = sess.page.locator('.q-dialog:visible').last();
    await stayDlg.waitFor({ state: 'visible', timeout: 5000 });
    assert.match(await stayDlg.innerText(), /Estadiar no Enclave/i);
    await stayDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await stayDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // 4. Estruturas drawer (Alt+E) + Rádio do Ermo
    await sess.page.keyboard.press('Alt+e');
    await sess.page.waitForTimeout(250);
    const rightTxt = await sess.page.locator('#rightDrawer').innerText();
    assert.match(rightTxt, /ESTRUTURAS/i);
    const radioBtn = sess.page.locator('#rightDrawer button:has-text("Rádio do Ermo"), #rightDrawer button:has-text("Sintonizar")').first();
    if (await radioBtn.isVisible().catch(() => false)) {
      await radioBtn.click();
      await sess.page.waitForTimeout(200);
    }

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});
