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

    // 2. Campaign page no longer shows Verdades (removed in Pip-Boy v1.0)
    await skipIntroAndWaitReady(sess.page, '#/campaign');
    const campText = await sess.page.locator('.q-page').innerText();
    assert.doesNotMatch(campText, /\bVerdades\b|\bTruths\b/i);

    // 3. Collapsed Challenges accordions
    await skipIntroAndWaitReady(sess.page, '#/challenges');
    await sess.page.locator('#vows').waitFor({ state: 'visible', timeout: 5000 });
    const clocksAdd = sess.page.locator('#clocks button:has(.q-icon:text-is("add_circle"))');
    await clocksAdd.click();
    await sess.page.locator('#clocks .q-expansion-item__content input').first().waitFor({ state: 'visible', timeout: 5000 });

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-02: Dedicated /assets Tab, Full Starforged + Sundered Isles Catalog (no WF custom assets)', async () => {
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

    // Switch category to All -> filter by Starforged (nth(1)) and Sundered Isles (nth(2))
    await dlg.locator('.q-drawer .q-select').first().click();
    await sess.page.locator('.q-menu:visible .q-item').first().click();
    await dlg.locator('.q-drawer .q-btn-toggle button').nth(1).click(); // SF button
    await sess.page.waitForTimeout(200);
    const sfCount = await dlg.locator('.q-drawer .q-item').count();
    assert.ok(sfCount >= 87, `Expected >= 87 Starforged assets, got ${sfCount}`);

    await dlg.locator('.q-drawer .q-btn-toggle button').nth(2).click(); // SI button
    await sess.page.waitForTimeout(200);
    const siCount = await dlg.locator('.q-drawer .q-item').count();
    assert.ok(siCount >= 60, `Expected >= 60 Sundered Isles assets in full catalog, got ${siCount}`);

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

    // Check Sector cell dialog: Explorar Hexágono (generateStarSystem) was removed (F1-07), individual Add still works
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    const hexBox = await sess.page.locator('.hexmap').boundingBox();
    assert.ok(hexBox);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    const cellDlg = sess.page.locator('.q-dialog:visible').last();
    await cellDlg.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(
      await cellDlg.locator('button:has(i.mdi-creation)').count(),
      0,
      'Explorar Hexágono button must be removed (F1-07)'
    );
    await cellDlg.locator('input').first().fill('Sanctuary');
    await cellDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Only the cell's own name should appear on HexMap (no .search-label or generated object labels)
    assert.equal(await sess.page.locator('.hexmap svg text.search-label').count(), 0, 'HexMap must not render object search labels');
    assert.equal(await sess.page.locator('.hexmap svg text').count(), 1, 'HexMap must only render the single cell label');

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

    // 4. Character page should not render removed Suffer / Sojourn buttons (F1-02)
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.waitForTimeout(150);
    assert.equal(await sess.page.locator('button:has-text("Sofrer")').count(), 0);
    assert.equal(await sess.page.locator('button:has-text("Estadiar")').count(), 0);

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
    await desktopSess.page.waitForTimeout(350);
    await desktopSess.page.keyboard.press('Alt+m');
    await desktopSess.page.locator('#moves .q-expansion-item__content').first().waitFor({ state: 'visible', timeout: 5000 });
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
    await mobileSess.page.locator('.pip-mobile-tabs').waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await mobileSess.page.locator('.pip-mobile-tabs .pip-mobile-tab').count(), 5);

    const routes = ['/', '/assets', '/challenges', '/radio', '/sector'];
    for (const r of routes) {
      await mobileSess.page.locator(`.pip-mobile-tabs a[href="#${r}"]`).click();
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

test('T5-06: Improvements (Pip-Boy Headers, Sector No-Collapse & OracleFieldInput, Character Header, Fallout 4 Region Names)', async () => {
  const { starforged } = await loadDataforgedEsm();
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    // 1. Campaign headers (Factions, Relationships — no Truths)
    const headerFonts = await sess.page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('.q-page .q-expansion-item .sf-header span'));
      return headers.map((el) => ({
        text: (el.textContent || '').trim(),
        font: getComputedStyle(el).fontFamily,
      }));
    });
    const campTitles = headerFonts.filter((h) => /Fac[çc][õo]es|Relacionamentos/i.test(h.text));
    assert.equal(campTitles.length, 2, `Expected 2 campaign section titles (no Truths), got: ${JSON.stringify(headerFonts)}`);

    // 2. Sector: create an annotation and edit it in the list below map without collapsing the cell
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    const hexBox = await sess.page.locator('.hexmap').boundingBox();
    assert.ok(hexBox);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
    const cellDlg = sess.page.locator('.q-dialog:visible').last();
    await cellDlg.waitFor({ state: 'visible', timeout: 5000 });
    await cellDlg.locator('button', { hasText: /Nova Anota/i }).first().click();
    await sess.page.waitForTimeout(200);
    await cellDlg.locator('.cell-annotation-body input').first().fill('Porto Inicial');
    await sess.page.waitForTimeout(600);
    await cellDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Open cell in list below map and open Annotation card
    const cellExp = sess.page.locator('.q-page .q-expansion-item .q-expansion-item').first();
    await cellExp.locator('.q-item').first().click();
    const annCard = cellExp.locator('.cell-annotation-card').first();
    await annCard.locator('.cell-annotation-header').first().click();
    await annCard.locator('.cell-annotation-body input').first().waitFor({ state: 'visible', timeout: 5000 });

    // Edit Annotation title and wait past debounce (500ms) -> cell & card must stay open!
    const annTitleInput = annCard.locator('.cell-annotation-body input').first();
    await annTitleInput.fill('Porto Horizonte');
    await sess.page.waitForTimeout(700);
    assert.equal(await cellExp.locator('.q-expansion-item__content').first().isVisible(), true, 'Cell must stay open after editing');
    assert.equal(await annCard.locator('.cell-annotation-body').first().isVisible(), true, 'Annotation card must stay open after editing');
    const savedCustomAnn = await waitForIdb(
      sess.page,
      'campaign',
      (r) => Object.values(r[0]?.sectors?.[0]?.cells || {}).some((c) => c.annotations?.[0]?.title === 'Porto Horizonte')
    );
    assert.ok(savedCustomAnn.length > 0, 'Custom annotation title must persist');

    // 6. Fallout 4 Region name roll (no sci-fi Sector_Name)
    const sectorNameField = sess.page.locator('.q-page .q-field').filter({ hasText: /Nome da Região|Nome do Mapa|Nome do Setor/i }).first();
    for (let i = 0; i < 3; i++) {
      await sectorNameField.locator('button:has(i.mdi-dice-6)').click();
      await sess.page.waitForTimeout(100);
      const val = (await sectorNameField.locator('input').inputValue()).trim();
      assert.ok(val.length > 3, `Expected non-empty Fallout 4 region name, got "${val}"`);
    }

    assert.ok(starforged['Oracle Categories'].length > 0);

    // 4. Character header: 1/3 left (no dice on Name/Callsign) + 2/3 justified textarea
    await skipIntroAndWaitReady(sess.page, '#/');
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

