import assert from 'node:assert/strict';
import path from 'node:path';
import test, { after } from 'node:test';

import { STARGAZER_SPA_DIR, assertFileExists } from '../helpers/paths.mjs';
import { startSpaServer } from '../helpers/spa-server.mjs';
import {
  assertNoConsoleOrPageErrors,
  launchBrowser,
  openIsolatedPage,
  readIdbStore,
  seedIdb,
  skipIntroAndWaitReady,
  switchLocale,
} from '../helpers/browser.mjs';
import { loadDataforgedEsm } from '../helpers/dataforged-loader.mjs';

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

async function readDownloadText(download) {
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

function buildPreI18nLegacyCampaign() {
  return {
    id: 'legacy-solo-1',
    name: 'Legacy Solo Frontier',
    character: {
      name: 'Dax Mercer',
      pronouns: 'they/them',
      callsign: 'Nomad',
      characteristics: 'Scarred cybernetic arm',
      location: 'h-1-1',
      stats: { edge: 2, heart: 1, iron: 3, shadow: 1, wits: 2 },
      tracks: {
        health: { value: 4, max: 5, min: 0 },
        spirit: { value: 5, max: 5, min: 0 },
        supply: { value: 3, max: 5, min: 0 },
        momentum: { value: 5, max: 9, min: -6, reset: 1 },
      },
      impacts: {
        Misfortunes: [
          { name: 'Wounded', marked: true },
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
      },
      legacies: {
        quests: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
        bonds: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
        discoveries: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
      },
      vows: [{ name: 'Deliver the Relic', difficulty: 2, boxes: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0], clocks: [] }],
      clocks: [],
      gear: 'Plasma cutter',
      assets: [],
    },
    progressTracks: [{ name: 'Survive the Drift', difficulty: 1, boxes: Array(10).fill(0), clocks: [] }],
    journal: [{ title: 'Log Legado', content: '<p>Legacy sector patrol complete.</p>', pinned: true }],
    truths: { cataclysm: 'The sun burned out.' },
    sectors: [
      {
        name: 'Ash Reach',
        region: 'Terminus',
        control: 'Iron Syndicate',
        notes: 'Legacy sector',
        cells: {
          'h-1-1': {
            id: 'h-1-1',
            stat: 'location',
            name: 'Dust Station',
            factions: [],
            notes: '',
            stars: [],
            planets: [
              {
                type: 'Desert',
                name: 'Aridia',
                description: 'Dry dunes',
                atmosphere: 'Thin',
                settlements: 'Few',
                observed: 'Dust storms',
                feature: 'Canyons',
                life: 'None',
                notes: '',
              },
            ],
            settlements: [
              {
                name: 'Dust Station',
                location: 'Orbital',
                population: 'Hundreds',
                firstLook: 'Rusting hull',
                initialContact: 'Cautious',
                authority: 'Corrupt',
                projects: 'Refueling',
                trouble: 'Raiders',
                notes: '',
              },
            ],
            derelicts: [],
            ships: [
              {
                name: 'Vanguard',
                class: 'Frigate',
                fleet: 'None',
                initialContact: 'Wary',
                firstLook: 'Armored',
                mission: 'Patrol',
                notes: '',
                // Deliberately omit `factionId` to simulate pre-factionId legacy save
              },
            ],
            npcs: [],
            creatures: [],
            vaults: [],
            sightings: [],
          },
        },
      },
    ],
    factions: [],
  };
}

// T4-01
test('T4-01: Nova Campanha Solo em PT-BR (Sessão Zero Completa)', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const cmdShipName = starforgedPtBr['Asset Types'][0].Assets[0].Name;
  const pathType = starforgedPtBr['Asset Types'].find((t) => t.$id.endsWith('/Path'));
  assert.ok(pathType && pathType.Assets.length >= 2);
  const path1Name = pathType.Assets[0].Name;
  const path2Name = pathType.Assets[1].Name;

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. /campaign: Campaign name, Faction, 3 Wasteforged Setting Truths (including Subtable)
    await sess.page.locator('a[href="#/campaign"]').click();
    await sess.page.locator('.q-page input').first().waitFor({ state: 'visible', timeout: 5000 });

    const campaignNameInput = sess.page.locator('.q-page input').first();
    await campaignNameInput.fill('Crônicas da Fenda Carmesim');

    const factionsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Facções|Factions/i }).first();
    const factionsContent = await ensureExpansionOpen(factionsExp);
    await factionsContent.locator('input').nth(0).fill('Pacto de Ferro');
    await factionsContent.locator('input').nth(1).fill('Dominion');

    // Expand Truths accordion & Truth 02 (with Subtable) + 01 + 05
    const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i }).first();
    await ensureExpansionOpen(truthsExp);
    const truth2 = sess.page.locator('[id="Wasteforged/Setting_Truths/02_o_que_aconteceu"]');
    await truth2.waitFor({ state: 'visible', timeout: 5000 });
    await selectQuasarOption(sess.page, truth2.locator('.q-select').first(), /Guerra Total e Nuclear/i);
    await truth2.locator('.q-select').nth(1).waitFor({ state: 'visible', timeout: 5000 });
    await truth2.locator('button:has(i.mdi-dice-6)').nth(1).click();

    await sess.page.locator('[id="Wasteforged/Setting_Truths/01_como_era_antes"] button:has(i.mdi-dice-6)').first().click();
    await sess.page.locator('[id="Wasteforged/Setting_Truths/05_tecnologia"] button:has(i.mdi-dice-6)').first().click();
    await sess.page.waitForTimeout(700);

    // 2. /: Character Name, Pronouns, Callsign, Stats (3,2,2,1,1), Starship + 2 assets
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.locator('#top').waitFor({ state: 'visible', timeout: 5000 });

    await sess.page.locator('#top input').nth(0).fill('Alden Korr');
    await sess.page.locator('#top input').nth(1).fill('Corvo');
    await sess.page.locator('#top input').nth(2).fill('ele/dele');
    await sess.page.locator('#top textarea').nth(0).fill('Cicatriz facial');

    const statInputs = sess.page.locator('.q-page .q-col-gutter-xs input[type="number"]');
    assert.equal(await statInputs.count(), 5, 'Expected 5 character stat inputs');
    const statValues = ['3', '2', '2', '1', '1'];
    for (let i = 0; i < 5; i++) {
      await statInputs.nth(i).fill(statValues[i]);
    }

    // Add 3 assets: toggle OFF Somente Recomendados so all SF Paths also appear cleanly
    await sess.page.locator('a[href="#/assets"]').click();
    await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const assetDlg = sess.page.locator('.q-dialog:visible').last();
    await assetDlg.waitFor({ state: 'visible', timeout: 5000 });

    await assetDlg.locator('.q-drawer .q-toggle').first().click();
    await sess.page.waitForTimeout(150);
    const catSelect = assetDlg.locator('.q-drawer .q-select').first();
    await selectQuasarOption(sess.page, catSelect, /^(all|todos|todas)$/i, 0);

    for (const aName of [cmdShipName, path1Name, path2Name]) {
      const filterInput = assetDlg.locator('.q-toolbar input').first();
      await filterInput.fill(aName);
      await sess.page.waitForTimeout(150);
      await assetDlg.locator('.q-drawer .q-item', { hasText: aName }).first().click();
      await assetDlg.locator('.q-page button.q-btn--outline').last().click();
    }
    await assetDlg.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();
    await assetDlg.waitFor({ state: 'hidden', timeout: 5000 });

    // Mark starting ability on first asset (Command Vehicle section auto-opened) if unmarked
    const firstHex = sess.page.locator('.q-page .q-card').first().locator('.hexbox').first();
    const isChecked = await firstHex.locator('polygon.checked').count();
    if (isChecked === 0) {
      await firstHex.click();
    }

    // 3. /challenges: Rename starting Vow (Formidable) & add Threat Clock
    await sess.page.locator('a[href="#/challenges"]').click();
    await sess.page.locator('#vows').waitFor({ state: 'visible', timeout: 5000 });
    await ensureExpansionOpen(sess.page.locator('#vows'));
    const vowTrack = sess.page.locator('#vows .card-bg').first();
    await vowTrack.locator('textarea, input').first().fill('Encontrar a Frota Perdida');
    await vowTrack.locator('.q-btn-toggle button').nth(2).click(); // Formidable (3)

    await sess.page.locator('#clocks button:has(.q-icon:text-is("add_circle"))').click();
    const clockNameInput = sess.page.locator('#clocks .q-expansion-item__content input').first();
    await clockNameInput.fill('Cerco da Frota');

    // Wait for debounced IndexedDB persistence
    await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.name === 'Crônicas da Fenda Carmesim' &&
        r[0]?.character?.name === 'Alden Korr' &&
        r[0]?.character?.assets?.length === 3 &&
        r[0]?.character?.vows?.[0]?.name === 'Encontrar a Frota Perdida' &&
        r[0]?.character?.clocks?.[0]?.name === 'Cerco da Frota'
    );
    await waitForIdb(sess.page, 'config', (r) => r[0]?.locale === 'pt-BR');

    // 4. Reload and assert full PT-BR persistence & zero English tab leaks
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/');

    const tabsText = await sess.page.locator('.q-header .q-tabs').innerText();
    assert.ok(!/\b(Campaign|Challenges|Sector)\b/i.test(tabsText), `English tab leaked after reload: ${tabsText}`);
    assert.equal((await sess.page.locator('a[href="#/"]').textContent()).trim(), 'Alden Korr');

    const persisted = await readIdbStore(sess.page, 'campaign');
    const c = persisted[0];
    assert.equal(c.name, 'Crônicas da Fenda Carmesim');
    assert.equal(c.factions[0].name, 'Pacto de Ferro');
    assert.ok(
      c.truths['Wasteforged/Setting_Truths/01_como_era_antes'] &&
        c.truths['Wasteforged/Setting_Truths/02_o_que_aconteceu'] &&
        c.truths['Wasteforged/Setting_Truths/05_tecnologia']
    );
    assert.deepEqual(c.character.stats, { edge: 3, heart: 2, iron: 2, shadow: 1, wits: 1 });
    assert.equal(c.character.assets.length, 3);
    assert.equal(c.character.vows[0].name, 'Encontrar a Frota Perdida');
    assert.equal(c.character.vows[0].difficulty, 3);
    assert.equal(c.character.clocks[0].name, 'Cerco da Frota');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-02
