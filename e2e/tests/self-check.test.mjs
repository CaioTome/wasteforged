import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  CHROME_PATH,
  DATAFORGED_DIR,
  E2E_DIR,
  FIXTURES_DIR,
  ROOT_DIR,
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
  CONSUMED_ORACLE_CATEGORIES,
  EXCLUDED_ORACLE_CATEGORIES,
  collectIds,
  extractMarkdownLinks,
  verifyParityAndCoverage,
} from '../helpers/dataforged-loader.mjs';

function makeValidSyntheticPair() {
  const en = {
    'Asset Types': [
      {
        $id: 'Starforged/Assets/Path',
        Name: 'Path',
        Description: 'Path assets',
        Display: { Title: 'Path', Color: '#112233' },
        Source: { Title: 'Ironsworn: Starforged Assets', Authors: ['Shawn Tomkin'], Page: 1, Date: '2022-05-01' },
        Usage: { Shared: false },
        Assets: [
          {
            $id: 'Starforged/Assets/Path/Ace',
            Name: 'Ace',
            'Asset Type': 'Starforged/Assets/Path',
            Display: { Title: 'Ace', Color: '#112233', Icon: 'ace.svg' },
            Source: { Title: 'Ironsworn: Starforged Assets', Authors: ['Shawn Tomkin'], Page: 50, Date: '2022-05-01' },
            Usage: { Shared: false },
            Requirement: 'You pilot a spacecraft.',
            Abilities: [
              {
                $id: 'Starforged/Assets/Path/Ace/Abilities/1',
                Text: 'When you [Face Danger](Starforged/Moves/Adventure/Face_Danger), add +1.',
                Enabled: true,
              },
            ],
            'Condition Meter': {
              $id: 'Starforged/Assets/Path/Ace/Condition_Meter',
              Name: 'Integrity',
              Min: 0,
              Max: 5,
              Value: 5,
              Conditions: ['Battered', 'Cursed'],
            },
          },
        ],
      },
    ],
    'Move Categories': [
      {
        $id: 'Starforged/Moves/Adventure',
        Name: 'Adventure',
        Description: 'Adventure moves',
        Moves: [
          {
            $id: 'Starforged/Moves/Adventure/Face_Danger',
            Name: 'Face Danger',
            Category: 'Starforged/Moves/Adventure',
            'Progress Move': false,
            Text: 'Roll +stat and consult [Ask the Oracle](Starforged/Oracles/Moves/Ask_the_Oracle/Almost_Certain).',
            Oracles: ['Starforged/Oracles/Moves/Ask_the_Oracle/Almost_Certain'],
            Trigger: { Text: 'When you attempt something risky' },
            Outcomes: {
              'Strong Hit': { Text: 'You succeed.' },
              'Weak Hit': { Text: 'You succeed at a cost.' },
              Miss: { Text: 'Pay the price.' },
            },
            Source: { Title: 'Ironsworn: Starforged Rulebook', Authors: ['Shawn Tomkin'], Page: 100, Date: '2022-05-01' },
          },
        ],
      },
    ],
    'Setting Truths': [
      {
        $id: 'Starforged/Setting_Truths/Cataclysm',
        Name: 'Cataclysm',
        Character: 'Are you a survivor?',
        Table: [
          {
            $id: 'Starforged/Setting_Truths/Cataclysm/1-33',
            Floor: 1,
            Ceiling: 33,
            Result: 'The sun died.',
            Description: 'Stars faded.',
            'Quest Starter': 'Seek the light.',
          },
        ],
      },
    ],
    'Oracle Categories': [
      {
        $id: 'Starforged/Oracles/Character_Creation',
        Name: 'Character Creation',
        Oracles: [],
      },
      ...CONSUMED_ORACLE_CATEGORIES.map((cat) => {
        if (cat === 'Moves') {
          return {
            $id: 'Starforged/Oracles/Moves',
            Name: 'Moves',
            Categories: [
              {
                $id: 'Starforged/Oracles/Moves/Ask_the_Oracle',
                Name: 'Ask the Oracle',
                Oracles: [
                  {
                    $id: 'Starforged/Oracles/Moves/Ask_the_Oracle/Almost_Certain',
                    Name: 'Almost Certain',
                    Table: [
                      { Floor: 1, Ceiling: 90, Result: 'Yes' },
                      { Floor: 91, Ceiling: 100, Result: 'No' },
                    ],
                  },
                ],
              },
            ],
          };
        }
        return {
          $id: `Starforged/Oracles/${cat}`,
          Name: cat,
          Oracles: [
            {
              $id: `Starforged/Oracles/${cat}/Sample`,
              Name: `${cat} Sample`,
              Table: [{ Floor: 1, Ceiling: 100, Result: 'Sample result' }],
            },
          ],
        };
      }),
    ],
  };

  const pt = structuredClone(en);
  pt['Asset Types'][0].Name = 'Trilha';
  pt['Asset Types'][0].Description = 'Ativos de trilha';
  pt['Asset Types'][0].Display.Title = 'Trilha';
  pt['Asset Types'][0].Assets[0].Name = 'Ás';
  pt['Asset Types'][0].Assets[0].Display.Title = 'Ás';
  pt['Asset Types'][0].Assets[0].Requirement = 'Você pilota uma espaçonave.';
  pt['Asset Types'][0].Assets[0].Abilities[0].Text =
    'Quando você [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger), adicione +1.';
  pt['Asset Types'][0].Assets[0]['Condition Meter'].Name = 'Integridade';

  pt['Move Categories'][0].Name = 'Aventura';
  pt['Move Categories'][0].Description = 'Movimentos de aventura';
  pt['Move Categories'][0].Moves[0].Name = 'Enfrentar Perigo';
  pt['Move Categories'][0].Moves[0].Text =
    'Role +atributo e consulte [Consultar o Oráculo](Starforged/Oracles/Moves/Ask_the_Oracle/Almost_Certain).';
  pt['Move Categories'][0].Moves[0].Trigger.Text = 'Quando tentar algo arriscado';
  pt['Move Categories'][0].Moves[0].Outcomes['Strong Hit'].Text = 'Você obtém sucesso.';
  pt['Move Categories'][0].Moves[0].Outcomes['Weak Hit'].Text = 'Você obtém sucesso com um custo.';
  pt['Move Categories'][0].Moves[0].Outcomes.Miss.Text = 'Pague o preço.';

  pt['Setting Truths'][0].Name = 'Cataclismo';
  pt['Setting Truths'][0].Character = 'Você é um sobrevivente?';
  pt['Setting Truths'][0].Table[0].Result = 'O sol morreu.';
  pt['Setting Truths'][0].Table[0].Description = 'As estrelas se apagaram.';
  pt['Setting Truths'][0].Table[0]['Quest Starter'] = 'Busque a luz.';

  for (const oc of pt['Oracle Categories']) {
    if (oc.$id === 'Starforged/Oracles/Character_Creation') continue;
    if (oc.$id === 'Starforged/Oracles/Moves') {
      oc.Name = 'Movimentos';
      oc.Categories[0].Name = 'Consultar o Oráculo';
      oc.Categories[0].Oracles[0].Name = 'Quase Certo';
      oc.Categories[0].Oracles[0].Table[0].Result = 'Sim';
      oc.Categories[0].Oracles[0].Table[1].Result = 'Não';
    } else {
      oc.Name = `Categoria ${oc.Name}`;
      oc.Oracles[0].Name = `Oráculo ${oc.Name}`;
      oc.Oracles[0].Table[0].Result = 'Resultado de exemplo';
    }
  }

  return { en, pt };
}