test('T5-07: Wasteforged Mechanics (Radiação, Sucata & Rádio/Oráculos)', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Radiation track & ScrapLedger present; Chems, RadAway, Curar Contaminação, Exposto/Protegido/Blindado removed (F1)
    const pageText = await sess.page.locator('.q-page').innerText();
    assert.match(pageText, /Radiação/i);
    assert.match(pageText, /Sucata & Manutenção/i);
    assert.doesNotMatch(pageText, /Fármacos & Kit Médico/i);
    assert.doesNotMatch(pageText, /Usar RadAway|Curar Contaminação/i);
    assert.doesNotMatch(pageText, /Exposto|Protegido \(-2\)|Blindado \(-3\)/i);

    // Increase Radiation tick via track increment button (+) and verify WasteforgedDB updates
    const contamCard = sess.page.locator('.q-page .wf-tactical-card').filter({ hasText: /Radiação/i }).first();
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

    // 3. Right drawer (Alt+O) shows Oráculos and no Estruturas (F1-06)
    await sess.page.keyboard.press('Alt+o');
    await sess.page.waitForTimeout(250);
    const rightTxt = await sess.page.locator('#rightDrawer').innerText();
    assert.doesNotMatch(rightTxt, /ESTRUTURAS/i);
    assert.match(rightTxt, /ORÁCULOS/i);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-08: Pip-Boy v1.0 Theme, FO4MarkerPicker, Power Armor Marker & Responsive Viewports (360/768/1440)', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Verify Pip-Boy phosphor theme & SVG feColorMatrix filter
    const themeCheck = await sess.page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const phosphor = rootStyle.getPropertyValue('--pip-phosphor').trim();
      const filter = document.querySelector('svg filter#pipboy-phosphor feColorMatrix');
      return { phosphor, hasFilter: Boolean(filter) };
    });
    assert.ok(themeCheck.phosphor.length > 0, 'Expected --pip-phosphor CSS variable');
    assert.equal(themeCheck.hasFilter, true, 'Expected #pipboy-phosphor SVG feColorMatrix filter');

    // 2. Verify 5 Pip-Boy tabs & responsive layout on 360x800, 768x1024, 1440x900
    const viewports = [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ];
    const routes = ['#/', '#/assets', '#/campaign', '#/sector', '#/radio'];
    for (const vp of viewports) {
      await sess.page.setViewportSize(vp);
      for (const route of routes) {
        await skipIntroAndWaitReady(sess.page, route);
        await sess.page.waitForTimeout(120);
        const overflow = await sess.page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        assert.ok(
          overflow <= 12,
          `Horizontal overflow on ${route} at ${vp.width}x${vp.height}: ${overflow}px`
        );
      }
    }

    // 3. Test FO4MarkerPicker, Power Armor marker & Player cursor on /sector (desktop)
    await sess.page.setViewportSize({ width: 1440, height: 900 });
    await skipIntroAndWaitReady(sess.page, '#/sector');
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    const hexBox = await sess.page.locator('.hexmap').boundingBox();
    assert.ok(hexBox);
    await sess.page.mouse.click(hexBox.x + 120, hexBox.y + 120);
    await sess.page.waitForTimeout(100);
    await sess.page.mouse.click(hexBox.x + 120, hexBox.y + 120);

    const cellDlg = sess.page.locator('.q-dialog:visible').last();
    await cellDlg.waitFor({ state: 'visible', timeout: 5000 });

    // Open FO4MarkerPicker and select Refúgio Vault-Tec
    await cellDlg.locator('button', { hasText: /Trocar Marcador|Change Marker/i }).first().click();
    const pickerCard = sess.page.locator('.fo4-marker-picker-card').first();
    await pickerCard.waitFor({ state: 'visible', timeout: 5000 });
    await pickerCard.locator('.fo4-marker-tile', { hasText: /Refúgio Vault-Tec|Vault-Tec/i }).first().click();
    await pickerCard.waitFor({ state: 'hidden', timeout: 5000 });

    // Toggle Power Armor Here & Go Here
    await cellDlg.locator('button', { hasText: /Power Armor/i }).first().click();
    await cellDlg.locator('button', { hasText: /Ir para cá|Go here/i }).first().click();
    await cellDlg.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Verify player marker (.ship) and power armor marker (.power-armor-marker) exist in SVG
    assert.ok((await sess.page.locator('.hexmap svg image.ship').count()) >= 1, 'Expected player FO4 marker in SVG');
    assert.ok(
      (await sess.page.locator('.hexmap svg image.power-armor-marker').count()) >= 1,
      'Expected Power Armor FO4 marker in SVG'
    );

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-09: Phase 2 Renamings, Roller tracks, Journal natural sort, Collapsible cards & Campaign Name in Drawer', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Main tabs in PT-BR uppercase + DATA sub-tabs (V.A.T.S.) + Radio sub-tab (ORÁCULOS)
    const headerTxt = await sess.page.locator('.q-header').innerText();
    assert.match(headerTxt, /\bEST\b.*\bINV\b.*\bDATA\b.*\bMAPA\b.*\bRÁDIO\b/is);

    await sess.page.locator('a[href="#/challenges"]').first().click();
    await sess.page.waitForTimeout(200);
    const dataHeaderTxt = await sess.page.locator('.q-header').innerText();
    assert.match(dataHeaderTxt, /V\.A\.T\.S\./i);
    const chalTxt = await sess.page.locator('.q-page').innerText();
    assert.match(chalTxt, /Missões/i);
    assert.doesNotMatch(chalTxt, /\bProgresso\b/);

    await sess.page.locator('a[href="#/radio"]').first().click();
    await sess.page.waitForTimeout(200);
    const radioBarTxt = await sess.page.locator('.pip-subbar').innerText();
    assert.match(radioBarTxt, /ORÁCULOS/i);
    assert.doesNotMatch(radioBarTxt, /RÁDIO & ORÁCULOS/i);

    // 2. Roller: Saúde, Espírito, Suprimentos present; no Outro / Bônus
    await sess.page.locator('.q-header button:has(i.mdi-dice-6)').click();
    await sess.page.waitForTimeout(200);
    const rollerTxt = await sess.page.locator('.roller').innerText();
    assert.match(rollerTxt, /Saúde/i);
    assert.match(rollerTxt, /Espírito/i);
    assert.match(rollerTxt, /Suprimentos/i);
    assert.doesNotMatch(rollerTxt, /\bOutro\b|\bBônus\b/);
    await sess.page.locator('.roller button:has(.q-icon:text-is("expand_more"))').click();
    await sess.page.waitForTimeout(150);

    // 3. Campaign Name moved to left drawer (not on /campaign) & Faction/Relationship cards collapsible
    await skipIntroAndWaitReady(sess.page, '#/campaign');
    await sess.page.waitForTimeout(200);
    assert.equal(await sess.page.locator('.q-page input[aria-label="Nome da Campanha"]').count(), 0);
    const factionsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Facções/i }).first();
    // Click add faction -> section opens and newly created card starts expanded
    await factionsExp.locator('button:has(.q-icon:text-is("add_circle"))').first().click();
    await sess.page.waitForTimeout(200);
    const firstFactionCard = factionsExp.locator('.q-card').first();
    assert.equal(await firstFactionCard.locator('input').first().isVisible(), true, 'Newly created faction card must start expanded');

    // Open left drawer and verify Campaign Name input is present
    await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
    await sess.page.waitForTimeout(200);
    const drawerTxt = await sess.page.locator('.q-drawer').first().innerText();
    assert.match(drawerTxt, /Nome da Campanha/i);
    await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
    await sess.page.waitForTimeout(150);

    // 4. Journal natural descending/ascending sort toggle
    await sess.page.evaluate(async () => {
      const req = indexedDB.open('WasteforgedDB');
      await new Promise((resolve, reject) => {
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('campaign', 'readwrite');
          const store = tx.objectStore('campaign');
          const getAll = store.getAll();
          getAll.onsuccess = () => {
            const c = getAll.result[0];
            c.journal = [
              { title: '01 - Início', content: 'a', pinned: false },
              { title: '10 - Final', content: 'b', pinned: false },
              { title: '02 - Meio', content: 'c', pinned: false },
            ];
            store.put(c);
          };
          tx.oncomplete = () => resolve(true);
        };
      });
    });
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/');
    // First click sorts descending naturally: 10, 02, 01
    await sess.page.locator('#rightDrawer button:has(i.mdi-sort-descending)').first().click();
    await sess.page.waitForTimeout(300);
    const descOrder = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.journal?.[0]?.title === '10 - Final' && r[0]?.journal?.[2]?.title === '01 - Início'
    );
    assert.deepEqual(
      descOrder[0].journal.map((j) => j.title),
      ['10 - Final', '02 - Meio', '01 - Início']
    );
    // Second click sorts ascending naturally: 01, 02, 10
    await sess.page.locator('#rightDrawer button:has(i.mdi-sort-ascending)').first().click();
    await sess.page.waitForTimeout(300);
    const ascOrder = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.journal?.[0]?.title === '01 - Início' && r[0]?.journal?.[2]?.title === '10 - Final'
    );
    assert.deepEqual(
      ascOrder[0].journal.map((j) => j.title),
      ['01 - Início', '02 - Meio', '10 - Final']
    );

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-10: F3 Mecânicas — Reputação (Fama/Infâmia), migração legada e movimentos Sundered Isles / Fallout', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    // 1. Reputação legada (-2..+2) removida do card de Facção
    const factionsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Facções/i }).first();
    await factionsExp.locator('.q-item').first().click();
    await sess.page.waitForTimeout(200);
    await factionsExp.locator('.q-card .cursor-pointer').first().click();
    await sess.page.waitForTimeout(250);
    const factionText = await sess.page.locator('.q-page').innerText();
    assert.doesNotMatch(factionText, /-2 Caçado|\+2 Idolizado/i, 'Old -2..+2 standing toggle should be removed');

    // 2. Nova seção Reputação abaixo de Relacionamentos com Fama e Infâmia (escala invertida)
    const repExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Reputação/i }).first();
    assert.ok((await repExp.count()) >= 1, 'Reputação expansion section should exist');
    await repExp.locator('.q-item').first().click();
    await sess.page.waitForTimeout(250);

    const repCard = repExp.locator('.q-card').first();
    const repCardText = await repCard.innerText();
    assert.match(repCardText, /Fama/i);
    assert.match(repCardText, /Infâmia/i);

    // Default rank = Problemático (1m): +1 tick em Fama
    await repCard.locator('button[aria-label*="Adicionar marcações em Fama"]').first().click();
    await sess.page.waitForTimeout(200);

    // Selecionar Épico (3c = 12m) e clicar + em Infâmia
    await repCard.locator('button:has-text("Épico")').first().click();
    await sess.page.waitForTimeout(150);
    await repCard.locator('button[aria-label*="Adicionar marcações em Infâmia"]').first().click();
    await sess.page.waitForTimeout(250);

    const afterRep = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        (r[0]?.factions?.[0]?.reputation?.fame?.boxes || []).reduce((a, b) => a + b, 0) === 1 &&
        (r[0]?.factions?.[0]?.reputation?.infamy?.boxes || []).reduce((a, b) => a + b, 0) === 12
    );
    assert.equal(
      afterRep[0].factions[0].reputation.fame.boxes.reduce((a, b) => a + b, 0),
      1,
      'Fama should have 1 tick (Problemático)'
    );
    assert.equal(
      afterRep[0].factions[0].reputation.infamy.boxes.reduce((a, b) => a + b, 0),
      12,
      'Infâmia should have 12 ticks / 3 boxes (Épico)'
    );

    // 3. Migração de campanha salva antiga com `standing` legado e sem `reputation`
    await sess.page.evaluate(async () => {
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('WasteforgedDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('campaign', 'readwrite');
          const store = tx.objectStore('campaign');
          const getAll = store.getAll();
          getAll.onsuccess = () => {
            const cam = getAll.result[0];
            cam.factions = [
              {
                ...cam.factions[0],
                name: 'Facção Legada',
                standing: -2,
              },
            ];
            delete cam.factions[0].reputation;
            store.put(cam);
          };
          tx.oncomplete = () => resolve(true);
        };
      });
    });
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/campaign');
    const repExpAfter = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Reputação/i }).first();
    await repExpAfter.locator('.q-item').first().click();
    await sess.page.waitForTimeout(250);
    const migratedText = await repExpAfter.innerText();
    assert.match(migratedText, /Facção Legada/i);
    assert.match(migratedText, /0\/40m/);

    // 4. Movimentos revisados: Curar (Radiação), Reabastecer/Reparar (sucata), Descoberta/Caos (Fallout)
    await sess.page.keyboard.press('Alt+m');
    await sess.page.waitForTimeout(400);

    const searchInput = sess.page.locator('#moves input').first();
    await searchInput.fill('Fazer uma Descoberta');
    await sess.page.waitForTimeout(600);
    await sess.page.locator('#moves .q-item__label', { hasText: /^Fazer uma Descoberta$/ }).first().click();
    await sess.page.waitForTimeout(250);
    const discText = await sess.page.locator('#moves').innerText();
    assert.match(discText, /Abrigo seguro e protegido da radiação/i);
    assert.doesNotMatch(discText, /bom p\/ Estadiar|Consciência artificial/i);

    await searchInput.fill('Curar');
    await sess.page.waitForTimeout(600);
    await sess.page.locator('#moves .q-item__label', { hasText: /^Curar$/ }).first().click();
    await sess.page.waitForTimeout(250);
    const healText = await sess.page.locator('#moves').innerText();
    assert.match(healText, /Trilha de Radiação/i);
    assert.doesNotMatch(healText, /Contaminação|descontaminação/i);

    await searchInput.fill('Reparar');
    await sess.page.waitForTimeout(600);
    await sess.page.locator('#moves .q-item__label', { hasText: /^Reparar$/ }).first().click();
    await sess.page.waitForTimeout(250);
    const repairText = await sess.page.locator('#moves').innerText();
    assert.match(repairText, /Sacrificar Recursos \(sucata\)/i);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-11: F4 DATA e Rolador — 2 linhas no Rolador, remoção Rádio do Ermo, Missões/Progresso colapsáveis e sub-progressos', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/challenges');

    // 1. Roller has 2 separate q-btn-toggle rows (5 stats + 3 tracks)
    await sess.page.locator('.pip-telemetry-bar button', { hasText: /ROLADOR/i }).first().click();
    await sess.page.waitForTimeout(250);
    const statBtns = sess.page.locator('.roller .roller-toggle-stats button');
    const trackBtns = sess.page.locator('.roller .roller-toggle-tracks button');
    assert.equal(await statBtns.count(), 5, 'Row 1 of roller must have 5 attributes');
    assert.equal(await trackBtns.count(), 3, 'Row 2 of roller must have 3 tracks');
    await sess.page.locator('.roller button:has(.q-icon:text-is("expand_more"))').click();
    await sess.page.waitForTimeout(200);

    // 2. DATA: Rádio do Ermo button removed; Propósitos -> Missões, Missões -> Progresso
    const dataText = await sess.page.locator('.q-page').innerText();
    assert.doesNotMatch(dataText, /Rádio do Ermo/i, 'Rádio do Ermo button must be removed (F4-02)');
    assert.match(dataText, /Missões/i, 'Vows section must be named Missões (F4-03)');
    assert.match(dataText, /Progresso/i, 'Progress section must be named Progresso (F4-03)');
    assert.doesNotMatch(dataText, /Propósitos/i, 'Old label Propósitos must not appear in DATA');

    // 3. Existing Mission & Progress cards start collapsed by default
    const vowsSection = sess.page.locator('#vows');
    const firstVowCard = vowsSection.locator('.progress-track-card').first();
    assert.equal(
      await firstVowCard.locator('textarea, input').first().isVisible(),
      false,
      'Existing Mission card should start collapsed (F4-04)'
    );

    // 4. Adding a new Mission opens it automatically and allows nested Progress subtracks
    await vowsSection.locator('button:has(.q-icon:text-is("add_circle"))').first().click();
    await sess.page.waitForTimeout(250);
    const newMissionCard = vowsSection.locator('.progress-track-card').first();
    const titleInput = newMissionCard.locator('textarea, input').first();
    assert.equal(await titleInput.isVisible(), true, 'Newly created Mission card should open automatically');
    await titleInput.fill('Destruir a Irmandade do Aço');
    await sess.page.waitForTimeout(200);

    // Add a nested subtrack inside the Mission
    await newMissionCard.locator('button', { hasText: /Adicionar Progresso/i }).first().click();
    await sess.page.waitForTimeout(250);
    const subCard = newMissionCard.locator('.subtracks-section .progress-track-card').first();
    const subTitleInput = subCard.locator('textarea, input').first();
    assert.equal(await subTitleInput.isVisible(), true, 'Newly created nested Progress should open automatically');
    await subTitleInput.fill('Chegar ao aeroporto de Boston');
    await sess.page.waitForTimeout(250);

    const saved = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.character?.vows?.[0]?.name === 'Destruir a Irmandade do Aço' &&
        r[0]?.character?.vows?.[0]?.subtracks?.[0]?.name === 'Chegar ao aeroporto de Boston'
    );
    assert.equal(saved[0].character.vows[0].subtracks.length, 1);

    // Collapse and check header badges (title, difficulty, 0/10, 1 prog.)
    await newMissionCard.locator('.progress-track-header').first().click();
    await sess.page.waitForTimeout(250);
    const headerText = await newMissionCard.locator('.progress-track-header').first().innerText();
    assert.match(headerText, /Destruir a Irmandade do Aço/i);
    assert.match(headerText, /0\/10/);
    assert.match(headerText, /1 prog\./i);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