test('T4-02: Exploração de Setor & Geração Procedural via Oráculos em PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });

    // 1. Rename Sector and set Region = Expanse (Zona Zero)
    const sectorNameInput = sess.page.locator('.q-page .q-input').nth(1).locator('input');
    await sectorNameInput.fill('Setor Nebulosa');
    const regionSelect = sess.page.locator('.q-page .q-select').nth(1);
    await selectQuasarOption(sess.page, regionSelect, /zona zero|expanse|expans[ãa]o/i, 2);

    // 2. Click hex h-2-2 twice -> location -> Go here
    await clickHexCenter(sess.page, 'h-2-2');
    await clickHexCenter(sess.page, 'h-2-2');
    const cellDialog = sess.page.locator('.q-dialog:visible').last();
    await cellDialog.waitFor({ state: 'visible', timeout: 5000 });
    await selectQuasarOption(sess.page, cellDialog.locator('.q-select').first(), /^(location|local|localiza[çc][ãa]o)$/i, 2);
    await cellDialog.locator('button.q-btn--outline').first().click(); // Go here
    await cellDialog.locator('button:has(.q-icon:text-is("close"))').first().click();
    await cellDialog.waitFor({ state: 'hidden', timeout: 5000 });

    // 3. Right Drawer -> Oracles -> Planet (Vital), Settlement, Character (NPC)
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#oracles'));

    const planetContent = await ensureExpansionOpen(
      sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Biomas & Terreno|Planet/i }) })
        .first()
    );
    await selectQuasarOption(sess.page, planetContent.locator('.q-select').nth(1), /vital/i, 10);
    await planetContent.locator('button:has(i.mdi-dice-multiple)').click();
    await sess.page.waitForTimeout(200);
    await selectQuasarOption(sess.page, planetContent.locator('.q-select').nth(1), /vital/i, 10);
    await planetContent.locator('button:has(i.mdi-dice-6)').nth(1).click();
    await sess.page.waitForTimeout(150);
    const planetName = (await planetContent.locator('input[type="text"]').first().inputValue()).trim();
    assert.ok(planetName.length > 0);
    await selectQuasarOption(sess.page, planetContent.locator('.q-select').last(), /h-2-2/i, 0);
    await planetContent.locator('button:has(.q-icon:text-is("save"))').click();

    const settContent = await ensureExpansionOpen(
      sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Enclaves|Settlement/i }) })
        .first()
    );
    await settContent.locator('button:has(i.mdi-dice-multiple)').click();
    await sess.page.waitForTimeout(150);
    await selectQuasarOption(sess.page, settContent.locator('.q-select').last(), /h-2-2/i, 0);
    await settContent.locator('button:has(.q-icon:text-is("save"))').click();

    const npcContent = await ensureExpansionOpen(
      sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Personagens|Character/i }) })
        .first()
    );
    await npcContent.locator('button:has(i.mdi-dice-multiple)').click();
    await sess.page.waitForTimeout(150);
    await selectQuasarOption(sess.page, npcContent.locator('.q-select').last(), /h-2-2/i, 0);
    await npcContent.locator('button:has(.q-icon:text-is("save"))').click();

    // Verify player ship & planet icon on HexMap
    await sess.page.locator('.hexmap svg image.ship').first().waitFor({ state: 'visible', timeout: 5000 });
    await sess.page.locator('.hexmap svg image.icon').first().waitFor({ state: 'visible', timeout: 5000 });

    // 4. Filter by biomas/planets & search by planet name
    const filtersSelect = sess.page.locator('.q-page .q-select').nth(2);
    await selectQuasarOption(sess.page, filtersSelect, /bioma|planet|planeta/i, 1);
    await sess.page.keyboard.press('Escape');
    const searchInput = sess.page.locator('.q-page .q-input').nth(2).locator('input');
    await searchInput.fill(planetName);
    await sess.page.waitForTimeout(650);

    assert.ok((await sess.page.locator('.q-page').first().innerText()).includes(planetName));

    // Verify canonical English enums in StargazerDB
    const rows = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.sectors?.[0]?.region === 'Expanse' &&
        r[0]?.sectors?.[0]?.cells?.['h-2-2']?.planets?.length === 1 &&
        r[0]?.sectors?.[0]?.cells?.['h-2-2']?.settlements?.length === 1 &&
        r[0]?.sectors?.[0]?.cells?.['h-2-2']?.npcs?.length === 1
    );
    const sector = rows[0].sectors[0];
    assert.equal(sector.region, 'Expanse');
    assert.equal(sector.cells['h-2-2'].stat, 'location');
    assert.equal(sector.cells['h-2-2'].planets[0].type, 'Vital');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-03