test('paths.mjs resolves expected repository directories and chrome binary', () => {
  assert.equal(path.basename(ROOT_DIR), 'wasteforged');
  assert.equal(E2E_DIR, path.join(ROOT_DIR, 'e2e'));
  assert.equal(DATAFORGED_DIR, path.join(ROOT_DIR, 'dataforged'));
  assert.equal(STARGAZER_DIR, path.join(ROOT_DIR, 'stargazer'));
  assert.equal(STARGAZER_SPA_DIR, path.join(STARGAZER_DIR, 'dist', 'spa'));
  assert.equal(FIXTURES_DIR, path.join(E2E_DIR, 'fixtures'));
  assertFileExists(DATAFORGED_DIR);
  assertFileExists(STARGAZER_DIR);
  assertFileExists(FIXTURES_DIR);
  assertFileExists(CHROME_PATH);
  assert.throws(() => assertFileExists(path.join(E2E_DIR, 'nonexistent-file-xyz'), 'missing hint'), /missing hint/);
});

test('spa-server.mjs serves static files with proper MIME types, SPA fallback, and 404 for missing assets', async () => {
  const tmpDir = fs.mkdtempSync(path.join(E2E_DIR, '.tmp-spa-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'js'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'index.html'), '<!doctype html><html><body>spa-root</body></html>');
    fs.writeFileSync(path.join(tmpDir, 'js', 'app.js'), 'console.log("ok");');
    fs.writeFileSync(path.join(tmpDir, 'data.json'), '{"hello":"world"}');
    fs.writeFileSync(path.join(tmpDir, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');

    const srv = await startSpaServer(tmpDir);
    try {
      assert.match(srv.url, /^http:\/\/127\.0\.0\.1:\d+$/);
      assert.ok(srv.port > 0);

      const rootRes = await fetch(`${srv.url}/`);
      assert.equal(rootRes.status, 200);
      assert.match(rootRes.headers.get('content-type') || '', /^text\/html/);
      assert.match(await rootRes.text(), /spa-root/);

      const spaRouteRes = await fetch(`${srv.url}/campaign`);
      assert.equal(spaRouteRes.status, 200);
      assert.match(await spaRouteRes.text(), /spa-root/);

      const jsRes = await fetch(`${srv.url}/js/app.js`);
      assert.equal(jsRes.status, 200);
      assert.match(jsRes.headers.get('content-type') || '', /javascript/);

      const jsonRes = await fetch(`${srv.url}/data.json`);
      assert.equal(jsonRes.status, 200);
      assert.match(jsonRes.headers.get('content-type') || '', /application\/json/);

      const svgRes = await fetch(`${srv.url}/icon.svg`);
      assert.equal(svgRes.status, 200);
      assert.match(svgRes.headers.get('content-type') || '', /image\/svg\+xml/);

      const missingAssetRes = await fetch(`${srv.url}/js/missing.js`);
      assert.equal(missingAssetRes.status, 404);

      const traversalRes = await fetch(`${srv.url}/../package.json`);
      assert.ok([403, 404].includes(traversalRes.status));
    } finally {
      await srv.close();
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('browser.mjs launches Chrome via playwright-core, isolates IndexedDB across contexts, and captures console/page errors', async () => {
  const tmpDir = fs.mkdtempSync(path.join(E2E_DIR, '.tmp-browser-'));
  fs.writeFileSync(
    path.join(tmpDir, 'index.html'),
    `<!doctype html>
<html>
<head><meta charset="utf-8"><link rel="icon" href="data:,"><title>Test Fixture</title></head>
<body>
  <div id="status">ready</div>
  <button id="err-btn" onclick="console.error('boom-console'); throw new Error('boom-page');">Trigger</button>
</body>
</html>`
  );

  const srv = await startSpaServer(tmpDir);
  const browser = await launchBrowser();

  try {
    const sess1 = await openIsolatedPage(browser, srv.url);
    const sess2 = await openIsolatedPage(browser, srv.url);

    try {
      // Seed WasteforgedDB only in context 1
      await seedIdb(sess1.page, {
        config: { id: 1, current: 'camp-1', locale: 'pt-BR' },
        campaign: { id: 'camp-1', name: 'Campanha Teste' },
      });

      await sess1.page.goto(`${srv.url}/`, { waitUntil: 'domcontentloaded' });
      await sess2.page.goto(`${srv.url}/`, { waitUntil: 'domcontentloaded' });

      const text = await collectVisibleText(sess1.page);
      assert.equal(text, 'ready Trigger');

      const idb1Config = await readIdbStore(sess1.page, 'config');
      const idb2Config = await readIdbStore(sess2.page, 'config');
      assert.equal(idb1Config.length, 1);
      assert.equal(idb1Config[0].locale, 'pt-BR');
      assert.equal(idb2Config.length, 0, 'Context 2 must have isolated IndexedDB');

      // Initially zero errors
      assertNoConsoleOrPageErrors({ consoleErrors: sess1.consoleErrors, pageErrors: sess1.pageErrors });

      // Trigger console.error and uncaught pageerror in sess2 and verify capture
      await sess2.page.click('#err-btn');
      await sess2.page.waitForTimeout(50);
      assert.equal(sess2.consoleErrors.length, 1);
      assert.match(sess2.consoleErrors[0], /boom-console/);
      assert.equal(sess2.pageErrors.length, 1);
      assert.match(sess2.pageErrors[0], /boom-page/);
      assert.throws(() =>
        assertNoConsoleOrPageErrors({ consoleErrors: sess2.consoleErrors, pageErrors: sess2.pageErrors })
      );
    } finally {
      await sess1.close();
      await sess2.close();
    }
  } finally {
    await browser.close();
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('browser.mjs skipIntroAndWaitReady and switchLocale work against synthetic Quasar-like DOM', async () => {
  const tmpDir = fs.mkdtempSync(path.join(E2E_DIR, '.tmp-intro-'));
  fs.writeFileSync(
    path.join(tmpDir, 'index.html'),
    `<!doctype html>
<html>
<head><meta charset="utf-8"><link rel="icon" href="data:,"><title>Intro + Switcher Fixture</title></head>
<body>
  <div id="intro" class="crt" onclick="skip()">::booting system...</div>
  <div id="layout" class="q-layout" style="display:none">
    <div class="q-page-container">
      <div class="q-btn-toggle">
        <button type="button" onclick="setLoc('en-US')">EN</button>
        <button type="button" onclick="setLoc('pt-BR')">PT-BR</button>
      </div>
      <div id="loc">en-US</div>
    </div>
  </div>
  <script>
    function skip() {
      document.getElementById('intro').style.display = 'none';
      document.getElementById('layout').style.display = 'block';
    }
    function setLoc(l) {
      document.getElementById('loc').textContent = l;
    }
  </script>
</body>
</html>`
  );

  const srv = await startSpaServer(tmpDir);
  const sess = await openIsolatedPage(srv.url);
  try {
    await skipIntroAndWaitReady(sess.page, '#/');
    assert.match(await collectVisibleText(sess.page), /en-US/);
    await switchLocale(sess.page, 'pt-BR');
    assert.match(await collectVisibleText(sess.page), /pt-BR/);
    await switchLocale(sess.page, 'en-US');
    assert.match(await collectVisibleText(sess.page), /en-US/);
    assertNoConsoleOrPageErrors({ consoleErrors: sess.consoleErrors, pageErrors: sess.pageErrors });
  } finally {
    await sess.close();
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('dataforged-loader.mjs passes on valid synthetic EN/PT-BR pair and detects mutations', () => {
  assert.equal(CONSUMED_ORACLE_CATEGORIES.length, 13);
  assert.deepEqual(EXCLUDED_ORACLE_CATEGORIES, ['Character_Creation']);

  const { en, pt } = makeValidSyntheticPair();
  const validResult = verifyParityAndCoverage(en, pt);
  assert.equal(validResult.ok, true, `Expected valid pair to pass, got: ${validResult.errors.join('; ')}`);
  assert.equal(validResult.stats.oracleCategories, 13);
  assert.ok(collectIds(en).length > 10);
  assert.deepEqual(
    extractMarkdownLinks('See [Face Danger](Starforged/Moves/Adventure/Face_Danger).'),
    [{ label: 'Face Danger', target: 'Starforged/Moves/Adventure/Face_Danger' }]
  );

  // 1. $id mismatch
  const badId = structuredClone(pt);
  badId['Move Categories'][0].Moves[0].$id = 'Starforged/Moves/Adventure/Mutated';
  const resId = verifyParityAndCoverage(en, badId);
  assert.equal(resId.ok, false);
  assert.ok(resId.errors.some((e) => /\$id|Invariant mismatch/.test(e)));

  // 2. Key drift
  const badKey = structuredClone(pt);
  delete badKey['Setting Truths'][0].Table[0]['Quest Starter'];
  const resKey = verifyParityAndCoverage(en, badKey);
  assert.equal(resKey.ok, false);
  assert.ok(resKey.errors.some((e) => /Key mismatch/.test(e)));

  // 3. Missing PT-BR translation (empty string)
  const badEmpty = structuredClone(pt);
  badEmpty['Asset Types'][0].Assets[0].Abilities[0].Text = '   ';
  const resEmpty = verifyParityAndCoverage(en, badEmpty);
  assert.equal(resEmpty.ok, false);
  assert.ok(resEmpty.errors.some((e) => /Missing PT-BR translation/.test(e)));

  // 4. Broken Markdown link target
  const badLink = structuredClone(pt);
  badLink['Move Categories'][0].Moves[0].Text =
    'Role +atributo e consulte [Consultar](Starforged/Oracles/Moves/Perguntar/Quase_Certo).';
  const resLink = verifyParityAndCoverage(en, badLink);
  assert.equal(resLink.ok, false);
  assert.ok(resLink.errors.some((e) => /Markdown link target mismatch/.test(e)));

  // 5. Numeric and boolean drift
  const badPrimitive = structuredClone(pt);
  badPrimitive['Setting Truths'][0].Table[0].Floor = 2;
  badPrimitive['Asset Types'][0].Assets[0].Abilities[0].Enabled = false;
  const resPrimitive = verifyParityAndCoverage(en, badPrimitive);
  assert.equal(resPrimitive.ok, false);
  assert.ok(resPrimitive.errors.some((e) => /\.Floor/.test(e)));
  assert.ok(resPrimitive.errors.some((e) => /\.Enabled/.test(e)));
});