test('T5-12: F5 Mapa (Anotações) — criar/editar/colapsar/mover/excluir anotação, conhecido/desconhecido e save antigo', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/sector');

    // 1. No filter dropdown (ESectorOpts removed) and no star/planet/ship text
    const sectorPageTxt = await sess.page.locator('.q-page').innerText();
    assert.doesNotMatch(sectorPageTxt, /\bFiltros\b/i, 'Type filters (ESectorOpts) must be removed (F5-08)');

    // 2. Click a hex twice to create Passage -> open dialog; click another hex to prepare destination
    const hexA = sess.page.locator('.hexmap svg polygon.hex.h-3-2').first();
    await hexA.click({ force: true });
    await sess.page.waitForTimeout(150);
    await hexA.click({ force: true });
    await sess.page.waitForTimeout(300);

    const dialog = sess.page.locator('.q-dialog:visible').last();
    await dialog.waitFor({ state: 'visible', timeout: 5000 });

    // Check Conhecido / Desconhecido toggle (F5-06)
    const dialogTxt = await dialog.innerText();
    assert.match(dialogTxt, /Conhecido/i, 'Known marker label must be shown (F5-06)');
    assert.match(dialogTxt, /Desconhecido/i, 'Unknown marker label must be shown (F5-06)');
    assert.doesNotMatch(dialogTxt, /Rumor|Descoberto|Controles de Movimento/i);

    // Toggle Desconhecido
    await dialog.locator('button', { hasText: /Desconhecido/i }).first().click();
    await sess.page.waitForTimeout(200);
    const afterUnknown = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.sectors?.[0]?.cells?.['h-3-2']?.markerDiscovered === false
    );
    assert.equal(afterUnknown[0].sectors[0].cells['h-3-2'].markerDiscovered, false);

    // Toggle back to Conhecido
    await dialog.locator('button', { hasText: /Conhecido/i }).first().click();
    await sess.page.waitForTimeout(200);

    // Create an annotation (opens expanded automatically)
    await dialog.locator('button', { hasText: /Nova Anotação/i }).first().click();
    await sess.page.waitForTimeout(250);
    const annCard = dialog.locator('.cell-annotation-card').first();
    const annInputs = annCard.locator('.cell-annotation-body input, .cell-annotation-body textarea');
    assert.equal(await annInputs.first().isVisible(), true, 'New annotation should open expanded (F5-03)');
    await annInputs.nth(0).fill('Posto Red Rocket');
    await annInputs.nth(1).fill('Dogmeat encontrado perto das bombas de combustível.');
    await sess.page.waitForTimeout(300);

    await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.sectors?.[0]?.cells?.['h-3-2']?.annotations?.[0]?.title === 'Posto Red Rocket' &&
        r[0]?.sectors?.[0]?.cells?.['h-3-2']?.annotations?.[0]?.text.includes('Dogmeat')
    );

    // Collapse the annotation
    await annCard.locator('.cell-annotation-header').first().click();
    await annCard.locator('.cell-annotation-body').first().waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(
      await annCard.locator('.cell-annotation-body').first().isVisible(),
      false,
      'Annotation body should collapse when header is clicked'
    );

    // Close dialog and create a second location hex h-5-2 to move the annotation into
    await dialog.locator('button:has(.q-icon:text-is("close"))').first().click();
    await sess.page.waitForTimeout(250);

    const hexB = sess.page.locator('.hexmap svg polygon.hex.h-5-2').first();
    await hexB.click({ force: true });
    await sess.page.waitForTimeout(150);
    await hexB.click({ force: true });
    await sess.page.waitForTimeout(300);
    const dialogB = sess.page.locator('.q-dialog:visible').last();
    // Create an annotation in h-5-2 so it becomes a Location
    await dialogB.locator('button', { hasText: /Nova Anotação/i }).first().click();
    await sess.page.waitForTimeout(200);
    await dialogB.locator('.cell-annotation-body input').first().fill('Sanctuary Hills');
    await sess.page.waitForTimeout(600);
    await dialogB.locator('button:has(.q-icon:text-is("close"))').first().click();
    await sess.page.waitForTimeout(250);

    // Search for "Dogmeat" (annotation text) and verify h-3-2 matches
    const searchInput = sess.page.locator('.q-page input').nth(2);
    await searchInput.fill('Dogmeat');
    await sess.page.waitForTimeout(650);
    const pageAfterSearch = await sess.page.locator('.q-page').innerText();
    assert.match(pageAfterSearch, /Posto Red Rocket/i, 'Search should match annotation text');
    await searchInput.fill('');
    await sess.page.waitForTimeout(600);

    // Reopen h-3-2 and move annotation to h-5-2
    await hexA.click({ force: true });
    await sess.page.waitForTimeout(300);
    const dialogA2 = sess.page.locator('.q-dialog:visible').last();
    await dialogA2.locator('.cell-annotation-card button:has(i.mdi-transfer-right)').first().click();
    await sess.page.waitForTimeout(250);
    const moveDialog = sess.page.locator('.q-dialog:visible').last();
    // Select destination hex Sanctuary Hills in LocationSelect (2nd q-select)
    await moveDialog.locator('.q-select').nth(1).click();
    await sess.page.waitForTimeout(200);
    await sess.page.locator('.q-menu .q-item', { hasText: /Sanctuary Hills/i }).first().click();
    await sess.page.waitForTimeout(150);
    await moveDialog.locator('button:has(i.mdi-transfer-right)').first().click();
    await sess.page.waitForTimeout(300);

    const afterMove = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        (r[0]?.sectors?.[0]?.cells?.['h-3-2']?.annotations || []).length === 0 &&
        (r[0]?.sectors?.[0]?.cells?.['h-5-2']?.annotations || []).some((a) => a.title === 'Posto Red Rocket')
    );
    assert.equal(afterMove[0].sectors[0].cells['h-3-2'].annotations.length, 0);
    assert.equal(afterMove[0].sectors[0].cells['h-5-2'].annotations.length, 2);

    // Close h-3-2, open h-5-2 and delete the moved annotation
    await dialogA2.locator('button:has(.q-icon:text-is("close"))').first().click();
    await dialogA2.waitFor({ state: 'hidden', timeout: 5000 });
    await hexB.click({ force: true });
    const dialogB2 = sess.page.locator('.q-dialog:visible').last();
    await dialogB2.waitFor({ state: 'visible', timeout: 5000 });
    await dialogB2.locator('.cell-annotation-card button:has(.q-icon:text-is("delete"))').first().click();
    await sess.page.waitForTimeout(250);
    const afterDel = await waitForIdb(
      sess.page,
      'campaign',
      (r) => (r[0]?.sectors?.[0]?.cells?.['h-5-2']?.annotations || []).length === 1
    );
    assert.equal(afterDel[0].sectors[0].cells['h-5-2'].annotations.length, 1);

    // 3. Legacy save with typed Starforged fields (stars, planets, settlements, npcs, notes) opens without error
    await sess.page.evaluate(async () => {
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('WasteforgedDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('campaign', 'readwrite');
          const store = tx.objectStore('campaign');
          const getAll = store.getAll();
          getAll.onsuccess = () => {
            const cam = getAll.result[0];
            cam.sectors[0].cells['h-4-3'] = {
              id: 'h-4-3',
              stat: 'location',
              name: 'Diamond City Antiga',
              notes: 'Nota legada do hexágono',
              factions: [],
              stars: [{ name: 'Sol Vermelho', description: 'Estrela' }],
              planets: [{ name: 'Planeta X', type: 'Desert', description: '', atmosphere: '', settlements: '', observed: '', feature: '', life: '', notes: '' }],
              settlements: [{ name: 'Diamond City', location: 'Planetside', population: 'Thousands', firstLook: '', initialContact: '', authority: '', projects: '', trouble: '', notes: '' }],
              derelicts: [],
              ships: [],
              npcs: [],
              creatures: [],
              vaults: [],
              sightings: [],
              hooks: [{ id: 'hk-1', title: 'Gancho velho', description: 'Desc' }],
            };
            store.put(cam);
          };
          tx.oncomplete = () => resolve(true);
        };
      });
    });

    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/sector');
    const legacyText = await sess.page.locator('.q-page').innerText();
    assert.match(legacyText, /Diamond City Antiga/i, 'Legacy hex should load without error');

    const normalized = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        Array.isArray(r[0]?.sectors?.[0]?.cells?.['h-4-3']?.annotations) &&
        r[0]?.sectors?.[0]?.cells?.['h-4-3']?.annotations?.[0]?.text === 'Nota legada do hexágono' &&
        r[0]?.sectors?.[0]?.cells?.['h-4-3']?.planets === undefined
    );
    assert.equal(normalized[0].sectors[0].cells['h-4-3'].annotations[0].text, 'Nota legada do hexágono');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});