test('T4-03: Cena de Ação, Rolagem de Dados, Queima de Ímpeto & Diário em PT-BR', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const faceDanger = starforgedPtBr['Move Categories']
    .flatMap((c) => c.Moves)
    .find((m) => m.$id === 'Starforged/Moves/Adventure/Face_Danger');
  assert.ok(faceDanger);

  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Set Wits=2
    const statInputs = sess.page.locator('.q-page .q-col-gutter-xs input[type="number"]');
    await statInputs.nth(4).fill('2');

    // 2. Open Moves drawer, search Face Danger in PT-BR, expand it
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#moves'));
    await sess.page.locator('#moves input').first().fill(faceDanger.Name);
    await sess.page.waitForTimeout(650);
    const moveCard = sess.page
      .locator('#moves .q-expansion-item')
      .filter({ has: sess.page.locator('.move-header', { hasText: faceDanger.Name }) })
      .first();
    await ensureExpansionOpen(moveCard);

    // 3. Open Roller, increment Momentum to 8, select Wits, set Adds=1, Roll +Attribute
    await sess.page.locator('.q-header button:has(i.mdi-dice-6)').first().click();
    const roller = sess.page.locator('.roller .q-card, .q-dialog:has(button:has(.q-icon:text-is("expand_more"))) .q-card').last();
    await roller.waitFor({ state: 'visible', timeout: 5000 });

    const mIncBtn = roller.locator('button:has(.q-icon:text-is("add"))').first();
    for (let i = 0; i < 6; i++) {
      await mIncBtn.click();
    }
    await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.tracks?.momentum?.value === 8);

    // Select Wits (5th option in roller q-btn-toggle) and Adds=1
    await roller.locator('.q-btn-toggle button').nth(4).click();
    await roller.locator('input[type="number"]').nth(1).fill('1');

    const rollAttrBtn = roller.locator('button:has(i.mdi-dice-6):has(img)').first();
    const burnBtn = roller.locator('button:has(i.mdi-fire)').first();

    let burned = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      await rollAttrBtn.click();
      await sess.page.waitForTimeout(100);
      await burnBtn.click();
      await sess.page.waitForTimeout(100);
      if ((await burnBtn.innerText()).trim() === '2') {
        burned = true;
        break;
      }
    }
    assert.ok(burned, 'Expected Burn Momentum to reset Momentum from 8 to 2 on a non-Strong Hit roll');

    // Save roll result to Journal
    await roller.locator('button:has(.q-icon:text-is("save"))').first().click();
    await waitForIdb(sess.page, 'campaign', (r) => (r[0]?.journal?.[0]?.content || '').includes('actionroll'));

    // 4. Edit Journal entry 0 title/content and pin it
    await sess.page.locator('#journal').scrollIntoViewIfNeeded().catch(() => {});
    const journalInput = sess.page.locator('#rightDrawer .q-expansion-item:has(.q-editor) input').first();
    await journalInput.fill('Emboscada no Cinturão');
    const editor = sess.page.locator('#rightDrawer .q-editor__content').first();
    await editor.click();
    await sess.page.keyboard.type(' Nave danificada.');
    await sess.page.locator('#rightDrawer button:has(i.mdi-pin-off)').first().click();

    await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.journal?.[0]?.title === 'Emboscada no Cinturão' &&
        r[0]?.journal?.[0]?.pinned === true &&
        r[0]?.journal?.[0]?.content?.includes('Nave danificada.')
    );

    // 5. Export Journal HTML
    const leftDrawer = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    const [dl] = await Promise.all([
      sess.page.waitForEvent('download'),
      leftDrawer.locator('.q-item').filter({ has: sess.page.locator('.q-icon:text-is("download")') }).nth(3).click(),
    ]);
    const html = await readDownloadText(dl);
    assert.ok(html.includes('Emboscada no Cinturão'), 'Exported HTML must include journal title');
    assert.ok(html.includes('Nave danificada.'), 'Exported HTML must include journal content');
    assert.ok(html.includes('actionroll'), 'Exported HTML must include saved roll entry');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-04
test('T4-04: Verdades Vivas, Indicador Dia/Noite, Sobrevivência e Persistência Entre Rotas', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/campaign');

    // Select a Living Truths preset activating Night Predators + Persistent Hazard
    const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i }).first();
    await ensureExpansionOpen(truthsExp);
    await sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i }).locator('button.q-btn--outline').first().click();
    await sess.page.waitForTimeout(300);

    // Character customization + Impact mark + Vow progress + Combat move visibility across routes
    await sess.page.locator('a[href="#/"]').click();
    await sess.page.locator('#top input').first().fill('Soren Vale');
    const impactsRow = sess.page.locator('#impacts').locator('..');
    const firstImpact = impactsRow.locator('.q-checkbox').first();
    await firstImpact.click();
    const ptImpactLabel = (await firstImpact.innerText()).trim();
    assert.notEqual(ptImpactLabel, 'Wounded');

    await sess.page.locator('a[href="#/challenges"]').click();
    await ensureExpansionOpen(sess.page.locator('#vows'));
    const vowTrack = sess.page.locator('#vows .card-bg').first();
    await vowTrack.locator('textarea, input').first().fill('Proteger o Enclave');
    await vowTrack.locator('.row.justify-evenly button').first().click();
    await sess.page.waitForTimeout(1300);

    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#moves'));
    assert.match(await sess.page.locator('#moves').innerText(), /Suportar Contaminação|Entrar em Combate/i);

    const persisted = await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        r[0]?.character?.name === 'Soren Vale' &&
        r[0]?.character?.impacts?.Misfortunes?.[0]?.marked === true &&
        r[0]?.character?.vows?.[0]?.name === 'Proteger o Enclave'
    );
    assert.equal(persisted[0].character.vows[0].name, 'Proteger o Enclave');

    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/');
    assert.equal(await sess.page.locator('#top input').first().inputValue(), 'Soren Vale');
    assert.equal(await sess.page.locator('#impacts').locator('..').locator('.q-checkbox').first().getAttribute('aria-checked'), 'true');

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-05
test('T4-05: Ciclo de Relógio (Ask the Oracle) & Conclusão de Juramento (Progress Roll)', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/challenges');

    await ensureExpansionOpen(sess.page.locator('#vows'));
    const vowTrack = sess.page.locator('#vows .card-bg').first();
    await vowTrack.locator('textarea, input').first().fill('Juramento da Estrela');
    await vowTrack.locator('.q-btn-toggle button').nth(1).click(); // Dangerous (2 boxes per Mark)

    // Mark 4 times -> 8 filled boxes
    const markBtn = vowTrack.locator('.row.justify-evenly button').first();
    for (let i = 0; i < 4; i++) {
      await markBtn.click();
      await sess.page.waitForTimeout(950);
    }
    await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.character?.vows?.[0]?.boxes?.filter((b) => b === 4).length === 8
    );

    // Link 4-segment Clock (Almost Certain) and roll until complete (4/4)
    await vowTrack.locator('button:has(.q-icon[class*="mdi-clock-time-two"])').click();
    await selectQuasarOption(sess.page, vowTrack.locator('.q-select').first(), /^(new|novo)$/i, 0);
    await vowTrack.locator('button:has(.q-icon:text-is("add_circle"))').click();

    const linkedClock = vowTrack.locator('.row:has(> .col-shrink > .clock-outline)').first();
    await linkedClock.locator('input').first().fill('Presságio');
    await selectQuasarOption(sess.page, linkedClock.locator('.q-select').nth(1), /almost certain|quase cert/i, 0);

    const clockRollBtn = linkedClock.locator('button:has(i.mdi-dice-6)').first();
    let clockCompleted = false;
    for (let i = 0; i < 25; i++) {
      await clockRollBtn.click();
      await sess.page.waitForTimeout(120);
      if ((await linkedClock.locator('.clock-outline i.mdi-numeric-0').count()) > 0) {
        clockCompleted = true;
        break;
      }
    }
    if (!clockCompleted) {
      await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.clocks?.[0]?.complete === true, 3000);
      const curr = await readIdbStore(sess.page, 'campaign');
      clockCompleted = curr[0]?.character?.clocks?.[0]?.complete === true;
    }
    assert.ok(clockCompleted, 'Expected linked 4-segment Clock to reach completion');

    // Progress Roll on Vow
    await vowTrack.locator('.row.justify-evenly button:has(i.mdi-dice-6)').first().click();

    const afterProgressRows = await waitForIdb(
      sess.page,
      'campaign',
      (r) => {
        const jc = r[0]?.journal?.[0]?.content || '';
        return jc.includes('clock') && jc.includes('progressroll');
      }
    );
    const jContent = afterProgressRows[0].journal[0].content;
    assert.ok(jContent.includes('clock'), 'Journal must record clock completion');
    assert.ok(jContent.includes('progressroll'), 'Journal must record progress roll');

    // Mark Legacy XP ticks on Quests on Character page & reload
    await sess.page.locator('a[href="#/"]').click();
    const legacySection = sess.page.locator('#legacies');
    await legacySection.waitFor({ state: 'visible', timeout: 5000 });
    const firstLegacyRow = sess.page.locator('#legacies + div + div').first();
    await firstLegacyRow.locator('button').first().click();
    await firstLegacyRow.locator('.q-checkbox').first().click();

    await waitForIdb(
      sess.page,
      'campaign',
      (r) =>
        (r[0]?.character?.legacies?.quests?.boxes?.[0]?.ticks || 0) > 0 &&
        r[0]?.character?.legacies?.quests?.boxes?.[0]?.xp?.[0] === true
    );

    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/');
    const reloaded = await readIdbStore(sess.page, 'campaign');
    assert.ok(reloaded[0].character.legacies.quests.boxes[0].ticks > 0);
    assert.equal(reloaded[0].character.legacies.quests.boxes[0].xp[0], true);
    assert.equal(reloaded[0].character.clocks[0].complete, true);

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-06
test('T4-06: Migração de Save Legado (Pré-i18n) + Backup/Restore JSON em PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    const legacyCampaign = buildPreI18nLegacyCampaign();
    await seedIdb(sess.page, {
      config: {
        id: 1,
        current: legacyCampaign.id,
        sector: 0,
        index: [{ id: legacyCampaign.id, name: legacyCampaign.name }],
        edit: true,
        saving: false,
        map: { height: 400, width: 800, hexSize: 20, animations: false, starfield: true },
        // Omitting `locale` (pre-i18n)
      },
      campaign: legacyCampaign,
    });

    await skipIntroAndWaitReady(sess.page, '#/');
    assert.equal((await sess.page.locator('a[href="#/"]').textContent()).trim(), 'Dax Mercer');
    assert.equal((await sess.page.locator('a[href="#/campaign"]').textContent()).trim(), 'Campanha');

    // Export Campaign JSON
    const leftDrawer = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    const [dl] = await Promise.all([
      sess.page.waitForEvent('download'),
      leftDrawer.locator('.q-item').filter({ has: sess.page.locator('.q-icon:text-is("download")') }).nth(0).click(),
    ]);
    const exportedJson = await readDownloadText(dl);
    const parsedExport = JSON.parse(exportedJson);
    assert.equal(parsedExport[0].sectors[0].region, 'Terminus');
    assert.equal(parsedExport[0].sectors[0].cells['h-1-1'].planets[0].type, 'Desert');
    assert.equal(parsedExport[0].sectors[0].cells['h-1-1'].settlements[0].location, 'Orbital');
    assert.equal(parsedExport[0].character.impacts.Misfortunes[0].name, 'Wounded');

    await closeLeftDrawerIfOpen(sess.page);

    // Mutate current character name before restore
    await sess.page.locator('#top input').first().fill('Temporário');
    await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.name === 'Temporário');

    // Re-import exported JSON via Load Campaign Data
    const leftDrawer2 = await ensureLeftDrawerOpen(sess.page);
    await ensureExpansionOpen(
      leftDrawer2.locator('.q-expansion-item').filter({ has: sess.page.locator('.q-icon:text-is("import_export")') }).first()
    );
    await leftDrawer2.locator('.q-item').filter({ has: sess.page.locator('.q-icon:text-is("upload")') }).nth(0).click();
    const loadDlg = sess.page.locator('.q-dialog:visible').last();
    await loadDlg.waitFor({ state: 'visible', timeout: 5000 });
    await loadDlg.locator('input[type="file"]').setInputFiles({
      name: 'legacy-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exportedJson, 'utf8'),
    });
    await loadDlg.locator('.q-card__actions button').first().click();

    const restored = await waitForIdb(
      sess.page,
      'campaign',
      (r) => r[0]?.character?.name === 'Dax Mercer' && r[0]?.journal?.[0]?.title === 'Log Legado'
    );
    assert.equal(restored[0].character.name, 'Dax Mercer');
    assert.equal(restored[0].journal[0].title, 'Log Legado');
    assert.equal(restored[0].truths.cataclysm, 'The sun burned out.');

    // Verify Sector renders cleanly in PT-BR after restore (only cell name on map; planet inside cell accordion)
    await sess.page.locator('a[href="#/sector"]').click();
    await sess.page.locator('.hexmap svg').waitFor({ state: 'visible', timeout: 5000 });
    assert.ok((await sess.page.locator('.q-page').first().innerText()).includes('Dust Station'));
    assert.equal(await sess.page.locator('.hexmap svg text.search-label').count(), 0);
    await ensureExpansionOpen(sess.page.locator('.q-page .q-expansion-item .q-expansion-item').first());
    assert.ok((await sess.page.locator('.q-page').first().innerText()).includes('Aridia'));

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});

// T4-07
test('T4-07: Conteúdo Customizado do Jogador (Oráculo + Asset) & Isolamento XSS em PT-BR', async () => {
  const { browser, url } = await ensureSpaAndBrowser();
  const sess = await openIsolatedPage(browser, url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');

    // 1. Custom Oracle 1d6 with accents + XSS <script> payloads
    await ensureRightDrawerOpen(sess.page);
    await ensureExpansionOpen(sess.page.locator('#oracles'));
    const customContent = await ensureExpansionOpen(
      sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Personalizado|Custom/i }) })
        .last()
    );
    await customContent.locator('button:has(.q-icon:text-is("add_circle"))').click();

    const oEditor = sess.page.locator('.q-dialog:visible .q-card').last();
    await oEditor.waitFor({ state: 'visible', timeout: 5000 });
    await oEditor.locator('input').first().fill('Encontros na Nebulosa');

    const diceSelects = oEditor.locator('.q-select');
    await selectQuasarOption(sess.page, diceSelects.nth(0), /^1$/, 0);
    await selectQuasarOption(sess.page, diceSelects.nth(1), /^6$/, 2);

    const addRowBtn = oEditor.locator('button:has(.q-icon:text-is("add_circle"))');
    await addRowBtn.click();
    await addRowBtn.click();
    await addRowBtn.click();

    const rowInputs = oEditor.locator('.q-card__section').nth(1).locator('input');
    const rowsData = [
      ['1', '2', '<script>evil()</script>Sinalização Estelar'],
      ['3', '4', '<script>alert(1)</script>Tempestade Magnética'],
      ['5', '6', 'Comércio Clandestino<script>xss()</script>'],
    ];
    for (let i = 0; i < 3; i++) {
      await rowInputs.nth(i * 3 + 0).fill(rowsData[i][0]);
      await rowInputs.nth(i * 3 + 1).fill(rowsData[i][1]);
      await rowInputs.nth(i * 3 + 2).fill(rowsData[i][2]);
    }
    await oEditor.locator('.q-card__actions button').first().click();

    await waitForIdb(sess.page, 'oracles', (r) => r.length === 1 && r[0].Name === 'Encontros na Nebulosa');

    const expectedCleanResults = new Set([
      'Sinalização Estelar',
      'Tempestade Magnética',
      'Comércio Clandestino',
    ]);
    for (let i = 0; i < 5; i++) {
      await customContent.locator('button:has(i.mdi-dice-6)').first().click();
      await sess.page.waitForTimeout(80);
      const val = await customContent.locator('input').first().inputValue();
      assert.ok(expectedCleanResults.has(val), `Expected sanitized accented result, got: ${val}`);
    }

    // 2. Custom Asset with XSS payload + Portuguese accents on /assets
    await sess.page.locator('a[href="#/assets"]').click();
    await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
    await sess.page.locator('.q-page .q-expansion-item button').first().click();
    const assetDlg = sess.page.locator('.q-dialog:visible').last();
    await assetDlg.waitFor({ state: 'visible', timeout: 5000 });
    await assetDlg.locator('.q-drawer .q-item').first().click();

    const assetPage = assetDlg.locator('.q-page');
    await assetPage.locator('input').nth(0).fill('Corsário Estelar');
    await assetPage.locator('textarea').nth(0).fill('<script>window.__xss=true</script>Manobras de evasão ágil.');
    await assetPage.locator('button:has(.q-icon:text-is("save"))').click();

    await waitForIdb(sess.page, 'assets', (r) => r.length === 1 && r[0].title === 'Corsário Estelar');
    const catSelect2 = assetDlg.locator('.q-drawer .q-select').first();
    await selectQuasarOption(sess.page, catSelect2, /^(all|todas)$/i, 0);
    await assetDlg.locator('.q-drawer .q-item', { hasText: 'Corsário Estelar' }).first().click();
    await assetDlg.locator('.q-page button.q-btn--outline').last().click(); // Add to character
    await assetDlg.locator('.q-toolbar button:has(.q-icon:text-is("close"))').click();
    await assetDlg.waitFor({ state: 'hidden', timeout: 5000 });

    await waitForIdb(sess.page, 'campaign', (r) => r[0]?.character?.assets?.some((a) => a.title === 'Corsário Estelar'));

    // 3. Reload and verify persistence + XSS isolation
    await sess.page.reload({ waitUntil: 'domcontentloaded' });
    await skipIntroAndWaitReady(sess.page, '#/assets');

    const xssFlag = await sess.page.evaluate(() => window.__xss);
    assert.equal(xssFlag, undefined, 'XSS script must never execute');

    const storedOracles = await readIdbStore(sess.page, 'oracles');
    assert.equal(storedOracles[0].Name, 'Encontros na Nebulosa');
    for (const row of storedOracles[0].Table) {
      assert.ok(!/<script/i.test(row.Result), `Script tag leaked in oracle row: ${row.Result}`);
      assert.ok(expectedCleanResults.has(row.Result));
    }

    const storedAssets = await readIdbStore(sess.page, 'assets');
    assert.equal(storedAssets[0].title, 'Corsário Estelar');
    assert.ok(!/<script/i.test(storedAssets[0].items[0].text));
    assert.ok(storedAssets[0].items[0].text.includes('Manobras de evasão ágil.'));

    await ensureExpansionOpen(sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /\(1\)/ }).first());
    assert.ok((await sess.page.locator('.q-page').first().innerText()).includes('Corsário Estelar'));

    assertNoConsoleOrPageErrors(sess);
  } finally {
    await sess.close();
  }
});
